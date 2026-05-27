import { useState, useRef, useEffect } from "react";
import {
  Image,
  Film,
  Copy,
  Check,
  Pencil,
  Trash2,
  Crop,
  Tag,
  MoreHorizontal,
  Loader2,
  Eye,
  SquareCheck,
  FileText,
  Type,
  FolderInput,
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
}

interface AssetCardProps {
  asset: MediaAsset;
  selected: boolean;
  onToggleSelect: () => void;
  onPreview: () => void;
  onEditTags: (asset: MediaAsset) => void;
  onDelete: (id: number) => void;
  onCrop: (asset: MediaAsset) => void;
  onCopyUrl: (url: string) => void;
  onRename: (asset: MediaAsset) => void;
  onMoveToFolder: (asset: MediaAsset) => void;
  isDeleting: boolean;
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
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function AssetCard({
  asset,
  selected,
  onToggleSelect,
  onPreview,
  onEditTags,
  onDelete,
  onCrop,
  onCopyUrl,
  onRename,
  onMoveToFolder,
  isDeleting,
}: AssetCardProps) {
  const [copied, setCopied] = useState(false);
  const [filenameCopied, setFilenameCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  // Close context menu on outside click or Escape
  useEffect(() => {
    if (!ctxMenu) return;
    function close(e: MouseEvent | KeyboardEvent) {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (
        e instanceof MouseEvent &&
        ctxRef.current &&
        ctxRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setCtxMenu(null);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [ctxMenu]);

  function handleCopy() {
    onCopyUrl(asset.original_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleCopyName() {
    navigator.clipboard.writeText(asset.name);
    setFilenameCopied(true);
    setTimeout(() => setFilenameCopied(false), 1500);
  }

  function openContextMenu(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setCtxMenu({ x: e.clientX, y: e.clientY });
  }

  return (
    <div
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
        e.dataTransfer.effectAllowed = "move";
      }}
      onContextMenu={openContextMenu}
      className={`bg-white rounded-lg border overflow-hidden transition-all group relative ${
        selected
          ? "border-easel-green ring-1 ring-easel-green/20"
          : "border-soft-grey hover:border-easel-green/40"
      }`}
    >
      {/* Thumbnail */}
      <div
        className="relative aspect-square bg-paper overflow-hidden cursor-pointer"
        onClick={onPreview}
      >
        {asset.type === "video" ? (
          <div className="w-full h-full flex items-center justify-center bg-deep-charcoal/5">
            <Film className="w-8 h-8 text-soft-grey" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-black/40 flex items-center justify-center">
                <div className="w-0 h-0 border-l-[14px] border-l-white border-y-[8px] border-y-transparent ml-1" />
              </div>
            </div>
          </div>
        ) : (
          <img
            src={asset.original_url}
            alt={asset.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <div className="flex items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCopy();
              }}
              className="w-8 h-8 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
              title="Copy URL"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-easel-green" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCopyName();
              }}
              className="w-8 h-8 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
              title="Copy filename"
            >
              {filenameCopied ? (
                <Check className="w-3.5 h-3.5 text-easel-green" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
            </button>
            {asset.type === "image" && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCrop(asset);
                }}
                className="w-8 h-8 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
                title="Crop"
              >
                <Crop className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEditTags(asset);
              }}
              className="w-8 h-8 rounded-md bg-white/90 flex items-center justify-center text-ink-black hover:bg-easel-green hover:text-white transition-colors"
              title="Edit tags"
            >
              <Tag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Selection checkbox */}
        <div
          className="absolute top-2 left-2 z-10"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect();
          }}
        >
          <div
            className={`w-5 h-5 rounded border flex items-center justify-center transition-colors cursor-pointer ${
              selected
                ? "bg-easel-green border-easel-green"
                : "bg-white/80 border-soft-grey group-hover:border-easel-green"
            }`}
          >
            {selected && <Check className="w-3 h-3 text-white" />}
          </div>
        </div>

        {/* Type badge */}
        <div className="absolute top-2 right-2">
          <span className="text-[10px] font-medium bg-black/50 text-white px-2 py-0.5 rounded-full font-inter uppercase flex items-center gap-1">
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
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-xs font-inter font-medium text-ink-black truncate flex-1" title={asset.name}>
            {asset.name}
          </h3>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-6 h-6 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg border border-soft-grey shadow-lg z-20 py-1">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    handleCopy();
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy URL
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    handleCopyName();
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Copy Filename
                </button>
                {asset.type === "image" && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onCrop(asset);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    Crop & Resize
                  </button>
                )}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onEditTags(asset);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Tags
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onRename(asset);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                >
                  <Type className="w-3.5 h-3.5" />
                  Rename
                </button>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onMoveToFolder(asset);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                  Move to Folder
                </button>
                <div className="border-t border-soft-grey my-1" />
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(asset.id);
                  }}
                  disabled={isDeleting}
                  className="w-full text-left px-3 py-2 text-xs font-inter text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {isDeleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Meta */}
        <p className="text-[11px] text-metadata-grey font-inter mb-2">
          {asset.width && asset.height
            ? `${asset.width}x${asset.height} · `
            : ""}
          {asset.size_bytes ? formatBytes(asset.size_bytes) : ""}
          {asset.size_bytes && asset.usage_count > 0 ? " · " : ""}
          {asset.usage_count > 0 ? `Used ${asset.usage_count}x` : ""}
        </p>

        {/* Tags */}
        {asset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {asset.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 rounded-full bg-paper border border-soft-grey text-[10px] font-inter text-metadata-grey"
              >
                {tag}
              </span>
            ))}
            {asset.tags.length > 4 && (
              <span className="px-1.5 py-0.5 rounded-full bg-paper border border-soft-grey text-[10px] font-inter text-metadata-grey">
                +{asset.tags.length - 4}
              </span>
            )}
          </div>
        )}

        <p className="text-[10px] text-metadata-grey font-inter mt-2 pt-2 border-t border-soft-grey">
          {timeAgo(asset.created_at)}
        </p>
      </div>

      {/* Right-click context menu */}
      {ctxMenu && (
        <div
          ref={ctxRef}
          className="fixed z-50 w-44 bg-white rounded-lg border border-soft-grey shadow-xl py-1"
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
        >
          <button
            onClick={() => { setCtxMenu(null); onPreview(); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <Eye className="w-3.5 h-3.5 text-metadata-grey" />
            Open Preview
          </button>
          <button
            onClick={() => { setCtxMenu(null); handleCopy(); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5 text-metadata-grey" />
            Copy URL
          </button>
          <button
            onClick={() => { setCtxMenu(null); handleCopyName(); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <FileText className="w-3.5 h-3.5 text-metadata-grey" />
            Copy Filename
          </button>
          {asset.type === "image" && (
            <button
              onClick={() => { setCtxMenu(null); onCrop(asset); }}
              className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
            >
              <Crop className="w-3.5 h-3.5 text-metadata-grey" />
              Crop & Resize
            </button>
          )}
          <button
            onClick={() => { setCtxMenu(null); onEditTags(asset); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <Pencil className="w-3.5 h-3.5 text-metadata-grey" />
            Edit Tags
          </button>
          <button
            onClick={() => { setCtxMenu(null); onRename(asset); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <Type className="w-3.5 h-3.5 text-metadata-grey" />
            Rename
          </button>
          <button
            onClick={() => { setCtxMenu(null); onMoveToFolder(asset); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <FolderInput className="w-3.5 h-3.5 text-metadata-grey" />
            Move to Folder
          </button>
          <div className="border-t border-soft-grey my-1" />
          <button
            onClick={() => { setCtxMenu(null); onToggleSelect(); }}
            className="w-full text-left px-3 py-2 text-xs font-inter text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
          >
            <SquareCheck className="w-3.5 h-3.5 text-metadata-grey" />
            {selected ? "Deselect" : "Select"}
          </button>
          <div className="border-t border-soft-grey my-1" />
          <button
            onClick={() => { setCtxMenu(null); onDelete(asset.id); }}
            disabled={isDeleting}
            className="w-full text-left px-3 py-2 text-xs font-inter text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isDeleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Delete
          </button>
        </div>
      )}
    </div>
  );
}