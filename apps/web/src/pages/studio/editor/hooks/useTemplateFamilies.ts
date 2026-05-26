import { useState, useEffect, useCallback } from "react";
import { supabase, checkDbReachable } from "@/lib/supabase";

export interface TemplateFamily {
  id: number;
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

  const fetchFamilies = useCallback(async () => {
    setLoading(true);
    try {
      // Skip the query entirely if we know DB isn't reachable (e.g. preview mode)
      const reachable = await checkDbReachable();
      if (!reachable) {
        setFamilies([]);
        setLoading(false);
        return;
      }

      let query = supabase
        .from("studio_template_families")
        .select("id, family_key, display_name, composition_type, color_mode, typography_mode, entity_type, format")
        .eq("status", "active")
        .order("sort_order", { ascending: true });

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      } else {
        query = query.is("organization_id", null);
      }

      const { data, error } = await query;
      if (error) {
        setFamilies([]);
      } else {
        setFamilies(
          (data || []).map((row: Record<string, unknown>) => ({
            id: Number(row.id),
            family_key: String(row.family_key || ""),
            display_name: String(row.display_name || ""),
            composition_type: String(row.composition_type || ""),
            color_mode: String(row.color_mode || ""),
            typography_mode: String(row.typography_mode || ""),
            entity_type: String(row.entity_type || ""),
            format: String(row.format || ""),
          }))
        );
      }
    } catch {
      // Network-level fetch failure (common in preview/read-only environments)
      // Silently degrade with empty families — the UI handles this gracefully
      setFamilies([]);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchFamilies();
  }, [fetchFamilies]);

  return { families, loading, refetch: fetchFamilies };
}