import { createClient } from "@supabase/supabase-js";

const PRODUCTION_SUPABASE_URL = "https://aujxntezfbnszkxpxflx.supabase.co";
const PRODUCTION_SUPABASE_ANON_KEY = "sb_publishable_qFYB8L4HnXUTg-HV_Xwe4A_CBZBwzJ_";
const READDY_SUPABASE_HOST = "helloreaddy.com";

function isLocalHost(): boolean {
  if (typeof window === "undefined") return true;
  const hostname = window.location.hostname;
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0";
}

function normalizeUrl(value: string): string {
  return value.trim().replace(/\/$/, "");
}

function isReaddyUrl(value: string): boolean {
  return value.includes(READDY_SUPABASE_HOST);
}

function resolveSupabaseUrl(): string {
  const candidate = normalizeUrl(
    import.meta.env.VITE_PUBLIC_SUPABASE_URL ||
      import.meta.env.VITE_SUPABASE_URL ||
      import.meta.env.VITE_APP_SUPABASE_URL ||
      ""
  );

  if (!candidate) {
    return isLocalHost() ? "https://invalid-missing-url.supabase.co" : PRODUCTION_SUPABASE_URL;
  }

  if (!isLocalHost() && isReaddyUrl(candidate)) {
    return PRODUCTION_SUPABASE_URL;
  }

  return candidate;
}

function resolveSupabaseAnonKey(): string {
  const candidate =
    import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_APP_SUPABASE_ANON_KEY ||
    "";

  if (!candidate) {
    return isLocalHost() ? "missing-key" : PRODUCTION_SUPABASE_ANON_KEY;
  }

  return candidate;
}

const supabaseUrl = resolveSupabaseUrl();
const supabaseAnonKey = resolveSupabaseAnonKey();

const authOnlySupabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    storageKey: "easel-auth",
  },
  realtime: {
    params: { eventsPerSecond: 0 },
  },
});

const BLOCKED_PRODUCT_TABLES = new Set([
  "profiles",
  "studio_connectors",
  "studio_asset_packs",
  "studio_assets",
  "studio_notifications",
  "studio_organization_members",
  "studio_onboarding_checklists",
  "studio_brand_configs",
]);

const PRODUCT_TABLE_UNAVAILABLE =
  "Product data is served by the Easel API. This Supabase table is unavailable in the frontend.";

type QueryResult = {
  data: unknown;
  error: { message: string } | null;
  count?: number | null;
};

function createBlockedProductTableQuery(table: string, mutation = false): unknown {
  const result: QueryResult = {
    data: mutation ? null : [],
    error: mutation ? { message: PRODUCT_TABLE_UNAVAILABLE } : null,
    count: 0,
  };

  const query: Record<string, unknown> = {
    select: () => query,
    insert: () => createBlockedProductTableQuery(table, true),
    update: () => createBlockedProductTableQuery(table, true),
    upsert: () => createBlockedProductTableQuery(table, true),
    delete: () => createBlockedProductTableQuery(table, true),
    eq: () => query,
    neq: () => query,
    gt: () => query,
    gte: () => query,
    lt: () => query,
    lte: () => query,
    is: () => query,
    in: () => query,
    not: () => query,
    or: () => query,
    order: () => query,
    limit: () => query,
    range: () => query,
    maybeSingle: () => Promise.resolve({ ...result, data: null }),
    single: () => Promise.resolve({ ...result, data: null }),
    then: (resolve: (value: QueryResult) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
    catch: (reject: (reason: unknown) => unknown) => Promise.resolve(result).catch(reject),
    finally: (onFinally: () => void) => Promise.resolve(result).finally(onFinally),
  };

  return query;
}

function createNoopRealtimeChannel(name: string) {
  return {
    topic: name,
    on: () => createNoopRealtimeChannel(name),
    subscribe: (callback?: (status: string) => void) => {
      callback?.("CLOSED");
      return createNoopRealtimeChannel(name);
    },
    unsubscribe: () => Promise.resolve("ok"),
  };
}

export const supabase = new Proxy(authOnlySupabase, {
  get(target, prop, receiver) {
    if (prop === "from") {
      return (table: string) => {
        if (BLOCKED_PRODUCT_TABLES.has(table)) {
          return createBlockedProductTableQuery(table);
        }
        return target.from(table as never);
      };
    }

    if (prop === "channel") {
      return (name: string) => createNoopRealtimeChannel(name);
    }

    if (prop === "removeChannel") {
      return () => Promise.resolve("ok");
    }

    return Reflect.get(target, prop, receiver);
  },
});

// Detect preview mode and run a lightweight connectivity check
let _dbReachable: boolean | null = null;

export async function checkDbReachable(): Promise<boolean> {
  if (_dbReachable !== null) return _dbReachable;
  if (!supabaseUrl || !supabaseAnonKey || supabaseAnonKey === "missing-key") {
    _dbReachable = false;
    return false;
  }
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(`${supabaseUrl}/auth/v1/health`, {
      method: "GET",
      headers: { apikey: supabaseAnonKey },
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

export function resetDbReachable() {
  _dbReachable = null;
}

(window as any).__SUPABASE_URL__ = supabaseUrl;
(window as any).__SUPABASE_KEY_PRESENT__ = !!supabaseAnonKey && supabaseAnonKey !== "missing-key";
(window as any).__SUPABASE_REACHABLE__ = () => checkDbReachable();
(window as any).__SUPABASE_PRODUCT_TABLES_BLOCKED__ = Array.from(BLOCKED_PRODUCT_TABLES);
