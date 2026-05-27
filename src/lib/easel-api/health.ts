import { apiFetch } from "./http";

export async function checkApiHealth() {
  return apiFetch<{ ok: boolean; service?: string }>("/health");
}