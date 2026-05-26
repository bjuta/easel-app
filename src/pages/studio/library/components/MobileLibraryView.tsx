import { useState, useRef, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  X,
  Download,
  Pencil,
  Trash2,
  Archive,
  ArchiveRestore,
  MoreVertical,
  Image,
  Plus,
  Clock,
  Loader2,
  Folder,
  Filter,
} from "lucide-react";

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

interface MobileLibraryViewProps {
  assets: StudioAsset[];
  campaigns: Record<number, string>;
  loading: boolean;
  onExport: (asset: StudioAsset) => void;
  onArchive: (id: number) => void;
  onRestore: (id: number) => void;
  onDelete: (id: number) => void;
  exportingAsset: number | null;
  noOrg: boolean;
  orgName?: string;
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    draft: "bg-paper text-metadata-grey border border-soft-grey",
    approved: "bg-easel-green/15 text-easel-green",
    exported: "bg-ink-black text-white",
    archived: "bg-soft-grey/50 text-metadata-grey",
  };
  return map[status] || map.draft;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function MobileLibraryView({
  assets,
  loading,
  onExport,
  onArchive,
  onRestore,
  onDelete,
  exportingAsset,
  noOrg,
}: MobileLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [ctxAsset, setCtxAsset] = useState<StudioAsset | null>(null);
  const [ctxOpen, setCtxOpen] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);

  const filtered = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.title?.toLowerCase().includes(q) ||
      a.copy_headline?.toLowerCase().includes(q) ||
      a.copy_subline?.toLowerCase().includes(q) ||
      a.entity_type?.toLowerCase().includes(q) ||
      a.template_family?.toLowerCase().includes(q);
    const matchesStatus = filterStatus === "all" || a.approval_status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleTouchStart = useCallback((asset: StudioAsset, e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartPos.current = { x: touch.clientX, y: touch.clientY };
    longPressTimer.current = window.setTimeout(() => {
      setCtxAsset(asset);
      setCtxOpen(true);
      if (navigator.vibrate) navigator.vibrate(50);
    }, 500);
  }, []);

  const handleTouchMove = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  // Close context menu on outside click
  useEffect(() => {
    if (!ctxOpen) return;
    function close() {
      setCtxOpen(false);
    }
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [ctxOpen]);

  if (noOrg) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6 text-center">
        <Folder className="w-10 h-10 text-soft-grey mb-3" />
        <p className="text-sm text-metadata-grey font-inter">
          Select an organization to see your assets.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="px-4 py-4 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-full aspect-[4/5] bg-soft-grey/30 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-64px)] pb-24">
      {/* Mobile header */}
      <div className="sticky top-0 z-20 bg-paper/95 backdrop-blur-sm px-4 py-3 border-b border-soft-grey">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assets..."
              className="w-full pl-9 pr-8 py-2.5 rounded-full border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-metadata-grey"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
              showFilters ? "bg-ink-black text-white border-ink-black" : "bg-white text-metadata-grey border-soft-grey"
            }`}
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>

        {/* Filter pills */}
        {showFilters && (
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            {["all", "draft", "approved", "exported", "archived"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium whitespace-nowrap transition-colors ${
                  filterStatus === s
                    ? "bg-ink-black text-white"
                    : "bg-white text-metadata-grey border border-soft-grey"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Swipeable card list */}
      <div className="px-4 py-4">
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <Image className="w-10 h-10 text-soft-grey mx-auto mb-3" />
            <p className="text-sm text-metadata-grey font-inter">
              {assets.length === 0 ? "No assets yet" : "No matching assets"}
            </p>
            {assets.length === 0 && (
              <Link
                to="/studio/editor"
                className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-ink-black text-white rounded-full text-xs font-inter font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                Create First Asset
              </Link>
            )}
          </div>
        ) : (
          <div
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-hide"
            style={{ scrollPaddingLeft: "1rem", scrollPaddingRight: "1rem" }}
          >
            {filtered.map((asset) => (
              <div
                key={asset.id}
                className="snap-center shrink-0 w-[85vw] max-w-[360px] bg-white rounded-xl border border-soft-grey overflow-hidden"
                onTouchStart={(e) => handleTouchStart(asset, e)}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                {/* Thumbnail */}
                <div className="relative aspect-[4/5] bg-deep-charcoal/5 overflow-hidden">
                  {asset.image_url ? (
                    <img
                      src={asset.image_url}
                      alt={asset.copy_headline || asset.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      draggable={false}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-paper">
                      <Image className="w-8 h-8 text-soft-grey" />
                    </div>
                  )}

                  {/* Status badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`text-[10px] font-medium px-2.5 py-1 rounded-full ${statusBadge(asset.approval_status)}`}>
                      {asset.approval_status}
                    </span>
                  </div>

                  {/* Format badge */}
                  <div className="absolute top-3 right-3">
                    <span className="text-[10px] font-medium bg-black/60 text-white px-2 py-1 rounded-full uppercase">
                      {asset.format}
                    </span>
                  </div>

                  {/* Campaign badge */}
                  {asset.campaign_name && (
                    <div className="absolute bottom-3 left-3">
                      <span className="text-[10px] font-medium bg-white/90 text-ink-black px-2 py-1 rounded-full flex items-center gap-1">
                        <Folder className="w-3 h-3" />
                        {asset.campaign_name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full capitalize">
                      {asset.entity_type}
                    </span>
                    <span className="text-[10px] text-metadata-grey flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {timeAgo(asset.updated_at)}
                    </span>
                  </div>

                  <h3 className="font-garamond text-base font-semibold text-ink-black mb-1 line-clamp-2">
                    {asset.copy_headline || asset.title || "Untitled Asset"}
                  </h3>
                  {asset.copy_subline && (
                    <p className="text-xs text-metadata-grey line-clamp-2 mb-3">
                      {asset.copy_subline}
                    </p>
                  )}

                  {/* Quick actions */}
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/studio/editor?asset=${asset.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onExport(asset);
                      }}
                      disabled={exportingAsset === asset.id}
                      className="w-10 h-10 rounded-lg border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-easel-green hover:border-easel-green transition-colors disabled:opacity-50"
                    >
                      {exportingAsset === asset.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCtxAsset(asset);
                        setCtxOpen(true);
                      }}
                      className="w-10 h-10 rounded-lg border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black hover:border-ink-black transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      <Link
        to="/studio/editor"
        className="fixed bottom-6 right-4 z-30 w-14 h-14 rounded-full bg-ink-black text-white flex items-center justify-center shadow-lg hover:bg-soft-black transition-colors"
      >
        <Plus className="w-6 h-6" />
      </Link>

      {/* Context Menu Bottom Sheet */}
      {ctxOpen && ctxAsset && (
        <div
          className="fixed inset-0 z-40 bg-black/30"
          onClick={() => setCtxOpen(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl border-t border-soft-grey animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-soft-grey rounded-full mx-auto mt-3 mb-4" />
            <div className="px-4 pb-6 space-y-1">
              <p className="text-xs text-metadata-grey font-inter mb-3 px-1">
                {ctxAsset.copy_headline || ctxAsset.title || "Untitled"}
              </p>

              <Link
                to={`/studio/editor?asset=${ctxAsset.id}`}
                onClick={() => setCtxOpen(false)}
                className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors"
              >
                <Pencil className="w-4 h-4 text-metadata-grey" />
                <span className="text-sm font-inter text-ink-black">Edit Asset</span>
              </Link>

              <button
                onClick={() => {
                  onExport(ctxAsset);
                  setCtxOpen(false);
                }}
                disabled={exportingAsset === ctxAsset.id}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors disabled:opacity-50 text-left"
              >
                <Download className="w-4 h-4 text-metadata-grey" />
                <span className="text-sm font-inter text-ink-black">Quick Export</span>
              </button>

              {ctxAsset.approval_status === "archived" ? (
                <button
                  onClick={() => {
                    onRestore(ctxAsset.id);
                    setCtxOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
                >
                  <ArchiveRestore className="w-4 h-4 text-easel-green" />
                  <span className="text-sm font-inter text-ink-black">Restore to Draft</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    onArchive(ctxAsset.id);
                    setCtxOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
                >
                  <Archive className="w-4 h-4 text-metadata-grey" />
                  <span className="text-sm font-inter text-ink-black">Archive</span>
                </button>
              )}

              <div className="border-t border-soft-grey my-1" />

              <button
                onClick={() => {
                  onDelete(ctxAsset.id);
                  setCtxOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-red-50 transition-colors text-left"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
                <span className="text-sm font-inter text-red-600">Delete</span>
              </button>

              <button
                onClick={() => setCtxOpen(false)}
                className="w-full mt-2 py-3 rounded-lg bg-paper text-sm font-inter text-metadata-grey font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}