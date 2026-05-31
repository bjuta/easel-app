import { createHash } from 'node:crypto';
import { randomUUID } from 'node:crypto';

// ═══════════════════════════════════════════════════════════════
// Research Pack Activation Service v0.3
// Promotes approved mapped review items into active canonical records.
// Does NOT generate brand systems. Only creates active knowledge.
// ═══════════════════════════════════════════════════════════════

export type KnowledgeItemType =
  | 'constitution'
  | 'taxonomy'
  | 'reference_school'
  | 'surface_system'
  | 'specimen'
  | 'schema'
  | 'example';

const TABLE_MAP: Record<KnowledgeItemType, string> = {
  constitution: 'art_direction_constitutions',
  taxonomy: 'art_direction_taxonomies',
  reference_school: 'art_direction_reference_schools',
  surface_system: 'art_direction_surface_systems',
  specimen: 'art_direction_specimens',
  schema: 'art_direction_schemas',
  example: 'art_direction_examples',
};

export interface ActivationResult {
  success: boolean;
  packId: string;
  activated: boolean;
  activationBatchId: string;
  activatedCounts: Record<string, number>;
  skippedCounts: Record<string, number>;
  conflictCounts: Record<string, number>;
  canonicalRecordIds: string[];
  updatedRecordIds: string[];
  sourceReviewIds: string[];
  skippedReasons: Array<{ reviewId: string; reason: string }>;
  conflicts: Array<{ key: string; version: string; type: string; reason: string }>;
  activationReport: Record<string, unknown>;
  error?: string;
}

export interface DeactivationResult {
  success: boolean;
  packId: string;
  deactivatedAt: string;
  deactivatedByUserId: string;
  archivedCount: number;
  error?: string;
}

export interface ActivationOptions {
  replaceExisting?: boolean;
}

interface ReviewItemRepo {
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
  get(id: string): Promise<Record<string, unknown> | null>;
}

interface KnowledgeRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
}

interface ActivationLogRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
}

interface ResearchPackRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
}

interface ActivationRepos {
  researchPacks: ResearchPackRepo;
  artDirectionReviews: ReviewItemRepo;
  activationLogs: ActivationLogRepo;
  knowledgeRepos: Record<string, KnowledgeRepo>;
}

const ACTIVATION_ENGINE_VERSION = '0.3.0';

// Required item types for activation
const REQUIRED_ITEM_TYPES: KnowledgeItemType[] = [
  'constitution',
  'reference_school',
  'surface_system',
  'specimen',
];

// ─── Public API ─────────────────────────────────────────────

