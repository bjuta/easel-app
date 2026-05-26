import { useMemo } from "react";
import { AlertTriangle, CheckCircle2, Layers } from "lucide-react";
import type { Specimen } from "@/lib/easelAdminApi";

const DESIGN_SCHOOLS = [
  "swiss",
  "bauhaus",
  "modernist_poster",
  "minimal_product",
  "luxury_fashion_editorial",
  "japanese_minimal",
  "information_design",
  "editorial_magazine",
  "brutalist_web",
  "anti_design_diy",
  "folk_vernacular",
  "streetwear_graphic",
  "y2k_futurist",
  "tactical_utility",
  "corporate_systematic",
  "organic_expressive",
  "craft_artisan",
  "midcentury_modern",
  "memphis_postmodern",
  "letterpress_hand_set",
];

const FORMATS = [
  "1:1",
  "4:5",
  "9:16",
  "16:9",
  "web_hero",
  "email_header",
  "print_poster",
  "report_card",
  "carousel_cover",
  "carousel_interior",
  "event_card",
  "product_feature",
];

const INDUSTRIES = [
  "mobility",
  "education",
  "culture",
  "finance",
  "hospitality",
  "healthcare",
  "technology",
  "climate",
  "fashion",
  "music",
  "food",
  "logistics",
  "civic",
  "professional_services",
  "real_estate",
  "retail",
  "nonprofits",
  "creative_agencies",
];

const USE_CASES = [
  "product_announcement",
  "service_launch",
  "annual_report",
  "campaign_poster",
  "event_announcement",
  "founder_quote",
  "testimonial",
  "hiring_post",
  "investor_update",
  "market_insight",
  "data_snapshot",
  "thought_leadership",
  "brand_manifesto",
  "partnership",
  "editorial_feature",
  "sale_or_offer",
  "internal_culture",
  "public_notice",
  "leaderboard",
  "customer_story",
  "impact_report",
  "location_launch",
  "seasonal_campaign",
  "product_comparison",
  "educational_guide",
  "premium_brand_image",
];

const LAYOUT_FAMILIES = [
  "sparse_premium",
  "dense_information",
  "image_led",
  "type_led",
  "grid_driven",
  "broken_grid",
  "poster_stack",
  "editorial_spread",
  "badge_stamp",
  "modular_card",
  "report_data",
  "brand_mark_led",
];

function Cell({ count, target = 1 }: { count: number; target?: number }) {
  const ratio = Math.min(count / target, 1);
  const bg =
    count === 0
      ? "bg-red-50 text-red-700 border-red-100"
      : ratio < 0.5
      ? "bg-amber-50 text-amber-700 border-amber-100"
      : ratio < 1
      ? "bg-yellow-50 text-yellow-700 border-yellow-100"
      : "bg-green-50 text-green-700 border-green-100";
  return (
    <div
      className={`w-7 h-7 rounded border flex items-center justify-center text-[10px] font-inter font-medium ${bg}`}
      title={`${count} specimen${count === 1 ? "" : "s"}`}
    >
      {count > 0 ? count : "·"}
    </div>
  );
}

