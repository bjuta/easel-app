import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";
import type {
  BrandDesignSystem,
  ResearchPack,
  ReviewQueueItem,
  SurfaceConstraint,
} from "@/mocks/artDirection";
import {
  mockBrandDesignSystems,
  mockResearchPacks,
  mockReviewQueueItems,
  mockSurfaceConstraints,
} from "@/mocks/artDirection";

// ─── Types ─────────────────────────────────────────────────────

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

export interface ArtDirectionValidationReport {
  manifest: "valid" | "warning" | "error";
  schemas: "valid" | "warning" | "error";
  referenceSchools: { status: string; count: number };
  taxonomies: "valid" | "warning" | "error";
  surfaceSystems: { status: string; count: number };
  specimens: { status: string; count: number; missingRights: number };
  examples: "valid" | "warning" | "error";
  assets: "valid" | "warning" | "error";
  licensing: "valid" | "warning" | "error";
  warnings: string[];
  blockingErrors: string[];
}

// ─── Service Functions ─────────────────────────────────────────
// These are structured as real API service functions so real API
// integration can replace them without UI changes.

async function simulateNetworkDelay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const ArtDirectionService = {
  // ── Brand Design Systems ─────────────────────────────────────

  async listBrandDesignSystems(
    organizationId: string
  ): Promise<ApiListResult<BrandDesignSystem>> {
    await simulateNetworkDelay(300);
    const filtered = mockBrandDesignSystems.filter(
      (s) => s.organizationId === organizationId
    );
    return { data: filtered, error: null };
  },

  async getBrandDesignSystem(id: string): Promise<ApiResult<BrandDesignSystem>> {
    await simulateNetworkDelay(200);
    const system = mockBrandDesignSystems.find((s) => s.id === id);
    return { data: system || null, error: system ? null : "System not found" };
  },

  async createBrandDesignSystemDraft(
    input: BrandDesignSystemCreateInput
  ): Promise<ApiResult<BrandDesignSystem>> {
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
      brandSummary: input.brandSummary as BrandDesignSystem["brandSummary"],
      artDirectionDna: input.artDirectionDna as BrandDesignSystem["artDirectionDna"],
      tokens: input.tokens as BrandDesignSystem["tokens"],
      compositionRules: input.compositionRules as BrandDesignSystem["compositionRules"],
      surfaceRules: input.surfaceRules as BrandDesignSystem["surfaceRules"],
      ctaSystem: input.ctaSystem,
      qualityGates: input.qualityGates as BrandDesignSystem["qualityGates"],
      templateBriefs: input.templateBriefs as BrandDesignSystem["templateBriefs"],
    };
    mockBrandDesignSystems.push(newSystem);
    return { data: newSystem, error: null };
  },

  async updateBrandDesignSystem(
    id: string,
    patch: Partial<BrandDesignSystem>
  ): Promise<ApiResult<BrandDesignSystem>> {
    await simulateNetworkDelay(400);
    const idx = mockBrandDesignSystems.findIndex((s) => s.id === id);
    if (idx === -1) return { data: null, error: "System not found" };
    mockBrandDesignSystems[idx] = {
      ...mockBrandDesignSystems[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return { data: mockBrandDesignSystems[idx], error: null };
  },

  async submitBrandDesignSystemForReview(id: string): Promise<ApiResult<BrandDesignSystem>> {
    return this.updateBrandDesignSystem(id, { status: "needs_review" });
  },

  async approveBrandDesignSystem(id: string): Promise<ApiResult<BrandDesignSystem>> {
    return this.updateBrandDesignSystem(id, { status: "approved" });
  },

  async rejectBrandDesignSystem(id: string): Promise<ApiResult<BrandDesignSystem>> {
    return this.updateBrandDesignSystem(id, { status: "rejected" });
  },

  // ── Research Packs ───────────────────────────────────────────

  async listResearchPacks(): Promise<ApiListResult<ResearchPack>> {
    await simulateNetworkDelay(300);
    return { data: mockResearchPacks, error: null };
  },

  async uploadResearchPack(file: File): Promise<ApiResult<ResearchPack>> {
    await simulateNetworkDelay(1200);
    const newPack: ResearchPack = {
      id: `rp_${Date.now()}`,
      name: file.name.replace(/\.zip$/i, ""),
      version: "1.0",
      status: "uploaded",
      importedBy: "Current User",
      importedAt: new Date().toISOString(),
      reviewStatus: "pending",
      numReferenceSchools: 0,
      numSpecimens: 0,
      numSurfaces: 0,
      activationStatus: "pending",
    };
    mockResearchPacks.push(newPack);
    return { data: newPack, error: null };
  },

  async getResearchPackValidationReport(id: string): Promise<ApiResult<ArtDirectionValidationReport>> {
    await simulateNetworkDelay(800);
    const pack = mockResearchPacks.find((p) => p.id === id);
    if (!pack) return { data: null, error: "Pack not found" };

    const report: ArtDirectionValidationReport = {
      manifest: "valid",
      schemas: "valid",
      referenceSchools: { status: "valid", count: pack.numReferenceSchools },
      taxonomies: "valid",
      surfaceSystems: { status: "valid", count: pack.numSurfaces },
      specimens: { status: "warning", count: pack.numSpecimens, missingRights: 3 },
      examples: "valid",
      assets: "valid",
      licensing: "warning",
      warnings: [
        "3 specimens missing rights status",
        "1 taxonomy value not recognized",
      ],
      blockingErrors: [],
    };
    return { data: report, error: null };
  },

  // ── Review Queue ────────────────────────────────────────────

  async listArtDirectionReviewItems(): Promise<ApiListResult<ReviewQueueItem>> {
    await simulateNetworkDelay(300);
    return { data: mockReviewQueueItems, error: null };
  },

  async reviewArtDirectionItem(
    id: string,
    action: "approve" | "reject" | "request_changes"
  ): Promise<ApiResult<ReviewQueueItem>> {
    await simulateNetworkDelay(400);
    const idx = mockReviewQueueItems.findIndex((i) => i.id === id);
    if (idx === -1) return { data: null, error: "Item not found" };

    const statusMap = {
      approve: "approved" as const,
      reject: "rejected" as const,
      request_changes: "needs_changes" as const,
    };

    mockReviewQueueItems[idx] = {
      ...mockReviewQueueItems[idx],
      status: statusMap[action],
    };
    return { data: mockReviewQueueItems[idx], error: null };
  },

  // ── Surface Constraints ─────────────────────────────────────

  async getSurfaceConstraints(surfaceId: string): Promise<ApiResult<SurfaceConstraint>> {
    await simulateNetworkDelay(200);
    const constraint = mockSurfaceConstraints.find((c) => c.surfaceId === surfaceId);
    return { data: constraint || null, error: constraint ? null : "Surface not found" };
  },
};

export type {
  BrandDesignSystem,
  ResearchPack,
  ReviewQueueItem,
  SurfaceConstraint,
  BrandDesignSystemCreateInput,
  ArtDirectionValidationReport,
};