export async function activateResearchPack(
  packId: string,
  userId: string,
  repos: ActivationRepos,
  options: ActivationOptions = {}
): Promise<ActivationResult> {
  // 1. Fetch pack
  const pack = await repos.researchPacks.get(packId);
  if (!pack) {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: 'Research pack not found.' };
  }

  const organizationId = String(pack.organizationId || '');
  const currentStatus = String(pack.status || '');
  const reviewStatus = String(pack.reviewStatus || '');
  const validationReport = (pack.validationReport as Record<string, unknown> | null) || {};
  const blockingErrors = (validationReport.blockingErrors as Array<{ code: string; message: string }> | null) || [];

  // 2. Pre-checks
  if (currentStatus === 'activated') {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: 'Pack is already activated.' };
  }
  if (currentStatus !== 'mapped' && currentStatus !== 'reviewed' && currentStatus !== 'approved') {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: 'Pack must be mapped, reviewed, or approved before activation.' };
  }
  if (reviewStatus !== 'approved') {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: 'Pack review status must be approved before activation.' };
  }
  if (blockingErrors.length > 0) {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: 'Pack has unresolved blocking errors.' };
  }

  // 3. Fetch approved review items for this pack
  const { data: reviewItems } = await repos.artDirectionReviews.list({
    organizationId,
    researchPackId: packId,
    limit: 10000,
  });

  const approvedItems = reviewItems.filter(
    (item) => String(item.status || '') === 'approved'
  );

  // 4. Check for required categories
  const approvedTypes = new Set(approvedItems.map((item) => String(item.itemType || '')));
  const missingRequired = REQUIRED_ITEM_TYPES.filter((t) => !approvedTypes.has(t));
  if (missingRequired.length > 0) {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: `Missing required approved categories: ${missingRequired.join(', ')}` };
  }

  // 5. Check for unresolved high-risk items
  const unresolvedHighRisk = reviewItems.filter(
    (item) =>
      String(item.riskLevel || '') === 'high' &&
      String(item.status || '') !== 'approved'
  );
  if (unresolvedHighRisk.length > 0) {
    return { success: false, packId, activated: false, activationBatchId: '', activatedCounts: {}, skippedCounts: {}, conflictCounts: {}, canonicalRecordIds: [], updatedRecordIds: [], sourceReviewIds: [], skippedReasons: [], conflicts: [], activationReport: {}, error: `${unresolvedHighRisk.length} high-risk review items are not resolved.` };
  }

  // 6. Generate activation batch ID
  const activationBatchId = randomUUID();

  // 7. Process each approved item
  const activatedCounts: Record<string, number> = {};
  const skippedCounts: Record<string, number> = {};
  const conflictCounts: Record<string, number> = {};
  const canonicalRecordIds: string[] = [];
  const updatedRecordIds: string[] = [];
  const sourceReviewIds: string[] = [];
  const skippedReasons: Array<{ reviewId: string; reason: string }> = [];
  const conflicts: Array<{ key: string; version: string; type: string; reason: string }> = [];

  for (const item of approvedItems) {
    const itemType = String(item.itemType || '') as KnowledgeItemType;
    const tableName = TABLE_MAP[itemType];
    if (!tableName) {
      skippedReasons.push({
        reviewId: String(item.id || ''),
        reason: `Unknown item type: ${itemType}`,
      });
      skippedCounts[itemType] = (skippedCounts[itemType] || 0) + 1;
      continue;
    }

    const repo = repos.knowledgeRepos[tableName];
    if (!repo) {
      skippedReasons.push({
        reviewId: String(item.id || ''),
        reason: `No repository configured for ${tableName}`,
      });
      skippedCounts[itemType] = (skippedCounts[itemType] || 0) + 1;
      continue;
    }

    const payload = (item.payloadJson as Record<string, unknown> | null) || {};
    const key = String(payload.id || payload.key || item.itemId || 'unknown');
    const name = String(payload.name || payload.title || payload.display_name || item.itemName || key);
    const version = String(payload.version || '1.0');
    const provenance = (item.provenanceJson as Record<string, unknown> | null) || {};
    const sourceReviewId = String(item.id || '');

    // Compute payload checksum
    const payloadChecksum = computeChecksum(JSON.stringify(payload));

    // Check for existing canonical record
    const existing = await findExistingRecord(repo, organizationId, key, version);

    if (existing) {
      const existingChecksum = String(existing.payloadChecksum || '');
      if (existingChecksum === payloadChecksum) {
        // Identical payload — skip as duplicate
        skippedReasons.push({
          reviewId: sourceReviewId,
          reason: `Duplicate checksum for ${key} v${version}`,
        });
        skippedCounts[itemType] = (skippedCounts[itemType] || 0) + 1;
        continue;
      }

      if (!options.replaceExisting) {
        // Different payload — conflict, block without explicit override
        conflicts.push({
          key,
          version,
          type: itemType,
          reason: `Existing record differs. Pass replaceExisting=true to overwrite.`,
        });
        conflictCounts[itemType] = (conflictCounts[itemType] || 0) + 1;
        continue;
      }

      // Replace existing
      const updated = await repo.update(String(existing.id), {
        name,
        payloadJson: payload,
        provenanceJson: {
          ...provenance,
          activationBatchId,
          replacedAt: new Date().toISOString(),
          replacedByUserId: userId,
          previousId: existing.id,
        },
        payloadChecksum,
        activatedByUserId: userId,
        activatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      if (updated) {
        updatedRecordIds.push(String(updated.id));
        sourceReviewIds.push(sourceReviewId);
        activatedCounts[itemType] = (activatedCounts[itemType] || 0) + 1;
      }
      continue;
    }

    // Create new canonical record
    try {
      const created = await repo.create({
        organizationId,
        researchPackId: packId,
        sourceReviewId,
        key,
        name,
        version,
        status: 'active',
        payloadJson: payload,
        provenanceJson: {
          ...provenance,
          activationBatchId,
          activatedAt: new Date().toISOString(),
          activatedByUserId: userId,
        },
        payloadChecksum,
        activatedByUserId: userId,
        activatedAt: new Date().toISOString(),
      });
      canonicalRecordIds.push(String(created.id));
      sourceReviewIds.push(sourceReviewId);
      activatedCounts[itemType] = (activatedCounts[itemType] || 0) + 1;
    } catch (err) {
      skippedReasons.push({
        reviewId: sourceReviewId,
        reason: `Create failed: ${(err as Error).message}`,
      });
      skippedCounts[itemType] = (skippedCounts[itemType] || 0) + 1;
    }
  }

  // 8. Build activation report
  const activationReport = {
    engineVersion: ACTIVATION_ENGINE_VERSION,
    activationBatchId,
    activatedAt: new Date().toISOString(),
    activatedByUserId: userId,
    activatedCounts,
    skippedCounts,
    conflictCounts,
    canonicalRecordIds,
    updatedRecordIds,
    sourceReviewIds,
    skippedReasons: skippedReasons.slice(0, 100),
    conflicts: conflicts.slice(0, 100),
    totalApproved: approvedItems.length,
    totalActivated: canonicalRecordIds.length + updatedRecordIds.length,
    totalSkipped: skippedReasons.length,
    totalConflicts: conflicts.length,
    replaceExisting: options.replaceExisting ?? false,
  };

  // 9. Create activation log
  await repos.activationLogs.create({
    organizationId,
    researchPackId: packId,
    activatedByUserId: userId,
    activatedAt: new Date().toISOString(),
    action: 'activate',
    activationReport,
    rollbackToken: activationBatchId,
  });

  // 10. Update pack status
  await repos.researchPacks.update(packId, {
    status: 'activated',
    activationReport,
  });

  return {
    success: true,
    packId,
    activated: true,
    activationBatchId,
    activatedCounts,
    skippedCounts,
    conflictCounts,
    canonicalRecordIds,
    updatedRecordIds,
    sourceReviewIds,
    skippedReasons,
    conflicts,
    activationReport,
  };
}

export async function deactivateResearchPack(
  packId: string,
  userId: string,
  repos: ActivationRepos
): Promise<DeactivationResult> {
  const pack = await repos.researchPacks.get(packId);
  if (!pack) {
    return { success: false, packId, deactivatedAt: '', deactivatedByUserId: '', archivedCount: 0, error: 'Research pack not found.' };
  }

  const organizationId = String(pack.organizationId || '');
  const currentStatus = String(pack.status || '');

  if (currentStatus !== 'activated') {
    return { success: false, packId, deactivatedAt: '', deactivatedByUserId: '', archivedCount: 0, error: 'Pack is not activated.' };
  }

  // Archive all active canonical records from this pack
  let archivedCount = 0;
  const now = new Date().toISOString();

  for (const tableName of Object.values(TABLE_MAP)) {
    const repo = repos.knowledgeRepos[tableName];
    if (!repo) continue;

    const { data } = await repo.list({
      organizationId,
      researchPackId: packId,
      status: 'active',
      limit: 10000,
    });

    for (const record of data) {
      try {
        await repo.update(String(record.id || ''), {
          status: 'archived',
          updatedAt: now,
        });
        archivedCount++;
      } catch {
        // ignore individual failures
      }
    }
  }

  // Create deactivation log
  await repos.activationLogs.create({
    organizationId,
    researchPackId: packId,
    deactivatedByUserId: userId,
    deactivatedAt: now,
    action: 'deactivate',
    activationReport: {
      deactivatedAt: now,
      deactivatedByUserId: userId,
      archivedCount,
    },
  });

  // Update pack status
  await repos.researchPacks.update(packId, {
    status: 'approved',
  });

  return {
    success: true,
    packId,
    deactivatedAt: now,
    deactivatedByUserId: userId,
    archivedCount,
  };
}

// ─── Helpers ───────────────────────────────────────────────

async function findExistingRecord(
  repo: KnowledgeRepo,
  organizationId: string,
  key: string,
  version: string
): Promise<Record<string, unknown> | null> {
  try {
    const { data } = await repo.list({
      organizationId,
      key,
      version,
      limit: 1,
    });
    return data[0] || null;
  } catch {
    return null;
  }
}

function computeChecksum(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}