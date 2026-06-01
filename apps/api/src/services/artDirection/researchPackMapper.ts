import JSZip from 'jszip';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getStorageService } from '../../storage/client.js';

// ═══════════════════════════════════════════════════════════════
// Research Pack Mapper v0.2
// Reads stored ZIP, normalizes contents into reviewable records.
// Does NOT activate anything. Creates review items only.
// ═══════════════════════════════════════════════════════════════

export type MappedItemType =
  | 'constitution'
  | 'taxonomy'
  | 'reference_school'
  | 'surface_system'
  | 'specimen'
  | 'schema'
  | 'example';

export interface MappingResult {
  success: boolean;
  packId: string;
  mappedCount: number;
  skippedCount: number;
  failedCount: number;
  failures: Array<{ path: string; reason: string }>;
  warnings: Array<{ path: string; code: string; message: string }>;
  duplicateConflicts: Array<{ key: string; existingPackId: string; itemType: string }>;
  reviewItemIds: string[];
  schemaVersions: string[];
  mappingReport: Record<string, unknown>;
  error?: string;
}

export interface MappingOptions {
  skipExistingKeys?: boolean;
  dryRun?: boolean;
}

const MAPPING_ENGINE_VERSION = '0.2.0';

const FOLDER_MAP: Record<string, MappedItemType> = {
  'constitution/': 'constitution',
  'taxonomies/': 'taxonomy',
  'reference_schools/': 'reference_school',
  'surface_systems/': 'surface_system',
  'specimens/': 'specimen',
  'brand_system_schema/': 'schema',
  'examples/': 'example',
};

interface ReviewItemRepo {
  create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
  list(filters?: Record<string, unknown>): Promise<{ data: Record<string, unknown>[]; count: number }>;
}

interface ResearchPackRepo {
  get(id: string): Promise<Record<string, unknown> | null>;
  update(id: string, patch: Record<string, unknown>): Promise<Record<string, unknown> | null>;
}

interface MappingRepos {
  researchPacks: ResearchPackRepo;
  artDirectionReviews: ReviewItemRepo;
}

// ─── Public API ─────────────────────────────────────────────

