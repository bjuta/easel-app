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

interface AssetListItemProps {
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
  isLast: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AssetListItem({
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
  isLast,
}: AssetListItemProps) {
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
      className={`flex items-center gap-3 p-3 hover:bg-paper/50 transition-colors group ${
        !isLast ? "border-b border-soft-grey" : ""
      } ${selected ? "bg-easel-green/[0.02]" : ""}`}
    >
      {/* Checkbox */}
      <button
        onClick={onToggleSelect}
        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
          selected
            ? "bg-easel-green border-easel-green"
            : "border-soft-grey hover:border-easel-green"
        }`}
      >
        {selected && <Check className="w-3 h-3 text-white" />}
      </button>

      {/* Thumbnail */}
      <div
        onClick={onPreview}
        className="w-12 h-12 rounded-md bg-paper overflow-hidden shrink-0 flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-easel-green/40 transition-all"
      >
        {asset.type === "video" ? (
          <Film className="w-5 h-5 text-soft-grey" />
        ) : (
          <img
            src={asset.original_url}
            alt={asset.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <h3 className="text-xs font-inter font-medium text-ink-black truncate">
            {asset.name}
          </h3>
          <span className="text-[10px] font-medium text-metadata-grey bg-paper border border-soft-grey px-1.5 py-0.5 rounded-full uppercase flex items-center gap-0.5 shrink-0">
            {asset.type === "video" ? (
              <Film className="w-2.5 h-2.5" />
            ) : (
              <Image className="w-2.5 h-2.5" />
            )}
            {asset.type}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter truncate">
          {asset.width && asset.height && (
            <span>{asset.width}x{asset.height}</span>
          )}
          {asset.size_bytes && (
            <>
              <span className="w-0.5 h-0.5 rounded-full bg-soft-grey" />
              <span>{formatBytes(asset.size_bytes)}</span>
            </>
          )}
          {asset.usage_count > 0 && (
            <>
              <span className="w-0.5 h-0.5 rounded-full bg-soft-grey" />
              <span>Used {asset.usage_count}x</span>
            </>
          )}
          {asset.tags.length > 0 && (
            <>
              <span className="w-0.5 h-0.5 rounded-full bg-soft-grey" />
              <div className="flex gap-1 truncate">
                {asset.tags.slice(0, 3).map((t) => (
                  <span key={t} className="px-1.5 py-0.5 rounded-full bg-paper border border-soft-grey text-[10px]">
                    {t}
                  </span>
                ))}
                {asset.tags.length > 3 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-paper border border-soft-grey text-[10px]">
                    +{asset.tags.length - 3}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Date - hidden on mobile */}
      <div className="hidden sm:block text-[11px] text-metadata-grey font-inter shrink-0 w-20 text-right">
        {formatDate(asset.created_at)}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleCopy}
          className="p-1.5 rounded-md text-metadata-grey hover:text-easel-green hover:bg-easel-green/10 transition-colors"
          title="Copy URL"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-easel-green" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          onClick={handleCopyName}
          className="p-1.5 rounded-md text-metadata-grey hover:text-easel-green hover:bg-easel-green/10 transition-colors"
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
            onClick={() => onCrop(asset)}
            className="p-1.5 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
            title="Crop"
          >
            <Crop className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={() => onEditTags(asset)}
          className="p-1.5 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          title="Edit tags"
        >
          <Tag className="w-3.5 h-3.5" />
        </button>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="p-1.5 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-lg border border-soft-grey shadow-lg z-20 py-1">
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