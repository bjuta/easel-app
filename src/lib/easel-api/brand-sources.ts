import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import { easelClient } from "./client";
import type { ApiResult, ApiListResult, GenerationJob, GenerationJobType, GenerationJobStatus } from "./types";

export interface EaselConnector {
  id: number;
  organization_id: number;
  connector_type: string;
  display_name: string;
  config: Record<string, unknown>;
  status: string;
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EaselSourcePack {
  id: number;
  organization_id: number | null;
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
  id: number;
  source_pack_id: number;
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

// === HTTP helpers ===

async function getConnectorsHttp(
  orgId: number
): Promise<ApiListResult<EaselConnector>> {
  try {
    return apiFetch<ApiListResult<EaselConnector>>(
      `/v1/brand-sources/connectors?organizationId=${orgId}`
    );
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : "Failed to fetch connectors",
    };
  }
}

async function createBrandSourceHttp(
  data: Record<string, unknown>
): Promise<ApiResult<EaselConnector>> {
  try {
    return apiFetch<ApiResult<EaselConnector>>(
      "/v1/brand-sources/connectors",
      { method: "POST", body: data }
    );
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to create connector",
    };
  }
}

async function updateConnectorHttp(
  id: number,
  data: Record<string, unknown>
): Promise<ApiResult<EaselConnector>> {
  try {
    return apiFetch<ApiResult<EaselConnector>>(
      `/v1/brand-sources/connectors/${id}`,
      { method: "PATCH", body: data }
    );
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to update connector",
    };
  }
}

async function deleteConnectorHttp(
  id: number
): Promise<ApiResult<null>> {
  try {
    return apiFetch<ApiResult<null>>(
      `/v1/brand-sources/connectors/${id}`,
      { method: "DELETE" }
    );
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to delete connector",
    };
  }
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

