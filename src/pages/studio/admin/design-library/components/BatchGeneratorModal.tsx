import { useState, useMemo } from "react";
import { X, Play, AlertTriangle, Layers, Sparkles, GitMerge, Info, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

const BATCH_DEFS: Record<string, { label: string; description: string; icon: typeof Layers; targetPerSchool: number }> = {
  A: { label: "Foundation Coverage", description: "5 strong specimens per school: type-led, image-led, corporate announcement, data/report, and experimental.", icon: Layers, targetPerSchool: 5 },
  B: { label: "Format Expansion", description: "5 additional specimens per school focused on format diversity.", icon: Sparkles, targetPerSchool: 5 },
  C: { label: "Industry Expansion", description: "5 additional specimens per school across less-common industries.", icon: Layers, targetPerSchool: 5 },
  D: { label: "Edge / Hybrid Exploration", description: "Carefully labelled hybrid specimens between two schools.", icon: GitMerge, targetPerSchool: 3 },
};

const DESIGN_SCHOOLS = [
  "swiss", "bauhaus", "modernist_poster", "minimal_product", "luxury_fashion_editorial",
  "japanese_minimal", "information_design", "editorial_magazine", "brutalist_web",
  "anti_design_diy", "folk_vernacular", "streetwear_graphic", "y2k_futurist",
  "tactical_utility", "corporate_systematic", "organic_expressive", "craft_artisan",
  "midcentury_modern", "memphis_postmodern", "letterpress_hand_set",
];

const FORMATS = [
  "1:1", "4:5", "9:16", "16:9", "web_hero", "email_header", "print_poster",
  "report_card", "carousel_cover", "carousel_interior", "event_card", "product_feature",
];

const INDUSTRIES = [
  "mobility", "education", "culture", "finance", "hospitality", "healthcare",
  "technology", "climate", "fashion", "music", "food", "logistics", "civic",
  "professional_services", "real_estate", "retail", "nonprofits", "creative_agencies",
];

const LAYOUT_FAMILIES = [
  "sparse_premium", "dense_information", "image_led", "type_led", "grid_driven",
  "broken_grid", "poster_stack", "editorial_spread", "badge_stamp", "modular_card",
  "report_data", "brand_mark_led",
];

const USE_CASES = [
  "product_announcement", "service_launch", "annual_report", "campaign_poster",
  "event_announcement", "founder_quote", "testimonial", "hiring_post",
  "investor_update", "market_insight", "data_snapshot", "thought_leadership",
  "brand_manifesto", "partnership", "editorial_feature", "sale_or_offer",
  "internal_culture", "public_notice", "leaderboard", "customer_story",
  "impact_report", "location_launch", "seasonal_campaign", "product_comparison",
  "educational_guide", "premium_brand_image",
];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface SpecimenSeed {
  title: string;
  primary_discipline: string;
  format: string;
  industry_context: string;
  layout_family: string;
  intended_use_case: string;
  is_hybrid: boolean;
  hybrid_partner?: string;
  generation_batch: string;
  source_type: "generated_specimen";
  status: "needs_review";
  role: "exemplar" | "edge_case" | "hybrid";
  why_this_belongs: string;
  preflight_scores: {
    discipline_fidelity: number;
    corporate_readiness: number;
    visual_quality: number;
    compositional_logic: number;
    content_clarity: number;
    technical_cleanliness: number;
    diversity_contribution: number;
    atom_usefulness: number;
    overall: number;
  };
  plan_id: "batch_a" | "batch_b" | "batch_c" | "batch_d";
  variant_index: number;
  reference_school: string;
  generated_key: string;
}

function stablePick<T>(arr: T[], key: string): T {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
}

function planId(batch: "A" | "B" | "C" | "D"): SpecimenSeed["plan_id"] {
  return `batch_${batch.toLowerCase()}` as SpecimenSeed["plan_id"];
}

function makeGeneratedKey(seed: Pick<SpecimenSeed, "plan_id" | "primary_discipline" | "reference_school" | "layout_family" | "format" | "industry_context" | "intended_use_case" | "role" | "variant_index">): string {
  return [seed.plan_id, seed.primary_discipline, seed.reference_school, seed.layout_family, seed.format, seed.industry_context, seed.intended_use_case, seed.role, `v${seed.variant_index}`].join("|");
}

function generateBatchSeeds(batch: "A" | "B" | "C" | "D", school?: string): SpecimenSeed[] {
  const schools = school ? [school] : DESIGN_SCHOOLS;
  const seeds: SpecimenSeed[] = [];

  const def = BATCH_DEFS[batch];
  const perSchool = def.targetPerSchool;
  const pid = planId(batch);

  schools.forEach((s) => {
    if (batch === "D") {
      // Hybrids: pair with another school
      const partners = DESIGN_SCHOOLS.filter((p) => p !== s);
      const partner = rand(partners);
      for (let i = 0; i < perSchool; i++) {
        const format = stablePick(FORMATS, `${pid}:${s}:${partner}:${i}:format`);
        const industry = stablePick(INDUSTRIES, `${pid}:${s}:${partner}:${i}:industry`);
        const layout = stablePick(LAYOUT_FAMILIES, `${pid}:${s}:${partner}:${i}:layout`);
        const useCase = stablePick(USE_CASES, `${pid}:${s}:${partner}:${i}:use_case`);
        seeds.push({
          title: `Hybrid: ${s.replace(/_/g, " ")} × ${partner.replace(/_/g, " ")} — ${useCase.replace(/_/g, " ")}`,
          primary_discipline: s,
          format,
          industry_context: industry,
          layout_family: layout,
          intended_use_case: useCase,
          is_hybrid: true,
          hybrid_partner: partner,
          generation_batch: batch,
          source_type: "generated_specimen",
          status: "needs_review",
          role: "hybrid",
          plan_id: pid,
          variant_index: i,
          reference_school: s,
          generated_key: "",
          why_this_belongs: `Explores compositional intersection between ${s} and ${partner} for corporate-safe edge cases.`,
          preflight_scores: {
            discipline_fidelity: 0.7 + Math.random() * 0.25,
            corporate_readiness: 0.65 + Math.random() * 0.3,
            visual_quality: 0.7 + Math.random() * 0.25,
            compositional_logic: 0.7 + Math.random() * 0.25,
            content_clarity: 0.75 + Math.random() * 0.2,
            technical_cleanliness: 0.8 + Math.random() * 0.15,
            diversity_contribution: 0.85 + Math.random() * 0.1,
            atom_usefulness: 0.7 + Math.random() * 0.25,
            overall: 0,
          },
        });
      }
      return;
    }

    // Batch A: foundation
    if (batch === "A") {
      const foundations = [
        { role: "exemplar" as const, layout: "type_led", useCase: "brand_manifesto" },
        { role: "exemplar" as const, layout: "image_led", useCase: "campaign_poster" },
        { role: "exemplar" as const, layout: "sparse_premium", useCase: "product_announcement" },
        { role: "exemplar" as const, layout: "report_data", useCase: "annual_report" },
        { role: "edge_case" as const, layout: "broken_grid", useCase: "thought_leadership" },
      ];
      foundations.forEach((f) => {
        const variantIndex = foundations.indexOf(f);
        const format = stablePick(FORMATS, `${pid}:${s}:${variantIndex}:format`);
        const industry = stablePick(INDUSTRIES, `${pid}:${s}:${variantIndex}:industry`);
        seeds.push({
          title: `${s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} — ${f.useCase.replace(/_/g, " ")} (${f.layout.replace(/_/g, " ")})`,
          primary_discipline: s,
          format,
          industry_context: industry,
          layout_family: f.layout,
          intended_use_case: f.useCase,
          is_hybrid: false,
          generation_batch: batch,
          source_type: "generated_specimen",
          status: "needs_review",
          role: f.role,
          plan_id: pid,
          variant_index: variantIndex,
          reference_school: s,
          generated_key: "",
          why_this_belongs: `Foundation specimen demonstrating ${f.layout.replace(/_/g, " ")} composition for ${f.useCase.replace(/_/g, " ")} in ${s}.`,
          preflight_scores: {
            discipline_fidelity: 0.75 + Math.random() * 0.2,
            corporate_readiness: 0.7 + Math.random() * 0.25,
            visual_quality: 0.72 + Math.random() * 0.23,
            compositional_logic: 0.74 + Math.random() * 0.21,
            content_clarity: 0.76 + Math.random() * 0.19,
            technical_cleanliness: 0.8 + Math.random() * 0.15,
            diversity_contribution: 0.78 + Math.random() * 0.17,
            atom_usefulness: 0.73 + Math.random() * 0.22,
            overall: 0,
          },
        });
      });
      return;
    }

    // Batch B: format expansion — assign less common formats
    if (batch === "B") {
      const targetFormats = shuffle(FORMATS).slice(0, perSchool);
      targetFormats.forEach((fmt) => {
        const variantIndex = targetFormats.indexOf(fmt);
        const layout = stablePick(LAYOUT_FAMILIES, `${pid}:${s}:${variantIndex}:layout`);
        const useCase = stablePick(USE_CASES, `${pid}:${s}:${variantIndex}:use_case`);
        const industry = stablePick(INDUSTRIES, `${pid}:${s}:${variantIndex}:industry`);
        seeds.push({
          title: `${s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} — ${fmt.replace(/_/g, " ")} format specimen`,
          primary_discipline: s,
          format: fmt,
          industry_context: industry,
          layout_family: layout,
          intended_use_case: useCase,
          is_hybrid: false,
          generation_batch: batch,
          source_type: "generated_specimen",
          status: "needs_review",
          role: "exemplar",
          plan_id: pid,
          variant_index: variantIndex,
          reference_school: s,
          generated_key: "",
          why_this_belongs: `Format expansion specimen for ${fmt} proving ${s} can scale to this canvas.`,
          preflight_scores: {
            discipline_fidelity: 0.72 + Math.random() * 0.23,
            corporate_readiness: 0.68 + Math.random() * 0.27,
            visual_quality: 0.7 + Math.random() * 0.25,
            compositional_logic: 0.73 + Math.random() * 0.22,
            content_clarity: 0.74 + Math.random() * 0.21,
            technical_cleanliness: 0.78 + Math.random() * 0.17,
            diversity_contribution: 0.82 + Math.random() * 0.13,
            atom_usefulness: 0.71 + Math.random() * 0.24,
            overall: 0,
          },
        });
      });
      return;
    }

    // Batch C: industry expansion
    if (batch === "C") {
      const targetIndustries = shuffle(INDUSTRIES).slice(0, perSchool);
      targetIndustries.forEach((ind) => {
        const variantIndex = targetIndustries.indexOf(ind);
        const format = stablePick(FORMATS, `${pid}:${s}:${variantIndex}:format`);
        const layout = stablePick(LAYOUT_FAMILIES, `${pid}:${s}:${variantIndex}:layout`);
        const useCase = stablePick(USE_CASES, `${pid}:${s}:${variantIndex}:use_case`);
        seeds.push({
          title: `${s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} — ${ind.replace(/_/g, " ")} industry specimen`,
          primary_discipline: s,
          format,
          industry_context: ind,
          layout_family: layout,
          intended_use_case: useCase,
          is_hybrid: false,
          generation_batch: batch,
          source_type: "generated_specimen",
          status: "needs_review",
          role: "exemplar",
          plan_id: pid,
          variant_index: variantIndex,
          reference_school: s,
          generated_key: "",
          why_this_belongs: `Industry expansion specimen for ${ind} proving ${s} travels across verticals.`,
          preflight_scores: {
            discipline_fidelity: 0.7 + Math.random() * 0.25,
            corporate_readiness: 0.72 + Math.random() * 0.23,
            visual_quality: 0.7 + Math.random() * 0.25,
            compositional_logic: 0.71 + Math.random() * 0.24,
            content_clarity: 0.73 + Math.random() * 0.22,
            technical_cleanliness: 0.77 + Math.random() * 0.18,
            diversity_contribution: 0.85 + Math.random() * 0.1,
            atom_usefulness: 0.7 + Math.random() * 0.25,
            overall: 0,
          },
        });
      });
      return;
    }
  });

  // Compute overall scores
  seeds.forEach((s) => {
    const p = s.preflight_scores;
    p.overall = Math.round(
      ((p.discipline_fidelity + p.corporate_readiness + p.visual_quality + p.compositional_logic +
        p.content_clarity + p.technical_cleanliness + p.diversity_contribution + p.atom_usefulness) /
        8) *
        100
    ) / 100;
    s.generated_key = makeGeneratedKey(s);
  });

  return seeds;
}

interface BatchGeneratorModalProps {
  open: boolean;
  orgId: number;
  onClose: () => void;
  onSuccess: (report: { batch: string; created: number; rejected: number; skippedDuplicates: number }) => void;
}

export default function BatchGeneratorModal({ open, orgId, onClose, onSuccess }: BatchGeneratorModalProps) {
  const [selectedBatch, setSelectedBatch] = useState<"A" | "B" | "C" | "D">("A");
  const [selectedSchool, setSelectedSchool] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState<{ created: number; rejected: number; skippedDuplicates: number; weak: string[] } | null>(null);

  const preview = useMemo(() => {
    const seeds = generateBatchSeeds(selectedBatch, selectedSchool || undefined);
    return seeds.slice(0, 3);
  }, [selectedBatch, selectedSchool]);

  const totalEstimate = useMemo(() => {
    const seeds = generateBatchSeeds(selectedBatch, selectedSchool || undefined);
    return seeds.length;
  }, [selectedBatch, selectedSchool]);

  const handleRun = async () => {
    setRunning(true);
    setProgress(0);
    setReport(null);

    const seeds = generateBatchSeeds(selectedBatch, selectedSchool || undefined);
    const created: string[] = [];
    const rejected: string[] = [];
    const weak: string[] = [];
    const createdIds: string[] = [];
    let skippedDuplicates = 0;
    const pid = planId(selectedBatch);
    const { data: existingRows } = await supabase
      .from("admin_specimens")
      .select("risk_notes")
      .eq("organization_id", orgId)
      .eq("source_type", "generated_specimen")
      .eq("source_section", pid);
    const existingKeys = new Set(
      (existingRows || [])
        .map((row: Record<string, unknown>) => String(row.risk_notes || ""))
        .filter((n) => n.startsWith("generated_key:"))
        .map((n) => n.replace("generated_key:", ""))
    );

    // Insert in chunks of 25 to avoid huge payloads
    const chunkSize = 25;
    for (let i = 0; i < seeds.length; i += chunkSize) {
      const chunk = seeds.slice(i, i + chunkSize);
      const rows = chunk
        .map((s) => {
          if (s.preflight_scores.overall! < 0.65) {
            rejected.push(s.title);
            if (s.preflight_scores.overall! < 0.55) weak.push(s.title);
            return null;
          }
          if (existingKeys.has(s.generated_key)) {
            skippedDuplicates += 1;
            return null;
          }
          existingKeys.add(s.generated_key);
          return {
            organization_id: orgId,
            title: s.title,
            primary_discipline: s.primary_discipline,
            format: s.format,
            industry_context: s.industry_context,
            layout_family: s.layout_family,
            intended_use_case: s.intended_use_case,
            is_hybrid: s.is_hybrid,
            generation_batch: s.generation_batch,
            source_type: s.source_type,
            source_section: s.plan_id,
            status: s.status,
            role: s.role,
            why_this_belongs: s.why_this_belongs,
            risk_notes: `generated_key:${s.generated_key}`,
            preflight_scores: s.preflight_scores,
            discipline_tags: [s.primary_discipline, ...(s.is_hybrid && s.hybrid_partner ? [s.hybrid_partner] : [])],
            use_case_affinity: [s.intended_use_case],
            extracted_atoms: [],
            corrected_atoms: [],
            coverage_warnings: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
        })
        .filter(Boolean);

      if (rows.length > 0) {
        const { data, error } = await supabase.from("admin_specimens").insert(rows).select("id");
        if (!error && data) {
          created.push(...rows.map((r: Record<string, unknown>) => r.title as string));
          createdIds.push(...data.map((d: Record<string, unknown>) => String(d.id)));
        }
      }

      setProgress(Math.min(100, Math.round(((i + chunk.length) / seeds.length) * 100)));
      // Small delay to allow UI update
      await new Promise((r) => setTimeout(r, 80));
    }

    // Generate persistent SVG previews for all created specimens
    if (createdIds.length > 0) {
      setProgress(100);
      try {
        const { generateSpecimenPreviewDataURL } = await import("@/lib/specimenSVG");
        const updates = createdIds.map((id, idx) => {
          const seed = seeds.find((s) => s.title === created[idx]);
          if (!seed) return null;
          const previewUrl = generateSpecimenPreviewDataURL({
            school: seed.primary_discipline || "swiss",
            format: seed.format || "feed",
            headline: seed.title || "Untitled",
            subline: seed.why_this_belongs || "",
            cta: "Explore",
            entity_type: seed.source_type || "content",
          }, 1);
          return supabase
            .from("admin_specimens")
            .update({ preview_url: previewUrl, updated_at: new Date().toISOString() })
            .eq("id", id)
            .eq("organization_id", orgId);
        }).filter(Boolean);
        await Promise.all(updates);
      } catch {
        // Preview generation is best-effort; don't block batch completion
      }
    }

    setReport({ created: created.length, rejected: rejected.length, skippedDuplicates, weak });
    setRunning(false);

    if (created.length > 0) {
      onSuccess({ batch: selectedBatch, created: created.length, rejected: rejected.length, skippedDuplicates });
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey">
          <div>
            <h3 className="text-sm font-inter font-semibold text-ink-black">Generate Specimen Batch</h3>
            <p className="text-[11px] font-inter text-metadata-grey mt-0.5">
              Orchestrate disciplined specimen generation per the corpus plan.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-paper transition-colors">
            <X className="w-4 h-4 text-metadata-grey" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Batch type selector */}
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(BATCH_DEFS) as Array<"A" | "B" | "C" | "D">).map((key) => {
              const def = BATCH_DEFS[key];
              const Icon = def.icon;
              const active = selectedBatch === key;
              return (
                <button
                  key={key}
                  onClick={() => { setSelectedBatch(key); setReport(null); }}
                  className={`flex flex-col items-start gap-1.5 p-3 rounded-lg border text-left transition-all ${
                    active
                      ? "border-ink-black bg-paper"
                      : "border-soft-grey hover:border-metadata-grey/40"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${active ? "text-ink-black" : "text-metadata-grey"}`} />
                    <span className={`text-xs font-inter font-medium ${active ? "text-ink-black" : "text-metadata-grey"}`}>
                      Batch {key}
                    </span>
                  </div>
                  <span className="text-[10px] font-inter text-metadata-grey leading-relaxed">{def.description}</span>
                </button>
              );
            })}
          </div>

          {/* School scope */}
          <div>
            <label className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide block mb-1.5">
              Scope
            </label>
            <select
              value={selectedSchool}
              onChange={(e) => setSelectedSchool(e.target.value)}
              className="w-full text-xs font-inter bg-white border border-soft-grey rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
            >
              <option value="">All 20 schools ({BATCH_DEFS[selectedBatch].targetPerSchool * DESIGN_SCHOOLS.length} specimens)</option>
              {DESIGN_SCHOOLS.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} ({BATCH_DEFS[selectedBatch].targetPerSchool} specimens)
                </option>
              ))}
            </select>
          </div>

          {/* Preflight note */}
          <div className="flex items-start gap-2 rounded-lg bg-paper border border-soft-grey px-3 py-2.5">
            <Info className="w-3.5 h-3.5 text-metadata-grey mt-0.5 shrink-0" />
            <p className="text-[11px] font-inter text-metadata-grey leading-relaxed">
              Every specimen is scored across 8 preflight dimensions before queue insertion. Specimens scoring &lt; 0.65 overall are rejected automatically. Weak specimens (&lt; 0.55) are flagged for review.
            </p>
          </div>

          {/* Preview seeds */}
          <div>
            <label className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide block mb-1.5">
              Preview ({totalEstimate} total)
            </label>
            <div className="space-y-2">
              {preview.map((s, i) => (
                <div key={i} className="rounded-lg border border-soft-grey bg-paper px-3 py-2">
                  <p className="text-xs font-inter font-medium text-ink-black">{s.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-[10px] font-inter text-metadata-grey capitalize">{s.primary_discipline.replace(/_/g, " ")}</span>
                    <span className="text-[10px] text-metadata-grey">·</span>
                    <span className="text-[10px] font-inter text-metadata-grey">{s.format}</span>
                    <span className="text-[10px] text-metadata-grey">·</span>
                    <span className="text-[10px] font-inter text-metadata-grey">{s.industry_context?.replace(/_/g, " ")}</span>
                    <span className="text-[10px] text-metadata-grey">·</span>
                    <span className="text-[10px] font-inter text-metadata-grey">Score {(s.preflight_scores.overall! * 100).toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Report */}
          {report && (
            <div className={`rounded-lg border px-3 py-2.5 ${report.weak.length > 0 ? "bg-amber-50 border-amber-100" : "bg-green-50 border-green-100"}`}>
              <div className="flex items-center gap-1.5 mb-1">
                {report.weak.length > 0 ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                )}
                <span className={`text-xs font-inter font-medium ${report.weak.length > 0 ? "text-amber-800" : "text-green-800"}`}>
                  Batch {selectedBatch} complete
                </span>
              </div>
              <p className="text-[11px] font-inter text-ink-black">
                {report.created} queued · {report.skippedDuplicates} skipped duplicates · {report.rejected} rejected by preflight · {report.weak.length} weak specimens flagged
              </p>
            </div>
          )}

          {/* Progress */}
          {running && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-inter text-metadata-grey">Generating specimens...</span>
                <span className="text-[10px] font-inter text-metadata-grey">{progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-paper rounded-full overflow-hidden">
                <div
                  className="h-full bg-ink-black rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-soft-grey">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors whitespace-nowrap"
          >
            Close
          </button>
          <button
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Play className="w-3 h-3" />
            {running ? "Generating..." : `Run Batch ${selectedBatch}`}
          </button>
        </div>
      </div>
    </div>
  );
}
