import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Filter,
  ChevronDown,
  ArrowLeft,
  ShoppingBag,
  Sparkles,
  Tag,
  CheckCircle2,
  Eye,
  Loader2,
  TrendingUp,
  Layers,
} from "lucide-react";
import { AdminApiService } from "@/lib/easel-api/admin";
import { getSchoolColor } from "@/pages/studio/admin/design-library/lib/schoolAtoms";
import {
  formatPriceFactors,
  getPriceTierLabel,
  getPriceTierColor,
} from "@/lib/marketplacePricing";

interface MarketplaceItem {
  id: string;
  title: string;
  primary_discipline: string;
  format: string;
  preview_url: string | null;
  marketplace_price: number;
  marketplace_pricing_factors: {
    rarity_score: number;
    atom_uniqueness: number;
    curator_reputation: number;
    school_demand: number;
    specimen_count: number;
  } | null;
  marketplace_listed_at: string;
  preflight_scores: { overall?: number; atom_usefulness?: number } | null;
  corrected_atoms: { axis: string; value: string; strength?: string }[];
  discipline_tags: string[];
  industry_context: string;
  layout_family: string;
  curator_notes: string;
}

const SCHOOLS = [
  "swiss", "bauhaus", "modernist_poster", "minimal_product", "luxury_fashion_editorial",
  "japanese_minimal", "information_design", "editorial_magazine", "brutalist_web",
  "anti_design_diy", "folk_vernacular", "streetwear_graphic", "y2k_futurist",
  "tactical_utility", "corporate_systematic", "organic_expressive", "craft_artisan",
  "midcentury_modern", "memphis_postmodern", "letterpress_hand_set",
];

function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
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

