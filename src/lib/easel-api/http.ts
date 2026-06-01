import { supabase } from "@/lib/supabase";
import { easelApiConfig } from "./config";
import { observability } from "./observability";
import { getStoredAccessToken } from "./authToken";

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

const DEFAULT_TIMEOUT_MS = 15_000;

export interface ApiRequestDiagnostic {
  requestId: string;
  service: string;
  transportMode: string;
  endpoint: string;
  statusCode: number | null;
  durationMs: number;
  errorMessage: string | null;
  organizationId: string | null;
  createdAt: string;
}

let lastFailedApiRequest: ApiRequestDiagnostic | null = null;

function createRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getLastFailedApiRequest(): ApiRequestDiagnostic | null {
  return lastFailedApiRequest;
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: HttpMethod;
    body?: unknown;
    headers?: Record<string, string>;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const startedAt = Date.now();
  const requestId = createRequestId();
  const organizationId = options.headers?.["X-Organization-ID"] ?? null;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // The production app persists Supabase auth under localStorage["easel-auth"]
    // using snake_case token fields. Supabase's async session lookup can be null
    // on the first render after a reload, so prefer the persisted token and fall
    // back to the SDK session only when needed.
    let accessToken = getStoredAccessToken();

    if (!accessToken) {
      const { data: sessionData } = await supabase.auth.getSession();
      accessToken = sessionData?.session?.access_token ?? null;
    }

    if (path.startsWith("/v1/") && !accessToken) {
      throw new Error("Authentication required. Please log in to continue.");
    }

    const isFormData = options.body instanceof FormData;

    const response = await fetch(`${easelApiConfig.apiBaseUrl}${path}`, {
      method: options.method || "GET",
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        "X-Request-ID": requestId,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(options.headers || {}),
      },
      body: isFormData ? (options.body as FormData) : (options.body ? JSON.stringify(options.body) : undefined),
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `API request failed: ${response.status}`;

      try {
        const payload = await response.json();
        message = payload?.error || payload?.message || message;
      } catch {
        const text = await response.text().catch(() => "");
        if (text) message = text;
      }

      const durationMs = Date.now() - startedAt;
      const failure: ApiRequestDiagnostic = {
        requestId,
        service: path.split("/").filter(Boolean)[1] || "unknown",
        transportMode: "http",
        endpoint: path,
        statusCode: response.status,
        durationMs,
        errorMessage: message,
        organizationId,
        createdAt: new Date().toISOString(),
      };
      lastFailedApiRequest = failure;
      observability.apiFailure(path, message, { ...failure });
      throw new Error(message);
    }

    observability.track("slow_loading", "API request completed", {
      requestId,
      service: path.split("/").filter(Boolean)[1] || "unknown",
      transportMode: "http",
      endpoint: path,
      statusCode: response.status,
      durationMs: Date.now() - startedAt,
      organizationId,
    });

    if (response.status === 204) {
      return null as T;
    }

    return response.json() as Promise<T>;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown API request failure";
    const failure: ApiRequestDiagnostic = {
      requestId,
      service: path.split("/").filter(Boolean)[1] || "unknown",
      transportMode: "http",
      endpoint: path,
      statusCode: null,
      durationMs: Date.now() - startedAt,
      errorMessage: message,
      organizationId,
      createdAt: new Date().toISOString(),
    };
    lastFailedApiRequest = failure;
    observability.apiFailure(path, message, { ...failure });
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Easel API request timed out. Please retry.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
