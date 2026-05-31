import { randomUUID } from 'node:crypto';
import { getDbClient } from '../../db/client.js';
import { appEnv } from '../../config/env.js';

export type AiJobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
export type AiJobType = 'campaign_plan' | 'source_pack_enrichment' | 'specimen_extraction' | 'brand_dna_suggestion' | 'image_generation' | 'brand_design_system_generation' | 'template_family_generation';
export type AiArtifactType = 'suggestion' | 'extraction' | 'critique' | 'image' | 'plan';
export type AiReviewStatus = 'needs_review' | 'approved' | 'rejected';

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
  artifactType: AiArtifactType;
  payloadJson: Record<string, unknown>;
  reviewStatus: AiReviewStatus;
  provenanceJson: Record<string, unknown>;
  createdAt: string;
}

export interface AiProviderAudit {
  id: string;
  organizationId: string | null;
  aiJobId: string | null;
  providerKey: string;
  modelKey: string;
  operation: string;
  inputTokenCount: number | null;
  outputTokenCount: number | null;
  latencyMs: number | null;
  success: boolean;
  errorCode: string | null;
  createdAt: string;
}

// In-memory fallback stores
const memoryJobs = new Map<string, AiJob>();
const memoryArtifacts = new Map<string, AiArtifact>();
const memoryAudit = new Map<string, AiProviderAudit>();

function now(): string {
  return new Date().toISOString();
}

function isPostgres(): boolean {
  return appEnv.REPOSITORY_DRIVER === 'postgres';
}

// ── AI Jobs ─────────────────────────────────────────────────────────

export async function createAiJob(input: Omit<AiJob, 'id' | 'createdAt' | 'startedAt' | 'finishedAt' | 'status' | 'outputJson' | 'errorJson'>): Promise<AiJob> {
  const id = randomUUID();
  const createdAt = now();
  const job: AiJob = {
    ...input,
    id,
    status: 'queued',
    outputJson: null,
    errorJson: null,
    createdAt,
    startedAt: null,
    finishedAt: null,
  };

  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) throw new Error('Postgres unavailable');
    await pool.query(
      `insert into ai_jobs (
        id, organization_id, created_by_user_id, job_type, status,
        provider_key, model_key, input_json, source_pack_id, specimen_id,
        asset_id, brand_id, created_at
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        id, input.organizationId, input.createdByUserId, input.jobType, 'queued',
        input.providerKey, input.modelKey, JSON.stringify(input.inputJson),
        input.sourcePackId, input.specimenId, input.assetId, input.brandId, createdAt,
      ]
    );
  } else {
    memoryJobs.set(id, job);
  }

  return job;
}

export async function getAiJob(id: string): Promise<AiJob | null> {
  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) return null;
    const { rows } = await pool.query(
      `select
        id, organization_id as "organizationId", created_by_user_id as "createdByUserId",
        job_type as "jobType", status, provider_key as "providerKey", model_key as "modelKey",
        input_json as "inputJson", output_json as "outputJson", error_json as "errorJson",
        source_pack_id as "sourcePackId", specimen_id as "specimenId", asset_id as "assetId",
        brand_id as "brandId", created_at as "createdAt", started_at as "startedAt",
        finished_at as "finishedAt"
      from ai_jobs where id = $1`,
      [id]
    );
    if (!rows.length) return null;
    const row = rows[0];
    return {
      ...row,
      inputJson: typeof row.inputJson === 'string' ? JSON.parse(row.inputJson) : row.inputJson ?? {},
      outputJson: row.outputJson ? (typeof row.outputJson === 'string' ? JSON.parse(row.outputJson) : row.outputJson) : null,
      errorJson: row.errorJson ? (typeof row.errorJson === 'string' ? JSON.parse(row.errorJson) : row.errorJson) : null,
    };
  }

  return memoryJobs.get(id) ?? null;
}

export async function listAiJobsByOrganization(organizationId: string, limit = 50): Promise<AiJob[]> {
  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) return [];
    const { rows } = await pool.query(
      `select
        id, organization_id as "organizationId", created_by_user_id as "createdByUserId",
        job_type as "jobType", status, provider_key as "providerKey", model_key as "modelKey",
        input_json as "inputJson", output_json as "outputJson", error_json as "errorJson",
        source_pack_id as "sourcePackId", specimen_id as "specimenId", asset_id as "assetId",
        brand_id as "brandId", created_at as "createdAt", started_at as "startedAt",
        finished_at as "finishedAt"
      from ai_jobs where organization_id = $1 order by created_at desc limit $2`,
      [organizationId, limit]
    );
    return rows.map((row) => ({
      ...row,
      inputJson: typeof row.inputJson === 'string' ? JSON.parse(row.inputJson) : row.inputJson ?? {},
      outputJson: row.outputJson ? (typeof row.outputJson === 'string' ? JSON.parse(row.outputJson) : row.outputJson) : null,
      errorJson: row.errorJson ? (typeof row.errorJson === 'string' ? JSON.parse(row.errorJson) : row.errorJson) : null,
    }));
  }

  return Array.from(memoryJobs.values())
    .filter((j) => j.organizationId === organizationId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

export async function updateAiJobStatus(
  id: string,
  status: AiJobStatus,
  outputJson?: Record<string, unknown> | null,
  errorJson?: Record<string, unknown> | null
): Promise<AiJob | null> {
  const startedAt = status === 'running' ? now() : undefined;
  const finishedAt = ['succeeded', 'failed', 'cancelled'].includes(status) ? now() : undefined;

  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) return null;
    const sets: string[] = ['status = $2'];
    const values: unknown[] = [id, status];
    let idx = 2;

    if (outputJson !== undefined) {
      idx += 1;
      sets.push(`output_json = $${idx}`);
      values.push(outputJson ? JSON.stringify(outputJson) : null);
    }
    if (errorJson !== undefined) {
      idx += 1;
      sets.push(`error_json = $${idx}`);
      values.push(errorJson ? JSON.stringify(errorJson) : null);
    }
    if (startedAt) {
      idx += 1;
      sets.push(`started_at = $${idx}`);
      values.push(startedAt);
    }
    if (finishedAt) {
      idx += 1;
      sets.push(`finished_at = $${idx}`);
      values.push(finishedAt);
    }

    const { rows } = await pool.query(
      `update ai_jobs set ${sets.join(', ')} where id = $1 returning *`,
      values
    );
    if (!rows.length) return null;
    return getAiJob(id);
  }

  const job = memoryJobs.get(id);
  if (!job) return null;

  const updated: AiJob = {
    ...job,
    status,
    ...(outputJson !== undefined && { outputJson: outputJson ?? null }),
    ...(errorJson !== undefined && { errorJson: errorJson ?? null }),
    ...(startedAt && { startedAt }),
    ...(finishedAt && { finishedAt }),
  };

  memoryJobs.set(id, updated);
  return updated;
}

// ── AI Artifacts ───────────────────────────────────────────────────

export async function createAiArtifact(input: Omit<AiArtifact, 'id' | 'createdAt'>): Promise<AiArtifact> {
  const id = randomUUID();
  const createdAt = now();
  const artifact: AiArtifact = { ...input, id, createdAt };

  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) throw new Error('Postgres unavailable');
    await pool.query(
      `insert into ai_artifacts (
        id, organization_id, ai_job_id, artifact_type, payload_json, review_status, provenance_json, created_at
      ) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id, input.organizationId, input.aiJobId, input.artifactType,
        JSON.stringify(input.payloadJson), input.reviewStatus,
        JSON.stringify(input.provenanceJson), createdAt,
      ]
    );
  } else {
    memoryArtifacts.set(id, artifact);
  }

  return artifact;
}

