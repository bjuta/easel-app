// ─── Content type mapping ─────────────────────────────────────────────

function entityTypeToContentTypes(entityType: string): string[] {
  const map: Record<string, string[]> = {
    product: ["launch", "article"],
    brand: ["article", "launch", "event"],
    editorial: ["article", "report"],
    campaign: ["launch", "event", "article"],
    category: ["article", "report"],
    recipe: ["article", "brief"],
    fashion: ["launch", "article", "event"],
    tech: ["launch", "article", "brief"],
    travel: ["article", "event"],
    education: ["article", "brief", "report"],
    wellness: ["article", "brief", "event"],
    food: ["article", "event", "brief"],
    event: ["event"],
    universal: ["article", "launch", "event", "report", "brief"],
  };
  return map[entityType.toLowerCase()] || ["article"];
}

function compositionToIntents(composition: string): string[] {
  const map: Record<string, string[]> = {
    announcement_banner: ["Signal", "Celebrate", "Introduce"],
    editorial_split: ["Introduce", "Explain", "Signal"],
    editorial_essay: ["Explain", "Archive", "Signal"],
    hero_text_bottom: ["Signal", "Invite", "Celebrate"],
    numbered_list: ["Signal", "Archive", "Explain"],
    event_card: ["Invite", "Signal", "Celebrate"],
    report_summary: ["Explain", "Signal", "Archive"],
    brief_highlight: ["Explain", "Invite", "Signal"],
    product_showcase: ["Introduce", "Invite", "Celebrate"],
    new_arrivals_grid: ["Introduce", "Celebrate"],
    object_grid: ["Introduce", "Signal"],
    quote_card: ["Signal", "Celebrate", "Introduce"],
    text_overlay: ["Signal", "Celebrate"],
    centered_minimal: ["Signal", "Invite", "Archive"],
    playlist_cover: ["Introduce", "Archive", "Celebrate"],
    default: ["Signal", "Introduce", "Explain"],
  };
  return map[composition.toLowerCase()] || map.default;
}

export type MatchTier = "perfect" | "strong" | "good" | "weak" | "none";

export function getMatchTier(score: number): MatchTier {
  if (score >= 85) return "perfect";
  if (score >= 65) return "strong";
  if (score >= 45) return "good";
  if (score >= 20) return "weak";
  return "none";
}

export function getTierLabel(tier: MatchTier): string {
  switch (tier) {
    case "perfect":
      return "Perfect DNA Match";
    case "strong":
      return "Strong DNA Match";
    case "good":
      return "Good Match";
    case "weak":
      return "Partial Match";
    default:
      return "Generic Template";
  }
}

export interface ProvenanceAtom {
  id?: string;
  axis: string;
  value: string;
  label?: string;
  confidence?: number;
  disciplineTags?: string[];
  role?: string;
}

export interface ProvenanceSpecimen {
  id: string;
  title?: string;
  previewUrl?: string;
  primary_discipline?: string;
  primaryDiscipline?: string;
  matchScore?: number;
  format?: string;
  score?: number;
  atoms?: ProvenanceAtom[];
}

export interface DNAMatchResult {
  score: number;
  reasons: string[];
  matchedSpecimens: ProvenanceSpecimen[];
  matchedAtoms: ProvenanceAtom[];
  industryTags: string[];
  styleTags: string[];
}

/**
 * Compute how well a template family matches a given brand DNA + specimens + atoms.
 * This is used both in useTemplateDirectory (hook) and in brand-config live preview.
 */
