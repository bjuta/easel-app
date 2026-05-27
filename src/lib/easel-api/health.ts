import { easelApiConfig } from "./config";

export interface ApiHealthSnapshot {
  ok: boolean;
  checkedAt: string;
  error?: string;
}

export interface ApiHealthResponse {
  ok: boolean;
  status?: string;
  service?: string;
  environment?: string;
  version?: string;
  timestamp?: string;
  error?: string | null;
}

let lastApiHealthCheck: ApiHealthSnapshot | null = null;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function checkApiHealth(): Promise<ApiHealthResponse> {
  const checkedAt = new Date().toISOString();

  try {
    const response = await fetch(`${easelApiConfig.apiBaseUrl}/health`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const httpError = `HTTP ${response.status}`;
      lastApiHealthCheck = { ok: false, checkedAt, error: httpError };
      throw new Error(httpError);
    }

    const payload = (await response.json().catch(() => null)) as unknown;
    const topLevelStatus = isObject(payload) ? payload.status : undefined;
    const wrappedData = isObject(payload) && isObject(payload.data) ? payload.data : undefined;
    const wrappedStatus = wrappedData?.status;
    const diagnosticsOk = isObject(payload) && payload.error === null;

    const healthy =
      topLevelStatus === "ok" ||
      wrappedStatus === "ok" ||
      diagnosticsOk;

    if (!healthy) {
      lastApiHealthCheck = {
        ok: false,
        checkedAt,
        error: "Unexpected health response.",
      };
      throw new Error("Unexpected health response.");
    }

    lastApiHealthCheck = { ok: true, checkedAt };

    return {
      ok: true,
      ...(isObject(payload) ? (payload as Omit<ApiHealthResponse, "ok">) : {}),
    };
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith("HTTP ") || error.message === "Unexpected health response.")) {
      throw error;
    }

    lastApiHealthCheck = {
      ok: false,
      checkedAt,
      error: "Failed to fetch.",
    };
    throw new Error("Failed to fetch.");
  }
}

export function getLastApiHealthCheck(): ApiHealthSnapshot | null {
  return lastApiHealthCheck;
}