async function createSourceSyncJobHttp(payload: Record<string, unknown>): Promise<ApiResult<GenerationJob>> {
  try {
    const response = await apiFetch<ApiResult<unknown>>("/v1/jobs/source-sync", {
      method: "POST",
      body: payload,
    });
    return { data: normalizeGenerationJob(response.data, "source_sync"), error: response.error || null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Failed to create source sync job" };
  }
}

async function createDnaSuggestionsJobHttp(payload: Record<string, unknown>): Promise<ApiResult<GenerationJob>> {
  try {
    const response = await apiFetch<ApiResult<unknown>>("/v1/jobs/dna-suggestions", {
      method: "POST",
      body: payload,
    });
    return { data: normalizeGenerationJob(response.data, "template"), error: response.error || null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Failed to create DNA suggestions job" };
  }
}
// === Supabase helpers ===

async function getConnectorsSupabase(
  orgId: number
): Promise<ApiListResult<EaselConnector>> {
  return easelClient.list<EaselConnector>("studio_connectors", {
    eq: { organization_id: orgId, status: "active" },
    orderColumn: "display_name",
    orderAscending: true,
  });
}

async function createBrandSourceSupabase(data: {
  organization_id: number;
  connector_type: string;
  display_name: string;
  config?: Record<string, unknown>;
}): Promise<ApiResult<EaselConnector>> {
  return easelClient.create<EaselConnector>("studio_connectors", {
    ...data,
    config: data.config || {},
    status: "active",
  });
}

async function updateConnectorSupabase(
  id: number,
  data: Partial<EaselConnector>
): Promise<ApiResult<EaselConnector>> {
  return easelClient.update<EaselConnector>(
    "studio_connectors",
    id,
    data as Record<string, unknown>
  );
}

async function deleteConnectorSupabase(id: number): Promise<ApiResult<null>> {
  return easelClient.delete("studio_connectors", id);
}

export const BrandSourceService = {
  // === Connectors ===

  async getConnectors(
    orgId: number
  ): Promise<ApiListResult<EaselConnector>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      return getConnectorsHttp(orgId);
    }
    return getConnectorsSupabase(orgId);
  },

  async createBrandSource(data: {
    organization_id: number;
    connector_type: string;
    display_name: string;
    config?: Record<string, unknown>;
  }): Promise<ApiResult<EaselConnector>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      return createBrandSourceHttp(data as Record<string, unknown>);
    }
    return createBrandSourceSupabase(data);
  },

  async updateConnector(
    id: number,
    data: Partial<EaselConnector>
  ): Promise<ApiResult<EaselConnector>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      return updateConnectorHttp(id, data as Record<string, unknown>);
    }
    return updateConnectorSupabase(id, data);
  },

  async deleteConnector(id: number): Promise<ApiResult<null>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      return deleteConnectorHttp(id);
    }
    return deleteConnectorSupabase(id);
  },

  async checkConnectorHealth(
    connectorId: number
  ): Promise<ApiResult<{ healthy: boolean; message: string } | GenerationJob>> {
    if (easelApiConfig.isSourceSyncJobsHttp) {
      return createSourceSyncJobHttp({ action: "check_connector_health", connectorId });
    }

    return easelClient.invokeFunction("check-connector-health", {
      connector_id: connectorId,
    });
  },

  // === Source Packs ===

  async getSourcePacks(
    orgId: number | null
  ): Promise<ApiListResult<EaselSourcePack>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      const qs = orgId ? `?organizationId=${orgId}` : "";
      try {
        return apiFetch<ApiListResult<EaselSourcePack>>(
          `/v1/brand-sources/source-packs${qs}`
        );
      } catch (err) {
        return {
          data: [],
          error:
            err instanceof Error
              ? err.message
              : "Failed to fetch source packs",
        };
      }
    }

    const eq: Record<string, string | number | boolean | null> = {};
    if (orgId) eq.organization_id = orgId;

    return easelClient.list<EaselSourcePack>("studio_source_packs", {
      eq,
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async getSourcePack(
    packId: number
  ): Promise<ApiResult<EaselSourcePack>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiResult<EaselSourcePack>>(
          `/v1/brand-sources/source-packs/${packId}`
        );
      } catch (err) {
        return {
          data: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to fetch source pack",
        };
      }
    }

    return easelClient.get<EaselSourcePack>("studio_source_packs", packId);
  },

  async createSourcePack(data: {
    organization_id?: number | null;
    name: string;
    description?: string;
    content_type: string;
    primary_intent: string;
    output_format: string;
    entities?: unknown[];
    assets?: unknown[];
    claims?: unknown[];
  }): Promise<ApiResult<EaselSourcePack>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiResult<EaselSourcePack>>(
          "/v1/brand-sources/source-packs",
          { method: "POST", body: data }
        );
      } catch (err) {
        return {
          data: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to create source pack",
        };
      }
    }

    const userId = await easelClient.getCurrentUserId();
    return easelClient.create<EaselSourcePack>("studio_source_packs", {
      ...data,
      user_id: userId,
      entities: data.entities || [],
      assets: data.assets || [],
      claims: data.claims || [],
      confidence: 0,
      open_count: 0,
    });
  },

  async updateSourcePack(
    packId: number,
    data: Partial<EaselSourcePack>
  ): Promise<ApiResult<EaselSourcePack>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiResult<EaselSourcePack>>(
          `/v1/brand-sources/source-packs/${packId}`,
          { method: "PATCH", body: data }
        );
      } catch (err) {
        return {
          data: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to update source pack",
        };
      }
    }

    return easelClient.update<EaselSourcePack>(
      "studio_source_packs",
      packId,
      data as Record<string, unknown>
    );
  },

  async deleteSourcePack(packId: number): Promise<ApiResult<null>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiResult<null>>(
          `/v1/brand-sources/source-packs/${packId}`,
          { method: "DELETE" }
        );
      } catch (err) {
        return {
          data: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to delete source pack",
        };
      }
    }

    return easelClient.delete("studio_source_packs", packId);
  },

  async duplicateSourcePack(
    packId: number,
    orgId: number | null
  ): Promise<ApiResult<EaselSourcePack>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiResult<EaselSourcePack>>(
          `/v1/brand-sources/source-packs/${packId}/duplicate`,
          { method: "POST", body: { organizationId: orgId } }
        );
      } catch (err) {
        return {
          data: null,
          error:
            err instanceof Error
              ? err.message
              : "Failed to duplicate source pack",
        };
      }
    }

    const { data: original } = await this.getSourcePack(packId);
    if (!original) return { data: null, error: "Source pack not found" };

    const userId = await easelClient.getCurrentUserId();
    return easelClient.create<EaselSourcePack>("studio_source_packs", {
      organization_id: orgId,
      user_id: userId,
      name: `${original.name} (Copy)`,
      description: original.description,
      content_type: original.content_type,
      primary_intent: original.primary_intent,
      output_format: original.output_format,
      entities: original.entities,
      assets: original.assets,
      claims: original.claims,
      confidence: original.confidence,
      open_count: 0,
    });
  },

  // === Source Assets ===

  async getSourceAssets(
    packId: number
  ): Promise<ApiListResult<EaselSourceAsset>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiListResult<EaselSourceAsset>>(
          `/v1/brand-sources/source-packs/${packId}/assets`
        );
      } catch (err) {
        return {
          data: [],
          error:
            err instanceof Error
              ? err.message
              : "Failed to fetch source assets",
        };
      }
    }

    return easelClient.list<EaselSourceAsset>("studio_source_assets", {
      eq: { source_pack_id: packId },
    });
  },

  // === DNA Suggestions ===

  async getDNASuggestions(
    orgId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiListResult<Record<string, unknown>>>(
          `/v1/brand-sources/dna-suggestions?organizationId=${orgId}`
        );
      } catch (err) {
        return {
          data: [],
          error:
            err instanceof Error
              ? err.message
              : "Failed to fetch DNA suggestions",
        };
      }
    }

    return easelClient.list("studio_dna_suggestions", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
      limit: 20,
    });
  },

  async generateDNASuggestions(
    orgId: number
  ): Promise<ApiResult<{ count: number } | GenerationJob>> {
    if (easelApiConfig.isDnaJobsHttp) {
      return createDnaSuggestionsJobHttp({ organizationId: orgId, task: "generate_dna_suggestions" });
    }

    return easelClient.invokeFunction("process-brand-files", {
      organization_id: orgId,
      task: "generate_dna_suggestions",
    });
  },

  // === Sync Runs ===

  async getSyncRuns(
    connectorId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiListResult<Record<string, unknown>>>(
          `/v1/brand-sources/connectors/${connectorId}/sync-runs`
        );
      } catch (err) {
        return {
          data: [],
          error:
            err instanceof Error
              ? err.message
              : "Failed to fetch sync runs",
        };
      }
    }

    return easelClient.list("studio_sync_runs", {
      eq: { connector_id: connectorId },
      orderColumn: "created_at",
      orderAscending: false,
      limit: 20,
    });
  },

  async triggerSync(
    connectorId: number
  ): Promise<ApiResult<{ sync_run_id: number } | GenerationJob>> {
    if (easelApiConfig.isSourceSyncJobsHttp) {
      return createSourceSyncJobHttp({ action: "trigger_sync", connectorId });
    }

    return easelClient.invokeFunction("check-connector-health", {
      connector_id: connectorId,
      trigger_sync: true,
    });
  },

  // === Content Readiness ===

  async getReadinessDimensions(
    orgId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    if (easelApiConfig.isBrandSourcesHttp) {
      try {
        return apiFetch<ApiListResult<Record<string, unknown>>>(
          `/v1/brand-sources/readiness-dimensions?organizationId=${orgId}`
        );
      } catch (err) {
        return {
          data: [],
          error:
            err instanceof Error
              ? err.message
              : "Failed to fetch readiness dimensions",
        };
      }
    }

    return easelClient.list("studio_readiness_dimensions", {
      eq: { organization_id: orgId },
    });
  },

  async scrapeWebsite(
    url: string,
    orgId: number
  ): Promise<ApiResult<{ content: string; title: string } | GenerationJob>> {
    if (easelApiConfig.isSourceSyncJobsHttp) {
      return createSourceSyncJobHttp({ action: "scrape_website", organizationId: orgId, url });
    }

    return easelClient.invokeFunction("scrape-website", {
      url,
      organization_id: orgId,
    });
  },

  async scrapeWordPress(
    url: string,
    orgId: number
  ): Promise<ApiResult<{ posts: unknown[]; pages: unknown[] } | GenerationJob>> {
    if (easelApiConfig.isSourceSyncJobsHttp) {
      return createSourceSyncJobHttp({ action: "scrape_wordpress", organizationId: orgId, url });
    }

    return easelClient.invokeFunction("scrape-wordpress", {
      url,
      organization_id: orgId,
    });
  },
};