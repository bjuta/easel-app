import { createClient } from "@supabase/supabase-js";

const rawUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL || "";
const supabaseUrl = rawUrl.replace(/\/$/, "");
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY || "";

const effectiveUrl = supabaseUrl || "https://invalid-missing-url.supabase.co";
const effectiveKey = supabaseAnonKey || "missing-key";

export const supabase = createClient(effectiveUrl, effectiveKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    storageKey: "easel-auth",
  },
});

// Detect preview mode and run a lightweight connectivity check
let _dbReachable: boolean | null = null;

export async function checkDbReachable(): Promise<boolean> {
  if (_dbReachable !== null) return _dbReachable;
  if (!supabaseUrl || !supabaseAnonKey) {
    _dbReachable = false;
    return false;
  }
  // In preview, Supabase often fails due to CSP / network restrictions.
  // Do a lightweight HEAD ping to the REST root.
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(`${effectiveUrl}/rest/v1/`, {
      method: "HEAD",
      headers: { apikey: effectiveKey },
      signal: controller.signal,
    });
    clearTimeout(id);
    _dbReachable = resp.status < 500;
    return _dbReachable;
  } catch {
    _dbReachable = false;
    return false;
  }
}

export function isDbReachableSync(): boolean | null {
  return _dbReachable;
}

// Reset flag (useful if user toggles network)
export function resetDbReachable() {
  _dbReachable = null;
}

// Expose for debugging
(window as any).__SUPABASE_URL__ = effectiveUrl;
(window as any).__SUPABASE_KEY_PRESENT__ = !!supabaseAnonKey;
(window as any).__SUPABASE_REACHABLE__ = () => checkDbReachable();