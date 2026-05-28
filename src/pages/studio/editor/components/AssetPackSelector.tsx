import { useEffect, useState } from "react";
import { X, Package, PackageOpen, ArrowRight, Users, BarChart3, BookOpen, Building2, Radio, Film, MapPin, Languages, Utensils, Sparkles, Loader2 } from "lucide-react";
import { supabase, checkDbReachable } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { TemplateService } from "@/lib/easel-api/templates";

interface AssetPack {
  id: number;
  name: string;
  slug: string;
  description: string;
  entity_type: string;
  default_template_family_id: number | null;
  default_family_key: string | null;
  default_color_mode: string | null;
  default_typography_mode: string | null;
  default_format: string | null;
  default_intent: string | null;
  includes_types: string[];
  platforms: string[];
  template_family_ids: number[];
  industry: string | null;
}

interface AssetPackSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPack: (pack: AssetPack) => void;
}

const ENTITY_ICONS: Record<string, typeof Users> = {
  // Generic brand verticals
  brand: Users,
  product: BarChart3,
  guide: BookOpen,
  company: Building2,
  category: Radio,
  campaign: PackageOpen,
  // Legacy compat for pre-decoupled records
  artist: Users,
  chart: BarChart3,
  label: Building2,
  genre: Radio,
  release: PackageOpen,
  track: Radio,
  playlist: PackageOpen,
  film: Film,
  place: MapPin,
  language: Languages,
  food: Utensils,
  recipe: Utensils,
  editorial: BookOpen,
  fashion: Users,
  wellness: Sparkles,
  tech: Building2,
  travel: MapPin,
  education: BookOpen,
  universal: Sparkles,
};

function useOrgAssetPacks() {
  const { organizationId } = useBrandConfig();
  const [packs, setPacks] = useState<AssetPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    async function fetchPacks() {
      setLoading(true);
      setUsingFallback(false);

      const reachable = await checkDbReachable();
      if (!reachable) {
        setPacks([]);
        setUsingFallback(true);
        setLoading(false);
        return;
      }

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        let query = supabase
          .from("studio_brand_asset_packs")
          .select("*")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .abortSignal(controller.signal);

        if (organizationId) {
          query = query.eq("organization_id", organizationId);
        } else {
          query = query.is("organization_id", null);
        }

        const { data: packsData, error: packsError } = await query;
        clearTimeout(timeoutId);

        if (packsError) {
          console.error("Asset pack fetch error:", packsError);
          setPacks([]);
          setUsingFallback(true);
          setLoading(false);
          return;
        }

        // Fetch template family keys to map IDs to keys
        const allFamilyIds = (packsData || [])
          .flatMap((p: Record<string, unknown>) => {
            const ids = p.template_family_ids as number[] | null;
            const defaultId = p.default_template_family_id as number | null;
            return [...(ids || []), ...(defaultId ? [defaultId] : [])];
          })
          .filter((id, i, arr) => arr.indexOf(id) === i);

        let familyKeyMap: Record<number, string> = {};
        if (allFamilyIds.length > 0) {
          const familiesResult = await TemplateService.getTemplateFamilies(organizationId);
          for (const family of familiesResult.data || []) {
            const numericId = Number(family.id);
            if (!Number.isFinite(numericId) || !allFamilyIds.includes(numericId)) continue;
            familyKeyMap[numericId] = family.family_key;
          }
        }

        const rows = (packsData || []).map((row: Record<string, unknown>) => {
          const defaultId = row.default_template_family_id ? Number(row.default_template_family_id) : null;
          return {
            id: Number(row.id),
            name: String(row.name || ""),
            slug: String(row.slug || ""),
            description: String(row.description || ""),
            entity_type: String(row.entity_type || "universal"),
            default_template_family_id: defaultId,
            default_family_key: defaultId ? familyKeyMap[defaultId] || null : null,
            default_color_mode: row.default_color_mode ? String(row.default_color_mode) : null,
            default_typography_mode: row.default_typography_mode ? String(row.default_typography_mode) : null,
            default_format: row.default_format ? String(row.default_format) : null,
            default_intent: row.default_intent ? String(row.default_intent) : null,
            includes_types: Array.isArray(row.includes_types) ? row.includes_types : [],
            platforms: Array.isArray(row.platforms) ? row.platforms : [],
            template_family_ids: Array.isArray(row.template_family_ids) ? row.template_family_ids.map(Number) : [],
            industry: row.industry ? String(row.industry) : null,
          };
        });

        setPacks(rows);
        if (rows.length === 0) setUsingFallback(true);
      } catch (err) {
        console.error("Asset pack network error:", err);
        setPacks([]);
        setUsingFallback(true);
      }

      setLoading(false);
    }
    fetchPacks();
  }, [organizationId]);

  return { packs, loading, usingFallback };
}

