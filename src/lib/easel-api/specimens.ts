import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";
import {
  computeMarketplacePrice,
  type PricingFactors,
  type MarketplaceListing,
} from "../marketplacePricing";

export type { PricingFactors, MarketplaceListing };

const HTTP_ENABLED = easelApiConfig.isSpecimensHttp;

function safeError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export type SpecimenStatus = "needs_review" | "approved" | "rejected" | "archived";
export type SpecimenRole = "exemplar" | "counter_example" | "edge_case" | "hybrid" | "reference";
export type AtomStrength = "primary" | "secondary" | "supporting";

export interface AtomAssignment {
  axis: string;
  value: string;
  strength: AtomStrength;
  confidence: number;
  evidence: string;
  disciplines?: string[];
}

export interface EaselSpecimen {
  id: number;
  title: string;
  status: SpecimenStatus;
  founder_review_status: "pending" | "approved" | "rejected";
  role: SpecimenRole;
  source_type: string;
  source_section?: string;
  discipline_tags: string[];
  primary_discipline: string;
  use_case_affinity: string[];
  format: string;
  preview_url?: string;
  extracted_atoms?: AtomAssignment[];
  corrected_atoms?: AtomAssignment[];
  coverage_warnings?: { axis: string; severity: string; message: string }[];
  curator_notes?: string;
  intended_use_case?: string;
  industry_context?: string;
  layout_family?: string;
  primary_atoms_demonstrated?: string[];
  secondary_atoms_demonstrated?: string[];
  first_principles_used?: string[];
  anti_rules_checked?: string[];
  why_this_belongs?: string;
  risk_notes?: string;
  preflight_scores?: PreflightScores;
  generation_batch?: string;
  is_hybrid?: boolean;
  duplicate_of?: string;
  marketplace_status?: "draft" | "listed" | "sold" | "unlisted";
  marketplace_price?: number;
  marketplace_pricing_factors?: Record<string, unknown>;
  marketplace_listed_at?: string;
  marketplace_purchaser_org_id?: number;
  created_at: string;
  updated_at: string;
}

export interface PreflightScores {
  discipline_fidelity?: number;
  corporate_readiness?: number;
  visual_quality?: number;
  compositional_logic?: number;
  content_clarity?: number;
  technical_cleanliness?: number;
  diversity_contribution?: number;
  atom_usefulness?: number;
  overall?: number;
}

export interface SpecimenFilters {
  status?: SpecimenStatus | "all";
  sourceType?: string;
  discipline?: string;
  role?: string;
  format?: string;
  hasWarnings?: boolean;
  search?: string;
  sort?: "newest" | "oldest" | "warnings" | "confidence" | "discipline";
  page?: number;
  perPage?: number;
}

