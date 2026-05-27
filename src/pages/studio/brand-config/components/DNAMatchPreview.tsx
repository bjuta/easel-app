import { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Loader2,
  Target,
  Dna,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  computeDNAMatch,
  getMatchTier,
  getTierLabel,
  type DNAMatchResult,
} from "@/lib/dnaMatchEngine";

/* ─── Types ───────────────────────────────────────────────────────── */

interface LiveTemplateMatch {
  familyId: number;
  name: string;
  composition: string;
  entityType: string;
  format: string;
  score: number;
  tier: ReturnType<typeof getMatchTier>;
  reasons: string[];
  previousScore?: number;
}

interface DNAMatchPreviewProps {
  brandDNA: Record<string, unknown> | null;
  organizationId: number | null;
}

/* ─── Component ───────────────────────────────────────────────────── */

export default function DNAMatchPreview({
  brandDNA,
  organizationId,
}: DNAMatchPreviewProps) {
  const [families, setFamilies] = useState<Record<string, unknown>[]>([]);
  const [specimens, setSpecimens] = useState<Record<string, unknown>[]>([]);
  const [atoms, setAtoms] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [previousScores, setPreviousScores] = useState<Map<number, number>>(
    new Map()
  );
  const [showDetails, setShowDetails] = useState(false);

  // Fetch reference data once
  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        // Template families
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
        const { data: famData } = await familyQuery;

        // Specimens
        const { data: spData } = await supabase
          .from("admin_specimens")
          .select(
            "id, title, primary_discipline, format, layout_family, preview_url, industry_context, intended_use_case, extracted_atoms, corrected_atoms, discipline_tags"
          )
          .eq("status", "approved")
          .eq("founder_review_status", "approved");

        // Atoms
        const { data: atData } = await supabase
          .from("admin_library_atoms")
          .select(
            "id, axis, value, label, specimen_ids, discipline_tags, role, confidence"
          );

        setFamilies((famData || []) as Record<string, unknown>[]);
        setSpecimens((spData || []) as Record<string, unknown>[]);
        setAtoms((atData || []) as Record<string, unknown>[]);
      } catch {
        // silent fail — preview is secondary
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [organizationId]);

  // Compute live matches whenever brandDNA or reference data changes
  const matches = useMemo(() => {
    if (!brandDNA || families.length === 0) return [];

    const results: LiveTemplateMatch[] = families.map((family) => {
      const result: DNAMatchResult = computeDNAMatch(
        family,
        brandDNA,
        specimens,
        atoms
      );
      return {
        familyId: Number(family.id),
        name: String(family.display_name || "Untitled"),
        composition: String(family.composition_type || ""),
        entityType: String(family.entity_type || "universal"),
        format: String(family.format || "feed"),
        score: result.score,
        tier: getMatchTier(result.score),
        reasons: result.reasons,
      };
    });

    results.sort((a, b) => b.score - a.score);
    return results;
  }, [brandDNA, families, specimens, atoms]);

  // Track score deltas for animation
  useEffect(() => {
    setPreviousScores((prev) => {
      const next = new Map(prev);
      matches.forEach((m) => {
        if (!next.has(m.familyId)) {
          next.set(m.familyId, m.score);
        }
      });
      return next;
    });
  }, [matches]);

  const topMatches = matches.slice(0, 5);

  const getScoreDelta = (familyId: number, currentScore: number) => {
    const prev = previousScores.get(familyId);
    if (prev === undefined || prev === currentScore) return null;
    return currentScore - prev;
  };

  const tierStyles = {
    perfect:
      "bg-green-50 border-green-200 text-green-800",
    strong:
      "bg-emerald-50 border-emerald-200 text-emerald-800",
    good: "bg-amber-50 border-amber-200 text-amber-800",
    weak: "bg-stone-50 border-stone-200 text-stone-700",
    none: "bg-gray-50 border-gray-200 text-gray-600",
  };

  const tierDot = {
    perfect: "bg-green-500",
    strong: "bg-emerald-500",
    good: "bg-amber-500",
    weak: "bg-stone-400",
    none: "bg-gray-400",
  };

  const avgScore = useMemo(() => {
    if (matches.length === 0) return 0;
    return Math.round(
      matches.reduce((sum, m) => sum + m.score, 0) / matches.length
    );
  }, [matches]);

  const highMatchCount = useMemo(
    () => matches.filter((m) => m.tier === "perfect" || m.tier === "strong").length,
    [matches]
  );

  if (loading) {
    return (
      <section className="bg-white rounded-lg border border-soft-grey p-6">
        <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--wk-green)]" />
          DNA Match Preview
        </h2>
        <div className="flex items-center gap-2 text-sm text-metadata-grey font-inter">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading template library...
        </div>
      </section>
    );
  }

  if (!brandDNA) {
    return (
      <section className="bg-white rounded-lg border border-soft-grey p-6">
        <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--wk-green)]" />
          DNA Match Preview
        </h2>
        <p className="text-sm text-metadata-grey font-inter leading-relaxed">
          Set up your Brand DNA (industry, design preferences, visual identity)
          to see live match scores against your template library.
        </p>
        <div className="mt-4 p-3 bg-paper rounded-lg border border-soft-grey">
          <p className="text-xs text-metadata-grey font-inter">
            Tip: Fill in{" "}
            <strong className="text-ink-black">Industry / Category</strong> and{" "}
            <strong className="text-ink-black">Design Preferences</strong> to
            start seeing matches.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-lg border border-soft-grey p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--wk-green)]" />
          DNA Match Preview
        </h2>
        <Link
          to="/studio/templates"
          className="text-xs font-inter text-metadata-grey hover:text-ink-black underline transition-colors flex items-center gap-1"
        >
          View All
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-paper border border-soft-grey text-center">
          <p className="text-2xl font-semibold text-ink-black font-garamond">
            {avgScore}
          </p>
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mt-0.5">
            Avg Score
          </p>
        </div>
        <div className="p-3 rounded-lg bg-paper border border-soft-grey text-center">
          <p className="text-2xl font-semibold text-ink-black font-garamond">
            {highMatchCount}
          </p>
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mt-0.5">
            Strong Matches
          </p>
        </div>
        <div className="p-3 rounded-lg bg-paper border border-soft-grey text-center">
          <p className="text-2xl font-semibold text-ink-black font-garamond">
            {matches.length}
          </p>
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mt-0.5">
            Templates
          </p>
        </div>
      </div>

      {/* Match list */}
      <div className="space-y-2.5">
        {topMatches.map((match) => {
          const delta = getScoreDelta(match.familyId, match.score);
          return (
            <div
              key={match.familyId}
              className={`p-3 rounded-lg border transition-all duration-500 ${tierStyles[match.tier]}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${tierDot[match.tier]}`}
                  />
                  <p className="text-sm font-inter font-medium truncate">
                    {match.name}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {delta !== null && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[10px] font-inter font-medium ${
                        delta > 0
                          ? "text-green-600"
                          : delta < 0
                          ? "text-red-500"
                          : "text-metadata-grey"
                      }`}
                    >
                      {delta > 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : delta < 0 ? (
                        <TrendingDown className="w-3 h-3" />
                      ) : (
                        <Minus className="w-3 h-3" />
                      )}
                      {delta > 0 ? "+" : ""}
                      {delta}
                    </span>
                  )}
                  <span className="text-sm font-inter font-semibold tabular-nums">
                    {match.score}
                  </span>
                </div>
              </div>

              {/* Tags */}
              <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                <span className="text-[10px] font-inter px-1.5 py-0.5 rounded bg-white/60 border border-black/5">
                  {match.composition}
                </span>
                <span className="text-[10px] font-inter px-1.5 py-0.5 rounded bg-white/60 border border-black/5">
                  {match.format}
                </span>
                <span className="text-[10px] font-inter px-1.5 py-0.5 rounded bg-white/60 border border-black/5 capitalize">
                  {match.entityType}
                </span>
                <span className="text-[10px] font-inter font-medium px-1.5 py-0.5 rounded bg-white/80 border border-black/10">
                  {getTierLabel(match.tier)}
                </span>
              </div>

              {/* Reasons */}
              <div className="flex items-center gap-1 flex-wrap">
                <Target className="w-3 h-3 shrink-0 opacity-60" />
                {match.reasons.slice(0, 2).map((r, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-inter opacity-80"
                  >
                    {r}
                    {i < Math.min(match.reasons.length, 2) - 1 ? " ·" : ""}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* DNA composition mini-bar */}
      <div className="pt-3 border-t border-soft-grey">
        <div className="flex items-center gap-2 mb-2">
          <Dna className="w-3.5 h-3.5 text-metadata-grey" />
          <p className="text-[11px] font-inter font-medium text-ink-black">
            Active DNA Signals
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {brandDNA.industry_category && (
            <span className="text-[10px] font-inter px-2 py-1 rounded-full bg-ink-black text-white">
              {String(brandDNA.industry_category)}
            </span>
          )}
          {(
            (brandDNA.design_preferences as Record<string, unknown>)
              ?.layout_density as string
          ) && (
            <span className="text-[10px] font-inter px-2 py-1 rounded-full bg-paper border border-soft-grey text-ink-black">
              Layout:{" "}
              {
                (brandDNA.design_preferences as Record<string, unknown>)
                  .layout_density as string
              }
            </span>
          )}
          {(
            (brandDNA.visual_identity as Record<string, unknown>)
              ?.photography_style as string
          ) && (
            <span className="text-[10px] font-inter px-2 py-1 rounded-full bg-paper border border-soft-grey text-ink-black">
              Photo:{" "}
              {
                (brandDNA.visual_identity as Record<string, unknown>)
                  .photography_style as string
              }
            </span>
          )}
          {(
            (brandDNA.visual_identity as Record<string, unknown>)
              ?.mood_descriptors as string[]
          )?.length > 0 && (
            <span className="text-[10px] font-inter px-2 py-1 rounded-full bg-paper border border-soft-grey text-ink-black">
              Mood:{" "}
              {(
                (brandDNA.visual_identity as Record<string, unknown>)
                  .mood_descriptors as string[]
              ).slice(0, 3).join(", ")}
            </span>
          )}
          {!brandDNA.industry_category &&
            !(
              (brandDNA.design_preferences as Record<string, unknown>)
                ?.layout_density as string
            ) && (
              <span className="text-[10px] font-inter text-metadata-grey">
                Add industry, design preferences, and mood descriptors for
                richer matching.
              </span>
            )}
        </div>
      </div>

      {/* Toggle details */}
      {matches.length > 5 && (
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full text-center text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors py-1"
        >
          {showDetails
            ? "Hide extended matches"
            : `Show ${matches.length - 5} more matches`}
        </button>
      )}

      {showDetails && (
        <div className="space-y-2 pt-2 border-t border-soft-grey">
          {matches.slice(5).map((match) => (
            <div
              key={match.familyId}
              className="flex items-center justify-between p-2 rounded-md bg-paper/50"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${tierDot[match.tier]}`}
                />
                <p className="text-xs font-inter truncate">{match.name}</p>
              </div>
              <span className="text-xs font-inter font-medium tabular-nums shrink-0">
                {match.score}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}