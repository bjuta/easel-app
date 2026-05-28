import { supabase, checkDbReachable } from "@/lib/supabase";
import type { ApiResult, ApiListResult } from "./types";

const FRONTEND_SUPABASE_PRODUCT_TABLES = new Set([
  "profiles",
  "studio_connectors",
  "studio_asset_packs",
  "studio_assets",
  "studio_notifications",
  "studio_organization_members",
  "studio_onboarding_checklists",
  "studio_brand_configs",
  "studio_template_families",
]);

const PRODUCT_TABLE_MESSAGE =
  "Product data must be loaded through Easel API endpoints, not Supabase tables.";

class EaselApiClient {
  private isBlockedProductTable(table: string): boolean {
    return FRONTEND_SUPABASE_PRODUCT_TABLES.has(table);
  }

  private ensureDb = async (): Promise<boolean> => {
    return checkDbReachable();
  };

  // === Generic CRUD ===

  async get<T>(
    table: string,
    id: number | string,
    columns = "*"
  ): Promise<ApiResult<T>> {
    if (this.isBlockedProductTable(table)) return { data: null, error: PRODUCT_TABLE_MESSAGE };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: null, error: "Database unreachable" };

    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq("id", id)
      .maybeSingle();

    if (error) return { data: null, error: error.message };
    return { data: data as T, error: null };
  }

  async list<T>(
    table: string,
    options: {
      columns?: string;
      eq?: Record<string, string | number | boolean | null>;
      orderColumn?: string;
      orderAscending?: boolean;
      limit?: number;
    } = {}
  ): Promise<ApiListResult<T>> {
    if (this.isBlockedProductTable(table)) return { data: [], error: null, count: 0 };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: [], error: "Database unreachable" };

    let query = supabase.from(table).select(options.columns || "*");

    if (options.eq) {
      for (const [key, value] of Object.entries(options.eq)) {
        if (value === null || value === undefined) continue;
        query = query.eq(key, value);
      }
    }
    if (options.orderColumn) {
      query = query.order(options.orderColumn, {
        ascending: options.orderAscending ?? false,
      });
    }
    if (options.limit) {
      query = query.limit(options.limit);
    }

    const { data, error, count } = await query;
    if (error) return { data: [], error: error.message };
    return { data: (data || []) as T[], error: null, count: count ?? undefined };
  }

  async create<T>(
    table: string,
    payload: Record<string, unknown> | Record<string, unknown>[]
  ): Promise<ApiResult<T>> {
    if (this.isBlockedProductTable(table)) return { data: null, error: PRODUCT_TABLE_MESSAGE };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: null, error: "Database unreachable" };

    const { data, error } = await supabase
      .from(table)
      .insert(payload)
      .select()
      .single();

    if (error) return { data: null, error: error.message };
    return { data: data as T, error: null };
  }

  async createMany<T>(
    table: string,
    payload: Record<string, unknown>[]
  ): Promise<ApiListResult<T>> {
    if (this.isBlockedProductTable(table)) return { data: [], error: PRODUCT_TABLE_MESSAGE, count: 0 };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: [], error: "Database unreachable" };

    const { data, error } = await supabase
      .from(table)
      .insert(payload)
      .select();

    if (error) return { data: [], error: error.message };
    return { data: (data || []) as T[], error: null };
  }

  async update<T>(
    table: string,
    id: number | string,
    payload: Record<string, unknown>
  ): Promise<ApiResult<T>> {
    if (this.isBlockedProductTable(table)) return { data: null, error: PRODUCT_TABLE_MESSAGE };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: null, error: "Database unreachable" };

    const { data, error } = await supabase
      .from(table)
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) return { data: null, error: error.message };
    return { data: data as T, error: null };
  }

  async updateWhere<T>(
    table: string,
    eq: Record<string, string | number | boolean | null>,
    payload: Record<string, unknown>
  ): Promise<ApiResult<T>> {
    if (this.isBlockedProductTable(table)) return { data: null, error: PRODUCT_TABLE_MESSAGE };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: null, error: "Database unreachable" };

    let query = supabase
      .from(table)
      .update({ ...payload, updated_at: new Date().toISOString() });

    for (const [key, value] of Object.entries(eq)) {
      if (value === null || value === undefined) continue;
      query = query.eq(key, value);
    }

    const { data, error } = await query.select().single();
    if (error) return { data: null, error: error.message };
    return { data: data as T, error: null };
  }

  async delete(
    table: string,
    id: number | string
  ): Promise<ApiResult<null>> {
    if (this.isBlockedProductTable(table)) return { data: null, error: PRODUCT_TABLE_MESSAGE };
    const reachable = await this.ensureDb();
    if (!reachable) return { data: null, error: "Database unreachable" };

    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return { data: null, error: error.message };
    return { data: null, error: null };
  }

  // === Supabase Auth ===

  async getCurrentUser() {
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
  }

  async getCurrentUserId(): Promise<string | null> {
    const user = await this.getCurrentUser();
    return user?.id ?? null;
  }

  // === Edge Functions ===

  async invokeFunction<T>(
    name: string,
    body: Record<string, unknown>
  ): Promise<ApiResult<T>> {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (error) return { data: null, error: error.message };
    if (data?.error) return { data: null, error: data.error };
    return { data: data as T, error: null };
  }
}

export const easelClient = new EaselApiClient();