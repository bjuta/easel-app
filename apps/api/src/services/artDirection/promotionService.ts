import { createHash } from 'node:crypto';

// ═══════════════════════════════════════════════════════════════
// Template Family Promotion Service v0.6
// Promotes approved template family drafts into canonical
// template families with activation/deactivation lifecycle.
// ═══════════════════════════════════════════════════════════════

export const PROMOTION_VERSION = '0.6.0';

export interface PromotedTemplateFamily {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyDraftId: string;
  familyKey: string;
  displayName: string;
  surface: string;
  intent: string;
  formatTargets: string[];
  status: 'promoted' | 'active' | 'inactive' | 'archived';
  aiGenerated: boolean;
  canvasBlueprintJson: Record<string, unknown>;
  rulesJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  sourceResearchPackIds: string[];
  sourceKnowledgeIds: string[];
  payloadChecksum?: string;
  promotedByUserId?: string;
  promotedAt: string;
  activatedByUserId?: string;
  activatedAt?: string;
  deactivatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromotionResult {
  success: boolean;
  promotedTemplateFamilyId?: string;
  conflict?: boolean;
  skipped?: boolean;
  error?: string;
  conflictReport?: ConflictReport;
  activationLog?: ActivationLog;
}

export interface ActivationResult {
  success: boolean;
  activated?: boolean;
  error?: string;
  activationLog?: ActivationLog;
}

export interface DeactivationResult {
  success: boolean;
  deactivated?: boolean;
  error?: string;
  activationLog?: ActivationLog;
}

export interface ConflictReport {
  existingId: string;
  existingStatus: string;
  existingChecksum: string;
  incomingChecksum: string;
  identical: boolean;
  blocked: boolean;
  reason: string;
}

export interface ActivationLog {
  userId: string;
  timestamp: string;
  sourceDraftId: string;
  sourceBrandSystemId: string;
  checksum: string;
  action: 'promote' | 'activate' | 'deactivate';
  previousStatus: string;
  nextStatus: string;
  promotedTemplateFamilyId: string;
}

export interface PromoteTemplateFamilyDraftInput {
  draftId: string;
  userId: string;
  replaceExisting?: boolean;
}

export interface TemplateFamilyDraft {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  status: string;
  reviewStatus: string;
  key: string;
  name: string;
  surface: string;
  intent: string;
  formatTargets: string[];
  payloadJson: Record<string, unknown>;
  canvasBlueprintJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  confidence?: number;
  aiJobId?: string;
  createdByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandDesignSystem {
  id: string;
  organizationId: string;
  brandId: string;
  status: string;
  reviewStatus?: string;
  name?: string;
  [key: string]: unknown;
}

export interface PromotedTemplateFamilyRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
  get(id: string): Promise<Record<string, unknown> | null>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
}

export interface TemplateFamilyDraftRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
}

export interface BrandDesignSystemRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
}

export interface PromotionRepos {
  promotedTemplateFamilies: PromotedTemplateFamilyRepo;
  templateFamilyDrafts: TemplateFamilyDraftRepo;
  brandDesignSystems: BrandDesignSystemRepo;
}

// ─── Checksum ─────────────────────────────────────────────────

function computeChecksum(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload, Object.keys(payload).sort());
  return createHash('sha256').update(canonical).digest('hex');
}

// ─── Promotion ───────────────────────────────────────────────