export async function mapResearchPack(
  packId: string,
  userId: string,
  repos: MappingRepos,
  options: MappingOptions = {}
): Promise<MappingResult> {
  // 1. Fetch pack
  const pack = await repos.researchPacks.get(packId);
  if (!pack) {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Research pack not found.' };
  }

  const organizationId = String(pack.organizationId || '');
  const filePath = String(pack.filePath || '');
  const validationReport = (pack.validationReport as Record<string, unknown> | null) || {};
  const blockingErrors = (validationReport.blockingErrors as Array<{ code: string; message: string }> | null) || [];

  // 2. Pre-checks
  const currentStatus = String(pack.status || '');
  if (currentStatus === 'validation_failed') {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Pack has validation failures and cannot be mapped.' };
  }
  if (currentStatus === 'activated') {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Pack is already activated.' };
  }
  if (blockingErrors.length > 0) {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Pack has unresolved blocking errors.' };
  }
  if (!filePath) {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Pack file path is missing. Upload required.' };
  }

  // 3. Fetch ZIP
  let buffer: Buffer | null = null;

  // Try to fetch from storage first
  const storage = getStorageService();
  if (storage) {
    // If filePath is a full URL, extract the key from it
    const key = extractKeyFromPath(filePath);
    if (key) {
      buffer = await storage.getBuffer(key);
    }
  }

  // Fallback: fetch via HTTP
  if (!buffer && filePath.startsWith('http')) {
    try {
      const response = await fetch(filePath, { signal: AbortSignal.timeout(30_000) });
      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer();
        buffer = Buffer.from(arrayBuffer);
      }
    } catch {
      // ignore
    }
  }

  // Fallback: read from local filesystem.
  if (!buffer && filePath) {
    try {
      const localPath = path.isAbsolute(filePath)
        ? filePath
        : path.join(process.cwd(), 'storage', filePath);
      buffer = await readFile(localPath);
    } catch {
      // ignore
    }
  }

  if (!buffer) {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Unable to retrieve pack ZIP from storage.' };
  }

  // 4. Load ZIP
  let zip: JSZip | null = null;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return { success: false, packId, mappedCount: 0, skippedCount: 0, failedCount: 0, failures: [], warnings: [], duplicateConflicts: [], reviewItemIds: [], schemaVersions: [], mappingReport: {}, error: 'Unable to parse ZIP archive.' };
  }

  const fileList = Object.keys(zip.files);

  // 5. Check for existing keys (duplicate detection)
  const existingKeys = await fetchExistingKeys(repos.artDirectionReviews, organizationId);

  // 6. Map files
  const mappedItems: Array<Record<string, unknown>> = [];
  const failures: Array<{ path: string; reason: string }> = [];
  const warnings: Array<{ path: string; code: string; message: string }> = [];
  const duplicateConflicts: Array<{ key: string; existingPackId: string; itemType: string }> = [];
  const schemaVersions: Set<string> = new Set();
  let skippedCount = 0;

  for (const [folderPrefix, itemType] of Object.entries(FOLDER_MAP)) {
    const folderFiles = fileList.filter(
      (p) => p.startsWith(folderPrefix) && !zip.files[p].dir && p.endsWith('.json')
    );

    for (const filePath of folderFiles) {
      const fileName = filePath.split('/').pop() || filePath;
      const baseName = fileName.replace(/\.json$/i, '');
      const key = `${itemType}:${baseName}`;

      // Duplicate detection
      if (existingKeys.has(key)) {
        const existing = existingKeys.get(key);
        duplicateConflicts.push({
          key,
          existingPackId: String(existing?.researchPackId || 'unknown'),
          itemType,
        });
        warnings.push({
          path: filePath,
          code: 'DUPLICATE_KEY',
          message: `Key "${key}" already exists from another pack.`,
        });
        if (options.skipExistingKeys) {
          skippedCount++;
          continue;
        }
      }

      // Parse JSON
      let parsed: Record<string, unknown> | null = null;
      try {
        const content = await zip.file(filePath)!.async('text');
        parsed = JSON.parse(content) as Record<string, unknown>;
      } catch {
        failures.push({ path: filePath, reason: 'Invalid JSON' });
        continue;
      }

      if (!parsed) {
        failures.push({ path: filePath, reason: 'Empty file' });
        continue;
      }

      // Extract schema version
      const version = String(parsed.version || parsed.schema_version || parsed.pack_version || '1.0');
      schemaVersions.add(version);

      // Validate required fields
      const id = String(parsed.id || parsed.key || baseName);
      const name = String(parsed.name || parsed.title || parsed.display_name || baseName);

      if (!id || id === baseName) {
        warnings.push({
          path: filePath,
          code: 'MISSING_ID',
          message: 'Record missing explicit id/key; using filename as fallback.',
        });
      }

      // Normalize payload
      const normalizedPayload = normalizePayload(itemType, parsed, id, name, version);
      const provenance = buildProvenance(filePath, packId, version, buffer.length);
      const fileWarnings = collectWarnings(parsed, itemType);

      mappedItems.push({
        organizationId,
        researchPackId: packId,
        itemType,
        itemId: id,
        itemName: name,
        source: `Pack: ${pack.name || packId}`,
        sourcePath: filePath,
        confidence: 0.85,
        riskLevel: duplicateConflicts.some((d) => d.key === key) ? 'high' : 'low',
        status: 'pending',
        createdBy: userId,
        payloadJson: sanitizeJsonValue(normalizedPayload) as Record<string, unknown>,
        provenanceJson: sanitizeJsonValue(provenance) as Record<string, unknown>,
        validationWarnings: sanitizeJsonValue(fileWarnings) as unknown[],
      });
    }
  }

  // 7. Create review items (or skip in dry run)
  const reviewItemIds: string[] = [];
  if (!options.dryRun) {
    for (const item of mappedItems) {
      try {
        const created = await repos.artDirectionReviews.create(item);
        reviewItemIds.push(String(created.id));
      } catch (err) {
        const path = String(item.sourcePath || 'unknown');
        failures.push({ path, reason: `DB create failed: ${(err as Error).message}` });
      }
    }
  }

  // 8. Build mapping report
  const mappingReport = {
    engineVersion: MAPPING_ENGINE_VERSION,
    mappedAt: new Date().toISOString(),
    mappedBy: userId,
    counts: {
      mapped: mappedItems.length,
      skipped: skippedCount,
      failed: failures.length,
    },
    byType: countByType(mappedItems),
    failures: failures.slice(0, 50),
    warnings: warnings.slice(0, 50),
    duplicateConflicts: duplicateConflicts.slice(0, 50),
    reviewItemIds,
    schemaVersions: Array.from(schemaVersions),
    totalFiles: fileList.length,
    dryRun: options.dryRun ?? false,
  };

  // 9. Update pack status
  if (!options.dryRun) {
    await repos.researchPacks.update(packId, {
      status: 'mapped',
      mappingReport,
    });
  }

  return {
    success: true,
    packId,
    mappedCount: mappedItems.length,
    skippedCount,
    failedCount: failures.length,
    failures: failures.slice(0, 50),
    warnings: warnings.slice(0, 50),
    duplicateConflicts: duplicateConflicts.slice(0, 50),
    reviewItemIds,
    schemaVersions: Array.from(schemaVersions),
    mappingReport,
  };
}

