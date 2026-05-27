import { apiFetch } from "./http";

export interface ApiHealthSnapshot {
  ok: boolean;
  checkedAt: string;
  error?: string;
}

let lastApiHealthCheck: ApiHealthSnapshot | null = null;

export async function checkApiHealth() {
  try {
    const result = await apiFetch<{ ok: boolean; service?: string }>("/health");
    lastApiHealthCheck = {
      ok: Boolean(result?.ok),
      checkedAt: new Date().toISOString(),
    };
    return result;
  } catch (error) {
    lastApiHealthCheck = {
      ok: false,
      checkedAt: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
    throw error;
  }
}

export function getLastApiHealthCheck(): ApiHealthSnapshot | null {
  return lastApiHealthCheck;
}
