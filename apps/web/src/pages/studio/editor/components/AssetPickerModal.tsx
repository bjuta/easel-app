import { useEffect, useState, useCallback, useRef } from "react";
import {
  X,
  Search,
  Image as ImageIcon,
  Film,
  CheckCircle2,
  Loader2,
  Grid3X3,
  List,
  Tag,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface SourceAsset {
  id: number;
  name: string;
  original_url: string;
  thumbnail_url: string | null;
  type: string;
  width: number | null;
  height: number | null;
  tags: string[];
  created_at: string;
}

function parseDimensions(dimensions: string | null): { width: number | null; height: number | null } {
  if (!dimensions) return { width: null, height: null };
  const parts = dimensions.split(/[x\u00D7,]/);
  if (parts.length >= 2) {
    return { width: parseInt(parts[0], 10) || null, height: parseInt(parts[1], 10) || null };
  }
  return { width: null, height: null };
}

function extractTags(metadata: unknown): string[] {
  if (metadata && typeof metadata === "object" && metadata !== null) {
    const meta = metadata as Record<string, unknown>;
    if (Array.isArray(meta.tags)) return meta.tags.map(String);
    if (typeof meta.alt === "string" && meta.alt) return [meta.alt];
    if (typeof meta.description === "string" && meta.description) return [meta.description];
  }
  return [];
}

interface AssetPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string, assetId: number) => void;
  organizationId: number | null;
  filterType?: "image" | "video" | "all";
  title?: string;
}