// ─── Helpers ───────────────────────────────────────────────

function extractKeyFromPath(filePath: string): string | null {
  // If it's a full S3 URL, extract the path after the bucket
  // e.g. https://s3.region.amazonaws.com/bucket/research-packs/... -> research-packs/...
  try {
    const url = new URL(filePath);
    const pathParts = url.pathname.split('/').filter(Boolean);
    // Remove bucket name if it's the first segment
    if (pathParts.length > 1) {
      return pathParts.slice(1).join('/');
    }
    return pathParts.join('/');
  } catch {
    // Not a URL, assume it's already a key
    return filePath;
  }
}

async function fetchExistingKeys(
  repo: ReviewItemRepo,
  organizationId: string
): Promise<Map<string, { researchPackId: string | null }>> {
  try {
    const { data } = await repo.list({
      organizationId,
      limit: 10000,
    });
    const keys = new Map<string, { researchPackId: string | null }>();
    for (const item of data) {
      const itemType = String(item.itemType || '');
      const itemId = String(item.itemId || '');
      const key = `${itemType}:${itemId}`;
      keys.set(key, { researchPackId: String(item.researchPackId || '') || null });
    }
    return keys;
  } catch {
    return new Map();
  }
}


function sanitizeJsonValue(value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null) return null;
  if (Array.isArray(value)) return value.map((item) => sanitizeJsonValue(item));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      out[key] = sanitizeJsonValue(nested);
    }
    return out;
  }
  return value;
}