export async function promoteTemplateFamilyDraft(
  input: PromoteTemplateFamilyDraftInput,
  repos: PromotionRepos
): Promise<PromotionResult> {
  const { draftId, userId, replaceExisting = false } = input;

  // 1. Load the draft
  const draftRaw = await repos.templateFamilyDrafts.get(draftId);
  if (!draftRaw) {
    return { success: false, error: 'Template family draft not found.' };
  }

  const draft = draftRaw as unknown as TemplateFamilyDraft;

  // 2. Access guards
  if (draft.status !== 'approved' && draft.reviewStatus !== 'approved') {
    return { success: false, error: 'Draft must be approved before promotion.' };
  }

  // 3. Load source brand design system
  const systemRaw = await repos.brandDesignSystems.get(draft.brandDesignSystemId);
  if (!systemRaw) {
    return { success: false, error: 'Source brand design system not found.' };
  }

  const system = systemRaw as unknown as BrandDesignSystem;

  // 4. Source brand system must be approved
  const systemStatus = String(system.status || '').toLowerCase();
  const systemReviewStatus = String(system.reviewStatus || '').toLowerCase();
  if (systemStatus !== 'approved' && systemReviewStatus !== 'approved') {
    return { success: false, error: 'Source brand design system must be approved before promotion.' };
  }

  // 5. Must have valid canvas blueprint
  const blueprint = draft.canvasBlueprintJson;
  if (!blueprint || !blueprint.layers || (blueprint.layers as unknown[]).length === 0) {
    return { success: false, error: 'Draft must have a valid canvas blueprint with layers.' };
  }

  // 6. Build canonical payload
  const rulesPayload = {
    layoutRules: draft.payloadJson.layoutRules,
    typographyRules: draft.payloadJson.typographyRules,
    colorRules: draft.payloadJson.colorRules,
    imageryRules: draft.payloadJson.imageryRules,
    ctaRules: draft.payloadJson.ctaRules,
    motionRules: draft.payloadJson.motionRules,
    responsiveRules: draft.payloadJson.responsiveRules,
    accessibilityRules: draft.payloadJson.accessibilityRules,
    qualityGates: draft.payloadJson.qualityGates,
    requiredElements: draft.payloadJson.requiredElements,
    optionalElements: draft.payloadJson.optionalElements,
    forbiddenElements: draft.payloadJson.forbiddenElements,
    compositionType: draft.payloadJson.compositionType,
    supportedContentTypes: draft.payloadJson.supportedContentTypes,
  };

  const checksum = computeChecksum(rulesPayload);

  // 7. Check for conflicts
  const existing = await repos.promotedTemplateFamilies.list({
    organizationId: draft.organizationId,
    brandId: draft.brandId,
    familyKey: draft.key,
  });

  if (existing.data.length > 0) {
    const existingRecord = existing.data[0] as unknown as PromotedTemplateFamily;
    const existingChecksum = existingRecord.payloadChecksum || '';
    const identical = existingChecksum === checksum;

    if (identical) {
      return {
        success: true,
        promotedTemplateFamilyId: existingRecord.id,
        skipped: true,
        conflict: true,
        conflictReport: {
          existingId: existingRecord.id,
          existingStatus: existingRecord.status,
          existingChecksum,
          incomingChecksum: checksum,
          identical: true,
          blocked: false,
          reason: 'Identical payload already exists. Returned existing record.',
        },
      };
    }

    if (!replaceExisting) {
      return {
        success: false,
        conflict: true,
        error: `Conflict: A promoted template family with key "${draft.key}" already exists with a different payload. Set replaceExisting=true to overwrite.`,
        conflictReport: {
          existingId: existingRecord.id,
          existingStatus: existingRecord.status,
          existingChecksum,
          incomingChecksum: checksum,
          identical: false,
          blocked: true,
          reason: 'Different payload exists. Overwrite blocked.',
        },
      };
    }

    // Overwrite: update existing record
    const updated = await repos.promotedTemplateFamilies.update(existingRecord.id, {
      templateFamilyDraftId: draft.id,
      displayName: draft.name,
      surface: draft.surface,
      intent: draft.intent,
      formatTargets: draft.formatTargets,
      status: 'promoted',
      canvasBlueprintJson: draft.canvasBlueprintJson,
      rulesJson: rulesPayload,
      provenanceJson: draft.provenanceJson,
      payloadChecksum: checksum,
      promotedByUserId: userId,
      promotedAt: new Date().toISOString(),
      activatedAt: null,
      activatedByUserId: null,
      deactivatedAt: null,
      updatedAt: new Date().toISOString(),
    });

    if (!updated) {
      return { success: false, error: 'Failed to overwrite existing promoted template family.' };
    }

    const log: ActivationLog = {
      userId,
      timestamp: new Date().toISOString(),
      sourceDraftId: draft.id,
      sourceBrandSystemId: draft.brandDesignSystemId,
      checksum,
      action: 'promote',
      previousStatus: existingRecord.status,
      nextStatus: 'promoted',
      promotedTemplateFamilyId: existingRecord.id,
    };

    return {
      success: true,
      promotedTemplateFamilyId: existingRecord.id,
      conflict: true,
      conflictReport: {
        existingId: existingRecord.id,
        existingStatus: existingRecord.status,
        existingChecksum,
        incomingChecksum: checksum,
        identical: false,
        blocked: false,
        reason: 'Existing record overwritten with new payload.',
      },
      activationLog: log,
    };
  }

  // 8. Create new canonical record
  const created = await repos.promotedTemplateFamilies.create({
    organizationId: draft.organizationId,
    brandId: draft.brandId,
    brandDesignSystemId: draft.brandDesignSystemId,
    templateFamilyDraftId: draft.id,
    familyKey: draft.key,
    displayName: draft.name,
    surface: draft.surface,
    intent: draft.intent,
    formatTargets: draft.formatTargets,
    status: 'promoted',
    aiGenerated: true,
    canvasBlueprintJson: draft.canvasBlueprintJson,
    rulesJson: rulesPayload,
    provenanceJson: draft.provenanceJson,
    sourceResearchPackIds: draft.provenanceJson?.sourceResearchPackIds ?? [],
    sourceKnowledgeIds: draft.provenanceJson?.sourceKnowledgeIds ?? [],
    payloadChecksum: checksum,
    promotedByUserId: userId,
    promotedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (!created) {
    return { success: false, error: 'Failed to create promoted template family.' };
  }

  const promotedId = String(created.id);

  const log: ActivationLog = {
    userId,
    timestamp: new Date().toISOString(),
    sourceDraftId: draft.id,
    sourceBrandSystemId: draft.brandDesignSystemId,
    checksum,
    action: 'promote',
    previousStatus: 'none',
    nextStatus: 'promoted',
    promotedTemplateFamilyId: promotedId,
  };

  return {
    success: true,
    promotedTemplateFamilyId: promotedId,
    activationLog: log,
  };
}

// ─── Activation ──────────────────────────────────────────────

export async function activatePromotedTemplateFamily(
  promotedFamilyId: string,
  userId: string,
  repos: PromotionRepos
): Promise<ActivationResult> {
  const familyRaw = await repos.promotedTemplateFamilies.get(promotedFamilyId);
  if (!familyRaw) {
    return { success: false, error: 'Promoted template family not found.' };
  }

  const family = familyRaw as unknown as PromotedTemplateFamily;

  // Must be promoted or inactive
  if (family.status !== 'promoted' && family.status !== 'inactive') {
    return { success: false, error: `Cannot activate: current status is ${family.status}. Only promoted or inactive families can be activated.` };
  }

  // Source draft must be approved
  const draftRaw = await repos.templateFamilyDrafts.get(family.templateFamilyDraftId);
  if (!draftRaw) {
    return { success: false, error: 'Source draft not found.' };
  }

  const draft = draftRaw as unknown as TemplateFamilyDraft;
  if (draft.status !== 'approved' && draft.reviewStatus !== 'approved') {
    return { success: false, error: 'Source draft must be approved before activation.' };
  }

  // Source brand system must be approved
  const systemRaw = await repos.brandDesignSystems.get(family.brandDesignSystemId);
  if (!systemRaw) {
    return { success: false, error: 'Source brand design system not found.' };
  }

  const system = systemRaw as unknown as BrandDesignSystem;
  const systemStatus = String(system.status || '').toLowerCase();
  const systemReviewStatus = String(system.reviewStatus || '').toLowerCase();
  if (systemStatus !== 'approved' && systemReviewStatus !== 'approved') {
    return { success: false, error: 'Source brand design system must be approved before activation.' };
  }

  const previousStatus = family.status;
  const updated = await repos.promotedTemplateFamilies.update(promotedFamilyId, {
    status: 'active',
    activatedByUserId: userId,
    activatedAt: new Date().toISOString(),
    deactivatedAt: null,
    updatedAt: new Date().toISOString(),
  });

  if (!updated) {
    return { success: false, error: 'Failed to activate template family.' };
  }

  const log: ActivationLog = {
    userId,
    timestamp: new Date().toISOString(),
    sourceDraftId: family.templateFamilyDraftId,
    sourceBrandSystemId: family.brandDesignSystemId,
    checksum: family.payloadChecksum || '',
    action: 'activate',
    previousStatus,
    nextStatus: 'active',
    promotedTemplateFamilyId: promotedFamilyId,
  };

  return { success: true, activated: true, activationLog: log };
}

// ─── Deactivation ───────────────────────────────────────────

export async function deactivatePromotedTemplateFamily(
  promotedFamilyId: string,
  userId: string,
  repos: PromotionRepos
): Promise<DeactivationResult> {
  const familyRaw = await repos.promotedTemplateFamilies.get(promotedFamilyId);
  if (!familyRaw) {
    return { success: false, error: 'Promoted template family not found.' };
  }

  const family = familyRaw as unknown as PromotedTemplateFamily;

  if (family.status !== 'active') {
    return { success: false, error: `Cannot deactivate: current status is ${family.status}. Only active families can be deactivated.` };
  }

  const previousStatus = family.status;
  const updated = await repos.promotedTemplateFamilies.update(promotedFamilyId, {
    status: 'inactive',
    activatedAt: null,
    activatedByUserId: null,
    deactivatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (!updated) {
    return { success: false, error: 'Failed to deactivate template family.' };
  }

  const log: ActivationLog = {
    userId,
    timestamp: new Date().toISOString(),
    sourceDraftId: family.templateFamilyDraftId,
    sourceBrandSystemId: family.brandDesignSystemId,
    checksum: family.payloadChecksum || '',
    action: 'deactivate',
    previousStatus,
    nextStatus: 'inactive',
    promotedTemplateFamilyId: promotedFamilyId,
  };

  return { success: true, deactivated: true, activationLog: log };
}

// ─── List / Read helpers ─────────────────────────────────────

export async function listPromotedTemplateFamilies(
  organizationId: string,
  repo: PromotedTemplateFamilyRepo,
  limit?: number,
  offset?: number,
  status?: string
): Promise<{ data: Record<string, unknown>[]; count: number }> {
  const filters: Record<string, unknown> = { organizationId };
  if (status) filters.status = status;
  if (limit) filters.limit = limit;
  if (offset) filters.offset = offset;
  return repo.list(filters);
}

export async function getPromotedTemplateFamily(
  id: string,
  repo: PromotedTemplateFamilyRepo
): Promise<Record<string, unknown> | null> {
  return repo.get(id);
}