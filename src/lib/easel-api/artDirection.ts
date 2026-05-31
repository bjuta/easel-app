import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

// ═══════════════════════════════════════════════════════════════
//  Art Direction API Service
//  All CRUD routes through Easel API. No direct Supabase access.
//  Mock fallback only in DEV and only when explicitly enabled.
// ═══════════════════════════════════════════════════════════════

const USE_MOCK =
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_ART_DIRECTION_MOCK === "true";

// ─── Types ─────────────────────────────────────────────────────

export interface BrandDesignSystem {
  id: string;
  organizationId: string;
  brandId: string;
  name: string;
  version: string;
  status: "draft" | "needs_review" | "approved" | "rejected" | "archived";
  confidence: number;
  createdAt: string;
  updatedAt: string;
  brandSummary: Record<string, unknown>;
  artDirectionDna: Record<string, unknown>;
  tokens: Record<string, unknown>;
  compositionRules: Record<string, unknown>;
  surfaceRules: Record<string, unknown>;
  ctaSystem: Record<string, unknown>;
  qualityGates: Record<string, unknown>;
  templateBriefs: Record<string, unknown>[];
  templateBriefsStatus?: Record<string, unknown>;
  reviewNotes?: string;
}

export interface ResearchPack {
  id: string;
  organizationId: string;
  name: string;
  version: string;
  status:
    | "uploaded"
    | "imported"
    | "mapped"
    | "reviewed"
    | "approved"
    | "activated"
    | "validation_failed";
  importedBy?: string;
  importedAt?: string;
  reviewStatus: "pending" | "in_review" | "approved" | "rejected";
  numReferenceSchools: number;
  numSpecimens: number;
  numSurfaces: number;
  validationReport?: Record<string, unknown>;
  mappingReport?: Record<string, unknown>;
  filePath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewQueueItem {
  id: string;
  organizationId: string;
  researchPackId?: string;
  itemType:
    | "token_change"
    | "composition_rule"
    | "surface_rule"
    | "cta_intent"
    | "quality_gate"
    | "template_brief"
    | "research_pack"
    | "constitution"
    | "taxonomy"
    | "reference_school"
    | "surface_system"
    | "specimen"
    | "schema"
    | "example";
  itemId: string;
  itemName: string;
  source?: string;
  sourcePath?: string;
  confidence?: number;
  riskLevel?: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "needs_changes";
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  reviewNotes?: string;
  payloadJson?: Record<string, unknown>;
  provenanceJson?: Record<string, unknown>;
  validationWarnings?: Array<{ code: string; message: string }>;
}

export interface SurfaceConstraint {
  surfaceId: string;
  allowedTokens: string[];
  forbiddenTokens: string[];
  requiredTokens: string[];
  minContrast: number;
  maxContrast: number;
  safeZone: { top: number; bottom: number; left: number; right: number };
  aspectRatios: string[];
  motionRules: Record<string, unknown>;
}

export interface BrandDesignSystemCreateInput {
  organizationId: string;
  brandId: string;
  name: string;
  brandSummary: Record<string, unknown>;
  artDirectionDna: Record<string, unknown>;
  tokens: Record<string, unknown>;
  compositionRules: Record<string, unknown>;
  surfaceRules: Record<string, unknown>;
  ctaSystem: Record<string, unknown>;
  qualityGates: Record<string, unknown>;
  templateBriefs: Record<string, unknown>[];
}

export interface UploadResearchPackResult {
  packId: string;
  name: string;
  version: string;
  status: string;
  reviewStatus: string;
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

export interface MappingResult {
  packId: string;
  mappedCount: number;
  skippedCount: number;
  failedCount: number;
  failures: Array<{ path: string; reason: string }>;
  warnings: Array<{ path: string; code: string; message: string }>;
  duplicateConflicts: Array<{ key: string; existingPackId: string; itemType: string }>;
  reviewItemIds: string[];
  schemaVersions: string[];
  mappingReport: {
    engineVersion: string;
    mappedAt: string;
    mappedBy: string;
    counts: {
      mapped: number;
      skipped: number;
      failed: number;
    };
    byType: Record<string, number>;
    failures: Array<{ path: string; reason: string }>;
    warnings: Array<{ path: string; code: string; message: string }>;
    duplicateConflicts: Array<{ key: string; existingPackId: string; itemType: string }>;
    reviewItemIds: string[];
    schemaVersions: string[];
    totalFiles: number;
    dryRun: boolean;
  };
}

export interface ArtDirectionValidationReport {
  engineVersion: string;
  valid: boolean;
  manifest: Record<string, unknown> | null;
  counts: {
    referenceSchools: number;
    surfaceSystems: number;
    taxonomies: number;
    specimens: number;
    examples: number;
    assetReferences: number;
  };
  missingSections: string[];
  invalidJsonFiles: string[];
  unsupportedExtensions: string[];
  missingRightsItems: string[];
  blockingErrors: Array<{ code: string; message: string; path?: string }>;
  warnings: Array<{ code: string; message: string; path?: string }>;
  info: Array<{ code: string; message: string; path?: string }>;
  fileList: string[];
  totalFiles: number;
}

// ─── Mock fallback (DEV only) ─────────────────────────────────

async function simulateNetworkDelay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let _mockBDS: BrandDesignSystem[] = [];
let _mockRP: ResearchPack[] = [];
let _mockRQ: ReviewQueueItem[] = [];
let _mockSC: SurfaceConstraint[] = [];

async function initMockData() {
  if (_mockBDS.length) return;
  const m = await import("@/mocks/artDirection");
  _mockBDS = [...m.mockBrandDesignSystems];
  _mockRP = [...m.mockResearchPacks];
  _mockRQ = [...m.mockReviewQueueItems];
  _mockSC = [...m.mockSurfaceConstraints];
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

// ─── Service ─────────────────────────────────────────────────────

export const ArtDirectionService = {
  // ── Brand Design Systems ─────────────────────────────────────

  async listBrandDesignSystems(
    organizationId: string
  ): Promise<ApiListResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockBDS.filter(
        (s) => s.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const result = await apiFetch<ApiListResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems?organizationId=${encodeURIComponent(
          organizationId
        )}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getBrandDesignSystem(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(200);
      const system = _mockBDS.find((s) => s.id === id);
      return {
        data: system || null,
        error: system ? null : "System not found",
      };
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(id)}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createBrandDesignSystemDraft(
    input: BrandDesignSystemCreateInput
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(600);
      const newSystem: BrandDesignSystem = {
        id: `bds_${Date.now()}`,
        organizationId: input.organizationId,
        brandId: input.brandId,
        name: input.name,
        version: "1.0",
        status: "draft",
        confidence: 0.75,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        brandSummary: input.brandSummary,
        artDirectionDna: input.artDirectionDna,
        tokens: input.tokens,
        compositionRules: input.compositionRules,
        surfaceRules: input.surfaceRules,
        ctaSystem: input.ctaSystem,
        qualityGates: input.qualityGates,
        templateBriefs: input.templateBriefs,
      };
      _mockBDS.push(newSystem);
      return { data: newSystem, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        "/v1/art-direction/brand-design-systems",
        { method: "POST", body: input }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateBrandDesignSystem(
    id: string,
    patch: Partial<BrandDesignSystem>
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockBDS.findIndex((s) => s.id === id);
      if (idx === -1) return { data: null, error: "System not found" };
      _mockBDS[idx] = {
        ..._mockBDS[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockBDS[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(id)}`,
        { method: "PATCH", body: patch }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async submitBrandDesignSystemForReview(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "needs_review" });
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(
          id
        )}/submit-review`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async approveBrandDesignSystem(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "approved" });
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(
          id
        )}/approve`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async rejectBrandDesignSystem(
    id: string
  ): Promise<ApiResult<BrandDesignSystem>> {
    if (USE_MOCK) {
      return this.updateBrandDesignSystem(id, { status: "rejected" });
    }

    try {
      const result = await apiFetch<ApiResult<BrandDesignSystem>>(
        `/v1/art-direction/brand-design-systems/${encodeURIComponent(
          id
        )}/reject`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Research Packs ───────────────────────────────────────────

  async listResearchPacks(
    organizationId: string
  ): Promise<ApiListResult<ResearchPack>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockRP.filter(
        (p) => p.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const result = await apiFetch<ApiListResult<ResearchPack>>(
        `/v1/art-direction/research-packs?organizationId=${encodeURIComponent(
          organizationId
        )}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async uploadResearchPack(
    organizationId: string,
    file: File
  ): Promise<ApiResult<UploadResearchPackResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(1200);
      const newPack: ResearchPack = {
        id: `rp_${Date.now()}`,
        organizationId,
        name: file.name.replace(/\.zip$/i, ""),
        version: "1.0",
        status: "uploaded",
        reviewStatus: "pending",
        numReferenceSchools: 0,
        numSpecimens: 0,
        numSurfaces: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      _mockRP.push(newPack);
      return {
        data: {
          packId: newPack.id,
          name: newPack.name,
          version: "1.0",
          status: "uploaded",
          reviewStatus: "pending",
          validationReport: {},
          filePath: "",
          fileChecksum: "",
          fileSizeBytes: 0,
          uploadedBy: "",
          uploadedAt: new Date().toISOString(),
          counts: {
            referenceSchools: 0,
            surfaceSystems: 0,
            taxonomies: 0,
            specimens: 0,
            examples: 0,
            assetReferences: 0,
          },
          reviewItems: [],
          blockingErrors: [],
          warnings: [],
          manifest: null,
        },
        error: null,
      };
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("organizationId", organizationId);

      const result = await apiFetch<ApiResult<UploadResearchPackResult>>(
        "/v1/art-direction/research-packs/upload",
        {
          method: "POST",
          body: formData,
          timeoutMs: 60_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateResearchPackStatus(
    id: string,
    status: ResearchPack["status"],
    reviewStatus?: ResearchPack["reviewStatus"]
  ): Promise<ApiResult<ResearchPack>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockRP.findIndex((p) => p.id === id);
      if (idx === -1) return { data: null, error: "Pack not found" };
      _mockRP[idx] = {
        ..._mockRP[idx],
        status,
        ...(reviewStatus ? { reviewStatus } : {}),
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockRP[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ResearchPack>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: {
            status,
            ...(reviewStatus ? { reviewStatus } : {}),
          },
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async mapResearchPack(
    id: string,
    options?: { dryRun?: boolean; skipExistingKeys?: boolean }
  ): Promise<ApiResult<MappingResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(2000);
      const pack = _mockRP.find((p) => p.id === id);
      if (!pack) return { data: null, error: "Pack not found" };
      const result: MappingResult = {
        packId: id,
        mappedCount: 12,
        skippedCount: 0,
        failedCount: 0,
        failures: [],
        warnings: [],
        duplicateConflicts: [],
        reviewItemIds: [],
        schemaVersions: ["1.0"],
        mappingReport: {
          engineVersion: "0.2.0",
          mappedAt: new Date().toISOString(),
          mappedBy: "mock-user",
          counts: { mapped: 12, skipped: 0, failed: 0 },
          byType: { reference_school: 4, surface_system: 3, specimen: 5 },
          failures: [],
          warnings: [],
          duplicateConflicts: [],
          reviewItemIds: [],
          schemaVersions: ["1.0"],
          totalFiles: 20,
          dryRun: false,
        },
      };
      const idx = _mockRP.findIndex((p) => p.id === id);
      if (idx !== -1) _mockRP[idx] = { ..._mockRP[idx], status: "mapped" };
      return { data: result, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<MappingResult>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/map`,
        {
          method: "POST",
          body: options || {},
          timeoutMs: 120_000,
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getResearchPackMappingReport(
    id: string
  ): Promise<ApiResult<MappingResult["mappingReport"]>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(500);
      return {
        data: {
          engineVersion: "0.2.0",
          mappedAt: new Date().toISOString(),
          mappedBy: "mock-user",
          counts: { mapped: 12, skipped: 0, failed: 0 },
          byType: { reference_school: 4, surface_system: 3, specimen: 5 },
          failures: [],
          warnings: [],
          duplicateConflicts: [],
          reviewItemIds: [],
          schemaVersions: ["1.0"],
          totalFiles: 20,
          dryRun: false,
        },
        error: null,
      };
    }

    try {
      const result = await apiFetch<ApiResult<MappingResult["mappingReport"]>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(id)}/mapping-report`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getResearchPackValidationReport(
    id: string
  ): Promise<ApiResult<ArtDirectionValidationReport>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(800);
      const pack = _mockRP.find((p) => p.id === id);
      if (!pack) return { data: null, error: "Pack not found" };

      const report: ArtDirectionValidationReport = {
        engineVersion: "0.1.0",
        valid: true,
        manifest: null,
        counts: {
          referenceSchools: pack.numReferenceSchools,
          surfaceSystems: pack.numSurfaces,
          taxonomies: 0,
          specimens: pack.numSpecimens,
          examples: 0,
          assetReferences: 0,
        },
        missingSections: [],
        invalidJsonFiles: [],
        unsupportedExtensions: [],
        missingRightsItems: [],
        blockingErrors: [],
        warnings: [],
        info: [],
        fileList: [],
        totalFiles: 0,
      };
      return { data: report, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ArtDirectionValidationReport>>(
        `/v1/art-direction/research-packs/${encodeURIComponent(
          id
        )}/validation-report`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Review Queue ────────────────────────────────────────────

  async listArtDirectionReviewItems(
    organizationId: string
  ): Promise<ApiListResult<ReviewQueueItem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockRQ.filter(
        (i) => i.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const result = await apiFetch<ApiListResult<ReviewQueueItem>>(
        `/v1/art-direction/reviews?organizationId=${encodeURIComponent(
          organizationId
        )}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async reviewArtDirectionItem(
    id: string,
    action: "approve" | "reject" | "request_changes",
    notes?: string
  ): Promise<ApiResult<ReviewQueueItem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockRQ.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Item not found" };

      const statusMap = {
        approve: "approved" as const,
        reject: "rejected" as const,
        request_changes: "needs_changes" as const,
      };

      _mockRQ[idx] = {
        ..._mockRQ[idx],
        status: statusMap[action],
        reviewNotes: notes || _mockRQ[idx].reviewNotes,
      };
      return { data: _mockRQ[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ReviewQueueItem>>(
        `/v1/art-direction/reviews/${encodeURIComponent(id)}/action`,
        {
          method: "POST",
          body: { action, notes },
        }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateReviewItem(
    id: string,
    patch: Partial<ReviewQueueItem>
  ): Promise<ApiResult<ReviewQueueItem>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const idx = _mockRQ.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Item not found" };
      _mockRQ[idx] = {
        ..._mockRQ[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockRQ[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<ReviewQueueItem>>(
        `/v1/art-direction/reviews/${encodeURIComponent(id)}`,
        { method: "PATCH", body: patch }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // ── Surface Constraints ─────────────────────────────────────

  async getSurfaceConstraints(
    surfaceId: string
  ): Promise<ApiResult<SurfaceConstraint>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(200);
      const constraint = _mockSC.find((c) => c.surfaceId === surfaceId);
      return {
        data: constraint || null,
        error: constraint ? null : "Surface not found",
      };
    }

    try {
      const result = await apiFetch<ApiResult<SurfaceConstraint>>(
        `/v1/design-schools/surface-constraints/${encodeURIComponent(
          surfaceId
        )}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};

export type {
  BrandDesignSystem,
  ResearchPack,
  ReviewQueueItem,
  SurfaceConstraint,
  BrandDesignSystemCreateInput,
  ArtDirectionValidationReport,
  UploadResearchPackResult,
  MappingResult,
};