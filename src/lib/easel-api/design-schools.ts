import {
  SCHOOL_ATOMS,
  SCHOOL_DESIGN_PROFILES,
  scoreSchoolAffinity,
  getAffinityLabel,
  getCompositionForSchool,
  getSchoolColor,
  type SchoolAtoms,
  type SchoolDesignProfile,
  type BrandDesignDNA,
} from "../../pages/studio/admin/design-library/lib/schoolAtoms";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type { ApiListResult, ApiResult } from "./types";

export type { SchoolAtoms, SchoolDesignProfile, BrandDesignDNA };

export interface DesignSchool {
  key: string;
  name: string;
  atoms: SchoolAtoms;
  designProfile: SchoolDesignProfile;
  compositionDefault: string;
  color: string;
  specimenCount?: number;
  atomCoverage?: string;
}

export interface DesignSchoolAffinity {
  schoolKey: string;
  schoolName: string;
  score: number;
  label: string;
  color: string;
}

export const DESIGN_SCHOOL_KEYS = [
  "swiss",
  "bauhaus",
  "modernist_poster",
  "minimal_product",
  "luxury_fashion_editorial",
  "japanese_minimal",
  "information_design",
  "editorial_magazine",
  "brutalist_web",
  "anti_design_diy",
  "folk_vernacular",
  "streetwear_graphic",
  "y2k_futurist",
  "tactical_utility",
  "corporate_systematic",
  "organic_expressive",
  "craft_artisan",
  "midcentury_modern",
  "memphis_postmodern",
  "letterpress_hand_set",
] as const;

export type DesignSchoolKey = (typeof DESIGN_SCHOOL_KEYS)[number];

const HTTP_ENABLED = easelApiConfig.isDesignSchoolsHttp;

