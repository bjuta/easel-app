import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Grid3X3,
  List,
  Image,
  Clock,
  CheckCircle2,
  Download,
  Pencil,
  Trash2,
  History,
  Loader2,
  X,
  SlidersHorizontal,
  ArrowUpDown,
  PackageOpen,
  AlertTriangle,
  Folder,
  Building2,
  ArrowRight,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { BrandConfigProvider } from "@/contexts/BrandConfigContext";
import { rasterizeAsset, triggerDownload } from "@/lib/assetExport";
import { useMobileDetect } from "@/hooks/useMobileDetect";
import MobileLibraryView from "./components/MobileLibraryView";

interface StudioAsset {
  id: number;
  title: string;
  entity_type: string;
  template_family: string;
  color_mode: string;
  approval_status: string;
  quality_status: string;
  updated_at: string;
  created_at: string;
  copy_headline: string;
  copy_subline: string;
  copy_cta: string;
  format: string;
  image_url: string;
  version_number: number;
  campaign_id: number | null;
  campaign_name?: string;
  typography_mode?: string;
}

interface Campaign {
  id: number;
  name: string;
}

type SortMode = "newest" | "oldest" | "az" | "za";

const ENTITY_OPTIONS = [
  { value: "all", label: "All Types" },
  { value: "brand", label: "Brand / Identity" },
  { value: "product", label: "Product / Collection" },
  { value: "guide", label: "Guide / Resource" },
  { value: "company", label: "Company / Publisher" },
  { value: "category", label: "Category / Style" },
  { value: "campaign", label: "Campaign / Launch" },
];


export default function StudioLibrary() {
  return (
    <BrandConfigProvider>
      <LibraryContent />
    </BrandConfigProvider>
  );
}

