import { useState, useEffect, useCallback } from "react";
import { TemplateService } from "@/lib/easel-api/templates";

export interface TemplateFamily {
  id: string | number;
  family_key: string;
  display_name: string;
  composition_type: string;
  color_mode: string;
  typography_mode: string;
  entity_type: string;
  format: string;
}

export function useTemplateFamilies(organizationId: number | null) {
  const [families, setFamilies] = useState<TemplateFamily[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFamilies = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await TemplateService.getTemplateFamilies(organizationId);
    if (result.error) {
      setFamilies([]);
      setError(result.error || "Template family API unavailable.");
      setLoading(false);
      return;
    }

    setFamilies(
      (result.data || []).map((row) => ({
        id: row.id,
        family_key: String(row.family_key || row.id || ""),
        display_name: row.display_name || "Untitled Template",
        composition_type: row.composition_type || "default",
        color_mode: row.color_mode || "",
        typography_mode: row.typography_mode || "",
        entity_type: row.entity_type || "universal",
        format: row.format || "feed",
      }))
    );
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchFamilies();
  }, [fetchFamilies]);

  return { families, loading, error, refetch: fetchFamilies };
}