function safeError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const DesignSchoolService = {
  // === Full School Directory ===

  getDesignSchools(): DesignSchool[] {
    return DESIGN_SCHOOL_KEYS.map((key) => {
      const atoms = SCHOOL_ATOMS[key];
      const profile = SCHOOL_DESIGN_PROFILES[key];
      return {
        key,
        name: atoms.name,
        atoms,
        designProfile: profile,
        compositionDefault: getCompositionForSchool(key),
        color: getSchoolColor(key),
      };
    });
  },

  getDesignSchool(key: string): DesignSchool | null {
    const atoms = SCHOOL_ATOMS[key];
    const profile = SCHOOL_DESIGN_PROFILES[key];
    if (!atoms || !profile) return null;

    return {
      key,
      name: atoms.name,
      atoms,
      designProfile: profile,
      compositionDefault: getCompositionForSchool(key),
      color: getSchoolColor(key),
    };
  },

  async listDesignSchools(): Promise<ApiListResult<DesignSchool>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiListResult<DesignSchool>>("/v1/design-schools");
      } catch (error) {
        return { data: [], error: safeError(error, "Could not load design schools."), count: 0 };
      }
    }

    const data = this.getDesignSchools();
    return { data, error: null, count: data.length };
  },

  async readDesignSchool(key: string): Promise<ApiResult<DesignSchool>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<DesignSchool>>(`/v1/design-schools/${key}`);
      } catch (error) {
        return { data: null, error: safeError(error, "Could not load design school.") };
      }
    }

    return { data: this.getDesignSchool(key), error: null };
  },

  async createDesignSchool(
    payload: Partial<DesignSchool>
  ): Promise<ApiResult<DesignSchool>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<DesignSchool>>("/v1/design-schools", {
          method: "POST",
          body: payload,
        });
      } catch (error) {
        return { data: null, error: safeError(error, "Could not save design school.") };
      }
    }

    return { data: null, error: "Design school creation is not supported in supabase mode." };
  },

  async updateDesignSchool(
    key: string,
    payload: Partial<DesignSchool>
  ): Promise<ApiResult<DesignSchool>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<DesignSchool>>(`/v1/design-schools/${key}`, {
          method: "PATCH",
          body: payload,
        });
      } catch (error) {
        return { data: null, error: safeError(error, "Could not save design school.") };
      }
    }

    return { data: null, error: "Design school updates are not supported in supabase mode." };
  },

  async deleteDesignSchool(key: string): Promise<ApiResult<{ success: boolean }>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<{ success: boolean }>>(`/v1/design-schools/${key}`, {
          method: "DELETE",
        });
      } catch (error) {
        return { data: null, error: safeError(error, "Could not update design school status.") };
      }
    }

    return { data: null, error: "Design school deletion is not supported in supabase mode." };
  },

  // === Brand DNA Affinity Scoring ===

  scoreSchoolsForBrand(dna: BrandDesignDNA | null | undefined): DesignSchoolAffinity[] {
    const results: DesignSchoolAffinity[] = DESIGN_SCHOOL_KEYS.map((key) => {
      const score = scoreSchoolAffinity(dna, key);
      const { label, color } = getAffinityLabel(score);
      return {
        schoolKey: key,
        schoolName: SCHOOL_ATOMS[key]?.name || key,
        score,
        label,
        color,
      };
    });

    return results.sort((a, b) => b.score - a.score);
  },

  getTopSchoolsForBrand(
    dna: BrandDesignDNA | null | undefined,
    count = 5
  ): DesignSchoolAffinity[] {
    return this.scoreSchoolsForBrand(dna).slice(0, count);
  },

  // === Composition Detection from Imagery ===

  getCompositionForSchool(key: string): string {
    return getCompositionForSchool(key);
  },

  getSchoolColor(key: string): string {
    return getSchoolColor(key);
  },

  // === Atom Taxonomy ===

  getAtomCategories(): Record<string, string> {
    return {
      composition_bias: "Composition Bias",
      density: "Layout Density",
      typography: "Typography",
      color: "Color Strategy",
      imagery: "Imagery Style",
      cta: "Call-to-Action",
      logo: "Logo Placement",
      device: "Decorative Devices",
    };
  },

  getAllAtomValues(): Record<string, string[]> {
    return {
      composition_bias: ["modular_grid", "edge_anchored", "asymmetric", "poster_stack", "grid_broken", "centered_symmetric"],
      density: ["balanced", "sparse", "dense", "maximal"],
      typography: ["restrained_geometric", "loose_small_editorial", "tight_stacked_display", "mixed_weight_aggressive", "utility_monospace"],
      color: ["accent_only", "monochromatic_restraint", "duotone_field", "high_contrast_blocks", "soft_tonal_layers"],
      imagery: ["editorial_crop", "full_bleed_background", "duotone_image", "illustration_system", "abstract_shapes", "no_imagery", "product_cutout", "lifestyle_context", "flat_lay_composition", "model_photography", "macro_detail", "multi_product_group"],
      cta: ["quiet_bottom_rail", "text_link", "edge_tab", "embedded_signature", "prominent_button", "badge_cta"],
      logo: ["small_confident_corner", "header_anchored", "signature_bottom", "large_brand_mark", "stamp_overlay"],
      device: ["editorial_hairline", "column_rule", "numeric_overlay", "oversized_punctuation", "letterform_motif", "negative_third", "text_as_pattern", "stamped_initials", "brand_vector_corner", "corner_frame"],
    };
  },

  // === Design Profile Querying ===

  getSchoolsByDensity(density: string): DesignSchool[] {
    return this.getDesignSchools().filter(
      (s) => s.designProfile.layoutDensity === density
    );
  },

  getSchoolsByMood(mood: string): DesignSchool[] {
    const lower = mood.toLowerCase();
    return this.getDesignSchools().filter((s) =>
      s.designProfile.moodTags.some((t) => t.toLowerCase().includes(lower))
    );
  },

  getSchoolsByPhotography(photographyDriven: boolean): DesignSchool[] {
    return this.getDesignSchools().filter(
      (s) => s.designProfile.photographyDriven === photographyDriven
    );
  },

  getSchoolsByIllustration(illustrationHeavy: boolean): DesignSchool[] {
    return this.getDesignSchools().filter(
      (s) => s.designProfile.illustrationHeavy === illustrationHeavy
    );
  },

  // === School Palettes and Fonts ===

  getSchoolPalette(key: string): string[] {
    return SCHOOL_ATOMS[key]?.palette || [];
  },

  getSchoolFonts(key: string): { headline: string; body: string; meta: string } | null {
    return SCHOOL_ATOMS[key]?.fonts || null;
  },

  // === Specimen Counts (to be enriched from DB) ===

  enrichWithCounts(
    schools: DesignSchool[],
    counts: Record<string, number>
  ): DesignSchool[] {
    return schools.map((s) => ({
      ...s,
      specimenCount: counts[s.key] || 0,
      atomCoverage: counts[s.key] ? this._coverageLabel(counts[s.key]) : "unknown",
    }));
  },

  _coverageLabel(count: number): string {
    if (count >= 50) return "rich";
    if (count >= 20) return "healthy";
    if (count >= 10) return "adequate";
    if (count >= 5) return "thin";
    return "seed";
  },
};
