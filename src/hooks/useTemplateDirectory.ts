import { useState, useEffect, useCallback, useMemo } from "react";
import { TemplateService } from "@/lib/easel-api";
import type { DNATemplateCard } from "@/lib/easel-api/templates";
import { getTierLabel } from "@/lib/dnaMatchEngine";
import type { DNAMatchResult } from "@/lib/dnaMatchEngine";

// Re-export types for backward compatibility
export type { DNATemplateCard, DNAMatchResult };
export { getTierLabel };

interface UseTemplateDirectoryResult {
  templates: DNATemplateCard[];
  loading: boolean;
  error: string | null;
  hasBrandDNA: boolean;
  hasSpecimens: boolean;
  hasTemplateFamilies: boolean;
  refetch: () => void;
}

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

    const { data, error: fetchErr } = await TemplateService.getMatchedTemplates(organizationId);

    if (fetchErr) {
      setError(fetchErr);
      setLoading(false);
      return;
    }

    const cards = data || [];
    setTemplates(cards);
    setHasTemplateFamilies(cards.length > 0);
    setHasSpecimens(cards.some((c) => c.provenanceSpecimens.length > 0));
    setHasBrandDNA(cards.some((c) => c.dnaMatchScore > 0));
    setLoading(false);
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