export default function AssetPackSelector({ isOpen, onClose, onSelectPack }: AssetPackSelectorProps) {
  const { packs, loading, usingFallback } = useOrgAssetPacks();
  const [filterEntity, setFilterEntity] = useState<string>("all");

  if (!isOpen) return null;

  const filtered = filterEntity === "all"
    ? packs
    : packs.filter((p) => p.entity_type === filterEntity);

  const entities = [...new Set(packs.map((p) => p.entity_type))];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-soft-grey shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center">
              <Package className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">Asset Packs</h2>
              <p className="text-xs text-metadata-grey font-inter">Industry-tailored content packs for your brand</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fallback notice */}
        {usingFallback && (
          <div className="px-5 py-2 bg-amber-50 border-b border-amber-100 text-[11px] text-amber-700 font-inter">
            No brand-specific asset packs found. Create an organization with an industry to auto-generate tailored packs, or select from default templates.
          </div>
        )}

        {/* Entity filter */}
        <div className="px-5 py-3 border-b border-soft-grey flex items-center gap-2 shrink-0 overflow-x-auto">
          <button
            onClick={() => setFilterEntity("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-colors whitespace-nowrap ${
              filterEntity === "all"
                ? "bg-ink-black text-white"
                : "bg-soft-grey/30 text-metadata-grey hover:text-ink-black"
            }`}
          >
            All Packs
          </button>
          {entities.map((entity) => {
            const Icon = ENTITY_ICONS[entity] || Package;
            return (
              <button
                key={entity}
                onClick={() => setFilterEntity(entity)}
                className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-colors whitespace-nowrap capitalize flex items-center gap-1.5 ${
                  filterEntity === entity
                    ? "bg-ink-black text-white"
                    : "bg-soft-grey/30 text-metadata-grey hover:text-ink-black"
                }`}
              >
                <Icon className="w-3 h-3" />
                {entity.replace(/_/g, " ")}
              </button>
            );
          })}
        </div>

        {/* Pack list */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="text-center py-8 text-metadata-grey text-sm font-inter flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading packs...
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8">
              <Package className="w-8 h-8 text-metadata-grey/30 mx-auto mb-2" />
              <p className="text-sm text-metadata-grey font-inter mb-1">No asset packs found</p>
              <p className="text-xs text-metadata-grey font-inter max-w-sm mx-auto">
                {usingFallback
                  ? "Create an organization and select an industry to auto-generate tailored asset packs."
                  : "Try adjusting your filters."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((pack) => {
                const Icon = ENTITY_ICONS[pack.entity_type] || Package;
                return (
                  <button
                    key={pack.id}
                    onClick={() => onSelectPack(pack)}
                    className="w-full text-left p-4 rounded-lg border border-soft-grey hover:border-easel-green/40 hover:bg-paper/50 transition-all group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-paper flex items-center justify-center shrink-0 group-hover:bg-easel-green/10 transition-colors">
                        <Icon className="w-4 h-4 text-metadata-grey group-hover:text-easel-green transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-garamond text-sm font-semibold text-ink-black">
                            {pack.name}
                          </h3>
                          <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize">
                            {pack.entity_type.replace(/_/g, " ")}
                          </span>
                          {pack.industry && (
                            <span className="text-[10px] font-medium text-metadata-grey bg-soft-grey/30 px-2 py-0.5 rounded-full capitalize">
                              {pack.industry.replace(/_/g, " ")}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-metadata-grey font-inter line-clamp-2 mb-2">
                          {pack.description}
                        </p>
                        <div className="flex items-center gap-3 text-[10px] text-metadata-grey font-inter">
                          <span>{pack.includes_types.length} asset types</span>
                          <span className="w-1 h-1 rounded-full bg-soft-grey" />
                          <span>{pack.platforms.join(", ")}</span>
                          <span className="w-1 h-1 rounded-full bg-soft-grey" />
                          <span>{pack.default_color_mode || "Auto"}</span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-metadata-grey group-hover:text-easel-green transition-colors shrink-0 mt-1" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}