import { supabase, checkDbReachable } from "@/lib/supabase";
import type { ApiResult, ApiListResult } from "./types";

// ═══════════════════════════════════════════════════════════════
//  HARD BLOCK — All product tables must route through Easel API.
//  No direct Supabase product-table access from the frontend.
// ═══════════════════════════════════════════════════════════════
const FRONTEND_SUPABASE_PRODUCT_TABLES = new Set([
  "studio_brand_design_systems",
  "studio_research_packs",
  "studio_art_direction_reviews",
  "studio_canvas_template_instances",
  "studio_canvas_qa_runs",
  "studio_canvas_instance_versions",
  "studio_template_family_drafts",
  "studio_promoted_template_families",
  "profiles",
  "studio_connectors",
  "studio_asset_packs",
  "studio_assets",
  "studio_notifications",
  "studio_organization_members",
  "studio_onboarding_checklists",
  "studio_brand_configs",
  "studio_template_families",
  "studio_templates",
  "studio_campaigns",
  "studio_campaign_belief_paths",
  "studio_campaign_ctas",
  "studio_campaign_strategy_nodes",
  "studio_campaign_strategy_edges",
  "studio_campaign_message_pillars",
  "studio_campaign_message_rules",
  "studio_source_packs",
  "studio_source_assets",
  "studio_source_entities",
  "studio_source_claims",
  "studio_dna_suggestions",
  "studio_sync_runs",
  "studio_readiness_dimensions",
  "studio_brand_rulebooks",
  "studio_brand_asset_packs",
  "studio_asset_versions",
  "studio_folders",
  "studio_media_assets",
  "studio_notification_settings",
  "studio_notification_campaign_filters",
  "studio_email_digest_queue",
  "studio_workflow_rules",
  "studio_workflow_executions",
  "studio_scheduled_jobs",
  "studio_content_calendar_events",
  "studio_brief_requests",
  "studio_format_variants",
  "studio_plugins",
  "studio_org_policies",
  "studio_audit_log",
  "studio_approval_requests",
  "studio_approval_comments",
  "studio_canvas_comments",
  "studio_performance_metrics",
  "studio_publish_connectors",
  "studio_publish_logs",
  "studio_analytics_events",
  "admin_settings",
  "admin_settings_audit",
  "admin_notifications",
  "admin_learning_loop",
  "admin_rollout_phases",
  "admin_library_versions",
  "admin_specimens",
  "admin_test_harness",
  "admin_test_reviews",
  "admin_test_shadow_diffs",
  "admin_disciplines",
  "admin_matrix_rows",
  "admin_library_atoms",
  "admin_golden_set_runs",
  "cms_site_settings",
  "cms_pages",
  "cms_articles",
  "cms_article_categories",
  "support_tickets",
  "support_avoided_tickets",
  "payment_providers",
  "product_categories",
  "product_items",
  "product_variants",
  "product_skus",
  "product_custom_fields",
  "product_custom_values",
  "order_headers",
  "order_items",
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
    if (this.isBlockedProductTable(table))
      return { data: null, error: PRODUCT_TABLE_MESSAGE };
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
    if (this.isBlockedProductTable(table))
      return { data: [], error: null, count: 0 };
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
    if (this.isBlockedProductTable(table))
      return { data: null, error: PRODUCT_TABLE_MESSAGE };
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
    if (this.isBlockedProductTable(table))
      return { data: [], error: PRODUCT_TABLE_MESSAGE, count: 0 };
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
    if (this.isBlockedProductTable(table))
      return { data: null, error: PRODUCT_TABLE_MESSAGE };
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
    if (this.isBlockedProductTable(table))
      return { data: null, error: PRODUCT_TABLE_MESSAGE };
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
    if (this.isBlockedProductTable(table))
      return { data: null, error: PRODUCT_TABLE_MESSAGE };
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