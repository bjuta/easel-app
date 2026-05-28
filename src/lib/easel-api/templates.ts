import { easelClient } from "./client";
import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";
import {
  compositionToIntents,
  entityTypeToContentTypes,
  getMatchTier,
  type DNAMatchResult,
} from "../dnaMatchEngine";

export interface EaselTemplateFamily {
  id: string | number;
  organization_id: string | number | null;
  family_key: string;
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
  familyId: string | number;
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

function safeError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function metadataValue(row: Record<string, unknown>, key: string): unknown {
  const metadata = row.metadata;
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    return (metadata as Record<string, unknown>)[key];
  }
  return undefined;
}

function rowValue(row: Record<string, unknown>, snakeKey: string, camelKey?: string): unknown {
  return row[snakeKey] ?? (camelKey ? row[camelKey] : undefined) ?? metadataValue(row, snakeKey) ?? (camelKey ? metadataValue(row, camelKey) : undefined);
}

function normalizeRules(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}


function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function normalizeMatchedSpecimens(value: unknown): DNAMatchResult["matchedSpecimens"] {
  return Array.isArray(value) ? value as DNAMatchResult["matchedSpecimens"] : [];
}

function normalizeMatchedAtoms(value: unknown): DNAMatchResult["matchedAtoms"] {
  return Array.isArray(value) ? value as DNAMatchResult["matchedAtoms"] : [];
}

function normalizeTemplateCard(row: Record<string, unknown>): DNATemplateCard {
  const family = normalizeTemplateFamily(row);
  const score = Number(rowValue(row, "dnaMatchScore", "dnaMatchScore") ?? rowValue(row, "dna_match_score", "dnaMatchScore") ?? 0);
  return {
    id: String(row.id || `tmpl-${family.id}`),
    familyId: (rowValue(row, "familyId", "familyId") as string | number | undefined) ?? family.id,
    name: String(rowValue(row, "name") || family.display_name || "Untitled Template"),
    description: String(row.description || family.description || "A production-ready template."),
    composition: String(rowValue(row, "composition") || family.composition_type || "default"),
    format: String(rowValue(row, "format") || family.format || "feed"),
    entityType: String(rowValue(row, "entityType", "entityType") || rowValue(row, "entity_type", "entityType") || family.entity_type || "universal"),
    colorMode: String(rowValue(row, "colorMode", "colorMode") || rowValue(row, "color_mode", "colorMode") || family.color_mode || "Clean Editorial White"),
    typographyMode: String(rowValue(row, "typographyMode", "typographyMode") || rowValue(row, "typography_mode", "typographyMode") || family.typography_mode || "Mixed"),
    compositionRules: normalizeRules(rowValue(row, "compositionRules", "compositionRules") || rowValue(row, "composition_rules", "compositionRules") || family.composition_rules),
    typographyRules: normalizeRules(rowValue(row, "typographyRules", "typographyRules") || rowValue(row, "typography_rules", "typographyRules") || family.typography_rules),
    sortOrder: Number(rowValue(row, "sortOrder", "sortOrder") || rowValue(row, "sort_order", "sortOrder") || family.sort_order || 0),
    dnaMatchScore: score,
    matchTier: getMatchTier(score),
    matchReasons: stringArray(rowValue(row, "matchReasons", "matchReasons") || rowValue(row, "match_reasons", "matchReasons")),
    provenanceSpecimens: normalizeMatchedSpecimens(rowValue(row, "provenanceSpecimens", "provenanceSpecimens") || rowValue(row, "provenance_specimens", "provenanceSpecimens")),
    provenanceAtoms: normalizeMatchedAtoms(rowValue(row, "provenanceAtoms", "provenanceAtoms") || rowValue(row, "provenance_atoms", "provenanceAtoms")),
    supportedContentTypes: stringArray(rowValue(row, "supportedContentTypes", "supportedContentTypes") || rowValue(row, "supported_content_types", "supportedContentTypes") || entityTypeToContentTypes(family.entity_type)),
    supportedIntents: stringArray(rowValue(row, "supportedIntents", "supportedIntents") || rowValue(row, "supported_intents", "supportedIntents") || compositionToIntents(family.composition_type)),
    industryTags: stringArray(rowValue(row, "industryTags", "industryTags") || rowValue(row, "industry_tags", "industryTags")),
    styleTags: stringArray(rowValue(row, "styleTags", "styleTags") || rowValue(row, "style_tags", "styleTags")),
  };
}

function normalizeTemplateFamily(row: Record<string, unknown>): EaselTemplateFamily {
  const key = String(rowValue(row, "family_key", "key") || row.id || "");
  const displayName = String(rowValue(row, "display_name", "name") || key || "Untitled Template");
  return {
    id: (row.id as string | number | undefined) ?? key,
    organization_id: (rowValue(row, "organization_id", "organizationId") as string | number | null | undefined) ?? null,
    family_key: key,
    display_name: displayName,
    description: String(row.description || metadataValue(row, "description") || ""),
    composition_type: String(rowValue(row, "composition_type", "compositionType") || "default"),
    format: String(rowValue(row, "format") || "feed"),
    entity_type: String(rowValue(row, "entity_type", "entityType") || "universal"),
    color_mode: String(rowValue(row, "color_mode", "colorMode") || ""),
    typography_mode: String(rowValue(row, "typography_mode", "typographyMode") || ""),
    composition_rules: normalizeRules(rowValue(row, "composition_rules", "compositionRules")),
    typography_rules: normalizeRules(rowValue(row, "typography_rules", "typographyRules")),
    sort_order: Number(rowValue(row, "sort_order", "sortOrder") || 0),
    status: String(row.status || "active"),
    created_at: String(row.created_at || row.createdAt || ""),
    updated_at: String(row.updated_at || row.updatedAt || ""),
  };
}

export const TemplateService = {
  // === Template Families ===

  async getTemplateFamilies(
    orgId: number | string | null
  ): Promise<ApiListResult<EaselTemplateFamily>> {
    const qs = orgId ? `?organizationId=${encodeURIComponent(String(orgId))}` : "";
    try {
      const result = await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/templates/families${qs}`
      );
      const families = (result.data || []).map(normalizeTemplateFamily);
      return { data: families, error: result.error ?? null, count: result.count ?? families.length };
    } catch (error) {
      return { data: [], error: safeError(error, "Template family API unavailable."), count: 0 };
    }
  },

  async getTemplateFamily(
    familyId: number | string
  ): Promise<ApiResult<EaselTemplateFamily>> {
    try {
      const result = await apiFetch<ApiResult<Record<string, unknown>>>(
        `/v1/templates/families/${encodeURIComponent(String(familyId))}`
      );
      return { data: result.data ? normalizeTemplateFamily(result.data) : null, error: result.error ?? null };
    } catch (error) {
      return { data: null, error: safeError(error, "Template family API unavailable.") };
    }
  },

  // === DNA-Matched Template Directory ===

  async getMatchedTemplates(
    orgId: number | string | null
  ): Promise<ApiListResult<DNATemplateCard>> {
    const qs = orgId ? `?organizationId=${encodeURIComponent(String(orgId))}` : "";
    try {
      const result = await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/templates/matched${qs}`
      );
      const cards = (result.data || []).map(normalizeTemplateCard);
      return { data: cards, error: result.error ?? null, count: result.count ?? cards.length };
    } catch (error) {
      return { data: [], error: safeError(error, "Could not load matched templates."), count: 0 };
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
