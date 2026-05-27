import { useEffect, useCallback, useRef, useState } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Image,
  Film,
  Check,
  Copy,
  Tag,
  Loader2,
  Trash2,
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

interface PreviewLightboxProps {
  assets: MediaAsset[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (index: number) => void;
  onToggleSelect: (id: number) => void;
  selectedIds: number[];
  onCopyUrl: (url: string) => void;
  onEditTags: (asset: MediaAsset) => void;
  onDelete: (id: number) => void;
  onCrop?: (asset: MediaAsset) => void;
  onRename?: (asset: MediaAsset) => void;
  onMoveToFolder?: (asset: MediaAsset) => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function PreviewLightbox({
  assets,
  currentIndex,
  isOpen,
  onClose,
  onNavigate,
  onToggleSelect,
  selectedIds,
  onCopyUrl,
  onEditTags,
  onDelete,
  onCrop,
  onRename,
  onMoveToFolder,
}: PreviewLightboxProps) {
  const [copied, setCopied] = useState(false);
  const [nameCopied, setNameCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const asset = assets[currentIndex];
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < assets.length - 1;

  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onNavigate(currentIndex - 1);
      if (e.key === "ArrowRight" && hasNext) onNavigate(currentIndex + 1);
    }
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, hasPrev, hasNext, currentIndex, onClose, onNavigate]);

  // Reset copied state when asset changes
  useEffect(() => {
    setCopied(false);
    setNameCopied(false);
    setDeleting(false);
  }, [currentIndex]);

  const handleCopy = useCallback(() => {
    if (!asset) return;
    onCopyUrl(asset.original_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [asset, onCopyUrl]);

  const handleCopyName = useCallback(() => {
    if (!asset) return;
    navigator.clipboard.writeText(asset.name);
    setNameCopied(true);
    setTimeout(() => setNameCopied(false), 1500);
  }, [asset]);

  const handleDelete = useCallback(() => {
    if (!asset || deleting) return;
    setDeleting(true);
    onDelete(asset.id);
  }, [asset, deleting, onDelete]);

  if (!isOpen || !asset) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/90" />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-4 md:px-6 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[11px] text-white/50 font-inter shrink-0">
            {currentIndex + 1} / {assets.length}
          </span>
          <h2 className="text-sm font-inter font-medium text-white truncate max-w-[200px] md:max-w-md">
            {asset.name}
          </h2>
          <span className="text-[10px] font-medium text-white/60 bg-white/10 px-2 py-0.5 rounded-full uppercase flex items-center gap-1 shrink-0">
            {asset.type === "video" ? (
              <Film className="w-2.5 h-2.5" />
            ) : (
              <Image className="w-2.5 h-2.5" />
            )}
            {asset.type}
          </span>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex-1 flex items-center justify-center min-h-0 px-4 md:px-16">
        {/* Prev arrow */}
        {hasPrev && (
          <button
            onClick={() => onNavigate(currentIndex - 1)}
            className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-20"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Media */}
        <div className="relative max-w-full max-h-full flex items-center justify-center">
          {asset.type === "video" ? (
            <video
              ref={videoRef}
              src={asset.original_url}
              controls
              className="max-w-full max-h-[70vh] rounded-lg"
              preload="metadata"
            />
          ) : (
            <img
              src={asset.original_url}
              alt={asset.name}
              className="max-w-full max-h-[70vh] object-contain rounded-lg"
              draggable={false}
            />
          )}
        </div>

        {/* Next arrow */}
        {hasNext && (
          <button
            onClick={() => onNavigate(currentIndex + 1)}
            className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-20"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom metadata bar */}
      <div className="relative z-10 bg-black/60 backdrop-blur-sm border-t border-white/10 px-4 md:px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-inter text-white/60">
            {asset.width && asset.height && (
              <span className="flex items-center gap-1">
                <Image className="w-3 h-3" />
                {asset.width} × {asset.height}
              </span>
            )}
            {asset.size_bytes !== null && (
              <span className="flex items-center gap-1">
                {formatBytes(asset.size_bytes)}
              </span>
            )}
            {asset.usage_count > 0 && (
              <span className="flex items-center gap-1">
                Used {asset.usage_count} time{asset.usage_count === 1 ? "" : "s"}
              </span>
            )}
            <span className="flex items-center gap-1">
              {new Date(asset.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>

          {/* Tags */}
          {asset.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {asset.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-inter text-white/70 border border-white/10"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleSelect(asset.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter transition-colors ${
                selectedIds.includes(asset.id)
                  ? "bg-easel-green text-white"
                  : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
              }`}
            >
              {selectedIds.includes(asset.id) ? (
                <Check className="w-3 h-3" />
              ) : (
                <div className="w-3 h-3 rounded-sm border border-current" />
              )}
              {selectedIds.includes(asset.id) ? "Selected" : "Select"}
            </button>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs font-inter"
            >
              {copied ? (
                <Check className="w-3 h-3 text-easel-green" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copied ? "Copied" : "Copy URL"}
            </button>

            <button
              onClick={handleCopyName}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs font-inter"
            >
              {nameCopied ? (
                <Check className="w-3 h-3 text-easel-green" />
              ) : (
                <FileText className="w-3 h-3" />
              )}
              {nameCopied ? "Copied" : "Copy Name"}
            </button>

            <button
              onClick={() => onEditTags(asset)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs font-inter"
            >
              <Tag className="w-3 h-3" />
              Tags
            </button>

            {onRename && (
              <button
                onClick={() => onRename(asset)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs font-inter"
              >
                <Type className="w-3 h-3" />
                Rename
              </button>
            )}

            {onMoveToFolder && (
              <button
                onClick={() => onMoveToFolder(asset)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs font-inter"
              >
                <FolderInput className="w-3 h-3" />
                Move
              </button>
            )}

            {asset.type === "image" && onCrop && (
              <button
                onClick={() => onCrop(asset)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs font-inter"
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 2v14" />
                  <path d="M18 22V8" />
                  <path d="M2 18h14" />
                  <path d="M22 6H8" />
                </svg>
                Crop
              </button>
            )}

            <div className="w-px h-5 bg-white/20 mx-1" />

            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-xs font-inter disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Trash2 className="w-3 h-3" />
              )}
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}