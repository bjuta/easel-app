// ═══════════════════════════════════════════════════════════════
// Art Direction — design.md Integration Routes
//
// Routes:
//   POST /v1/art-direction/brand-design-systems/:id/project
//   POST /v1/art-direction/brand-design-systems/:id/parse
//   POST /v1/art-direction/brand-design-systems/:id/recompile
//   POST /v1/art-direction/brand-design-systems/:id/consequences
//   POST /v1/art-direction/brand-design-systems/:id/lock
//   POST /v1/art-direction/brand-design-systems/:id/fork
//   POST /v1/art-direction/campaign-overlays/resolve
// ═══════════════════════════════════════════════════════════════

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getWave1Repositories } from '../../repositories/index.js';
import { singleFailure, singleSuccess } from '../../utils/api-response.js';
import { hasOrganizationAccess, isProductAdmin } from '../../services/authz.js';
import {
  projectDesignMd,
  parseDesignMd,
  recompile,
  computeConsequences,
  attemptLock,
  forkLockedSystem,
  computeSystemHash,
  resolveCampaignOverlay,
  parseLockBlock,
} from '../../services/artDirection/designMd/index.js';

// ─── Helpers ─────────────────────────────────────────────────────

function requireAuth(
  req: { user?: { userId: string } | null },
  reply: { code: (n: number) => void }
) {
  if (!req.user?.userId) {
    reply.code(401);
    return { ok: false as const, error: 'Authentication required.', user: null };
  }
  return { ok: true as const, userId: req.user.userId, user: req.user };
}

async function requireOrgAccess(
  user: { userId: string; globalRole: string | null } | null,
  organizationId: string,
  reply: { code: (n: number) => void }
) {
  if (!user) { reply.code(401); return { ok: false as const, error: 'Authentication required.' }; }
  if (isProductAdmin(user)) return { ok: true as const };
  const allowed = await hasOrganizationAccess(user.userId, organizationId);
  if (!allowed) { reply.code(403); return { ok: false as const, error: 'Forbidden.' }; }
  return { ok: true as const };
}

async function requireProductAdmin(
  user: { userId: string; globalRole: string | null } | null,
  reply: { code: (n: number) => void }
) {
  if (!user) { reply.code(401); return { ok: false as const, error: 'Authentication required.' }; }
  if (!isProductAdmin(user)) { reply.code(403); return { ok: false as const, error: 'Product admin access required.' }; }
  return { ok: true as const };
}

const idParamSchema = z.object({ id: z.string().min(1) });

// ─── Routes ──────────────────────────────────────────────────────