export async function listArtifactsByJob(jobId: string): Promise<AiArtifact[]> {
  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) return [];
    const { rows } = await pool.query(
      `select
        id, organization_id as "organizationId", ai_job_id as "aiJobId",
        artifact_type as "artifactType", payload_json as "payloadJson",
        review_status as "reviewStatus", provenance_json as "provenanceJson", created_at as "createdAt"
      from ai_artifacts where ai_job_id = $1 order by created_at desc`,
      [jobId]
    );
    return rows.map((row) => ({
      ...row,
      payloadJson: typeof row.payloadJson === 'string' ? JSON.parse(row.payloadJson) : row.payloadJson ?? {},
      provenanceJson: typeof row.provenanceJson === 'string' ? JSON.parse(row.provenanceJson) : row.provenanceJson ?? {},
    }));
  }

  return Array.from(memoryArtifacts.values())
    .filter((a) => a.aiJobId === jobId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function updateArtifactReviewStatus(id: string, reviewStatus: AiReviewStatus): Promise<AiArtifact | null> {
  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) return null;
    const { rows } = await pool.query(
      `update ai_artifacts set review_status = $2 where id = $1 returning *`,
      [id, reviewStatus]
    );
    if (!rows.length) return null;
    const row = rows[0];
    return {
      ...row,
      payloadJson: typeof row.payloadJson === 'string' ? JSON.parse(row.payloadJson) : row.payloadJson ?? {},
      provenanceJson: typeof row.provenanceJson === 'string' ? JSON.parse(row.provenanceJson) : row.provenanceJson ?? {},
    };
  }

  const artifact = memoryArtifacts.get(id);
  if (!artifact) return null;
  const updated = { ...artifact, reviewStatus };
  memoryArtifacts.set(id, updated);
  return updated;
}

// ── Provider Audit ─────────────────────────────────────────────────

export async function createProviderAudit(input: Omit<AiProviderAudit, 'id' | 'createdAt'>): Promise<AiProviderAudit> {
  const id = randomUUID();
  const createdAt = now();
  const audit: AiProviderAudit = { ...input, id, createdAt };

  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) throw new Error('Postgres unavailable');
    await pool.query(
      `insert into ai_provider_audit (
        id, organization_id, ai_job_id, provider_key, model_key, operation,
        input_token_count, output_token_count, latency_ms, success, error_code, created_at
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        id, input.organizationId, input.aiJobId, input.providerKey, input.modelKey,
        input.operation, input.inputTokenCount, input.outputTokenCount, input.latencyMs,
        input.success, input.errorCode, createdAt,
      ]
    );
  } else {
    memoryAudit.set(id, audit);
  }

  return audit;
}

export async function listAuditByJob(jobId: string): Promise<AiProviderAudit[]> {
  if (isPostgres()) {
    const pool = getDbClient();
    if (!pool) return [];
    const { rows } = await pool.query(
      `select
        id, organization_id as "organizationId", ai_job_id as "aiJobId",
        provider_key as "providerKey", model_key as "modelKey", operation,
        input_token_count as "inputTokenCount", output_token_count as "outputTokenCount",
        latency_ms as "latencyMs", success, error_code as "errorCode", created_at as "createdAt"
      from ai_provider_audit where ai_job_id = $1 order by created_at desc`,
      [jobId]
    );
    return rows;
  }

  return Array.from(memoryAudit.values())
    .filter((a) => a.aiJobId === jobId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}