export function computeDNAMatch(
  family: Record<string, unknown>,
  brandDNA: Record<string, unknown> | null,
  specimens: Record<string, unknown>[],
  atoms: Record<string, unknown>[]
): DNAMatchResult {
  const reasons: string[] = [];
  let score = 10;
  const matchedSpecimens: ProvenanceSpecimen[] = [];
  const allMatchedAtoms: ProvenanceAtom[] = [];
  const industryTags = new Set<string>();
  const styleTags = new Set<string>();

  const familyComposition = String(family.composition_type || "").toLowerCase();
  const familyFormat = String(family.format || "").toLowerCase();
  const familyEntity = String(family.entity_type || "").toLowerCase();

  const brandIndustry = String(
    (brandDNA?.industry_category as string) || ""
  ).toLowerCase();
  if (brandIndustry) {
    industryTags.add(brandIndustry);
    if (familyEntity === brandIndustry || familyEntity.includes(brandIndustry)) {
      score += 25;
      reasons.push(`Industry-aligned (${brandIndustry})`);
    }
  }

  // Design preferences
  const designPrefs = brandDNA?.design_preferences as
    | Record<string, unknown>
    | undefined;
  const prefTraits: string[] = [];
  if (designPrefs) {
    const layoutDensity = String(designPrefs.layout_density || "").toLowerCase();
    const minimalMaximal = String(designPrefs.minimal_vs_maximal || "").toLowerCase();
    const iconStyle = String(designPrefs.icon_style || "").toLowerCase();
    const illustration = String(designPrefs.illustration_preference || "").toLowerCase();
    if (layoutDensity) prefTraits.push(layoutDensity);
    if (minimalMaximal) prefTraits.push(minimalMaximal);
    if (iconStyle) prefTraits.push(iconStyle);
    if (illustration) prefTraits.push(illustration);
  }

  // Visual identity mood descriptors
  const visualIdentity = brandDNA?.visual_identity as
    | Record<string, unknown>
    | undefined;
  const moodDescriptors = (visualIdentity?.mood_descriptors as string[]) || [];
  const photographyStyle = String(visualIdentity?.photography_style || "").toLowerCase();
  if (photographyStyle) prefTraits.push(photographyStyle);

  // Specimen matching
  for (const sp of specimens) {
    let specimenScore = 0;
    const spId = String(sp.id || "");
    const spTitle = String(sp.title || "Untitled");
    const spDiscipline = String(sp.primary_discipline || "").toLowerCase();
    const spFormat = String(sp.format || "").toLowerCase();
    const spLayoutFamily = String(sp.layout_family || "").toLowerCase();
    const spIndustry = String(sp.industry_context || "").toLowerCase();
    const spUseCase = String(sp.intended_use_case || "").toLowerCase();
    const spPreview = sp.preview_url ? String(sp.preview_url) : null;

    const spDisciplineTags = ((sp.discipline_tags as string[]) || []).map((t) =>
      t.toLowerCase()
    );

    if (spFormat && spFormat === familyFormat) specimenScore += 10;
    if (
      spLayoutFamily &&
      (spLayoutFamily === familyComposition ||
        familyComposition.includes(spLayoutFamily) ||
        spLayoutFamily.includes(familyComposition))
    ) {
      specimenScore += 15;
    }
    if (spIndustry && spIndustry === brandIndustry) {
      specimenScore += 20;
      industryTags.add(spIndustry);
    } else if (spIndustry) {
      industryTags.add(spIndustry);
    }
    if (spUseCase && spUseCase === familyEntity) specimenScore += 10;

    for (const trait of prefTraits) {
      if (
        spDiscipline.includes(trait) ||
        spDisciplineTags.some((t) => t.includes(trait) || trait.includes(t))
      ) {
        specimenScore += 8;
      }
    }

    for (const mood of moodDescriptors.map((m) => m.toLowerCase())) {
      if (
        spDiscipline.includes(mood) ||
        spDisciplineTags.some((t) => t.includes(mood) || mood.includes(t))
      ) {
        specimenScore += 5;
      }
    }

    if (specimenScore > 0) {
      const spAtoms: ProvenanceAtom[] = [];
      const extracted = (sp.extracted_atoms as Record<string, unknown>[]) || [];
      const corrected = (sp.corrected_atoms as Record<string, unknown>[]) || [];
      const atomSource = corrected.length > 0 ? corrected : extracted;

      for (const a of atomSource) {
        const atomLabel = String(a.value || a.label || "");
        const atomAxis = String(a.axis || "");
        const atomConfidence = Number(a.confidence || 0.5);
        const atomDisciplines = ((a.discipline_tags as string[]) || []).map((t) =>
          t.toLowerCase()
        );

        if (atomLabel) {
          spAtoms.push({
            id: `${spId}-${atomAxis}-${atomLabel}`,
            axis: atomAxis,
            value: atomLabel,
            label: atomLabel,
            confidence: atomConfidence,
            disciplineTags: atomDisciplines,
            role: String(a.strength || "primary"),
          });
        }
      }

      const linkedAtoms = atoms.filter((at) => {
        const specimenIds = (at.specimen_ids as string[]) || [];
        return specimenIds.includes(spId);
      });

      for (const la of linkedAtoms) {
        const laLabel = String(la.value || la.label || "");
        if (laLabel) {
          spAtoms.push({
            id: String(la.id || `${spId}-${laLabel}`),
            axis: String(la.axis || ""),
            value: laLabel,
            label: laLabel,
            confidence: Number(la.confidence || 0.5),
            disciplineTags: ((la.discipline_tags as string[]) || []).map((t) =>
              t.toLowerCase()
            ),
            role: String(la.role || "positive"),
          });
        }
      }

      const seen = new Set<string>();
      const uniqueAtoms = spAtoms.filter((a) => {
        const key = `${a.axis}-${a.value}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      specimenScore += uniqueAtoms.reduce((sum, a) => sum + a.confidence * 5, 0);

      if (specimenScore >= 10) {
        matchedSpecimens.push({
          id: spId,
          title: spTitle,
          primaryDiscipline: spDiscipline,
          format: sp.format ? String(sp.format) : null,
          previewUrl: spPreview,
          matchScore: Math.round(specimenScore),
          atoms: uniqueAtoms.slice(0, 6),
        });

        allMatchedAtoms.push(...uniqueAtoms);
        if (spDiscipline) styleTags.add(spDiscipline);
        spDisciplineTags.forEach((t) => styleTags.add(t));
      }
    }
  }

  matchedSpecimens.sort((a, b) => b.matchScore - a.matchScore);

  if (matchedSpecimens.length > 0) {
    score += Math.min(matchedSpecimens[0].matchScore, 40);
    reasons.push(
      `Backed by ${matchedSpecimens.length} design specimen${matchedSpecimens.length > 1 ? "s" : ""}`
    );
  }

  if (allMatchedAtoms.length > 0) {
    score += Math.min(allMatchedAtoms.length * 2, 20);
    reasons.push(
      `${allMatchedAtoms.length} design atom${allMatchedAtoms.length > 1 ? "s" : ""} demonstrated`
    );
  }

  score = Math.min(score, 100);

  const atomMap = new Map<string, ProvenanceAtom>();
  for (const a of allMatchedAtoms) {
    const key = `${a.axis}-${a.value}`;
    const existing = atomMap.get(key);
    if (!existing || existing.confidence < a.confidence) {
      atomMap.set(key, a);
    }
  }

  return {
    score: Math.round(score),
    reasons: reasons.length > 0 ? reasons : ["Template family available"],
    matchedSpecimens: matchedSpecimens.slice(0, 3),
    matchedAtoms: Array.from(atomMap.values()).slice(0, 8),
    industryTags: Array.from(industryTags),
    styleTags: Array.from(styleTags),
  };
}

export { entityTypeToContentTypes, compositionToIntents };