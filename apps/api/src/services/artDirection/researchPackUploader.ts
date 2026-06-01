import { getStorageService } from '../../storage/client.js';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { validateResearchPack } from './researchPackValidator.js';
import type { ValidationResult } from './researchPackValidator.js';

export interface UploadResearchPackInput {
  organizationId: string;
  userId: string;
  buffer: Buffer;
  originalFilename: string;
  contentType: string;
}

export interface UploadResearchPackResult {
  packId: string;
  name: string;
  version: string;
  status: 'uploaded' | 'validation_failed';
  reviewStatus: 'pending' | 'rejected';
  validationReport: Record<string, unknown>;
  filePath: string;
  fileChecksum: string;
  fileSizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  counts: {
    referenceSchools: number;
    surfaceSystems: number;
    taxonomies: number;
    specimens: number;
    examples: number;
    assetReferences: number;
  };
  reviewItems: Array<{
    itemType: string;
    itemId: string;
    itemName: string;
    riskLevel: string;
    source: string;
  }>;
  blockingErrors: string[];
  warnings: string[];
  manifest: Record<string, unknown> | null;
}

const VALIDATION_ENGINE_VERSION = '0.1.0';

export async function uploadResearchPack(
  input: UploadResearchPackInput,
  repos: {
    researchPacks: {
      create: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
    artDirectionReviews: {
      create: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
  }
): Promise<UploadResearchPackResult> {
  const storage = getStorageService();

  // 1. Validate ZIP
  const validation = await validateResearchPack(input.buffer, input.originalFilename);

  // 2. Store file if validation passed (or even if warnings, for inspection)
  const storageKey = `research-packs/${input.organizationId}/${Date.now()}_${input.originalFilename}`;
  let filePath = storageKey;

  if (storage) {
    try {
      const { url } = await storage.putBuffer(storageKey, input.buffer, input.contentType || 'application/zip');
      filePath = url;
    } catch {
      // Fall through to local durable storage.
    }
  }

  // Local durable fallback for self-hosted/prod without S3.
  // This makes mapping possible after upload because the ZIP can be re-read.
  if (!storage || filePath === storageKey) {
    const localRoot = path.join(process.cwd(), 'storage');
    const localPath = path.join(localRoot, storageKey);
    await mkdir(path.dirname(localPath), { recursive: true });
    await writeFile(localPath, input.buffer);
    filePath = localPath;
  }

  // 3. Determine status
  const hasBlockingErrors = validation.issues.filter((i) => i.severity === 'blocking_error').length > 0;
  const packStatus = hasBlockingErrors ? 'validation_failed' : 'uploaded';
  const reviewStatus = hasBlockingErrors ? 'rejected' : 'pending';
  const name = validation.manifest?.pack_name as string || input.originalFilename.replace(/\.zip$/i, '');
  const version = validation.manifest?.pack_version as string || '1.0';

  // 4. Build validation report
  const validationReport = {
    engineVersion: VALIDATION_ENGINE_VERSION,
    valid: validation.valid,
    counts: validation.counts,
    missingSections: validation.missingSections,
    invalidJsonFiles: validation.invalidJsonFiles,
    unsupportedExtensions: validation.unsupportedExtensions,
    missingRightsItems: validation.missingRightsItems,
    blockingErrors: validation.issues.filter((i) => i.severity === 'blocking_error').map((i) => ({
      code: i.code,
      message: i.message,
      path: i.path,
    })),
    warnings: validation.issues.filter((i) => i.severity === 'warning').map((i) => ({
      code: i.code,
      message: i.message,
      path: i.path,
    })),
    info: validation.issues.filter((i) => i.severity === 'info').map((i) => ({
      code: i.code,
      message: i.message,
      path: i.path,
    })),
    manifest: validation.manifest,
    fileList: validation.fileList.slice(0, 100),
    totalFiles: validation.fileList.length,
  };

  // 5. Create research pack record
  const pack = await repos.researchPacks.create({
    organizationId: input.organizationId,
    name,
    version,
    status: packStatus,
    importedBy: input.userId,
    importedAt: new Date().toISOString(),
    reviewStatus,
    numReferenceSchools: validation.counts.referenceSchools,
    numSpecimens: validation.counts.specimens,
    numSurfaces: validation.counts.surfaceSystems,
    validationReport,
    filePath,
    uploadedBy: input.userId,
    uploadedAt: new Date().toISOString(),
    originalFilename: input.originalFilename,
    fileChecksum: validation.checksum,
    fileSizeBytes: validation.fileSizeBytes,
    validationEngineVersion: VALIDATION_ENGINE_VERSION,
  });

  const packId = String(pack.id);

  // 6. Create review queue items
  const reviewItems: UploadResearchPackResult['reviewItems'] = [];

  if (hasBlockingErrors) {
    // Create a review item for the pack itself if validation failed
    const review = await repos.artDirectionReviews.create({
      organizationId: input.organizationId,
      itemType: 'research_pack',
      itemId: packId,
      itemName: `${name} — Validation Failed`,
      source: `Upload: ${input.originalFilename}`,
      confidence: 0,
      riskLevel: 'high',
      status: 'pending',
      createdBy: input.userId,
      reviewNotes: validation.issues.filter((i) => i.severity === 'blocking_error').map((i) => i.message).join('; '),
    });
    reviewItems.push({
      itemType: 'research_pack',
      itemId: String(review.id),
      itemName: `${name} — Validation Failed`,
      riskLevel: 'high',
      source: `Upload: ${input.originalFilename}`,
    });
  } else {
    // Create review items for each major section
    const sections = [
      { key: 'manifest', label: 'Pack Manifest', count: 1, type: 'research_pack' as const },
      { key: 'reference_schools', label: 'Reference Schools', count: validation.counts.referenceSchools, type: 'composition_rule' as const },
      { key: 'surface_systems', label: 'Surface Systems', count: validation.counts.surfaceSystems, type: 'surface_rule' as const },
      { key: 'specimens', label: 'Specimens', count: validation.counts.specimens, type: 'template_brief' as const },
      { key: 'licensing', label: 'Licensing & Source Policy', count: validation.missingRightsItems.length, type: 'quality_gate' as const },
    ];

    for (const section of sections) {
      const riskLevel = section.key === 'licensing' && validation.missingRightsItems.length > 0
        ? 'medium'
        : section.key === 'manifest'
          ? 'high'
          : 'low';

      const review = await repos.artDirectionReviews.create({
        organizationId: input.organizationId,
        itemType: section.type,
        itemId: packId,
        itemName: `${name} — ${section.label}`,
        source: `${section.label} (${section.count} items)`,
        confidence: section.count > 0 ? 0.85 : 0.5,
        riskLevel,
        status: 'pending',
        createdBy: input.userId,
        reviewNotes: section.key === 'licensing' && validation.missingRightsItems.length > 0
          ? `${validation.missingRightsItems.length} items missing rights metadata`
          : undefined,
      });

      reviewItems.push({
        itemType: section.type,
        itemId: String(review.id),
        itemName: `${name} — ${section.label}`,
        riskLevel,
        source: `${section.label} (${section.count} items)`,
      });
    }
  }

  return {
    packId,
    name,
    version,
    status: packStatus,
    reviewStatus,
    validationReport,
    filePath,
    fileChecksum: validation.checksum,
    fileSizeBytes: validation.fileSizeBytes,
    uploadedBy: input.userId,
    uploadedAt: new Date().toISOString(),
    counts: validation.counts,
    reviewItems,
    blockingErrors: validation.issues.filter((i) => i.severity === 'blocking_error').map((i) => i.message),
    warnings: validation.issues.filter((i) => i.severity === 'warning').map((i) => i.message),
    manifest: validation.manifest,
  };
}