function MarketplaceCard({ item }: { item: MarketplaceItem }) {
  const [expanded, setExpanded] = useState(false);
  const priceTierLabel = getPriceTierLabel(item.marketplace_price || 49);
  const priceTierColor = getPriceTierColor(item.marketplace_price || 49);
  const factors = item.marketplace_pricing_factors;
  const factorTags = factors ? formatPriceFactors(factors) : [];
  const overallScore = item.preflight_scores?.overall;

  return (
    <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] overflow-hidden hover:border-[var(--wk-ink)]/20 transition-all group">
      {/* Preview */}
      <div className="relative h-48 bg-paper flex items-center justify-center overflow-hidden">
        {item.preview_url ? (
          <img
            src={item.preview_url}
            alt={item.title}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="text-center p-4">
            <div
              className="w-16 h-16 rounded-lg mx-auto mb-2 flex items-center justify-center"
              style={{ backgroundColor: getSchoolColor(item.primary_discipline) + "18" }}
            >
              <Layers className="w-6 h-6" style={{ color: getSchoolColor(item.primary_discipline) }} />
            </div>
            <p className="text-[10px] font-inter text-metadata-grey">
              {item.primary_discipline?.replace(/_/g, " ")}
            </p>
          </div>
        )}
        {/* Price badge */}
        <div className="absolute top-3 right-3">
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-inter font-semibold text-white shadow-sm"
            style={{ backgroundColor: priceTierColor }}
          >
            ${item.marketplace_price}
          </span>
        </div>
        {/* Verified badge */}
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/90 text-[10px] font-inter font-medium text-ink-black shadow-sm">
            <CheckCircle2 className="w-3 h-3 text-[#85C441]" />
            Verified Specimen
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-4 space-y-3">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-inter font-semibold border"
              style={{
                backgroundColor: getSchoolColor(item.primary_discipline) + "14",
                borderColor: getSchoolColor(item.primary_discipline) + "30",
                color: getSchoolColor(item.primary_discipline),
              }}
            >
              <Tag className="w-2.5 h-2.5" />
              {item.primary_discipline?.replace(/_/g, " ")}
            </span>
            <span className="text-[10px] font-inter text-metadata-grey">{item.format}</span>
          </div>
          <h3 className="text-sm font-inter font-semibold text-ink-black leading-snug">
            {item.title}
          </h3>
        </div>

        {/* Tier label */}
        <div className="flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1 text-[10px] font-inter font-medium"
            style={{ color: priceTierColor }}
          >
            <Sparkles className="w-3 h-3" />
            {priceTierLabel} Tier
          </span>
          {overallScore !== undefined && (
            <span className="text-[10px] font-inter text-metadata-grey">
              {(overallScore * 100).toFixed(0)}% curator score
            </span>
          )}
        </div>

        {/* Pricing factors */}
        {factorTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {factorTags.map((tag) => (
              <span
                key={tag}
                className="inline-block px-1.5 py-0.5 rounded bg-paper text-[9px] font-inter text-metadata-grey"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Atom preview */}
        {item.corrected_atoms && item.corrected_atoms.length > 0 && (
          <div className="border-t border-[var(--wk-soft-grey)] pt-3">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              {item.corrected_atoms.length} curated atoms
              <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>
            {expanded && (
              <div className="mt-2 space-y-1.5">
                {item.corrected_atoms.slice(0, 6).map((atom, i) => (
                  <div key={i} className="flex items-center gap-2 text-[10px]">
                    <span className="font-inter font-medium text-ink-black min-w-[80px]">{atom.axis}</span>
                    <span className="text-metadata-grey">→</span>
                    <span className="font-inter text-metadata-grey">{atom.value}</span>
                    {atom.strength === "primary" && (
                      <span className="text-[9px] px-1 rounded bg-green-50 text-green-700">primary</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action */}
        <button
          className="w-full py-2 rounded-lg border border-[var(--wk-soft-grey)] text-xs font-inter font-medium text-ink-black hover:bg-ink-black hover:text-white hover:border-ink-black transition-all whitespace-nowrap cursor-pointer"
          onClick={() => {
            // In a real implementation, this would trigger purchase flow
            alert(`Purchase flow for "${item.title}" at $${item.marketplace_price}\n\nThis would integrate with Stripe for checkout.`);
          }}
        >
          <ShoppingBag className="w-3.5 h-3.5 inline mr-1.5" />
          Purchase Template
        </button>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [schoolFilter, setSchoolFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"price_asc" | "price_desc" | "newest" | "curator_score">("newest");

  useEffect(() => {
    async function loadListings() {
      setLoading(true);
      const { data } = await AdminApiService.list<Record<string, unknown>>("admin_specimens", {
        eq: { marketplace_status: "listed" },
        orderColumn: "marketplace_listed_at",
        orderAscending: false,
      });

      setItems((data || []) as unknown as MarketplaceItem[]);
      setLoading(false);
    }
    loadListings();
  }, []);

  const filtered = useMemo(() => {
    let result = items.filter((item) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.primary_discipline.toLowerCase().includes(q) ||
        (item.industry_context || "").toLowerCase().includes(q);
      const matchesSchool = schoolFilter === "all" || item.primary_discipline === schoolFilter;
      return matchesSearch && matchesSchool;
    });

    switch (sortBy) {
      case "price_asc":
        result.sort((a, b) => (a.marketplace_price || 0) - (b.marketplace_price || 0));
        break;
      case "price_desc":
        result.sort((a, b) => (b.marketplace_price || 0) - (a.marketplace_price || 0));
        break;
      case "curator_score":
        result.sort((a, b) => ((b.preflight_scores?.overall || 0) - (a.preflight_scores?.overall || 0)));
        break;
      case "newest":
      default:
        break;
    }

    return result;
  }, [items, search, schoolFilter, sortBy]);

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
              Atomic Commerce
            </h1>
            <p className="text-[var(--wk-meta-grey)] text-sm font-inter max-w-lg">
              Premium design templates sourced from curator-approved specimens. Each one is backed by real design school atoms, verified by curators, and priced dynamically based on rarity, uniqueness, and demand.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs font-inter text-[var(--wk-ink)] bg-white border border-[var(--wk-soft-grey)] rounded-lg px-3 py-1.5 focus:outline-none cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Sort: Price (Low)</option>
              <option value="price_desc">Sort: Price (High)</option>
              <option value="curator_score">Sort: Curator Score</option>
            </select>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] p-5 mb-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--wk-meta-grey)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, school, or industry..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-[var(--wk-soft-grey)] bg-white text-sm font-inter text-[var(--wk-ink)] focus:outline-none focus:border-[var(--wk-green)]"
            />
          </div>

          <div>
            <p className="text-[11px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-2">
              Design School
            </p>
            <div className="flex flex-wrap gap-2">
              <FilterPill label="All Schools" active={schoolFilter === "all"} onClick={() => setSchoolFilter("all")} />
              {SCHOOLS.map((s) => (
                <FilterPill
                  key={s}
                  label={s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                  active={schoolFilter === s}
                  onClick={() => setSchoolFilter(s)}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter">
              {filtered.length} template{filtered.length !== 1 ? "s" : ""} available
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-[var(--wk-soft-grey)] overflow-hidden animate-pulse">
                <div className="h-48 bg-[var(--wk-soft-grey)]/40" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-[var(--wk-soft-grey)]/40 rounded w-3/4" />
                  <div className="h-3 bg-[var(--wk-soft-grey)]/40 rounded w-full" />
                  <div className="h-8 bg-[var(--wk-soft-grey)]/40 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-16 bg-white rounded-xl border border-[var(--wk-soft-grey)]">
            <div className="w-16 h-16 rounded-full bg-paper flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-7 h-7 text-metadata-grey" />
            </div>
            <h2 className="font-garamond text-xl font-semibold text-ink-black mb-2">
              No listings yet
            </h2>
            <p className="text-sm text-metadata-grey max-w-md mx-auto font-inter">
              Curator-approved specimens will appear here once they are published to the marketplace. Check back soon for premium design templates.
            </p>
          </div>
        )}

        {/* Results */}
        {!loading && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <MarketplaceCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}