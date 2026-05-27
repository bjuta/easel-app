import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";
import {
  computeDNAMatch,
  entityTypeToContentTypes,
  compositionToIntents,
  getMatchTier,
  type DNAMatchResult,
} from "../dnaMatchEngine";

export interface EaselTemplateFamily {
  id: number;
  organization_id: number | null;
  display_name: string;
  description: string;
  composition_type: string;
  format: string;
  entity_type: string;
  color_mode: string;
  typography_mode: string;
  composition_rules: Record<string, unknown>;
  typography_rules: Record<string, unknown>;
  sort_order: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface DNATemplateCard {
  id: string;
  familyId: number;
  name: string;
  description: string;
  composition: string;
  format: string;
  entityType: string;
  colorMode: string;
  typographyMode: string;
  compositionRules: Record<string, unknown>;
  typographyRules: Record<string, unknown>;
  sortOrder: number;
  dnaMatchScore: number;
  matchTier: "perfect" | "strong" | "good" | "weak" | "none";
  matchReasons: string[];
  provenanceSpecimens: DNAMatchResult["matchedSpecimens"];
  provenanceAtoms: DNAMatchResult["matchedAtoms"];
  supportedContentTypes: string[];
  supportedIntents: string[];
  industryTags: string[];
  styleTags: string[];
}

const HTTP_ENABLED = easelApiConfig.isTemplatesHttp;

function safeError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const TemplateService = {
  // === Template Families ===

  async getTemplateFamilies(
    orgId: number | null
  ): Promise<ApiListResult<EaselTemplateFamily>> {
    if (HTTP_ENABLED) {
      const qs = orgId ? `?organizationId=${orgId}` : "";
      try {
        return await apiFetch<ApiListResult<EaselTemplateFamily>>(
          `/v1/templates/families${qs}`
        );
      } catch (error) {
        return { data: [], error: safeError(error, "Could not load template families."), count: 0 };
      }
    }

    const { data, error } = await easelClient.list<EaselTemplateFamily>(
      "studio_template_families",
      {
        eq: { status: "active" },
        orderColumn: "sort_order",
        orderAscending: true,
        limit: 200,
      }
    );

    if (error) return { data: [], error };

    // Filter org-owned + global templates
    const filtered = (data || []).filter(
      (f) => !f.organization_id || f.organization_id === orgId
    );

    return { data: filtered, error: null };
  },

  async getTemplateFamily(
    familyId: number
  ): Promise<ApiResult<EaselTemplateFamily>> {
    if (HTTP_ENABLED) {
      try {
        return await apiFetch<ApiResult<EaselTemplateFamily>>(
          `/v1/templates/families/${familyId}`
        );
      } catch (error) {
        return { data: null, error: safeError(error, "Could not load template family.") };
      }
    }

    return easelClient.get<EaselTemplateFamily>(
      "studio_template_families",
      familyId
    );
  },

  // === DNA-Matched Template Directory ===

  async getMatchedTemplates(
    orgId: number | null
  ): Promise<ApiListResult<DNATemplateCard>> {
    if (HTTP_ENABLED) {
      const qs = orgId ? `?organizationId=${orgId}` : "";
      try {
        return await apiFetch<ApiListResult<DNATemplateCard>>(
          `/v1/templates/matched${qs}`
        );
      } catch (error) {
        return { data: [], error: safeError(error, "Could not load matched templates."), count: 0 };
      }
    }

    try {
      // Fetch all pieces in parallel
      const [familiesRes, brandDNA, specimensRes, atomsRes] = await Promise.all([
        this.getTemplateFamilies(orgId),
        this._getBrandDNA(orgId),
        easelClient.list("admin_specimens", {
          eq: { status: "approved", founder_review_status: "approved" },
          limit: 500,
        }),
        easelClient.list("admin_library_atoms", { limit: 1000 }),
      ]);

      const families = familiesRes.data || [];
      const specimens = (specimensRes.data || []) as Record<string, unknown>[];
      const atoms = (atomsRes.data || []) as Record<string, unknown>[];

      const cards: DNATemplateCard[] = families.map((family) => {
        const match: DNAMatchResult = computeDNAMatch(
          family as unknown as Record<string, unknown>,
          brandDNA,
          specimens,
          atoms
        );

        const comp = family.composition_type || "default";
        const entity = family.entity_type || "universal";

        return {
          id: `tmpl-${family.id}`,
          familyId: family.id,
          name: family.display_name || "Untitled Template",
          description: family.description || "A production-ready template.",
          composition: comp,
          format: family.format || "feed",
          entityType: entity,
          colorMode: family.color_mode || "Clean Editorial White",
          typographyMode: family.typography_mode || "Mixed",
          compositionRules: family.composition_rules || {},
          typographyRules: family.typography_rules || {},
          sortOrder: family.sort_order || 0,
          dnaMatchScore: match.score,
          matchTier: getMatchTier(match.score),
          matchReasons: match.reasons,
          provenanceSpecimens: match.matchedSpecimens,
          provenanceAtoms: match.matchedAtoms,
          supportedContentTypes: entityTypeToContentTypes(entity),
          supportedIntents: compositionToIntents(comp),
          industryTags: match.industryTags.length > 0 ? match.industryTags : [entity],
          styleTags: match.styleTags.length > 0 ? match.styleTags : ["Universal"],
        };
      });

      // Sort by DNA score descending, then sort order
      cards.sort((a, b) => {
        if (b.dnaMatchScore !== a.dnaMatchScore) return b.dnaMatchScore - a.dnaMatchScore;
        return a.sortOrder - b.sortOrder;
      });

      return { data: cards, error: null };
    } catch (err) {
      return { data: [], error: err instanceof Error ? err.message : "Failed to load templates" };
    }
  },

  // === AI Copy Generation ===

  async generateCopy(payload: {
    dna_preset: string;
    source_content: string;
    target_format: string;
  }): Promise<ApiResult<{ generated_copy: string }>> {
    return easelClient.invokeFunction("generate-copy", payload);
  },

  async analyzeCopy(text: string): Promise<ApiResult<Record<string, unknown>>> {
    return easelClient.invokeFunction("analyze-copy", { text });
  },

  // === Auto-Layout ===

  async suggestLayouts(
    contentProfile: Record<string, unknown>
  ): Promise<ApiResult<{ layouts: unknown[] }>> {
    return easelClient.invokeFunction("auto-layout", contentProfile);
  },

  // === Private helpers ===

  async _getBrandDNA(
    orgId: number | null
  ): Promise<Record<string, unknown> | null> {
    if (!orgId) return null;

    const { data } = await easelClient.list("studio_brand_rulebooks", {
      eq: { organization_id: orgId },
      limit: 1,
    });

    if (data && data.length > 0) return data[0] as Record<string, unknown>;
    return null;
  },
};