function Matrix({
  rows,
  cols,
  counts,
  rowLabel,
}: {
  rows: string[];
  cols: string[];
  counts: Record<string, Record<string, number>>;
  rowLabel: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr>
            <th className="px-2 py-1.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide min-w-[140px]">
              {rowLabel}
            </th>
            {cols.map((c) => (
              <th
                key={c}
                className="px-1 py-1.5 text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wide text-center"
                title={c}
              >
                {c.replace(/_/g, " ").slice(0, 3)}
              </th>
            ))}
            <th className="px-2 py-1.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide text-center">
              Tot
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const rowTotal = Object.values(counts[r] || {}).reduce((a, b) => a + b, 0);
            return (
              <tr key={r} className="border-t border-soft-grey">
                <td className="px-2 py-1.5 text-[10px] font-inter text-ink-black capitalize whitespace-nowrap">
                  {r.replace(/_/g, " ")}
                </td>
                {cols.map((c) => (
                  <td key={c} className="px-1 py-1.5 text-center">
                    <Cell count={counts[r]?.[c] || 0} />
                  </td>
                ))}
                <td className="px-2 py-1.5 text-center">
                  <span className="text-[10px] font-inter font-medium text-ink-black">{rowTotal}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function CoverageDashboard({ specimens }: { specimens: Specimen[] }) {
  const stats = useMemo(() => {
    const bySchoolFormat: Record<string, Record<string, number>> = {};
    const bySchoolIndustry: Record<string, Record<string, number>> = {};
    const bySchoolUseCase: Record<string, Record<string, number>> = {};
    const bySchoolLayout: Record<string, Record<string, number>> = {};

    DESIGN_SCHOOLS.forEach((s) => {
      bySchoolFormat[s] = {};
      bySchoolIndustry[s] = {};
      bySchoolUseCase[s] = {};
      bySchoolLayout[s] = {};
    });

    specimens.forEach((s) => {
      const school = s.primary_discipline || s.discipline_tags[0] || "unknown";
      const fmt = s.format || "unknown";
      const ind = s.industry_context || "unknown";
      const uc = s.intended_use_case || "unknown";
      const lay = s.layout_family || "unknown";

      if (!bySchoolFormat[school]) bySchoolFormat[school] = {};
      if (!bySchoolIndustry[school]) bySchoolIndustry[school] = {};
      if (!bySchoolUseCase[school]) bySchoolUseCase[school] = {};
      if (!bySchoolLayout[school]) bySchoolLayout[school] = {};

      bySchoolFormat[school][fmt] = (bySchoolFormat[school][fmt] || 0) + 1;
      bySchoolIndustry[school][ind] = (bySchoolIndustry[school][ind] || 0) + 1;
      bySchoolUseCase[school][uc] = (bySchoolUseCase[school][uc] || 0) + 1;
      bySchoolLayout[school][lay] = (bySchoolLayout[school][lay] || 0) + 1;
    });

    const totalCells = DESIGN_SCHOOLS.length * (FORMATS.length + INDUSTRIES.length + USE_CASES.length + LAYOUT_FAMILIES.length);
    let filled = 0;
    DESIGN_SCHOOLS.forEach((s) => {
      FORMATS.forEach((f) => { if (bySchoolFormat[s]?.[f]) filled++; });
      INDUSTRIES.forEach((i) => { if (bySchoolIndustry[s]?.[i]) filled++; });
      USE_CASES.forEach((u) => { if (bySchoolUseCase[s]?.[u]) filled++; });
      LAYOUT_FAMILIES.forEach((l) => { if (bySchoolLayout[s]?.[l]) filled++; });
    });

    const thinSchools = DESIGN_SCHOOLS.filter((s) => {
      const fmt = Object.keys(bySchoolFormat[s] || {}).length;
      const ind = Object.keys(bySchoolIndustry[s] || {}).length;
      return fmt < 3 || ind < 3;
    });

    return { bySchoolFormat, bySchoolIndustry, bySchoolUseCase, bySchoolLayout, totalCells, filled, thinSchools };
  }, [specimens]);

  const coveragePct = stats.totalCells > 0 ? Math.round((stats.filled / stats.totalCells) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Summary header */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-lg border border-soft-grey p-3">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide">Specimens</p>
          <p className="text-xl font-inter font-semibold text-ink-black mt-0.5">{specimens.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-3">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide">Coverage</p>
          <p className="text-xl font-inter font-semibold text-ink-black mt-0.5">{coveragePct}%</p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-3">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide">Unique Combos</p>
          <p className="text-xl font-inter font-semibold text-ink-black mt-0.5">{stats.filled}</p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-3">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide">Thin Schools</p>
          <p className="text-xl font-inter font-semibold text-ink-black mt-0.5">{stats.thinSchools.length}</p>
        </div>
      </div>

      {stats.thinSchools.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs font-inter text-amber-700">
            <span className="font-medium">Thin coverage:</span>{" "}
            {stats.thinSchools.map((s) => s.replace(/_/g, " ")).join(", ")} — need more format and industry diversity.
          </p>
        </div>
      )}

      {/* Matrices */}
      <div className="space-y-4">
        <details className="bg-white rounded-lg border border-soft-grey overflow-hidden" open>
          <summary className="flex items-center gap-2 px-4 py-2.5 cursor-pointer select-none">
            <Layers className="w-3.5 h-3.5 text-metadata-grey" />
            <span className="text-xs font-inter font-medium text-ink-black">School × Format</span>
            <span className="ml-auto text-[10px] font-inter text-metadata-grey">
              {Object.values(stats.bySchoolFormat).reduce((a, r) => a + Object.keys(r).length, 0)} filled
            </span>
          </summary>
          <div className="px-3 pb-3">
            <Matrix rows={DESIGN_SCHOOLS} cols={FORMATS} counts={stats.bySchoolFormat} rowLabel="School" />
          </div>
        </details>

        <details className="bg-white rounded-lg border border-soft-grey overflow-hidden">
          <summary className="flex items-center gap-2 px-4 py-2.5 cursor-pointer select-none">
            <CheckCircle2 className="w-3.5 h-3.5 text-metadata-grey" />
            <span className="text-xs font-inter font-medium text-ink-black">School × Industry</span>
            <span className="ml-auto text-[10px] font-inter text-metadata-grey">
              {Object.values(stats.bySchoolIndustry).reduce((a, r) => a + Object.keys(r).length, 0)} filled
            </span>
          </summary>
          <div className="px-3 pb-3">
            <Matrix rows={DESIGN_SCHOOLS} cols={INDUSTRIES} counts={stats.bySchoolIndustry} rowLabel="School" />
          </div>
        </details>

        <details className="bg-white rounded-lg border border-soft-grey overflow-hidden">
          <summary className="flex items-center gap-2 px-4 py-2.5 cursor-pointer select-none">
            <CheckCircle2 className="w-3.5 h-3.5 text-metadata-grey" />
            <span className="text-xs font-inter font-medium text-ink-black">School × Use Case</span>
            <span className="ml-auto text-[10px] font-inter text-metadata-grey">
              {Object.values(stats.bySchoolUseCase).reduce((a, r) => a + Object.keys(r).length, 0)} filled
            </span>
          </summary>
          <div className="px-3 pb-3">
            <Matrix rows={DESIGN_SCHOOLS} cols={USE_CASES} counts={stats.bySchoolUseCase} rowLabel="School" />
          </div>
        </details>

        <details className="bg-white rounded-lg border border-soft-grey overflow-hidden">
          <summary className="flex items-center gap-2 px-4 py-2.5 cursor-pointer select-none">
            <Layers className="w-3.5 h-3.5 text-metadata-grey" />
            <span className="text-xs font-inter font-medium text-ink-black">School × Layout Family</span>
            <span className="ml-auto text-[10px] font-inter text-metadata-grey">
              {Object.values(stats.bySchoolLayout).reduce((a, r) => a + Object.keys(r).length, 0)} filled
            </span>
          </summary>
          <div className="px-3 pb-3">
            <Matrix rows={DESIGN_SCHOOLS} cols={LAYOUT_FAMILIES} counts={stats.bySchoolLayout} rowLabel="School" />
          </div>
        </details>
      </div>
    </div>
  );
}