export async function registerDesignMdRoutes(app: FastifyInstance): Promise<void> {
  const repos = await getWave1Repositories();

  // ── POST /project — Generate design.md from stored system ─────
  app.post('/v1/art-direction/brand-design-systems/:id/project', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const system = await repos.brandDesignSystems.get(p.data.id);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    // Build the full system object for projection
    const sysObj: Record<string, unknown> = {
      name: system.name,
      brandSummary: system.brandSummary ?? {},
      artDirectionDna: system.artDirectionDna ?? {},
      typographySystem: (system.payloadJson as Record<string, unknown> | null)?.typographySystem ?? {},
      colorSystem: (system.payloadJson as Record<string, unknown> | null)?.colorSystem ?? {},
      layoutSystem: system.compositionRules ?? {},
      imagerySystem: (system.payloadJson as Record<string, unknown> | null)?.imagerySystem ?? {},
      motionSystem: (system.payloadJson as Record<string, unknown> | null)?.motionSystem ?? {},
      ctaSystem: system.ctaSystem ?? {},
      surfaceRules: system.surfaceRules ?? {},
      templateBriefs: system.templateBriefs ?? [],
      qualityGates: system.qualityGates ?? {},
      unresolvedQuestions: (system.payloadJson as Record<string, unknown> | null)?.unresolvedQuestions ?? [],
      risks: system.risks ?? [],
    };

    const brandId = String(system.brandId || p.data.id);
    const lockStatus = String(system.lockStatus || 'draft') as 'draft' | 'locked' | 'needs_review';

    const designMd = projectDesignMd(sysObj, { brandId, status: lockStatus });

    // Persist the generated design.md
    await repos.brandDesignSystems.update(p.data.id, { designMd });

    return singleSuccess(reply, {
      designMd,
      brandDesignSystemId: p.data.id,
      projectedAt: new Date().toISOString(),
    });
  });

  // ── POST /parse — Parse a submitted design.md ─────────────────
  app.post('/v1/art-direction/brand-design-systems/:id/parse', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const bodySchema = z.object({
      designMd: z.string().min(1, 'design.md content is required'),
    });
    const b = bodySchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, p.success ? b.error.message : p.error.message, 400);

    const system = await repos.brandDesignSystems.get(p.data.id);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const parseResult = parseDesignMd(b.data.designMd);

    return singleSuccess(reply, {
      ok: parseResult.ok,
      meta: parseResult.meta,
      patch: parseResult.patch,
      errors: parseResult.errors,
      warnings: parseResult.warnings,
      patchFieldCount: Object.keys(parseResult.patch).length,
    });
  });

  // ── POST /recompile — Apply patch and run gates ───────────────
  app.post('/v1/art-direction/brand-design-systems/:id/recompile', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const bodySchema = z.object({
      designMd: z.string().optional(),
      patch: z.record(z.unknown()).optional(),
    }).refine(d => d.designMd || d.patch, { message: 'Either designMd or patch is required' });
    const b = bodySchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, p.success ? b.error.message : p.error.message, 400);

    const system = await repos.brandDesignSystems.get(p.data.id);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    // Build the base system object
    const baseSystem: Record<string, unknown> = {
      name: system.name,
      brandSummary: system.brandSummary ?? {},
      artDirectionDna: system.artDirectionDna ?? {},
      typographySystem: (system.payloadJson as Record<string, unknown> | null)?.typographySystem ?? {},
      colorSystem: (system.payloadJson as Record<string, unknown> | null)?.colorSystem ?? {},
      layoutSystem: system.compositionRules ?? {},
      imagerySystem: (system.payloadJson as Record<string, unknown> | null)?.imagerySystem ?? {},
      motionSystem: (system.payloadJson as Record<string, unknown> | null)?.motionSystem ?? {},
      ctaSystem: system.ctaSystem ?? {},
      surfaceRules: system.surfaceRules ?? {},
      templateBriefs: system.templateBriefs ?? [],
      qualityGates: system.qualityGates ?? {},
      unresolvedQuestions: (system.payloadJson as Record<string, unknown> | null)?.unresolvedQuestions ?? [],
      risks: system.risks ?? [],
      confidence: system.confidence ?? 0,
      lockStatus: system.lockStatus ?? 'draft',
    };

    // Get patch — either from designMd parse or from direct patch
    let patch: Record<string, unknown>;
    let parseErrors: unknown[] = [];
    let parseWarnings: unknown[] = [];

    if (b.data.designMd) {
      const parseResult = parseDesignMd(b.data.designMd);
      patch = parseResult.patch;
      parseErrors = parseResult.errors;
      parseWarnings = parseResult.warnings;
    } else {
      patch = b.data.patch ?? {};
    }

    const recompileResult = recompile(baseSystem, patch);

    // Compute the candidate hash
    const candidateHash = computeSystemHash(recompileResult.candidate);

    return singleSuccess(reply, {
      valid: recompileResult.valid,
      candidateHash,
      errors: [...parseErrors, ...recompileResult.errors],
      warnings: [...parseWarnings, ...recompileResult.warnings],
      gateResults: recompileResult.gateResults,
      blockingErrorCount: recompileResult.errors.filter(e => e.blocking).length,
    });
  });

  // ── POST /consequences — Consequence report for pending patch ──
  app.post('/v1/art-direction/brand-design-systems/:id/consequences', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const p = idParamSchema.safeParse(req.params);
    const bodySchema = z.object({
      designMd: z.string().optional(),
      patch: z.record(z.unknown()).optional(),
    }).refine(d => d.designMd || d.patch, { message: 'Either designMd or patch is required' });
    const b = bodySchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, p.success ? b.error.message : p.error.message, 400);

    const system = await repos.brandDesignSystems.get(p.data.id);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    // Build base system
    const baseSystem: Record<string, unknown> = {
      name: system.name,
      brandSummary: system.brandSummary ?? {},
      artDirectionDna: system.artDirectionDna ?? {},
      typographySystem: (system.payloadJson as Record<string, unknown> | null)?.typographySystem ?? {},
      colorSystem: (system.payloadJson as Record<string, unknown> | null)?.colorSystem ?? {},
      layoutSystem: system.compositionRules ?? {},
      imagerySystem: (system.payloadJson as Record<string, unknown> | null)?.imagerySystem ?? {},
      motionSystem: (system.payloadJson as Record<string, unknown> | null)?.motionSystem ?? {},
      ctaSystem: system.ctaSystem ?? {},
      surfaceRules: system.surfaceRules ?? {},
      templateBriefs: system.templateBriefs ?? [],
      qualityGates: system.qualityGates ?? {},
      unresolvedQuestions: (system.payloadJson as Record<string, unknown> | null)?.unresolvedQuestions ?? [],
      risks: system.risks ?? [],
    };

    // Get patch
    let patch: Record<string, unknown>;
    if (b.data.designMd) {
      const parseResult = parseDesignMd(b.data.designMd);
      if (!parseResult.ok) {
        return singleSuccess(reply, {
          ok: false,
          error: 'Parse failed — fix errors before computing consequences',
          parseErrors: parseResult.errors,
        });
      }
      patch = parseResult.patch;
    } else {
      patch = b.data.patch ?? {};
    }

    // Recompile to get candidate
    const recompileResult = recompile(baseSystem, patch);

    // Compute consequences
    const consequences = computeConsequences(baseSystem, recompileResult.candidate);

    return singleSuccess(reply, {
      ok: true,
      consequences,
      recompileValid: recompileResult.valid,
      recompileErrors: recompileResult.errors,
    });
  });

  // ── POST /lock — Transition draft → locked ────────────────────
  app.post('/v1/art-direction/brand-design-systems/:id/lock', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    const bodySchema = z.object({
      approverId: z.string().min(1, 'approverId is required'),
      claimedSystemHash: z.string().min(1, 'claimedSystemHash is required'),
      designMd: z.string().optional(),
      patch: z.record(z.unknown()).optional(),
    });
    const b = bodySchema.safeParse(req.body);
    if (!p.success || !b.success) return singleFailure(reply, p.success ? b.error.message : p.error.message, 400);

    const system = await repos.brandDesignSystems.get(p.data.id);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    // Build base system
    const baseSystem: Record<string, unknown> = {
      name: system.name,
      brandSummary: system.brandSummary ?? {},
      artDirectionDna: system.artDirectionDna ?? {},
      typographySystem: (system.payloadJson as Record<string, unknown> | null)?.typographySystem ?? {},
      colorSystem: (system.payloadJson as Record<string, unknown> | null)?.colorSystem ?? {},
      layoutSystem: system.compositionRules ?? {},
      imagerySystem: (system.payloadJson as Record<string, unknown> | null)?.imagerySystem ?? {},
      motionSystem: (system.payloadJson as Record<string, unknown> | null)?.motionSystem ?? {},
      ctaSystem: system.ctaSystem ?? {},
      surfaceRules: system.surfaceRules ?? {},
      templateBriefs: system.templateBriefs ?? [],
      qualityGates: system.qualityGates ?? {},
      unresolvedQuestions: (system.payloadJson as Record<string, unknown> | null)?.unresolvedQuestions ?? [],
      risks: system.risks ?? [],
      lockStatus: system.lockStatus ?? 'draft',
    };

    // Get patch
    let patch: Record<string, unknown> = {};
    if (b.data.designMd) {
      const parseResult = parseDesignMd(b.data.designMd);
      if (!parseResult.ok) {
        return singleFailure(reply, `Parse failed: ${parseResult.errors.map(e => e.reason).join('; ')}`, 400);
      }
      patch = parseResult.patch;
    } else if (b.data.patch) {
      patch = b.data.patch;
    }

    const lockResult = await attemptLock(
      {
        candidate: baseSystem,
        currentLockStatus: String(system.lockStatus || 'draft'),
        approverId: b.data.approverId,
        parentHash: String(system.parentHash || '') || null,
        claimedSystemHash: b.data.claimedSystemHash,
      },
      patch,
      baseSystem
    );

    if (!lockResult.ok) {
      return singleFailure(reply, lockResult.error || 'Lock failed.', 400);
    }

    // Update the system with lock data
    const now = new Date().toISOString();
    const updated = await repos.brandDesignSystems.update(p.data.id, {
      lockStatus: 'locked',
      lockApproverId: b.data.approverId,
      lockApprovedAt: now,
      systemHash: lockResult.systemHash,
      parentHash: lockResult.parentHash,
      status: 'approved',
    });

    return singleSuccess(reply, {
      locked: true,
      systemHash: lockResult.systemHash,
      parentHash: lockResult.parentHash,
      lockedAt: now,
      approvedBy: b.data.approverId,
      system: updated,
    });
  });

  // ── POST /fork — Fork locked system into new draft ────────────
  app.post('/v1/art-direction/brand-design-systems/:id/fork', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const admin = await requireProductAdmin(auth.user!, reply);
    if (!admin.ok) return singleFailure(reply, admin.error, 403);

    const p = idParamSchema.safeParse(req.params);
    const bodySchema = z.object({
      name: z.string().optional(),
    });
    const b = bodySchema.safeParse(req.body || {});
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const system = await repos.brandDesignSystems.get(p.data.id);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    const forkResult = forkLockedSystem(
      system as Record<string, unknown>,
      String(system.systemHash || '')
    );

    if (!forkResult.ok) {
      return singleFailure(reply, forkResult.error || 'Fork failed.', 400);
    }

    // Create the forked system
    const { id: _id, createdAt: _ca, updatedAt: _ua, ...systemWithoutId } = system as Record<string, unknown>;
    const forked = await repos.brandDesignSystems.create({
      ...systemWithoutId,
      name: b.data?.name || `${String(system.name || 'System')} (fork)`,
      lockStatus: 'draft',
      parentHash: forkResult.parentHash,
      systemHash: null,
      lockApproverId: null,
      lockApprovedAt: null,
      status: 'draft',
      designMd: null,
    } as Parameters<typeof repos.brandDesignSystems.create>[0]);

    return singleSuccess(reply, {
      forkedSystemId: forked.id,
      parentHash: forkResult.parentHash,
      parentSystemId: p.data.id,
    });
  });

  // ── POST /campaign-overlays/resolve — Resolve campaign overlay ──
  app.post('/v1/art-direction/campaign-overlays/resolve', async (req, reply) => {
    const auth = requireAuth(req, reply);
    if (!auth.ok) return singleFailure(reply, auth.error, 401);

    const bodySchema = z.object({
      brandDesignSystemId: z.string().uuid('brandDesignSystemId must be a UUID'),
      campaignId: z.string().optional(),
      campaignSlug: z.string().optional(),
      overrides: z.record(z.unknown()),
    });
    const b = bodySchema.safeParse(req.body);
    if (!b.success) return singleFailure(reply, b.error.message, 400);

    const system = await repos.brandDesignSystems.get(b.data.brandDesignSystemId);
    if (!system) return singleFailure(reply, 'Brand design system not found.');

    if (system.organizationId) {
      const access = await requireOrgAccess(auth.user!, String(system.organizationId), reply);
      if (!access.ok) return singleFailure(reply, access.error, 403);
    }

    // Build full system for overlay
    const fullSystem: Record<string, unknown> = {
      name: system.name,
      brandSummary: system.brandSummary ?? {},
      artDirectionDna: system.artDirectionDna ?? {},
      typographySystem: (system.payloadJson as Record<string, unknown> | null)?.typographySystem ?? {},
      colorSystem: (system.payloadJson as Record<string, unknown> | null)?.colorSystem ?? {},
      layoutSystem: system.compositionRules ?? {},
      imagerySystem: (system.payloadJson as Record<string, unknown> | null)?.imagerySystem ?? {},
      motionSystem: (system.payloadJson as Record<string, unknown> | null)?.motionSystem ?? {},
      ctaSystem: system.ctaSystem ?? {},
      surfaceRules: system.surfaceRules ?? {},
      templateBriefs: system.templateBriefs ?? [],
      qualityGates: system.qualityGates ?? {},
      lockStatus: system.lockStatus ?? 'draft',
      systemHash: system.systemHash ?? null,
    };

    const result = resolveCampaignOverlay(fullSystem, {
      campaignId: b.data.campaignId,
      campaignSlug: b.data.campaignSlug,
      overrides: b.data.overrides,
    });

    if (!result.ok) {
      return singleSuccess(reply, {
        ok: false,
        errors: result.errors,
        warnings: result.warnings,
      });
    }

    // Optionally persist the resolved system to the campaign
    if (b.data.campaignId) {
      try {
        await repos.campaigns.update(b.data.campaignId, {
          resolvedDesignSystem: result.resolved,
        });
      } catch {
        // Non-fatal — just warn
        result.warnings.push({
          gate: 'campaign_persist',
          message: 'Could not persist resolved design system to campaign — check campaign ID',
          blocking: false,
        });
      }
    }

    return singleSuccess(reply, {
      ok: true,
      resolved: result.resolved,
      errors: result.errors,
      warnings: result.warnings,
    });
  });
}