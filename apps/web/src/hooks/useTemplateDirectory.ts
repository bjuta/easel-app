import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import {
  computeDNAMatch,
  entityTypeToContentTypes,
  compositionToIntents,
  getMatchTier,
  getTierLabel,
  type DNAMatchResult,
} from "@/lib/dnaMatchEngine";

// Re-export types for backward compatibility
export type { DNAMatchResult };
export { getTierLabel };

// ─── Types ───────────────────────────────────────────────────────────

export interface ProvenanceAtom {
  id: string;
  axis: string;
  value: string;
  label: string;
  confidence: number;
  disciplineTags: string[];
  role: string;
}

export interface ProvenanceSpecimen {
  id: string;
  title: string;
  primaryDiscipline: string;
  format: string | null;
  previewUrl: string | null;
  matchScore: number;
  atoms: ProvenanceAtom[];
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

  provenanceSpecimens: ProvenanceSpecimen[];
  provenanceAtoms: ProvenanceAtom[];

  supportedContentTypes: string[];
  supportedIntents: string[];
  industryTags: string[];
  styleTags: string[];
}

interface UseTemplateDirectoryResult {
  templates: DNATemplateCard[];
  loading: boolean;
  error: string | null;
  hasBrandDNA: boolean;
  hasSpecimens: boolean;
  hasTemplateFamilies: boolean;
  refetch: () => void;
}

// ─── Hook ────────────────────────────────────────────────────────────

export function useTemplateDirectory(
  organizationId: number | null
): UseTemplateDirectoryResult {
  const [templates, setTemplates] = useState<DNATemplateCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasBrandDNA, setHasBrandDNA] = useState(false);
  const [hasSpecimens, setHasSpecimens] = useState(false);
  const [hasTemplateFamilies, setHasTemplateFamilies] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // 1. Fetch brand rulebook
      let brandDNA: Record<string, unknown> | null = null;
      if (organizationId) {
        const { data: rbData } = await supabase
          .from("studio_brand_rulebooks")
          .select("*")
          .eq("organization_id", organizationId)
          .maybeSingle();
        if (rbData) {
          brandDNA = rbData as Record<string, unknown>;
          setHasBrandDNA(true);
        } else {
          setHasBrandDNA(false);
        }
      } else {
        setHasBrandDNA(false);
      }

      // 2. Fetch template families (org + global)
      let familyQuery = supabase
        .from("studio_template_families")
        .select("*")
        .eq("status", "active")
        .order("sort_order", { ascending: true });

      if (organizationId) {
        familyQuery = familyQuery.or(
          `organization_id.eq.${organizationId},organization_id.is.null`
        );
      } else {
        familyQuery = familyQuery.is("organization_id", null);
      }

      const { data: familiesData, error: familiesError } = await familyQuery;
      if (familiesError) throw familiesError;

      const families = (familiesData || []) as Record<string, unknown>[];
      setHasTemplateFamilies(families.length > 0);

      // 3. Fetch approved specimens
      const { data: specimensData, error: specimensError } = await supabase
        .from("admin_specimens")
        .select(
          "id, title, primary_discipline, format, layout_family, preview_url, industry_context, intended_use_case, extracted_atoms, corrected_atoms, discipline_tags"
        )
        .eq("status", "approved")
        .eq("founder_review_status", "approved");

      if (specimensError) throw specimensError;

      const specimens = (specimensData || []) as Record<string, unknown>[];
      setHasSpecimens(specimens.length > 0);

      // 4. Fetch atoms
      const { data: atomsData, error: atomsError } = await supabase
        .from("admin_library_atoms")
        .select("id, axis, value, label, specimen_ids, discipline_tags, role, confidence");

      if (atomsError) throw atomsError;

      const atoms = (atomsData || []) as Record<string, unknown>[];

      // 5. Compute matched templates
      const cards: DNATemplateCard[] = families.map((family) => {
        const match = computeDNAMatch(family, brandDNA, specimens, atoms);
        const comp = String(family.composition_type || "default");
        const entity = String(family.entity_type || "universal");

        return {
          id: `tmpl-${family.id}`,
          familyId: Number(family.id),
          name: String(family.display_name || "Untitled Template"),
          description: String(
            family.description || "A production-ready template for your brand."
          ),
          composition: comp,
          format: String(family.format || "feed"),
          entityType: entity,
          colorMode: String(family.color_mode || "Clean Editorial White"),
          typographyMode: String(family.typography_mode || "Mixed"),
          compositionRules: (family.composition_rules as Record<string, unknown>) || {},
          typographyRules: (family.typography_rules as Record<string, unknown>) || {},
          sortOrder: Number(family.sort_order || 0),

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

      cards.sort((a, b) => {
        if (b.dnaMatchScore !== a.dnaMatchScore) {
          return b.dnaMatchScore - a.dnaMatchScore;
        }
        return a.sortOrder - b.sortOrder;
      });

      setTemplates(cards);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return useMemo(
    () => ({
      templates,
      loading,
      error,
      hasBrandDNA,
      hasSpecimens,
      hasTemplateFamilies,
      refetch: fetchTemplates,
    }),
    [templates, loading, error, hasBrandDNA, hasSpecimens, hasTemplateFamilies, fetchTemplates]
  );
}