function LibraryContent() {
  const { config, organizationId } = useBrandConfig();
  const [assets, setAssets] = useState<StudioAsset[]>([]);

  const [campaigns, setCampaigns] = useState<Record<number, string>>();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterEntity, setFilterEntity] = useState<string>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [exportingAsset, setExportingAsset] = useState<number | null>(null);
  const [exportTarget, setExportTarget] = useState<StudioAsset | null>(null);
  const [bulkSelected, setBulkSelected] = useState<number[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [noOrg, setNoOrg] = useState(false);
  const navigate = useNavigate();

  const { isMobile } = useMobileDetect();

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Export via edge function + native canvas rasterization
  useEffect(() => {
    if (!exportTarget) return;

    let cancelled = false;
    async function doExport() {
      if (cancelled) return;
      try {
        const dataUrl = await rasterizeAsset({
          headline: exportTarget.copy_headline || exportTarget.title || "",
          subline: exportTarget.copy_subline || "",
          cta: exportTarget.copy_cta || "",
          metadata: [],
          compositionType: exportTarget.template_family || "editorial_split",
          colorMode: exportTarget.color_mode || "Clean Editorial White",
          typographyMode: exportTarget.typography_mode || "Mixed",
          format: exportTarget.format || "feed",
          imageUrl: exportTarget.image_url || "",
          imageRole: "Hero",
          focalX: 50,
          focalY: 50,
          cropZoom: 100,
          logoUrl: "",
          entityType: exportTarget.entity_type || "article",
          primaryIntent: "Introduce",
          pixelRatio: 2,
          mimeType: "image/png",
        });

        const name = (exportTarget.copy_headline || exportTarget.title || "export").replace(/[^a-z0-9]/gi, "-").toLowerCase();
        triggerDownload(dataUrl, `${name}-${exportTarget.format || "feed"}-${Date.now()}.png`);
        showToast(`Exported "${exportTarget.copy_headline || exportTarget.title || "Untitled"}"`);
      } catch (err) {
        console.error("Export failed:", err);
        showToast("Export failed. Try again.", "error");
      } finally {
        if (!cancelled) {
          setExportingAsset(null);
          setExportTarget(null);
        }
      }
    }

    doExport();
    return () => { cancelled = true; };
  }, [exportTarget, showToast]);

  useEffect(() => {
    fetchAssetsAndCampaigns();
  }, [filterStatus, organizationId]);

  async function fetchAssetsAndCampaigns() {
    setLoading(true);
    setBulkSelected([]);

    if (!organizationId) {
      setNoOrg(true);
      setAssets([]);
      setCampaigns({});
      setLoading(false);
      return;
    }
    setNoOrg(false);

    const { data: campaignsData } = await supabase
      .from("studio_campaigns")
      .select("id, name")
      .eq("organization_id", organizationId)
      .eq("status", "active");

    const campaignMap: Record<number, string> = {};
    (campaignsData || []).forEach((c: Campaign) => {
      campaignMap[c.id] = c.name;
    });
    setCampaigns(campaignMap);

    let query = supabase
      .from("studio_assets")
      .select("*")
      .eq("organization_id", organizationId);
    if (filterStatus !== "all") {
      query = query.eq("approval_status", filterStatus);
    }
    const { data } = await query.order("updated_at", { ascending: false });

    const enriched = (data || []).map((a: StudioAsset) => ({
      ...a,
      campaign_name: a.campaign_id ? campaignMap[a.campaign_id] : undefined,
    }));

    setAssets(enriched);
    setLoading(false);
  }

  async function deleteAsset(id: number) {
    const { error } = await supabase.from("studio_assets").delete().eq("id", id);
    if (error) {
      showToast("Failed to delete asset", "error");
      return;
    }
    setAssets((prev) => prev.filter((a) => a.id !== id));
    setBulkSelected((prev) => prev.filter((x) => x !== id));
    setDeleteConfirmId(null);
    showToast("Asset deleted");
  }

  async function archiveAsset(id: number) {
    const { error } = await supabase
      .from("studio_assets")
      .update({ approval_status: "archived" })
      .eq("id", id);
    if (error) {
      showToast("Failed to archive", "error");
      return;
    }
    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, approval_status: "archived" } : a))
    );
    showToast("Asset archived");
  }

  async function restoreAsset(id: number) {
    const { error } = await supabase
      .from("studio_assets")
      .update({ approval_status: "draft" })
      .eq("id", id);
    if (error) {
      showToast("Failed to restore", "error");
      return;
    }
    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, approval_status: "draft" } : a))
    );
    showToast("Asset restored to draft");
  }

  async function handleQuickExport(asset: StudioAsset) {
    setExportingAsset(asset.id);
    setExportTarget(asset);
  }

  function toggleBulkSelect(id: number) {
    setBulkSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function bulkArchive() {
    for (const id of bulkSelected) {
      await supabase.from("studio_assets").update({ approval_status: "archived" }).eq("id", id);
    }
    setAssets((prev) =>
      prev.map((a) => (bulkSelected.includes(a.id) ? { ...a, approval_status: "archived" } : a))
    );
    setBulkSelected([]);
    showToast(`${bulkSelected.length} assets archived`);
  }

  async function bulkDelete() {
    for (const id of bulkSelected) {
      await supabase.from("studio_assets").delete().eq("id", id);
    }
    setAssets((prev) => prev.filter((a) => !bulkSelected.includes(a.id)));
    setBulkSelected([]);
    showToast(`${bulkSelected.length} assets deleted`);
  }

  let filtered = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.title?.toLowerCase().includes(q) ||
      a.copy_headline?.toLowerCase().includes(q) ||
      a.copy_subline?.toLowerCase().includes(q) ||
      a.entity_type?.toLowerCase().includes(q) ||
      a.template_family?.toLowerCase().includes(q) ||
      a.campaign_name?.toLowerCase().includes(q);
    const matchesEntity = filterEntity === "all" || a.entity_type === filterEntity;
    return matchesSearch && matchesEntity;
  });

  filtered = [...filtered].sort((a, b) => {
    switch (sortMode) {
      case "newest":
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      case "oldest":
        return new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
      case "az":
        return (a.title || a.copy_headline || "").localeCompare(b.title || b.copy_headline || "");
      case "za":
        return (b.title || b.copy_headline || "").localeCompare(a.title || a.copy_headline || "");
      default:
        return 0;
    }
  });

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      draft: "bg-paper text-metadata-grey border border-soft-grey",
      approved: "bg-easel-green/15 text-easel-green",
      exported: "bg-ink-black text-white",
      archived: "bg-soft-grey/50 text-metadata-grey",
    };
    return map[status] || map.draft;
  };

  const qualityDot = (status?: string) => {
    if (!status) return "bg-soft-grey";
    if (status === "Strong") return "bg-easel-green";
    if (status === "Good") return "bg-ink-black";
    if (status === "Needs Review") return "bg-yellow-500";
    if (status === "Risky") return "bg-orange-500";
    return "bg-red-500";
  };

  const qualityLabel = (status?: string) => status || "Unrated";

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  const approvedCount = assets.filter((a) => a.approval_status === "approved").length;
  const draftCount = assets.filter((a) => a.approval_status === "draft").length;
  const archivedCount = assets.filter((a) => a.approval_status === "archived").length;

  // Mobile view renders entirely different layout
  if (isMobile) {
    return (
      <div className="min-h-screen bg-paper font-inter">
        <MobileLibraryView
          assets={filtered}
          campaigns={campaigns || {}}
          loading={loading}
          onExport={handleQuickExport}
          onArchive={archiveAsset}
          onRestore={restoreAsset}
          onDelete={deleteAsset}
          exportingAsset={exportingAsset}
          noOrg={noOrg}
          orgName={config.brand_name}
        />
        {toast && (
          <div className="fixed bottom-6 right-6 z-50">
            <div
              className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-inter ${
                toast.type === "error"
                  ? "bg-red-50 border border-red-200 text-red-700"
                  : "bg-ink-black text-white"
              }`}
            >
              {toast.type === "error" ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {toast.message}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Desktop view — existing layout below
  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-garamond text-3xl font-semibold text-ink-black mb-1">Asset Library</h1>
            <p className="text-sm text-metadata-grey">
              {assets.length} total · {approvedCount} approved · {draftCount} draft · {archivedCount} archived
            </p>
          </div>
          <Link
            to="/studio/editor"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
          >
            <Image className="w-4 h-4" />
            New Asset
          </Link>
        </div>

        {/* No org selected state */}
        {noOrg && (
          <div className="mb-6 p-6 bg-white rounded-lg border border-soft-grey text-center">
            <Building2 className="w-8 h-8 text-soft-grey mx-auto mb-3" />
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              Select an Organization
            </h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              Choose an organization from the navbar dropdown to see your assets, campaigns, and team data.
            </p>
            <Link
              to="/studio/organizations"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Go to Organizations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Filters & Search */}
        <div className="flex flex-col lg:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, headline, template, campaign..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-metadata-grey hover:text-ink-black"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition-colors ${viewMode === "grid" ? "bg-soft-grey/50 text-ink-black" : "text-metadata-grey"}`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-md transition-colors ${viewMode === "list" ? "bg-soft-grey/50 text-ink-black" : "text-metadata-grey"}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
              <Filter className="w-3.5 h-3.5 text-metadata-grey ml-1" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
              >
                <option value="all">All Status</option>
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="exported">Exported</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-metadata-grey ml-1" />
              <select
                value={filterEntity}
                onChange={(e) => setFilterEntity(e.target.value)}
                className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
              >
                {ENTITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
              <ArrowUpDown className="w-3.5 h-3.5 text-metadata-grey ml-1" />
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="az">A → Z</option>
                <option value="za">Z → A</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk bar */}
        {bulkSelected.length > 0 && (
          <div className="flex items-center justify-between p-3 mb-6 bg-easel-green/5 border border-easel-green/20 rounded-lg">
            <span className="text-xs font-inter text-ink-black">
              {bulkSelected.length} asset{bulkSelected.length > 1 ? "s" : ""} selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setBulkSelected([])}
                className="px-3 py-1.5 rounded-md text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Clear
              </button>
              <button
                onClick={bulkArchive}
                className="px-3 py-1.5 rounded-md text-xs font-inter text-ink-black border border-soft-grey hover:bg-paper transition-colors"
              >
                Archive
              </button>
              <button
                onClick={bulkDelete}
                className="px-3 py-1.5 rounded-md text-xs font-inter text-red-600 border border-red-200 hover:bg-red-50 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Assets Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="aspect-[4/5] bg-soft-grey/40 animate-pulse" />
                <div className="p-3 space-y-2">
                  <div className="h-4 bg-soft-grey/40 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-soft-grey/30 rounded w-1/2 animate-pulse" />
                  <div className="flex gap-2">
                    <div className="h-3 bg-soft-grey/30 rounded w-12 animate-pulse" />
                    <div className="h-3 bg-soft-grey/30 rounded w-12 animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <PackageOpen className="w-12 h-12 text-soft-grey mx-auto mb-4" />
            <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">No assets found</h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              {searchQuery || filterStatus !== "all" || filterEntity !== "all"
                ? "Try adjusting your filters or search query to find what you're looking for."
                : "Your asset library is empty. Create your first asset in the editor and it will appear here."}
            </p>
            {searchQuery || filterStatus !== "all" || filterEntity !== "all" ? (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setFilterStatus("all");
                  setFilterEntity("all");
                }}
                className="text-sm text-easel-green hover:underline font-inter"
              >
                Clear all filters
              </button>
            ) : (
              <Link
                to="/studio/editor"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                <Image className="w-4 h-4" />
                Create First Asset
              </Link>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((asset) => (
              <div
                key={asset.id}
                className={`bg-white rounded-lg border transition-all group overflow-hidden ${
                  bulkSelected.includes(asset.id)
                    ? "border-easel-green ring-1 ring-easel-green/20"
                    : "border-soft-grey hover:border-easel-green/40"
                }`}
              >
                {/* Thumbnail */}
                <div
                  className="aspect-[4/5] bg-deep-charcoal/5 overflow-hidden relative cursor-pointer"
                  onClick={() => toggleBulkSelect(asset.id)}
                >
                  {asset.image_url ? (
                    <img
                      src={asset.image_url}
                      alt={asset.copy_headline || asset.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-paper">
                      <Image className="w-8 h-8 text-soft-grey" />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors pointer-events-none" />

                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickExport(asset);
                      }}
                      disabled={exportingAsset === asset.id}
                      className="w-7 h-7 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
                      title="Quick export"
                    >
                      {exportingAsset === asset.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <Link
                      to={`/studio/editor?asset=${asset.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="w-7 h-7 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
                      title="Edit asset"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(asset.id);
                      }}
                      className="w-7 h-7 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-red-500 hover:text-white transition-colors"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="absolute top-2 left-2">
                    <div
                      className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                        bulkSelected.includes(asset.id)
                          ? "bg-easel-green border-easel-green"
                          : "bg-white/80 border-soft-grey group-hover:border-easel-green"
                      }`}
                    >
                      {bulkSelected.includes(asset.id) && (
                        <CheckCircle2 className="w-3 h-3 text-white" />
                      )}
                    </div>
                  </div>

                  {asset.campaign_name && (
                    <div className="absolute bottom-2 left-2">
                      <span className="text-[10px] font-medium bg-white/90 text-ink-black px-2 py-0.5 rounded-full font-inter flex items-center gap-1">
                        <Folder className="w-3 h-3" />
                        {asset.campaign_name}
                      </span>
                    </div>
                  )}

                  {asset.format && (
                    <div className="absolute bottom-2 right-2">
                      <span className="text-[10px] font-medium bg-black/60 text-white px-2 py-0.5 rounded-full font-inter uppercase">
                        {asset.format}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize font-inter">
                      {asset.entity_type}
                    </span>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(asset.approval_status)}`}>
                      {asset.approval_status}
                    </span>
                  </div>

                  <h3 className="font-garamond text-sm font-semibold text-ink-black mb-1 line-clamp-1">
                    {asset.copy_headline || asset.title || "Untitled Asset"}
                  </h3>
                  {asset.copy_subline && (
                    <p className="text-[11px] text-metadata-grey mb-2 line-clamp-1">{asset.copy_subline}</p>
                  )}

                  <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey mb-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${qualityDot(asset.quality_status)}`} />
                    {qualityLabel(asset.quality_status)}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-soft-grey">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-metadata-grey flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {timeAgo(asset.updated_at)}
                      </span>
                      {asset.version_number > 0 && (
                        <Link
                          to={`/studio/editor?asset=${asset.id}`}
                          className="text-[10px] text-metadata-grey flex items-center gap-0.5 hover:text-easel-green transition-colors"
                        >
                          <History className="w-3 h-3" />
                          v{asset.version_number}
                        </Link>
                      )}
                    </div>
                    {asset.approval_status === "archived" ? (
                      <button
                        onClick={() => restoreAsset(asset.id)}
                        className="text-[11px] text-easel-green hover:underline font-inter"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        onClick={() => archiveAsset(asset.id)}
                        className="text-[11px] text-metadata-grey hover:text-ink-black font-inter transition-colors"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
            {filtered.map((asset, i) => (
              <div
                key={asset.id}
                className={`flex items-center gap-4 p-4 ${i !== filtered.length - 1 ? "border-b border-soft-grey" : ""} hover:bg-paper/50 transition-colors group`}
              >
                <button
                  onClick={() => toggleBulkSelect(asset.id)}
                  className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    bulkSelected.includes(asset.id)
                      ? "bg-easel-green border-easel-green"
                      : "border-soft-grey hover:border-easel-green"
                  }`}
                >
                  {bulkSelected.includes(asset.id) && (
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  )}
                </button>

                <div className="w-14 h-14 rounded-md bg-deep-charcoal/5 overflow-hidden shrink-0 flex items-center justify-center">
                  {asset.image_url ? (
                    <img
                      src={asset.image_url}
                      alt={asset.copy_headline || asset.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Image className="w-5 h-5 text-soft-grey" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-garamond text-sm font-semibold text-ink-black truncate">
                    {asset.copy_headline || asset.title || "Untitled Asset"}
                  </h3>
                  <p className="text-[11px] text-metadata-grey mt-0.5 truncate">
                    {asset.template_family} · {asset.color_mode} · {asset.format}
                    {asset.campaign_name && ` · ${asset.campaign_name}`}
                  </p>
                </div>

                <div className="hidden md:flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize font-inter">
                    {asset.entity_type}
                  </span>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(asset.approval_status)}`}>
                    {asset.approval_status}
                  </span>
                  {asset.version_number > 0 && (
                    <span className="text-[10px] text-metadata-grey flex items-center gap-0.5">
                      <History className="w-3 h-3" />
                      v{asset.version_number}
                    </span>
                  )}
                </div>

                <div className="hidden sm:block text-[11px] text-metadata-grey shrink-0 w-20 text-right">
                  {formatDate(asset.updated_at)}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleQuickExport(asset)}
                    disabled={exportingAsset === asset.id}
                    className="p-1.5 rounded-md text-metadata-grey hover:text-easel-green hover:bg-easel-green/10 transition-colors"
                    title="Quick export"
                  >
                    {exportingAsset === asset.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <Link
                    to={`/studio/editor?asset=${asset.id}`}
                    className="p-1.5 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => setDeleteConfirmId(asset.id)}
                    className="p-1.5 rounded-md text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-garamond text-lg font-semibold text-ink-black">Delete Asset</h3>
                <p className="text-xs text-metadata-grey">This action cannot be undone.</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteAsset(deleteConfirmId)}
                className="px-4 py-2 rounded-lg text-sm font-inter bg-red-500 text-white hover:bg-red-600 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-inter ${
              toast.type === "error"
                ? "bg-red-50 border border-red-200 text-red-700"
                : "bg-ink-black text-white"
            }`}
          >
            {toast.type === "error" ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}