export const SpecimenService = {
  // === CRUD ===

  async listSpecimens(
    filters: SpecimenFilters = {}
  ): Promise<ApiListResult<EaselSpecimen>> {
    if (HTTP_ENABLED) {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== "all") params.set("status", filters.status);
      if (filters.discipline) params.set("designSchoolId", filters.discipline);
      if (filters.perPage) params.set("limit", String(filters.perPage));
      if (filters.page && filters.perPage) {
        params.set("offset", String((filters.page - 1) * filters.perPage));
      }

      const query = params.toString();
      try {
        return await apiFetch<ApiListResult<EaselSpecimen>>(
          `/v1/specimens${query ? `?${query}` : ""}`
        );
      } catch (error) {
        return { data: [], error: safeError(error, "Could not load specimens."), count: 0 };
      }
    }

    const eq: Record<string, string | number | boolean | null> = {};
    if (filters.status && filters.status !== "all") eq.status = filters.status;
    if (filters.discipline) eq.primary_discipline = filters.discipline;
    if (filters.role) eq.role = filters.role;

    const orderColumn = filters.sort === "newest" ? "created_at"
      : filters.sort === "oldest" ? "created_at"
      : filters.sort === "confidence" ? "preflight_scores"
      : "updated_at";

    const orderAscending = filters.sort === "oldest";

    const result = await easelClient.list<EaselSpecimen>("admin_specimens", {
      eq,
      orderColumn,
      orderAscending,
      limit: filters.perPage || 50,
    });

    // Client-side search if needed
    if (result.data && filters.search) {
      const q = filters.search.toLowerCase();
      result.data = result.data.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.primary_discipline.toLowerCase().includes(q) ||
          s.discipline_tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (result.data && filters.hasWarnings) {
      result.data = result.data.filter(
        (s) => (s.coverage_warnings?.length || 0) > 0
      );
    }

    return result;
  },

  async getSpecimen(id: number): Promise<ApiResult<EaselSpecimen>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<EaselSpecimen>>(`/v1/specimens/${id}`);
      } catch (error) {
        return { data: null, error: safeError(error, "Could not load specimen.") };
      }
    }

    return easelClient.get<EaselSpecimen>("admin_specimens", id);
  },

  async getApprovedSpecimens(): Promise<ApiListResult<EaselSpecimen>> {
    return easelClient.list<EaselSpecimen>("admin_specimens", {
      eq: { status: "approved", founder_review_status: "approved" },
    });
  },

  async getPendingReviewSpecimens(): Promise<ApiListResult<EaselSpecimen>> {
    return easelClient.list<EaselSpecimen>("admin_specimens", {
      eq: { status: "needs_review" },
      orderColumn: "created_at",
      orderAscending: true,
    });
  },

  // === Atom Management ===

  async updateSpecimenAtoms(
    id: number,
    atoms: AtomAssignment[],
    notes?: string
  ): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", id, {
      corrected_atoms: atoms,
      curator_notes: notes || null,
    });
  },

  // === Review Workflow ===

  async approveSpecimen(
    id: number,
    note?: string
  ): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", id, {
      status: "approved",
      founder_review_status: "approved",
      curator_notes: note || null,
    });
  },

  async rejectSpecimen(
    id: number,
    reason: string
  ): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", id, {
      status: "rejected",
      founder_review_status: "rejected",
      curator_notes: reason,
    });
  },

  async archiveSpecimen(id: number): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", id, {
      status: "archived",
    });
  },

  // === Marketplace ===

  async getMarketplaceListings(
    orgId?: number
  ): Promise<ApiListResult<MarketplaceListing>> {
    const { data: specimens, error } = await easelClient.list<EaselSpecimen>(
      "admin_specimens",
      {
        eq: { status: "approved", founder_review_status: "approved", marketplace_status: "listed" },
        limit: 200,
      }
    );

    if (error || !specimens) return { data: [], error };

    const listings: MarketplaceListing[] = specimens.map((specimen) => {
      const listing = computeMarketplacePrice(
        {
          id: String(specimen.id),
          primary_discipline: specimen.primary_discipline,
          corrected_atoms: specimen.corrected_atoms,
          extracted_atoms: specimen.extracted_atoms,
          preflight_scores: specimen.preflight_scores,
          curator_notes: specimen.curator_notes,
          generation_batch: specimen.generation_batch,
        },
        specimens.map((s) => ({
          id: String(s.id),
          primary_discipline: s.primary_discipline,
          extracted_atoms: s.extracted_atoms,
        }))
      );

      listing.title = specimen.title;
      listing.format = specimen.format;
      listing.previewUrl = specimen.preview_url || null;

      return listing;
    });

    listings.sort((a, b) => b.finalPrice - a.finalPrice);

    return { data: listings, error: null };
  },

  async listSpecimenForSale(
    specimenId: number,
    price?: number
  ): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", specimenId, {
      marketplace_status: "listed",
      marketplace_price: price || null,
      marketplace_listed_at: new Date().toISOString(),
    });
  },

  async unlistSpecimen(specimenId: number): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", specimenId, {
      marketplace_status: "unlisted",
    });
  },

  async markSpecimenSold(
    specimenId: number,
    purchaserOrgId: number
  ): Promise<ApiResult<EaselSpecimen>> {
    return easelClient.update<EaselSpecimen>("admin_specimens", specimenId, {
      marketplace_status: "sold",
      marketplace_purchaser_org_id: purchaserOrgId,
    });
  },

  // === Batch Operations ===

  async batchReview(payload: {
    ids: number[];
    action: "save" | "approve" | "reject" | "archive";
    correctedAtoms?: Record<number, AtomAssignment[]>;
    note?: string;
  }): Promise<ApiResult<{ processed: number; errors: string[] }>> {
    const errors: string[] = [];
    let processed = 0;

    for (const id of payload.ids) {
      try {
        if (payload.action === "approve") {
          await this.approveSpecimen(id, payload.note);
        } else if (payload.action === "reject") {
          await this.rejectSpecimen(id, payload.note || "Rejected in batch");
        } else if (payload.action === "archive") {
          await this.archiveSpecimen(id);
        } else if (payload.action === "save" && payload.correctedAtoms?.[id]) {
          await this.updateSpecimenAtoms(
            id,
            payload.correctedAtoms[id],
            payload.note
          );
        } else if (payload.action === "save") {
          // Save without atoms — just update notes
          await easelClient.update("admin_specimens", id, {
            curator_notes: payload.note || null,
          });
        }
        processed++;
      } catch (err) {
        errors.push(`Specimen ${id}: ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }

    return { data: { processed, errors }, error: null };
  },

  // === Stats ===

  async getSpecimenStats(): Promise<
    ApiResult<{
      total: number;
      pending: number;
      approved: number;
      rejected: number;
      byDiscipline: Record<string, number>;
      bySchool: Record<string, number>;
    }>
  > {
    const { data, error } = await easelClient.list<EaselSpecimen>(
      "admin_specimens",
      { limit: 1000 }
    );

    if (error || !data)
      return { data: null, error: error || "Failed to load specimens" };

    const stats = {
      total: data.length,
      pending: data.filter((s) => s.status === "needs_review").length,
      approved: data.filter((s) => s.status === "approved").length,
      rejected: data.filter((s) => s.status === "rejected").length,
      byDiscipline: {} as Record<string, number>,
      bySchool: {} as Record<string, number>,
    };

    for (const s of data) {
      stats.byDiscipline[s.primary_discipline] =
        (stats.byDiscipline[s.primary_discipline] || 0) + 1;
      for (const tag of s.discipline_tags) {
        stats.bySchool[tag] = (stats.bySchool[tag] || 0) + 1;
      }
    }

    return { data: stats, error: null };
  },
};
