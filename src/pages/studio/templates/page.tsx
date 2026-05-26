import { useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import {
  CONTENT_TYPES,
  PRIMARY_INTENTS,
  getCompositionLabel,
  type ContentType,
  type PrimaryIntent,
} from "@/types/workspace";
import { Search, LayoutGrid, LayoutList, ArrowLeft, Wand2 } from "lucide-react";
import { useTemplateDirectory, getTierLabel } from "@/hooks/useTemplateDirectory";
import { TemplateCard } from "./components/TemplateCard";
import { EmptyState } from "./components/EmptyState";
import { generateBrandArtDirection, type Industry } from "@/lib/artDirectionGenerator";
import { supabase } from "@/lib/supabase";

function FilterPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
        active
          ? "bg-[var(--wk-ink)] text-white"
          : "bg-white border border-[var(--wk-soft-grey)] text-[var(--wk-meta-grey)] hover:text-[var(--wk-ink)] hover:border-[var(--wk-ink)]/30"
      }`}
    >
      {label}
    </button>
  );
}

function SortDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="text-xs font-inter text-[var(--wk-ink)] bg-white border border-[var(--wk-soft-grey)] rounded-lg px-3 py-1.5 focus:outline-none focus:border-[var(--wk-green)] cursor-pointer"
    >
      <option value="dna">Sort: DNA Match</option>
      <option value="name">Sort: Name</option>
      <option value="type">Sort: Type</option>
    </select>
  );
}

function TemplatePage() {
  const { organizationId } = useBrandConfig();
  const {
    templates,
    loading,
    error,
    hasBrandDNA,
    hasSpecimens,
    hasTemplateFamilies,
    refetch,
  } = useTemplateDirectory(organizationId);

  const [search, setSearch] = useState("");
  const [activeContentType, setActiveContentType] = useState<ContentType | "all">("all");
  const [activeIntent, setActiveIntent] = useState<PrimaryIntent | "all">("all");
  const [activeFormat, setActiveFormat] = useState<string>("all");
  const [activeIndustry, setActiveIndustry] = useState<string>("all");
  const [activeStyle, setActiveStyle] = useState<string>("all");
  const [activeTier, setActiveTier] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState("dna");
  const [generating, setGenerating] = useState(false);

  // Derive dynamic filter options from templates
  const availableFormats = useMemo(
    () => Array.from(new Set(templates.map((t) => t.format))).sort(),
    [templates]
  );
  const availableIndustries = useMemo(
    () =>
      Array.from(new Set(templates.flatMap((t) => t.industryTags.filter(Boolean)))).sort(),
    [templates]
  );
  const availableStyles = useMemo(
    () =>
      Array.from(new Set(templates.flatMap((t) => t.styleTags.filter(Boolean)))).sort(),
    [templates]
  );

  const filtered = useMemo(() => {
    let result = templates.filter((t) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.composition.toLowerCase().includes(q);
      const matchesContentType =
        activeContentType === "all" ||
        t.supportedContentTypes.includes(activeContentType as string);
      const matchesIntent =
        activeIntent === "all" ||
        t.supportedIntents.includes(activeIntent as string);
      const matchesFormat = activeFormat === "all" || t.format === activeFormat;
      const matchesIndustry =
        activeIndustry === "all" || t.industryTags.includes(activeIndustry);
      const matchesStyle = activeStyle === "all" || t.styleTags.includes(activeStyle);
      const matchesTier = activeTier === "all" || t.matchTier === activeTier;
      return (
        matchesSearch &&
        matchesContentType &&
        matchesIntent &&
        matchesFormat &&
        matchesIndustry &&
        matchesStyle &&
        matchesTier
      );
    });

    // Sort
    switch (sortBy) {
      case "dna":
        result.sort((a, b) => {
          if (b.dnaMatchScore !== a.dnaMatchScore) {
            return b.dnaMatchScore - a.dnaMatchScore;
          }
          return a.sortOrder - b.sortOrder;
        });
        break;
      case "name":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "type":
        result.sort((a, b) => a.entityType.localeCompare(b.entityType));
        break;
    }

    return result;
  }, [
    templates,
    search,
    activeContentType,
    activeIntent,
    activeFormat,
    activeIndustry,
    activeStyle,
    activeTier,
    sortBy,
  ]);

  const handleGenerate = useCallback(async () => {
    if (!organizationId) return;
    setGenerating(true);

    try {
      // Fetch brand industry from rulebook
      const { data: rbData } = await supabase
        .from("studio_brand_rulebooks")
        .select("industry_category")
        .eq("organization_id", organizationId)
        .maybeSingle();

      const industry = (rbData?.industry_category as string) || "universal";

      // Validate it's a known Industry key
      const validIndustries: Industry[] = [
        "cultural_platform",
        "food",
        "fashion",
        "wellness",
        "tech",
        "travel",
        "education",
        "finance",
        "real_estate",
        "healthcare",
        "nonprofit",
        "agency",
        "ecommerce",
        "sports",
        "automotive",
        "beauty",
        "parenting",
        "gaming",
        "professional_services",
        "universal",
      ];

      const safeIndustry = validIndustries.includes(industry as Industry)
        ? (industry as Industry)
        : "universal";

      await generateBrandArtDirection(organizationId, safeIndustry);
      refetch();
    } catch (err) {
      console.error("Failed to generate templates:", err);
    } finally {
      setGenerating(false);
    }
  }, [organizationId, refetch]);

  const activeFilterCount = [
    activeContentType !== "all",
    activeIntent !== "all",
    activeFormat !== "all",
    activeIndustry !== "all",
    activeStyle !== "all",
    activeTier !== "all",
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[var(--wk-paper)] font-inter">
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <Link
              to="/studio"
              className="inline-flex items-center gap-1.5 text-xs text-[var(--wk-meta-grey)] hover:text-[var(--wk-ink)] transition-colors mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Studio
            </Link>
            <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-[var(--wk-ink)] mb-2">
              Template Directory
            </h1>
            <p className="text-[var(--wk-meta-grey)] text-sm font-inter max-w-lg">
              {hasTemplateFamilies
                ? `Browse ${templates.length} dynamically generated templates. Each is scored against your Brand DNA and matched to proven design specimens and atoms.`
                : "Templates are generated from your Brand DNA, Design Library specimens, and atomic design system. Set up your brand identity to get started."}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <SortDropdown value={sortBy} onChange={setSortBy} />
            <button
              onClick={() => setViewMode("grid")}
              className={`w-8 h-8 flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-[var(--wk-ink)] text-white border-[var(--wk-ink)]"
                  : "bg-white border-[var(--wk-soft-grey)] text-[var(--wk-meta-grey)] hover:text-[var(--wk-ink)]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`w-8 h-8 flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-[var(--wk-ink)] text-white border-[var(--wk-ink)]"
                  : "bg-white border-[var(--wk-soft-grey)] text-[var(--wk-meta-grey)] hover:text-[var(--wk-ink)]"
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Filters + Search */}
        <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] p-5 mb-8 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--wk-meta-grey)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates by name, composition, or description..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-[var(--wk-soft-grey)] bg-white text-sm font-inter text-[var(--wk-ink)] focus:outline-none focus:border-[var(--wk-green)]"
            />
          </div>

          {/* Content Type */}
          <div>
            <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
              Content Type
            </p>
            <div className="flex flex-wrap gap-2">
              <FilterPill
                label="All Types"
                active={activeContentType === "all"}
                onClick={() => setActiveContentType("all")}
              />
              {CONTENT_TYPES.map((ct) => (
                <FilterPill
                  key={ct.key}
                  label={ct.label}
                  active={activeContentType === ct.key}
                  onClick={() => setActiveContentType(ct.key)}
                />
              ))}
            </div>
          </div>

          {/* Intent */}
          <div>
            <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
              Primary Intent
            </p>
            <div className="flex flex-wrap gap-2">
              <FilterPill
                label="All Intents"
                active={activeIntent === "all"}
                onClick={() => setActiveIntent("all")}
              />
              {PRIMARY_INTENTS.map((i) => (
                <FilterPill
                  key={i.key}
                  label={i.label}
                  active={activeIntent === i.key}
                  onClick={() => setActiveIntent(i.key)}
                />
              ))}
            </div>
          </div>

          {/* Format / Industry / Style / Match Tier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
                Format
              </p>
              <div className="flex flex-wrap gap-2">
                <FilterPill
                  label="All"
                  active={activeFormat === "all"}
                  onClick={() => setActiveFormat("all")}
                />
                {availableFormats.map((f) => (
                  <FilterPill
                    key={f}
                    label={f}
                    active={activeFormat === f}
                    onClick={() => setActiveFormat(f)}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
                Industry
              </p>
              <div className="flex flex-wrap gap-2">
                <FilterPill
                  label="All"
                  active={activeIndustry === "all"}
                  onClick={() => setActiveIndustry("all")}
                />
                {availableIndustries.map((ind) => (
                  <FilterPill
                    key={ind}
                    label={ind}
                    active={activeIndustry === ind}
                    onClick={() => setActiveIndustry(ind)}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
                Style
              </p>
              <div className="flex flex-wrap gap-2">
                <FilterPill
                  label="All"
                  active={activeStyle === "all"}
                  onClick={() => setActiveStyle("all")}
                />
                {availableStyles.map((s) => (
                  <FilterPill
                    key={s}
                    label={s}
                    active={activeStyle === s}
                    onClick={() => setActiveStyle(s)}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
                DNA Match
              </p>
              <div className="flex flex-wrap gap-2">
                <FilterPill
                  label="All"
                  active={activeTier === "all"}
                  onClick={() => setActiveTier("all")}
                />
                {(["perfect", "strong", "good", "weak"] as const).map((tier) => (
                  <FilterPill
                    key={tier}
                    label={getTierLabel(tier)}
                    active={activeTier === tier}
                    onClick={() => setActiveTier(tier)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Results count + clear */}
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter">
              {filtered.length} template{filtered.length !== 1 ? "s" : ""} match your filters
              {activeFilterCount > 0 && ` · ${activeFilterCount} filter${activeFilterCount > 1 ? "s" : ""} active`}
            </p>
            {activeFilterCount > 0 && (
              <button
                onClick={() => {
                  setActiveContentType("all");
                  setActiveIntent("all");
                  setActiveFormat("all");
                  setActiveIndustry("all");
                  setActiveStyle("all");
                  setActiveTier("all");
                  setSearch("");
                }}
                className="text-[11px] font-inter text-[var(--wk-meta-grey)] hover:text-[var(--wk-ink)] underline cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-[var(--wk-soft-grey)] overflow-hidden animate-pulse"
              >
                <div className="h-[200px] bg-[var(--wk-soft-grey)]/40" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-[var(--wk-soft-grey)]/40 rounded w-3/4" />
                  <div className="h-3 bg-[var(--wk-soft-grey)]/40 rounded w-full" />
                  <div className="h-3 bg-[var(--wk-soft-grey)]/40 rounded w-2/3" />
                  <div className="h-8 bg-[var(--wk-soft-grey)]/40 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="bg-white rounded-xl border border-red-200 p-6 text-center">
            <p className="text-sm text-red-600 font-inter mb-2">Failed to load templates</p>
            <p className="text-xs text-red-400 font-inter">{error}</p>
            <button
              onClick={refetch}
              className="mt-3 text-xs font-inter text-[var(--wk-ink)] underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filtered.length === 0 && (
          <EmptyState
            hasBrandDNA={hasBrandDNA}
            hasSpecimens={hasSpecimens}
            hasTemplateFamilies={hasTemplateFamilies}
            organizationId={organizationId}
            onGenerate={handleGenerate}
            generating={generating}
          />
        )}

        {/* Results */}
        {!loading && !error && filtered.length > 0 && (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((template) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    viewMode="grid"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((template) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    viewMode="list"
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function TemplateDirectoryPage() {
  return (
    <BrandConfigProvider>
      <TemplatePage />
    </BrandConfigProvider>
  );
}