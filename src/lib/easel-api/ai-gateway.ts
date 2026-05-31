import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

export type AiJobStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export type AiJobType =
  | "campaign_plan"
  | "source_pack_enrichment"
  | "specimen_extraction"
  | "brand_dna_suggestion"
  | "image_generation"
  | "brand_design_system_generation"
  | "template_family_generation";

export interface AiJob {
  id: string;
  organizationId: string;
  createdByUserId: string;
  jobType: AiJobType;
  status: AiJobStatus;
  providerKey: string | null;
  modelKey: string | null;
  inputJson: Record<string, unknown>;
  outputJson: Record<string, unknown> | null;
  errorJson: Record<string, unknown> | null;
  sourcePackId: string | null;
  specimenId: string | null;
  assetId: string | null;
  brandId: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface AiArtifact {
  id: string;
  organizationId: string;
  aiJobId: string;
  artifactType: string;
  payloadJson: Record<string, unknown>;
  reviewStatus: "needs_review" | "approved" | "rejected";
  provenanceJson: Record<string, unknown>;
  createdAt: string;
}

export type CreateAiJobInput = {
  organizationId: string;
  jobType: AiJobType;
  input: Record<string, unknown>;
  preferredProvider?: string;
  preferredModel?: string;
};

export type CampaignPlanInput = {
  organizationId: string;
  brandDna: Record<string, unknown>;
  sourcePack?: Record<string, unknown>;
  userRequest: string;
  preferredProvider?: string;
  preferredModel?: string;
};

export type SourcePackEnrichmentInput = {
  organizationId: string;
  sourcePackId: string;
  sourcePackContent: Record<string, unknown>;
  preferredProvider?: string;
  preferredModel?: string;
};

export type SpecimenExtractionInput = {
  organizationId: string;
  specimenId: string;
  specimenData: Record<string, unknown>;
  preferredProvider?: string;
  preferredModel?: string;
};

export type BrandDnaSuggestionInput = {
  organizationId: string;
  brandId: string;
  currentDna: Record<string, unknown>;
  sourcePackId?: string;
  preferredProvider?: string;
  preferredModel?: string;
};

// === AI Gateway Service ===

export const AiGatewayService = {
  async createJob(input: CreateAiJobInput): Promise<ApiResult<{ jobId: string; status: AiJobStatus }>> {
    try {
      const response = await apiFetch<{ data: { jobId: string; status: AiJobStatus }; error: string | null }>("/v1/ai/jobs", {
        method: "POST",
        body: input,
      });
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Failed to create AI job" };
    }
  },

  async getJob(jobId: string): Promise<ApiResult<AiJob>> {
    try {
      const response = await apiFetch<{ data: AiJob; error: string | null }>(`/v1/ai/jobs/${jobId}`);
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Failed to get AI job" };
    }
  },

  async listJobs(organizationId: string, limit?: number): Promise<ApiListResult<AiJob>> {
    try {
      const query = new URLSearchParams();
      query.set("organizationId", organizationId);
      if (limit) query.set("limit", String(limit));
      const response = await apiFetch<{ data: AiJob[]; error: string | null; count: number }>(`/v1/ai/jobs?${query.toString()}`);
      return {
        data: response.data ?? [],
        error: response.error,
        count: response.count,
      };
    } catch (err) {
      return { data: [], error: err instanceof Error ? err.message : "Failed to list AI jobs", count: 0 };
    }
  },

  async getJobArtifacts(jobId: string): Promise<ApiListResult<AiArtifact>> {
    try {
      const response = await apiFetch<{ data: AiArtifact[]; error: string | null; count: number }>(`/v1/ai/jobs/${jobId}/artifacts`);
      return {
        data: response.data ?? [],
        error: response.error,
        count: response.count,
      };
    } catch (err) {
      return { data: [], error: err instanceof Error ? err.message : "Failed to get artifacts", count: 0 };
    }
  },

  async updateArtifactReview(artifactId: string, reviewStatus: "needs_review" | "approved" | "rejected"): Promise<ApiResult<AiArtifact>> {
    try {
      const response = await apiFetch<{ data: AiArtifact; error: string | null }>(`/v1/ai/artifacts/${artifactId}/review`, {
        method: "PATCH",
        body: { reviewStatus },
      });
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Failed to update review status" };
    }
  },

  async planCampaign(input: CampaignPlanInput): Promise<ApiResult<Record<string, unknown>>> {
    try {
      const response = await apiFetch<{ data: Record<string, unknown>; error: string | null }>("/v1/ai/campaigns/plan", {
        method: "POST",
        body: input,
      });
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Campaign plan failed" };
    }
  },

  async enrichSourcePack(input: SourcePackEnrichmentInput): Promise<ApiResult<Record<string, unknown>>> {
    try {
      const response = await apiFetch<{ data: Record<string, unknown>; error: string | null }>("/v1/ai/source-packs/enrich", {
        method: "POST",
        body: input,
      });
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Source pack enrichment failed" };
    }
  },

  async extractSpecimen(input: SpecimenExtractionInput): Promise<ApiResult<Record<string, unknown>>> {
    try {
      const response = await apiFetch<{ data: Record<string, unknown>; error: string | null }>("/v1/ai/specimens/extract", {
        method: "POST",
        body: input,
      });
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Specimen extraction failed" };
    }
  },

  async suggestBrandDna(input: BrandDnaSuggestionInput): Promise<ApiResult<Record<string, unknown>>> {
    try {
      const response = await apiFetch<{ data: Record<string, unknown>; error: string | null }>("/v1/ai/brand-dna/suggest", {
        method: "POST",
        body: input,
      });
      return {
        data: response.data ?? null,
        error: response.error,
      };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Brand DNA suggestion failed" };
    }
  },
};