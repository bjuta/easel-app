import { easelClient } from "./client";
import { analytics } from "@/lib/analytics";
import { audit } from "@/lib/auditLog";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type {
  GenerationJob,
  GenerationJobStatus,
  GenerationMetadata,
  ApiResult,
  ApiListResult,
  GenerationJobType,
} from "./types";

export type CreateGenerationJobInput = {
  organizationId: string | number;
  type: GenerationJobType;
  payload: Record<string, unknown>;
  metadata?: Record<string, unknown>;
};

export type ListGenerationJobsInput = {
  organizationId?: string | number;
  type?: GenerationJobType;
  status?: GenerationJobStatus;
  limit?: number;
  offset?: number;
};

// === Job Registry (in-memory for now, persists in supabase later) ===
const _jobs: Map<string, GenerationJob> = new Map();
let _jobCounter = 0;

function createJobId(): string {
  _jobCounter += 1;
  return `gen_${Date.now()}_${_jobCounter}`;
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

  const nextJob: GenerationJob = {
    ...job,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  if (nextJob.status === "completed" || nextJob.status === "failed") {
    nextJob.completedAt = updates.completedAt ?? nextJob.completedAt ?? new Date().toISOString();
  }

  _jobs.set(id, nextJob);
  return nextJob;
}

function normalizeGenerationJobType(value: unknown): GenerationJobType {
  const allowedTypes: GenerationJobType[] = [
    "campaign",
    "artwork",
    "specimen",
    "template",
    "export",
    "source_sync",
    "unknown",
  ];

  if (typeof value === "string" && allowedTypes.includes(value as GenerationJobType)) {
    return value as GenerationJobType;
  }

  return "unknown";
}

function normalizeGenerationJobStatus(value: unknown): GenerationJobStatus {
  const allowedStatuses: GenerationJobStatus[] = [
    "queued",
    "running",
    "completed",
    "failed",
    "cancelled",
  ];

  if (typeof value === "string" && allowedStatuses.includes(value as GenerationJobStatus)) {
    return value as GenerationJobStatus;
  }

  return "queued";
}

function normalizeGenerationJob(raw: unknown): GenerationJob {
  const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const now = new Date().toISOString();

  return {
    id: typeof row.id === "string" ? row.id : String(row.id || createJobId()),
    type: normalizeGenerationJobType(row.type),
    status: normalizeGenerationJobStatus(row.status),
    progress: typeof row.progress === "number" ? row.progress : 0,
    message: typeof row.message === "string" ? row.message : undefined,
    createdAt: typeof row.createdAt === "string" ? row.createdAt : now,
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : now,
    completedAt: typeof row.completedAt === "string" ? row.completedAt : undefined,
    result: row.result,
    error:
      typeof row.error === "string" ? row.error : row.error === null ? null : null,
    metadata:
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : undefined,
  };
}

async function createGenerationJobHttp(
  input: CreateGenerationJobInput
): Promise<ApiResult<GenerationJob>> {
  try {
    const response = await apiFetch<ApiResult<unknown>>("/v1/generation-jobs", {
      method: "POST",
      body: input,
    });

    return {
      data: response.data ? normalizeGenerationJob(response.data) : null,
      error: response.error,
    };
  } catch {
    return { data: null, error: "Could not create generation job." };
  }
}

async function getGenerationJobHttp(jobId: string): Promise<ApiResult<GenerationJob>> {
  try {
    const response = await apiFetch<ApiResult<unknown>>(`/v1/generation-jobs/${jobId}`);
    return {
      data: response.data ? normalizeGenerationJob(response.data) : null,
      error: response.error,
    };
  } catch {
    return { data: null, error: "Could not load generation job." };
  }
}

async function listGenerationJobsHttp(
  input: ListGenerationJobsInput = {}
): Promise<ApiListResult<GenerationJob>> {
  try {
    const query = new URLSearchParams();
    if (input.organizationId !== undefined) query.set("organizationId", String(input.organizationId));
    if (input.type) query.set("type", input.type);
    if (input.status) query.set("status", input.status);
    if (input.limit !== undefined) query.set("limit", String(input.limit));
    if (input.offset !== undefined) query.set("offset", String(input.offset));

    const path = query.toString() ? `/v1/generation-jobs?${query.toString()}` : "/v1/generation-jobs";
    const response = await apiFetch<ApiListResult<unknown>>(path);

    return {
      data: Array.isArray(response.data)
        ? response.data.map((row) => normalizeGenerationJob(row))
        : [],
      error: response.error,
      count: response.count,
    };
  } catch {
    return { data: [], error: "Could not load generation jobs.", count: 0 };
  }
}

async function cancelGenerationJobHttp(jobId: string): Promise<ApiResult<GenerationJob>> {
  try {
    const response = await apiFetch<ApiResult<unknown>>(
      `/v1/generation-jobs/${jobId}/cancel`,
      { method: "POST" }
    );

    return {
      data: response.data ? normalizeGenerationJob(response.data) : null,
      error: response.error,
    };
  } catch {
    return { data: null, error: "Could not cancel generation job." };
  }
}

async function retryGenerationJobHttp(jobId: string): Promise<ApiResult<GenerationJob>> {
  try {
    const response = await apiFetch<ApiResult<unknown>>(`/v1/generation-jobs/${jobId}/retry`, {
      method: "POST",
    });

    return {
      data: response.data ? normalizeGenerationJob(response.data) : null,
      error: response.error,
    };
  } catch {
    return { data: null, error: "Could not retry generation job." };
  }
}

// === Generation Service ===

export const GenerationService = {
  // === Job Management ===
  async createGenerationJob(
    input: CreateGenerationJobInput
  ): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      return createGenerationJobHttp(input);
    }

    const now = new Date().toISOString();
    const job: GenerationJob = {
      id: createJobId(),
      type: input.type,
      status: "queued",
      progress: 0,
      message: "Queued",
      createdAt: now,
      updatedAt: now,
      metadata: input.metadata,
    };
    trackJob(job);
    return { data: job, error: null };
  },

  async getGenerationJob(jobId: string): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      return getGenerationJobHttp(jobId);
    }

    return { data: _jobs.get(jobId) ?? null, error: null };
  },

  async listGenerationJobs(
    input: ListGenerationJobsInput = {}
  ): Promise<ApiListResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      return listGenerationJobsHttp(input);
    }

    const jobs = Array.from(_jobs.values())
      .filter((job) => !input.type || job.type === input.type)
      .filter((job) => !input.status || job.status === input.status)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const start = input.offset ?? 0;
    const end = input.limit !== undefined ? start + input.limit : undefined;

    return { data: jobs.slice(start, end), error: null, count: jobs.length };
  },

  async cancelGenerationJob(jobId: string): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      return cancelGenerationJobHttp(jobId);
    }

    const job = updateJob(jobId, {
      status: "cancelled",
      message: "Cancelled",
      completedAt: new Date().toISOString(),
    });

    return { data: job, error: job ? null : "Could not cancel generation job." };
  },

  async retryGenerationJob(jobId: string): Promise<ApiResult<GenerationJob>> {
    if (easelApiConfig.isGenerationJobsHttp) {
      return retryGenerationJobHttp(jobId);
    }

    const job = updateJob(jobId, {
      status: "queued",
      progress: 0,
      error: null,
      message: "Queued",
      completedAt: undefined,
    });

    return { data: job, error: job ? null : "Could not retry generation job." };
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
    const now = new Date().toISOString();
    const job: GenerationJob = {
      id: jobId,
      type: "unknown",
      status: "queued",
      progress: 0,
      createdAt: now,
      updatedAt: now,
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
        resultIds: [jobId],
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
        } catch {
          /* ignore */
        }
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