function normalizePayload(
  itemType: MappedItemType,
  raw: Record<string, unknown>,
  id: string,
  name: string,
  version: string
): Record<string, unknown> {
  const base = {
    id,
    name,
    version,
    status: 'draft',
    sourcePath: raw._sourcePath || raw.sourcePath,
    sourcePackId: raw._sourcePackId || raw.sourcePackId,
  };

  switch (itemType) {
    case 'constitution':
      return {
        ...base,
        principles: raw.principles || raw.values || [],
        rules: raw.rules || raw.guardrails || [],
        vocabulary: raw.vocabulary || raw.terms || {},
        tone: raw.tone || raw.voice || {},
        raw,
      };
    case 'taxonomy':
      return {
        ...base,
        categories: raw.categories || raw.groups || [],
        tags: raw.tags || raw.labels || [],
        hierarchy: raw.hierarchy || raw.tree || [],
        raw,
      };
    case 'reference_school':
      return {
        ...base,
        schoolName: raw.schoolName || raw.school || raw.name,
        characteristics: raw.characteristics || raw.traits || [],
        examples: raw.examples || raw.references || [],
        usageGuidelines: raw.usageGuidelines || raw.guidelines || [],
        forbiddenSurfaces: raw.forbiddenSurfaces || raw.avoid || [],
        raw,
      };
    case 'surface_system':
      return {
        ...base,
        surfaceId: raw.surfaceId || raw.surface || raw.id,
        purpose: raw.purpose || raw.intent || '',
        layoutRules: raw.layoutRules || raw.layout || [],
        typographyRules: raw.typographyRules || raw.typography || [],
        imageRules: raw.imageRules || raw.images || [],
        ctaRules: raw.ctaRules || raw.cta || [],
        formats: raw.formats || raw.supportedFormats || [],
        raw,
      };
    case 'specimen':
      return {
        ...base,
        specimenType: raw.specimenType || raw.type || 'unknown',
        format: raw.format || raw.surface || '',
        elements: raw.elements || raw.components || [],
        composition: raw.composition || raw.layout || {},
        tokens: raw.tokens || raw.designTokens || {},
        rights: raw.rights || raw.license || raw.licensing || {},
        raw,
      };
    case 'schema':
      return {
        ...base,
        schemaType: raw.schemaType || raw.type || 'brand_system',
        fields: raw.fields || raw.properties || [],
        validations: raw.validations || raw.constraints || [],
        relationships: raw.relationships || raw.links || [],
        raw,
      };
    case 'example':
      return {
        ...base,
        exampleType: raw.exampleType || raw.type || 'reference',
        surface: raw.surface || raw.format || '',
        intent: raw.intent || raw.purpose || '',
        elements: raw.elements || raw.components || [],
        notes: raw.notes || raw.comments || '',
        raw,
      };
    default:
      return { ...base, raw };
  }
}

function buildProvenance(
  sourcePath: string,
  researchPackId: string,
  version: string,
  fileSizeBytes: number
): Record<string, unknown> {
  return {
    sourcePath,
    researchPackId,
    version,
    mappedAt: new Date().toISOString(),
    fileSizeBytes,
    mapperVersion: MAPPING_ENGINE_VERSION,
  };
}

function collectWarnings(
  parsed: Record<string, unknown>,
  itemType: MappedItemType
): Array<{ code: string; message: string }> {
  const warnings: Array<{ code: string; message: string }> = [];

  if (!parsed.id && !parsed.key) {
    warnings.push({ code: 'MISSING_ID', message: 'Record has no explicit id or key field.' });
  }
  if (!parsed.name && !parsed.title && !parsed.display_name) {
    warnings.push({ code: 'MISSING_NAME', message: 'Record has no explicit name/title field.' });
  }
  if (itemType === 'specimen' && !parsed.rights && !parsed.license && !parsed.licensing) {
    warnings.push({ code: 'MISSING_RIGHTS', message: 'Specimen missing rights/licensing metadata.' });
  }
  if (itemType === 'reference_school' && !parsed.characteristics && !parsed.traits) {
    warnings.push({ code: 'MISSING_CHARACTERISTICS', message: 'Reference school missing characteristics.' });
  }
  if (itemType === 'surface_system' && !parsed.purpose && !parsed.intent) {
    warnings.push({ code: 'MISSING_PURPOSE', message: 'Surface system missing purpose/intent.' });
  }

  return warnings;
}

function countByType(items: Array<Record<string, unknown>>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const t = String(item.itemType || 'unknown');
    counts[t] = (counts[t] || 0) + 1;
  }
  return counts;
}