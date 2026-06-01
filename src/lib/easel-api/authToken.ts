export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;

  const raw =
    window.localStorage.getItem("easel-auth") ||
    window.sessionStorage.getItem("easel-auth") ||
    window.localStorage.getItem("supabase.auth.token") ||
    window.sessionStorage.getItem("supabase.auth.token");

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);

    return (
      parsed.access_token ||
      parsed.accessToken ||
      parsed.session?.access_token ||
      parsed.session?.accessToken ||
      parsed.currentSession?.access_token ||
      parsed.currentSession?.accessToken ||
      null
    );
  } catch {
    return null;
  }
}
