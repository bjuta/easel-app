import { easelClient } from "./client";
import { analytics } from "@/lib/analytics";
import { audit } from "@/lib/auditLog";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type {
  GenerationJob,
  GenerationJobType,
  GenerationJobStatus,
  GenerationMetadata,
  ApiResult,
  ApiListResult,
  CreateGenerationJobInput,
  ListGenerationJobsInput,
} from "./types";

// === Job Registry (in-memory for now, persists in supabase later) ===
const _jobs: Map<string, GenerationJob> = new Map();
let _jobCounter = 0;

function createJobId(): string {
  _jobCounter += 1;
  return `gen_${Date.now()}_${_jobCounter}`;
}

function normalizeGenerationJob(raw: unknown): GenerationJob | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const status = row.status;
  const type = row.type;
  if (typeof row.id !== "string" || typeof status !== "string") return null;
  const allowedStatuses: GenerationJobStatus[] = ["queued", "running", "completed", "failed", "cancelled"];
  const allowedTypes: GenerationJobType[] = ["campaign", "artwork", "specimen", "template", "export", "source_sync", "unknown"];
  return {
    id: row.id,
    type: allowedTypes.includes(type as GenerationJobType) ? (type as GenerationJobType) : "unknown",
    status: allowedStatuses.includes(status as GenerationJobStatus) ? (status as GenerationJobStatus) : "failed",
    progress: typeof row.progress === "number" ? row.progress : 0,
    message: typeof row.message === "string" ? row.message : undefined,
    createdAt: typeof row.createdAt === "string" ? row.createdAt : new Date().toISOString(),
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : (typeof row.createdAt === "string" ? row.createdAt : new Date().toISOString()),
    completedAt: typeof row.completedAt === "string" ? row.completedAt : undefined,
    result: row.result,
    error: typeof row.error === "string" || row.error === null ? (row.error as string | null) : null,
    metadata: row.metadata && typeof row.metadata === "object" ? (row.metadata as Record<string, unknown>) : undefined,
  };
}

function trackJob(job: GenerationJob): void {
  _jobs.set(job.id, job);
}

function updateJob(
  id: string,
  updates: Partial<GenerationJob>
): GenerationJob | null {
  const job = _jobs.get(id);
  if (!job) return null;
  Object.assign(job, updates, {
    completedAt:
      updates.status === "completed" ||
      updates.status === "failed" ||
      updates.status === "cancelled"
        ? new Date().toISOString()
        : updates.completedAt,
  });
  _jobs.set(id, job);
  return job;
}

// === Generation Service ===

