import { easelClient } from "./client";
import { analytics } from "@/lib/analytics";
import { audit } from "@/lib/auditLog";
import type {
  GenerationJob,
  GenerationJobStatus,
  GenerationMetadata,
  ApiResult,
} from "./types";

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
  Object.assign(job, updates, { completedAt: updates.status === "completed" || updates.status === "failed" ? new Date().toISOString() : undefined });
  _jobs.set(id, job);
  return job;
}

// === Generation Service ===

export const GenerationService = {
  // === Job Management ===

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
      status: "queued",
      progress: 0,
      createdAt: new Date().toISOString(),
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
    };
    return labels[status];
  },

  canRetry(job: GenerationJob): boolean {
    return job.status === "failed";
  },
};