export default function AssetPickerModal({
  isOpen,
  onClose,
  onSelect,
  organizationId,
  filterType = "image",
  title = "Pick from Source Assets",
}: AssetPickerModalProps) {
  const [assets, setAssets] = useState<SourceAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (!organizationId) {
      setError("Select an organization to browse source assets.");
      setAssets([]);
      setLoading(false);
      return;
    }

    const { data, error: fetchErr } = await supabase
      .from("studio_source_assets")
      .select("id, thumbnail, file_url, asset_type, dimensions, source, metadata, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (fetchErr) {
      setError("Failed to load source assets.");
      setAssets([]);
    } else {
      const mapped = (data || []).map((row: Record<string, unknown>) => {
        const dims = parseDimensions(row.dimensions ? String(row.dimensions) : null);
        return {
          id: Number(row.id),
          name: String(row.source || "Source Asset"),
          original_url: String(row.file_url || row.thumbnail || ""),
          thumbnail_url: row.thumbnail ? String(row.thumbnail) : null,
          type: String(row.asset_type || "image"),
          width: dims.width,
          height: dims.height,
          tags: extractTags(row.metadata),
          created_at: String(row.created_at || ""),
        };
      });
      setAssets(mapped);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    if (isOpen) {
      fetchAssets();
      setSearchQuery("");
      setSelectedId(null);
      // Focus search after a short delay
      setTimeout(() => searchRef.current?.focus(), 100);
    }
  }, [isOpen, fetchAssets]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT") return;
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const filtered = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q));
    const matchesType =
      filterType === "all" ? true : a.type === filterType;
    return matchesSearch && matchesType;
  });

  function handleSelect(asset: SourceAsset) {
    setSelectedId(asset.id);
    // Small delay so the user sees the selection feedback
    setTimeout(() => {
      onSelect(asset.original_url, asset.id);
    }, 150);
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden mx-2 sm:mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center">
              <ImageIcon className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">{title}</h2>
              <p className="text-xs text-metadata-grey font-inter">
                {assets.length} assets in your library
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & filters */}
        <div className="px-5 py-3 border-b border-soft-grey flex items-center gap-3 shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or tag... Press / to focus"
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-metadata-grey hover:text-ink-black"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1 shrink-0">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === "grid" ? "bg-soft-grey/50 text-ink-black" : "text-metadata-grey"
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === "list" ? "bg-soft-grey/50 text-ink-black" : "text-metadata-grey"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5">
          {error ? (
            <div className="text-center py-12">
              <ImageIcon className="w-10 h-10 text-soft-grey mx-auto mb-3" />
              <p className="text-sm text-metadata-grey font-inter">{error}</p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 text-easel-green animate-spin" />
              <span className="ml-2 text-sm text-metadata-grey font-inter">Loading assets...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <ImageIcon className="w-10 h-10 text-soft-grey mx-auto mb-3" />
              <p className="text-sm text-metadata-grey font-inter mb-1">
                {assets.length === 0 ? "Your media library is empty" : "No matching assets"}
              </p>
              <p className="text-xs text-metadata-grey font-inter max-w-sm mx-auto">
                {assets.length === 0
                  ? "Upload assets in the Media Library to browse them here."
                  : "Try adjusting your search terms."}
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      "application/json",
                      JSON.stringify({
                        url: asset.original_url,
                        id: asset.id,
                        name: asset.name,
                        type: asset.type,
                      })
                    );
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => handleSelect(asset)}
                  className={`group relative rounded-lg border overflow-hidden text-left transition-all hover:shadow-md ${
                    selectedId === asset.id
                      ? "border-easel-green ring-2 ring-easel-green/20"
                      : "border-soft-grey hover:border-easel-green/40"
                  }`}
                >
                  <div className="aspect-square bg-paper relative">
                    <img
                      src={asset.thumbnail_url || asset.original_url}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "";
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                    {selectedId === asset.id && (
                      <div className="absolute inset-0 bg-easel-green/20 flex items-center justify-center">
                        <CheckCircle2 className="w-8 h-8 text-easel-green" />
                      </div>
                    )}
                    {/* Type badge */}
                    <div className="absolute top-1.5 right-1.5">
                      <span className="bg-black/50 text-white rounded-md px-1.5 py-0.5 text-[10px] font-inter flex items-center gap-1">
                        {asset.type === "video" ? (
                          <Film className="w-3 h-3" />
                        ) : (
                          <ImageIcon className="w-3 h-3" />
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] font-inter text-ink-black truncate">{asset.name}</p>
                    {asset.tags.length > 0 && (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        {asset.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="text-[9px] font-inter text-metadata-grey bg-soft-grey/30 px-1.5 py-0.5 rounded"
                          >
                            {t}
                          </span>
                        ))}
                        {asset.tags.length > 2 && (
                          <span className="text-[9px] font-inter text-metadata-grey">
                            +{asset.tags.length - 2}
                          </span>
                        )}
                      </div>
                    )}
                    {(asset.width || asset.height) && (
                      <p className="text-[9px] text-metadata-grey font-inter mt-1">
                        {asset.width || "?"} × {asset.height || "?"}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      "application/json",
                      JSON.stringify({
                        url: asset.original_url,
                        id: asset.id,
                        name: asset.name,
                        type: asset.type,
                      })
                    );
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => handleSelect(asset)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all hover:bg-paper/50 ${
                    selectedId === asset.id
                      ? "border-easel-green bg-easel-green/5"
                      : "border-soft-grey hover:border-easel-green/30"
                  }`}
                >
                  <div className="w-12 h-12 rounded-md bg-paper overflow-hidden shrink-0">
                    <img
                      src={asset.thumbnail_url || asset.original_url}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-inter text-ink-black truncate">{asset.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-metadata-grey font-inter flex items-center gap-1">
                        {asset.type === "video" ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                        {asset.type}
                      </span>
                      {(asset.width || asset.height) && (
                        <span className="text-[10px] text-metadata-grey font-inter">
                          {asset.width} × {asset.height}
                        </span>
                      )}
                    </div>
                    {asset.tags.length > 0 && (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        {asset.tags.map((t) => (
                          <span
                            key={t}
                            className="text-[9px] font-inter text-metadata-grey bg-soft-grey/30 px-1.5 py-0.5 rounded flex items-center gap-0.5"
                          >
                            <Tag className="w-2.5 h-2.5" />
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedId === asset.id && (
                    <CheckCircle2 className="w-5 h-5 text-easel-green shrink-0" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-soft-grey flex items-center justify-between shrink-0">
          <p className="text-[11px] text-metadata-grey font-inter">
            {filtered.length} of {assets.length} assets
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (selectedId) {
                  const asset = assets.find((a) => a.id === selectedId);
                  if (asset) handleSelect(asset);
                }
              }}
              disabled={!selectedId}
              className="px-4 py-2 rounded-lg text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-40"
            >
              Select Asset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}