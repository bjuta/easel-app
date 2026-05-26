import { useState, useMemo, useCallback } from "react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import SCHOOL_ATOMS, {
  getCompositionForSchool,
  getCompositionFromImageryAtoms,
  scoreSchoolAffinity,
  getAffinityLabel,
} from "@/pages/studio/admin/design-library/lib/schoolAtoms";
import type { EditorState } from "../../page";
import { useApprovedSpecimens, disciplineToSchoolKey } from "../hooks/useApprovedSpecimens";
import { useBrandRulebook } from "@/hooks/useBrandRulebook";
import { useTemplateFamilies } from "../hooks/useTemplateFamilies";
import { ArrowRight, Layers, ImageIcon } from "lucide-react";

interface DesignSchoolPickerProps {
  state: EditorState;
}

const ALL_SCHOOLS = Object.entries(SCHOOL_ATOMS)
  .map(([key, school]) => ({
    key,
    name: school.name,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** Convert SpecimenAtom array to a flat Record<string, string> for deterministic rendering */
function atomsToRecord(atoms: Array<{ axis: string; value: string }>): Record<string, string> {
  const record: Record<string, string> = {};
  atoms.forEach((a) => {
    if (a.axis && a.value) record[a.axis] = a.value;
  });
  return record;
}

export default function DesignSchoolPicker({ state }: DesignSchoolPickerProps) {
  const { organizationId } = useBrandConfig();
  const { specimens, disciplines, loading: specimensLoading } = useApprovedSpecimens();
  const { rulebook } = useBrandRulebook(organizationId);
  const { families } = useTemplateFamilies(organizationId);
  const [tab, setTab] = useState<"approved" | "all">("approved");
  const [expandedSchool, setExpandedSchool] = useState<string | null>(null);

  // Build brand DNA object for scoring
  const brandDNA = useMemo(() => {
    if (!rulebook || !rulebook.design_preferences) return null;
    return {
      layout_density: rulebook.design_preferences.layout_density,
      minimal_vs_maximal: rulebook.design_preferences.minimal_vs_maximal,
      whitespace_usage: rulebook.design_preferences.whitespace_usage,
      illustration_preference: rulebook.design_preferences.illustration_preference,
      icon_style: rulebook.design_preferences.icon_style,
      animation_style: rulebook.design_preferences.animation_style,
      photography_style: rulebook.visual_identity?.photography_style,
      mood_descriptors: rulebook.visual_identity?.mood_descriptors,
    } as import("@/pages/studio/admin/design-library/lib/schoolAtoms").BrandDesignDNA;
  }, [rulebook]);

  // Score all schools
  const scoredSchools = useMemo(() => {
    return ALL_SCHOOLS.map((s) => ({
      ...s,
      score: scoreSchoolAffinity(brandDNA, s.key),
    })).sort((a, b) => b.score - a.score);
  }, [brandDNA]);

  // Find the best matching template family for a given composition type
  const findMatchingFamily = useCallback(
    (compositionType: string) => {
      if (!families.length) return null;
      let match = families.find((f) => f.composition_type === compositionType);
      if (match) return match;
      const compWords = compositionType.split(/[_\-]/);
      match = families.find((f) =>
        compWords.some((w) => f.composition_type.includes(w))
      );
      return match || families[0] || null;
    },
    [families]
  );

  function handleSelectSchool(schoolKey: string) {
    state.setDesignSchool(schoolKey);
    state.setSpecimenMode(true);
    state.setSpecimenSeed(Math.floor(Math.random() * 1000000) + 1);
    state.setSelectedSpecimenId(null);
    state.setSelectedSpecimenAtoms(null);

    const targetComp = getCompositionForSchool(schoolKey);
    state.setCompositionType(targetComp);

    const family = findMatchingFamily(targetComp);
    if (family) {
      state.setTemplateFamily(family.display_name || family.family_key);
      state.setColorMode(family.color_mode || state.colorMode);
      state.setTypographyMode(family.typography_mode || state.typographyMode);
      state.setFormat(family.format || state.format);
      state.setOutputFormat(family.format || state.outputFormat);
    }
  }

  function handlePushSpecimen(specimen: (typeof specimens)[0]) {
    const schoolKey = disciplineToSchoolKey(specimen.primaryDiscipline) || "swiss";
    state.setDesignSchool(schoolKey);
    state.setSpecimenMode(true);
    state.setSelectedSpecimenId(specimen.id);
    state.setSelectedSpecimenAtoms(atomsToRecord(specimen.atoms));
    state.setSpecimenSeed(1); // Deterministic seed when using specific atoms

    // Extract imagery atoms from specimen for smart composition detection
    const imageryAtoms = specimen.atoms
      .filter((a) => a.axis === "imagery")
      .map((a) => a.value);

    // Smart image-type detection: imagery atoms → composition override
    const imageryComposition = getCompositionFromImageryAtoms(imageryAtoms, schoolKey);

    // Map layout family to composition type
    const targetComp = imageryComposition
      || (specimen.layoutFamily
        ? specimen.layoutFamily.replace(/_/g, "_")
        : getCompositionForSchool(schoolKey));
    state.setCompositionType(targetComp);

    // Use specimen title as headline if editor headline is generic
    if (!state.headline || state.headline === "The Future of Remote Collaboration") {
      state.setHeadline(specimen.title);
    }

    const family = findMatchingFamily(targetComp);
    if (family) {
      state.setTemplateFamily(family.display_name || family.family_key);
      state.setColorMode(family.color_mode || state.colorMode);
      state.setTypographyMode(family.typography_mode || state.typographyMode);
    }

    // Auto-set format from specimen
    if (specimen.format) {
      const fmt = specimen.format.replace(/:/g, "");
      state.setFormat(fmt);
      state.setOutputFormat(fmt);
    }
  }

  function handleToggleSpecimenMode() {
    const nextMode = !state.specimenMode;
    state.setSpecimenMode(nextMode);
    if (!nextMode && state.designSchool) {
      const targetComp = getCompositionForSchool(state.designSchool);
      state.setCompositionType(targetComp);
      const family = findMatchingFamily(targetComp);
      if (family) {
        state.setTemplateFamily(family.display_name || family.family_key);
        state.setColorMode(family.color_mode || state.colorMode);
        state.setTypographyMode(family.typography_mode || state.typographyMode);
      }
    }
  }

  const approvedSchoolKeys = Array.from(
    new Set(disciplines.map((d) => d.schoolKey).filter(Boolean) as string[])
  );

  // Sort approved schools by affinity too
  const approvedScored = useMemo(() => {
    return approvedSchoolKeys
      .map((key) => {
        const base = scoredSchools.find((s) => s.key === key);
        return {
          key,
          name: SCHOOL_ATOMS[key]?.name || key,
          score: base?.score ?? 0,
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [approvedSchoolKeys, scoredSchools]);

  return (
    <div className="space-y-3">
      {/* Specimen Mode toggle */}
      <button
        onClick={handleToggleSpecimenMode}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-colors cursor-pointer ${
          state.specimenMode
            ? "border-easel-green/40 bg-easel-green/5 text-easel-green"
            : "border-wk-softGrey bg-white text-wk-metaGrey hover:text-wk-ink"
        }`}
      >
        <span
          className={`w-3.5 h-3.5 rounded-full border-2 transition-colors ${
            state.specimenMode
              ? "bg-easel-green border-easel-green"
              : "border-wk-metaGrey/50"
          }`}
        />
        <span>
          {state.specimenMode
            ? `Specimen mode ON — ${(state.designSchool || "swiss").replace(/_/g, " ")}`
            : "Specimen mode OFF — standard compositions"}
        </span>
      </button>

      {/* Active specimen badge */}
      {state.selectedSpecimenId && (
        <div className="px-3 py-2 rounded-lg bg-easel-green/5 border border-easel-green/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-inter font-medium text-easel-green">
              Using specimen {state.selectedSpecimenId.slice(0, 8)}…
            </span>
            <button
              onClick={() => {
                state.setSelectedSpecimenId(null);
                state.setSelectedSpecimenAtoms(null);
                state.setSpecimenSeed(Math.floor(Math.random() * 1000000));
              }}
              className="text-[10px] font-inter text-metadata-grey hover:text-ink-black underline"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* DNA affinity summary */}
      {brandDNA && (
        <div className="px-3 py-2 rounded-lg bg-wk-softGrey/20 border border-wk-softGrey/40">
          <p className="text-[10px] font-inter text-wk-metaGrey mb-1">Brand DNA affinity</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-wk-softGrey/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-easel-green transition-all"
                style={{
                  width: `${Math.round(scoredSchools[0]?.score ?? 0)}%`,
                }}
              />
            </div>
            <span className="text-[10px] font-inter font-medium text-wk-ink">
              {scoredSchools[0]?.score ?? 0}%
            </span>
          </div>
        </div>
      )}

      {/* Tab switcher */}
      <div className="flex gap-1 bg-wk-softGrey/30 rounded-lg p-0.5">
        <button
          onClick={() => setTab("approved")}
          className={`flex-1 py-1.5 text-[11px] font-inter font-medium rounded-md transition-colors cursor-pointer ${
            tab === "approved"
              ? "bg-white text-wk-ink shadow-sm"
              : "text-wk-metaGrey hover:text-wk-ink"
          }`}
        >
          Approved ({approvedSchoolKeys.length})
        </button>
        <button
          onClick={() => setTab("all")}
          className={`flex-1 py-1.5 text-[11px] font-inter font-medium rounded-md transition-colors cursor-pointer ${
            tab === "all"
              ? "bg-white text-wk-ink shadow-sm"
              : "text-wk-metaGrey hover:text-wk-ink"
          }`}
        >
          All Schools
        </button>
      </div>

      {/* School list */}
      <div className="space-y-1.5 max-h-72 overflow-y-auto">
        {tab === "approved" ? (
          specimensLoading ? (
            <p className="text-[11px] text-wk-metaGrey font-inter text-center py-3">
              Loading specimens…
            </p>
          ) : approvedScored.length === 0 ? (
            <p className="text-[11px] text-wk-metaGrey font-inter text-center py-3">
              No approved specimens yet — run the review workflow first.
            </p>
          ) : (
            approvedScored.map(({ key, name, score }) => {
              const school = SCHOOL_ATOMS[key];
              if (!school) return null;
              const schoolSpecimens = specimens.filter(
                (s) => disciplineToSchoolKey(s.primaryDiscipline) === key
              );
              const isExpanded = expandedSchool === key;
              const isActive =
                state.designSchool === key && state.specimenMode;
              const affinity = getAffinityLabel(score);
              return (
                <div key={key} className="rounded-lg border border-wk-softGrey overflow-hidden">
                  {/* School header */}
                  <button
                    onClick={() => {
                      handleSelectSchool(key);
                      setExpandedSchool(isExpanded ? null : key);
                    }}
                    className={`w-full text-left px-3 py-2.5 text-xs font-inter transition-all cursor-pointer ${
                      isActive
                        ? "bg-easel-green/5"
                        : "hover:bg-wk-softGrey/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-wk-ink">{name}</span>
                      <div className="flex items-center gap-1.5">
                        {brandDNA && (
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded-full font-medium"
                            style={{
                              backgroundColor: affinity.color + "15",
                              color: affinity.color,
                            }}
                          >
                            {affinity.label}
                          </span>
                        )}
                        <span className="text-[10px] text-wk-metaGrey">
                          {schoolSpecimens.length} specimen
                          {schoolSpecimens.length !== 1 ? "s" : ""}
                        </span>
                        <span className="text-[10px] text-wk-metaGrey">
                          {isExpanded ? "▾" : "▸"}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {school.palette.slice(0, 5).map((hex, i) => (
                        <div
                          key={i}
                          className="w-3 h-3 rounded-full border border-wk-softGrey/60"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </button>

                  {/* Specimen list (expandable) */}
                  {isExpanded && schoolSpecimens.length > 0 && (
                    <div className="border-t border-wk-softGrey bg-paper/50">
                      {schoolSpecimens.map((sp) => {
                        const isPushed = state.selectedSpecimenId === sp.id;
                        return (
                          <div
                            key={sp.id}
                            className={`flex items-center gap-2 px-3 py-2 border-b border-wk-softGrey/50 last:border-b-0 ${
                              isPushed ? "bg-easel-green/5" : ""
                            }`}
                          >
                            {sp.previewUrl ? (
                              <img
                                src={sp.previewUrl}
                                alt={sp.title}
                                className="w-8 h-8 rounded object-cover bg-white border border-wk-softGrey shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded bg-wk-softGrey/30 border border-wk-softGrey flex items-center justify-center shrink-0">
                                <Layers className="w-3.5 h-3.5 text-wk-metaGrey" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] font-inter font-medium text-ink-black truncate">
                                {sp.title}
                              </p>
                              <p className="text-[9px] font-inter text-metadata-grey">
                                {sp.atoms.length} atoms · {sp.format || "feed"}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePushSpecimen(sp);
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-inter font-medium transition-colors whitespace-nowrap shrink-0 ${
                                isPushed
                                  ? "bg-easel-green text-white"
                                  : "border border-wk-softGrey text-metadata-grey hover:text-ink-black hover:bg-white"
                              }`}
                            >
                              {isPushed ? (
                                <>
                                  <ImageIcon className="w-3 h-3" />
                                  Active
                                </>
                              ) : (
                                <>
                                  <ArrowRight className="w-3 h-3" />
                                  Push
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )
        ) : (
          scoredSchools.map(({ key, name, score }) => {
            const school = SCHOOL_ATOMS[key];
            const affinity = getAffinityLabel(score);
            return (
              <button
                key={key}
                onClick={() => handleSelectSchool(key)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-inter transition-all cursor-pointer ${
                  state.designSchool === key && state.specimenMode
                    ? "border-easel-green bg-easel-green/5"
                    : "border-wk-softGrey hover:border-easel-green/30 hover:bg-wk-softGrey/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-wk-ink">{name}</span>
                  <div className="flex items-center gap-1.5">
                    {brandDNA && (
                      <span
                        className="text-[9px] px-1.5 py-0.5 rounded-full font-medium"
                        style={{
                          backgroundColor: affinity.color + "15",
                          color: affinity.color,
                        }}
                      >
                        {affinity.label}
                      </span>
                    )}
                    {approvedSchoolKeys.includes(key) && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-easel-green/10 text-easel-green font-medium">
                        Approved
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 mt-1.5 flex-wrap">
                  {school.palette.slice(0, 5).map((hex, i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-full border border-wk-softGrey/60"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </button>
            );
          })
        )}
      </div>

      {state.specimenMode && state.designSchool && (
        <button
          onClick={() => {
            state.setSpecimenSeed(Math.floor(Math.random() * 1000000) + 1);
            state.setSelectedSpecimenId(null);
            state.setSelectedSpecimenAtoms(null);
          }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-wk-softGrey text-[11px] font-inter font-medium text-wk-metaGrey hover:text-wk-ink hover:border-easel-green/30 transition-colors cursor-pointer"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Resample atoms
        </button>
      )}
    </div>
  );
}