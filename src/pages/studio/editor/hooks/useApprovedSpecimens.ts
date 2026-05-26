import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import SCHOOL_ATOMS from "@/pages/studio/admin/design-library/lib/schoolAtoms";

export interface SpecimenAtom {
  axis: string;
  value: string;
  evidence: string;
  strength: "primary" | "secondary" | "tertiary";
  confidence: number;
}

export interface ApprovedSpecimen {
  id: string;
  title: string;
  primaryDiscipline: string;
  format: string | null;
  atoms: SpecimenAtom[];
  layoutFamily: string | null;
  previewUrl: string | null;
}

// Map specimen disciplines (from extracted_atoms corpus) to SCHOOL_ATOMS keys
const DISCIPLINE_TO_SCHOOL: Record<string, string> = {
  minimalism: "minimal_product",
  "japanese-minimal": "japanese_minimal",
  editorial: "editorial_magazine",
  "luxury-editorial": "luxury_fashion_editorial",
  "data-signal": "information_design",
  corporate: "corporate_systematic",
  "warm-organic": "organic_expressive",
  craft: "craft_artisan",
  folk: "folk_vernacular",
  brutalist: "brutalist_web",
  memphis: "memphis_postmodern",
  y2k: "y2k_futurist",
  tactical: "tactical_utility",
  streetwear: "streetwear_graphic",
  midcentury: "midcentury_modern",
  modernist: "modernist_poster",
  bauhaus: "bauhaus",
  swiss: "swiss",
  letterpress: "letterpress_hand_set",
  "anti-design": "anti_design_diy",
};

export function disciplineToSchoolKey(discipline: string): string | null {
  const lower = discipline.toLowerCase().trim();

  // Exact match against SCHOOL_ATOMS keys
  if (SCHOOL_ATOMS[lower]) return lower;

  // Mapped discipline
  const mapped = DISCIPLINE_TO_SCHOOL[lower];
  if (mapped && SCHOOL_ATOMS[mapped]) return mapped;

  // Fuzzy: contains
  for (const key of Object.keys(SCHOOL_ATOMS)) {
    const normalised = key.replace(/_/g, "");
    if (lower.includes(normalised) || normalised.includes(lower)) return key;
  }

  return null;
}

export function getSchoolNameForDiscipline(discipline: string): string {
  const key = disciplineToSchoolKey(discipline);
  if (key) return SCHOOL_ATOMS[key]?.name || key;
  return discipline;
}

export function useApprovedSpecimens() {
  const [specimens, setSpecimens] = useState<ApprovedSpecimen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSpecimens = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: dbError } = await supabase
      .from("admin_specimens")
      .select(
        "id, title, primary_discipline, format, extracted_atoms, corrected_atoms, layout_family, preview_url"
      )
      .eq("status", "approved")
      .eq("founder_review_status", "approved");

    if (dbError) {
      setError(dbError.message);
      setLoading(false);
      return;
    }

    const mapped: ApprovedSpecimen[] = (data || []).map((row: Record<string, unknown>) => {
      const extracted = (row.extracted_atoms as SpecimenAtom[]) || [];
      const corrected = (row.corrected_atoms as SpecimenAtom[]) || [];
      const atoms = corrected.length > 0 ? corrected : extracted;

      return {
        id: String(row.id),
        title: String(row.title || "Untitled"),
        primaryDiscipline: String(row.primary_discipline || ""),
        format: row.format ? String(row.format) : null,
        atoms,
        layoutFamily: row.layout_family ? String(row.layout_family) : null,
        previewUrl: row.preview_url ? String(row.preview_url) : null,
      };
    });

    setSpecimens(mapped);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSpecimens();
  }, [fetchSpecimens]);

  // Group specimens by discipline for the UI
  const disciplines = Array.from(
    new Set(specimens.map((s) => s.primaryDiscipline).filter(Boolean))
  ).map((d) => ({
    discipline: d,
    schoolKey: disciplineToSchoolKey(d),
    schoolName: getSchoolNameForDiscipline(d),
    specimens: specimens.filter((s) => s.primaryDiscipline === d),
  }));

  return {
    specimens,
    disciplines,
    loading,
    error,
    refetch: fetchSpecimens,
  };
}