export const GenerationService = {
  // === Job Management ===
  async createGenerationJob(
    input: CreateGenerationJobInput
  ): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      try {
        const response = await apiFetch<{ data: unknown; error: string | null }>(
          "/v1/generation-jobs",
          { method: "POST", body: input }
        );
        const normalized = normalizeGenerationJob(response.data);
        if (!normalized) {
          return { data: null, error: response.error || "Could not create generation job." };
        }
        return { data: normalized, error: response.error };
      } catch {
        return { data: null, error: "Could not create generation job." };
      }
    }

    const job: GenerationJob = {
      id: createJobId(),
      type: input.type,
      status: "queued",
      progress: 0,
      message: "Queued",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      metadata: input.metadata,
    };
    trackJob(job);
    return { data: job, error: null };
  },

  async getGenerationJob(jobId: string): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      try {
        const response = await apiFetch<{ data: unknown; error: string | null }>(
          `/v1/generation-jobs/${jobId}`
        );
        const normalized = normalizeGenerationJob(response.data);
        if (!normalized) {
          return { data: null, error: response.error || "Could not load generation job." };
        }
        return { data: normalized, error: response.error };
      } catch {
        return { data: null, error: "Could not load generation job." };
      }
    }

    return { data: _jobs.get(jobId) ?? null, error: null };
  },

  async listGenerationJobs(
    input: ListGenerationJobsInput = {}
  ): Promise<ApiListResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      try {
        const params = new URLSearchParams();
        if (input.organizationId !== undefined) params.set("organizationId", String(input.organizationId));
        if (input.type) params.set("type", input.type);
        if (input.status) params.set("status", input.status);
        if (input.limit !== undefined) params.set("limit", String(input.limit));
        if (input.offset !== undefined) params.set("offset", String(input.offset));
        const query = params.toString();
        const response = await apiFetch<{ data: unknown[]; error: string | null; count?: number }>(
          `/v1/generation-jobs${query ? `?${query}` : ""}`
        );
        const jobs = Array.isArray(response.data)
          ? response.data.map(normalizeGenerationJob).filter((job): job is GenerationJob => job !== null)
          : [];
        return { data: jobs, error: response.error, count: response.count };
      } catch {
        return { data: [], error: "Could not load generation jobs.", count: 0 };
      }
    }
    const data = this.getAllJobs();
    return { data, error: null, count: data.length };
  },

  async cancelGenerationJob(jobId: string): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      try {
        const response = await apiFetch<{ data: unknown; error: string | null }>(
          `/v1/generation-jobs/${jobId}/cancel`,
          { method: "POST" }
        );
        const normalized = normalizeGenerationJob(response.data);
        if (!normalized) return { data: null, error: response.error || "Could not cancel generation job." };
        return { data: normalized, error: response.error };
      } catch {
        return { data: null, error: "Could not cancel generation job." };
      }
    }
    const updated = updateJob(jobId, { status: "cancelled", updatedAt: new Date().toISOString(), completedAt: new Date().toISOString() });
    return { data: updated, error: updated ? null : "Could not cancel generation job." };
  },

  async retryGenerationJob(jobId: string): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      try {
        const response = await apiFetch<{ data: unknown; error: string | null }>(
          `/v1/generation-jobs/${jobId}/retry`,
          { method: "POST" }
        );
        const normalized = normalizeGenerationJob(response.data);
        if (!normalized) return { data: null, error: response.error || "Could not retry generation job." };
        return { data: normalized, error: response.error };
      } catch {
        return { data: null, error: "Could not retry generation job." };
      }
    }
    const updated = updateJob(jobId, { status: "queued", progress: 0, error: null, updatedAt: new Date().toISOString(), completedAt: undefined });
    return { data: updated, error: updated ? null : "Could not retry generation job." };
  },

  getJob(jobId: string): GenerationJob | null {
    return _jobs.get(jobId) ?? null;
  },

  getAllJobs(): GenerationJob[] {
    return Array.from(_jobs.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  // === AI Generation ===

  async generateCopy(options: {
    provider?: "openai" | "anthropic";
    prompt: string;
    system?: string;
    temperature?: number;
    maxTokens?: number;
    organizationId?: number | null;
    useBrandVoice?: boolean;
    strategyContext?: string;
    messageArchitectureContext?: string;
  }): Promise<ApiResult<{ text: string; jobId: string }>> {
    const jobId = createJobId();
    const job: GenerationJob = {
      id: jobId,
      type: "unknown",
      status: "queued",
      progress: 0,
      message: "Queued",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    trackJob(job);

    try {
      updateJob(jobId, { status: "running", progress: 0.3 });

      const result = await easelClient.invokeFunction<{ text?: string }>(
        "ai-proxy",
        {
          task: "generate-copy",
          provider: options.provider || "openai",
          prompt: options.prompt,
          system: options.messageArchitectureContext
            ? `${options.strategyContext || ""}${options.strategyContext ? "\n\n" : ""}${options.messageArchitectureContext}${options.system ? "\n\n" + options.system : ""}`
            : options.strategyContext
              ? `${options.strategyContext}\n\n${options.system || ""}`
              : options.system,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 400,
          organization_id: options.organizationId,
          use_brand_voice: options.useBrandVoice ?? true,
        }
      );

      if (result.error) {
        updateJob(jobId, { status: "failed", error: result.error });
        return { data: null, error: result.error };
      }

      const text = result.data?.text || "";
      updateJob(jobId, {
        status: "completed",
        progress: 1,
        updatedAt: new Date().toISOString(),
      });

      // Analytics + audit
      if (options.organizationId) {
        analytics.ai.copyGenerated(
          options.organizationId,
          undefined,
          {
            provider: options.provider || "openai",
            brand_voice: options.useBrandVoice ?? true,
            length: text.length,
          }
        );
        let role = "editor";
        try {
          const userId = await easelClient.getCurrentUserId();
          if (userId && options.organizationId) {
            const { data: m } = await easelClient.list<{ role: string }>(
              "studio_organization_members",
              {
                eq: {
                  user_id: userId,
                  organization_id: options.organizationId,
                },
                limit: 1,
              }
            );
            if (m[0]) role = m[0].role;
          }
        } catch { /* ignore */ }
        audit.ai.generate(
          options.organizationId,
          role,
          "asset",
          options.prompt.slice(0, 40),
          options.provider || "openai"
        );
      }

      return { data: { text, jobId }, error: null };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed";
      updateJob(jobId, { status: "failed", error: msg });
      return { data: null, error: msg };
    }
  },

  async analyzeCopy(options: {
    copy: string;
    organizationId?: number;
  }): Promise<ApiResult<{ score: number; feedback: string }>> {
    return easelClient.invokeFunction("ai-proxy", {
      task: "analyze-copy",
      copy: options.copy,
      organization_id: options.organizationId,
    });
  },

  // === Generation Metadata ===

  buildMetadata(
    overrides: Partial<GenerationMetadata> = {}
  ): GenerationMetadata {
    return {
      promptVersion: "1.0",
      modelUsed: overrides.modelUsed || "openai",
      inputBrief: overrides.inputBrief || "",
      brandRulesUsed: overrides.brandRulesUsed || "default",
      designSchoolUsed: overrides.designSchoolUsed || "swiss_international",
      templateFamilyUsed: overrides.templateFamilyUsed || "feed",
      sourceAssetsUsed: overrides.sourceAssetsUsed || [],
      outputVersion: overrides.outputVersion || 1,
      reviewStatus: overrides.reviewStatus || "generated",
      approvalRejectionReason: overrides.approvalRejectionReason || null,
      generationCost: overrides.generationCost || 0,
      generationTime: overrides.generationTime || 0,
    };
  },

  // === Generation Status Helpers ===

  getStatusLabel(status: GenerationJobStatus): string {
    const labels: Record<GenerationJobStatus, string> = {
      queued: "Queued",
      running: "Generating...",
      completed: "Completed",
      failed: "Failed",
      cancelled: "Cancelled",
    };
    return labels[status];
  },

  canRetry(job: GenerationJob): boolean {
    return job.status === "failed" || job.status === "cancelled";
  },
};
