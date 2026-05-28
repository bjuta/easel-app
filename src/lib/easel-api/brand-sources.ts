import { apiFetch } from "./http";
import type { ApiResult, ApiListResult, GenerationJob, GenerationJobType, GenerationJobStatus } from "./types";

export interface EaselConnector {
  [key: string]: unknown;
  id: string | number;
  organization_id: string | number;
  connector_type: string;
  display_name: string;
  config: Record<string, unknown>;
  status: string;
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EaselSourcePack {
  id: string | number;
  organization_id: string | number | null;
  user_id: string | null;
  name: string;
  description: string;
  content_type: string;
  primary_intent: string;
  output_format: string;
  entities: unknown[];
  assets: unknown[];
  claims: unknown[];
  confidence: number;
  open_count: number;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EaselSourceAsset {
  id: string | number;
  source_pack_id: string | number;
  asset_type: string;
  url: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface EaselDNAEvidence {
  axis: string;
  value: string;
  confidence: number;
  source: string;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

function normalizeGenerationJob(raw: unknown, fallbackType: GenerationJobType): GenerationJob {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const allowedStatuses: GenerationJobStatus[] = ["queued", "running", "completed", "failed", "cancelled"];
  const status = typeof row.status === "string" && allowedStatuses.includes(row.status as GenerationJobStatus)
    ? (row.status as GenerationJobStatus)
    : "queued";

  return {
    id: typeof row.id === "string" ? row.id : String(row.id || `job_${Date.now()}`),
    type: typeof row.type === "string" ? (row.type as GenerationJobType) : fallbackType,
    status,
    progress: typeof row.progress === "number" ? row.progress : 0,
    message: typeof row.message === "string" ? row.message : undefined,
    createdAt: typeof row.createdAt === "string" ? row.createdAt : now,
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : now,
    completedAt: typeof row.completedAt === "string" ? row.completedAt : undefined,
    result: row.result,
    error: typeof row.error === "string" ? row.error : null,
    metadata: row.metadata && typeof row.metadata === "object" ? (row.metadata as Record<string, unknown>) : undefined,
  };
}

export const BrandSourceService = {
  // === Connectors ===

  async getConnectors(
    orgId: number | string
  ): Promise<ApiListResult<EaselConnector>> {
    try {
      return await apiFetch<ApiListResult<EaselConnector>>(
        `/v1/brand-sources/connectors?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createBrandSource(data: Partial<EaselConnector> & {
    organization_id: number | string;
    connector_type: string;
    display_name: string;
  }): Promise<ApiResult<EaselConnector>> {
    try {
      return await apiFetch<ApiResult<EaselConnector>>(
        "/v1/brand-sources/connectors",
        { method: "POST", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateConnector(
    id: string | number,
    data: Partial<EaselConnector>
  ): Promise<ApiResult<EaselConnector>> {
    try {
      return await apiFetch<ApiResult<EaselConnector>>(
        `/v1/brand-sources/connectors/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteConnector(id: string | number): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/brand-sources/connectors/${encodeURIComponent(String(id))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async checkConnectorHealth(
    connectorId: string | number
  ): Promise<ApiResult<{ healthy: boolean; message: string } | GenerationJob>> {
    try {
      return await apiFetch<ApiResult<{ healthy: boolean; message: string } | GenerationJob>>(
        `/v1/jobs/source-sync`,
        { method: "POST", body: { action: "check_connector_health", connectorId } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Source Packs ===

  async getSourcePacks(
    orgId: number | string | null
  ): Promise<ApiListResult<EaselSourcePack>> {
    try {
      const qs = orgId ? `?organizationId=${encodeURIComponent(String(orgId))}` : "";
      return await apiFetch<ApiListResult<EaselSourcePack>>(
        `/v1/brand-sources/source-packs${qs}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getSourcePack(
    packId: string | number
  ): Promise<ApiResult<EaselSourcePack>> {
    try {
      return await apiFetch<ApiResult<EaselSourcePack>>(
        `/v1/brand-sources/source-packs/${encodeURIComponent(String(packId))}`
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createSourcePack(data: {
    organization_id?: number | string | null;
    name: string;
    description?: string;
    content_type: string;
    primary_intent: string;
    output_format: string;
    entities?: unknown[];
    assets?: unknown[];
    claims?: unknown[];
  }): Promise<ApiResult<EaselSourcePack>> {
    try {
      return await apiFetch<ApiResult<EaselSourcePack>>(
        "/v1/brand-sources/source-packs",
        { method: "POST", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateSourcePack(
    packId: string | number,
    data: Partial<EaselSourcePack>
  ): Promise<ApiResult<EaselSourcePack>> {
    try {
      return await apiFetch<ApiResult<EaselSourcePack>>(
        `/v1/brand-sources/source-packs/${encodeURIComponent(String(packId))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteSourcePack(packId: string | number): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/brand-sources/source-packs/${encodeURIComponent(String(packId))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async duplicateSourcePack(
    packId: string | number,
    orgId: number | string | null
  ): Promise<ApiResult<EaselSourcePack>> {
    try {
      return await apiFetch<ApiResult<EaselSourcePack>>(
        `/v1/brand-sources/source-packs/${encodeURIComponent(String(packId))}/duplicate`,
        { method: "POST", body: { organizationId: orgId } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Source Assets ===

  async getSourceAssets(
    packId: string | number
  ): Promise<ApiListResult<EaselSourceAsset>> {
    try {
      return await apiFetch<ApiListResult<EaselSourceAsset>>(
        `/v1/brand-sources/source-packs/${encodeURIComponent(String(packId))}/assets`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },



  async getSourceEntities(orgId: number | string): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(`/v1/source-entities?organizationId=${encodeURIComponent(String(orgId))}`);
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getSourceClaims(orgId: number | string): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(`/v1/source-claims?organizationId=${encodeURIComponent(String(orgId))}`);
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getOrganizationSourceAssets(orgId: number | string): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(`/v1/source-assets?organizationId=${encodeURIComponent(String(orgId))}`);
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === DNA Suggestions ===

  async getDNASuggestions(
    orgId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/brand-sources/dna-suggestions?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async generateDNASuggestions(
    orgId: number | string
  ): Promise<ApiResult<{ count: number } | GenerationJob>> {
    try {
      const response = await apiFetch<ApiResult<unknown>>(
        "/v1/jobs/dna-suggestions",
        { method: "POST", body: { organizationId: orgId, task: "generate_dna_suggestions" } }
      );
      return { data: normalizeGenerationJob(response.data, "template"), error: response.error || null };
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Sync Runs ===

  async getSyncRuns(
    connectorId: string | number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/brand-sources/connectors/${encodeURIComponent(String(connectorId))}/sync-runs`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async triggerSync(
    connectorId: string | number
  ): Promise<ApiResult<{ sync_run_id: string | number } | GenerationJob>> {
    try {
      return await apiFetch<ApiResult<{ sync_run_id: string | number } | GenerationJob>>(
        "/v1/jobs/source-sync",
        { method: "POST", body: { action: "trigger_sync", connectorId } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Content Readiness ===

  async getReadinessDimensions(
    orgId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/brand-sources/readiness-dimensions?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async scrapeWebsite(
    url: string,
    orgId: number | string
  ): Promise<ApiResult<{ content: string; title: string } | GenerationJob>> {
    try {
      return await apiFetch<ApiResult<{ content: string; title: string } | GenerationJob>>(
        "/v1/jobs/source-sync",
        { method: "POST", body: { action: "scrape_website", organizationId: orgId, url } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async scrapeWordPress(
    url: string,
    orgId: number | string
  ): Promise<ApiResult<{ posts: unknown[]; pages: unknown[] } | GenerationJob>> {
    try {
      return await apiFetch<ApiResult<{ posts: unknown[]; pages: unknown[] } | GenerationJob>>(
        "/v1/jobs/source-sync",
        { method: "POST", body: { action: "scrape_wordpress", organizationId: orgId, url } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};