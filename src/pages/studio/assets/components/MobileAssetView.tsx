import { useState, useRef, useCallback, useEffect } from "react";
import {
  Search,
  X,
  Image,
  Film,
  Copy,
  Check,
  Pencil,
  Trash2,
  Crop,
  Tag,
  MoreVertical,
  Loader2,
  Plus,
  Clock,
  FolderInput,
  Type,
} from "lucide-react";

interface MediaAsset {
  id: number;
  name: string;
  original_url: string;
  thumbnail_url: string | null;
  type: string;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  tags: string[];
  usage_count: number;
  created_at: string;
  folder_id?: number | null;
}

interface FolderItem {
  id: number;
  name: string;
}

interface MobileAssetViewProps {
  assets: MediaAsset[];
  folders: FolderItem[];
  loading: boolean;
  noOrg: boolean;
  selectedFolderId: number | null;
  onSelectFolder: (id: number | null) => void;
  onPreview: (asset: MediaAsset) => void;
  onEditTags: (asset: MediaAsset) => void;
  onDelete: (id: number) => void;
  onCrop: (asset: MediaAsset) => void;
  onCopyUrl: (url: string) => void;
  onRename: (asset: MediaAsset) => void;
  onMoveToFolder: (asset: MediaAsset) => void;
  onUploadClick: () => void;
  deletingId: number | null;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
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

export default function MobileAssetView({
  assets,
  folders,
  loading,
  noOrg,
  selectedFolderId,
  onSelectFolder,
  onPreview,
  onEditTags,
  onDelete,
  onCrop,
  onCopyUrl,
  onRename,
  onMoveToFolder,
  onUploadClick,
  deletingId,
}: MobileAssetViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "image" | "video">("all");
  const [showFilters, setShowFilters] = useState(false);
  const [ctxAsset, setCtxAsset] = useState<MediaAsset | null>(null);
  const [ctxOpen, setCtxOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const longPressTimer = useRef<number | null>(null);

  const filtered = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q));
    const matchesType = filterType === "all" || a.type === filterType;
    const matchesFolder = selectedFolderId === null || a.folder_id === selectedFolderId;
    return matchesSearch && matchesType && matchesFolder;
  });

  const handleTouchStart = useCallback((asset: MediaAsset, e: React.TouchEvent) => {
    const touch = e.touches[0];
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

  useEffect(() => {
    if (!ctxOpen) return;
    function close() {
      setCtxOpen(false);
    }
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [ctxOpen]);

  function handleCopy(asset: MediaAsset) {
    onCopyUrl(asset.original_url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  if (noOrg) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-6 text-center">
        <FolderInput className="w-10 h-10 text-soft-grey mb-3" />
        <p className="text-sm text-metadata-grey font-inter">
          Select an organization to see your media assets.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="px-4 py-4 grid grid-cols-2 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-square bg-soft-grey/30 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-64px)] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-paper/95 backdrop-blur-sm px-4 py-3 border-b border-soft-grey">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search media..."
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
            <Pencil className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            {folders.map((f) => (
              <button
                key={f.id}
                onClick={() => onSelectFolder(selectedFolderId === f.id ? null : f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium whitespace-nowrap transition-colors ${
                  selectedFolderId === f.id
                    ? "bg-ink-black text-white"
                    : "bg-white text-metadata-grey border border-soft-grey"
                }`}
              >
                {f.name}
              </button>
            ))}
            {[
              { key: "all" as const, label: "All" },
              { key: "image" as const, label: "Images" },
              { key: "video" as const, label: "Videos" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setFilterType(t.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium whitespace-nowrap transition-colors ${
                  filterType === t.key
                    ? "bg-ink-black text-white"
                    : "bg-white text-metadata-grey border border-soft-grey"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide">
        <div className="shrink-0 px-3 py-2 rounded-lg bg-white border border-soft-grey">
          <span className="text-xs text-metadata-grey font-inter">{assets.length} total</span>
        </div>
        <div className="shrink-0 px-3 py-2 rounded-lg bg-white border border-soft-grey flex items-center gap-1.5">
          <Image className="w-3.5 h-3.5 text-easel-green" />
          <span className="text-xs text-metadata-grey font-inter">{assets.filter((a) => a.type === "image").length}</span>
        </div>
        <div className="shrink-0 px-3 py-2 rounded-lg bg-white border border-soft-grey flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-easel-green" />
          <span className="text-xs text-metadata-grey font-inter">{assets.filter((a) => a.type === "video").length}</span>
        </div>
      </div>

      {/* Swipeable horizontal cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 px-6">
          <Image className="w-10 h-10 text-soft-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-inter">
            {assets.length === 0 ? "No media yet. Upload your first asset." : "No matching media."}
          </p>
        </div>
      ) : (
        <div
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 pb-4 scrollbar-hide"
          style={{ scrollPaddingLeft: "1rem", scrollPaddingRight: "1rem" }}
        >
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="snap-center shrink-0 w-[78vw] max-w-[320px] bg-white rounded-xl border border-soft-grey overflow-hidden"
              onTouchStart={(e) => handleTouchStart(asset, e)}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onClick={() => onPreview(asset)}
            >
              {/* Thumbnail */}
              <div className="relative aspect-square bg-paper overflow-hidden">
                {asset.type === "video" ? (
                  <div className="w-full h-full flex items-center justify-center bg-deep-charcoal/5">
                    <Film className="w-10 h-10 text-soft-grey" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-black/40 flex items-center justify-center">
                        <div className="w-0 h-0 border-l-[16px] border-l-white border-y-[10px] border-y-transparent ml-1" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <img
                    src={asset.original_url}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    draggable={false}
                  />
                )}
                <div className="absolute top-2 right-2">
                  <span className="text-[10px] font-medium bg-black/60 text-white px-2 py-1 rounded-full uppercase flex items-center gap-1">
                    {asset.type === "video" ? (
                      <Film className="w-2.5 h-2.5" />
                    ) : (
                      <Image className="w-2.5 h-2.5" />
                    )}
                    {asset.type}
                  </span>
                </div>
              </div>

              {/* Info */}
              <div className="p-3">
                <h3 className="text-xs font-inter font-medium text-ink-black truncate mb-1" title={asset.name}>
                  {asset.name}
                </h3>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-metadata-grey font-inter">
                    {asset.width && asset.height ? `${asset.width}x${asset.height} · ` : ""}
                    {asset.size_bytes ? formatBytes(asset.size_bytes) : ""}
                  </span>
                  <span className="text-[10px] text-metadata-grey font-inter flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {timeAgo(asset.created_at)}
                  </span>
                </div>
                {asset.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {asset.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 rounded-full bg-paper border border-soft-grey text-[10px] font-inter text-metadata-grey"
                      >
                        {tag}
                      </span>
                    ))}
                    {asset.tags.length > 3 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-paper border border-soft-grey text-[10px] font-inter text-metadata-grey">
                        +{asset.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopy(asset);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-paper border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors"
                  >
                      {copiedId === asset.id ? (
                        <Check className="w-3.5 h-3.5 text-easel-green" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === asset.id ? "Copied" : "Copy URL"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCtxAsset(asset);
                      setCtxOpen(true);
                    }}
                    className="w-9 h-9 rounded-lg border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FAB Upload */}
      <button
        onClick={onUploadClick}
        className="fixed bottom-6 right-4 z-30 w-14 h-14 rounded-full bg-ink-black text-white flex items-center justify-center shadow-lg hover:bg-soft-black transition-colors"
      >
        <Plus className="w-6 h-6" />
      </button>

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
              <p className="text-xs text-metadata-grey font-inter mb-3 px-1 truncate">
                {ctxAsset.name}
              </p>

              <button
                onClick={() => {
                  handleCopy(ctxAsset);
                  setCtxOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
              >
                <Copy className="w-4 h-4 text-metadata-grey" />
                <span className="text-sm font-inter text-ink-black">Copy URL</span>
              </button>

              {ctxAsset.type === "image" && (
                <button
                  onClick={() => {
                    onCrop(ctxAsset);
                    setCtxOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
                >
                  <Crop className="w-4 h-4 text-metadata-grey" />
                  <span className="text-sm font-inter text-ink-black">Crop & Resize</span>
                </button>
              )}

              <button
                onClick={() => {
                  onEditTags(ctxAsset);
                  setCtxOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
              >
                <Tag className="w-4 h-4 text-metadata-grey" />
                <span className="text-sm font-inter text-ink-black">Edit Tags</span>
              </button>

              <button
                onClick={() => {
                  onRename(ctxAsset);
                  setCtxOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
              >
                <Type className="w-4 h-4 text-metadata-grey" />
                <span className="text-sm font-inter text-ink-black">Rename</span>
              </button>

              <button
                onClick={() => {
                  onMoveToFolder(ctxAsset);
                  setCtxOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-paper transition-colors text-left"
              >
                <FolderInput className="w-4 h-4 text-metadata-grey" />
                <span className="text-sm font-inter text-ink-black">Move to Folder</span>
              </button>

              <div className="border-t border-soft-grey my-1" />

              <button
                onClick={() => {
                  onDelete(ctxAsset.id);
                  setCtxOpen(false);
                }}
                disabled={deletingId === ctxAsset.id}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-red-50 transition-colors text-left disabled:opacity-50"
              >
                {deletingId === ctxAsset.id ? (
                  <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4 text-red-500" />
                )}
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
