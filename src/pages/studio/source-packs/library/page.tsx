import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  PackageOpen,
  Search,
  Layers,
  Image,
  MessageSquareQuote,
  Sparkles,
  Clock,
  ArrowUpRight,
  Trash2,
  Copy,
  Pencil,
  X,
  Check,
  Package,
  FolderOpen,
  ChevronRight,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useSourcePackLibrary, type LibraryPack } from "@/hooks/useSourcePackLibrary";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

/* ------------------------------------------------------------------ */
/*  Empty state  */
/* ------------------------------------------------------------------ */

function EmptyState({ onBuild }: { onBuild: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-paper border border-soft-grey flex items-center justify-center mb-4">
        <PackageOpen className="w-6 h-6 text-metadata-grey" />
      </div>
      <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
        No source packs yet
      </h3>
      <p className="text-sm text-metadata-grey font-inter max-w-sm leading-relaxed mb-6">
        Source Packs are curated collections of brand material that feed directly into the Editor. Build your first one to get started.
      </p>
      <div className="flex items-center gap-3">
        <button
          onClick={onBuild}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer"
        >
          <PackageOpen className="w-3.5 h-3.5" />
          Build a Source Pack
        </button>
        <a
          href="/studio/brand-sources"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-soft-grey text-xs font-medium font-inter text-metadata-grey hover:text-ink-black hover:border-ink-black transition-colors whitespace-nowrap"
        >
          Go to Brand Sources
          <ChevronRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pack card  */
/* ------------------------------------------------------------------ */

function PackCard({
  pack,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  renaming,
  deleting,
}: {
  pack: LibraryPack;
  onOpen: (pack: LibraryPack) => void;
  onRename: (id: string, name: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  renaming: boolean;
  deleting: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(pack.name);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const entityCount = pack.entities?.length || 0;
  const assetCount = pack.assets?.length || 0;
  const claimCount = pack.claims?.length || 0;
  const createdDate = new Date(pack.createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  async function handleRenameSubmit() {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== pack.name) {
      await onRename(pack.id, trimmed);
    } else {
      setDraftName(pack.name);
    }
    setEditing(false);
  }

  function handleDelete() {
    if (confirmDelete) {
      onDelete(pack.id);
    } else {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
    }
  }

  return (
    <div className="group bg-white rounded-xl border border-soft-grey hover:border-ink-black/20 transition-all overflow-hidden">
      {/* Header */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRenameSubmit();
                    if (e.key === "Escape") {
                      setDraftName(pack.name);
                      setEditing(false);
                    }
                  }}
                  autoFocus
                  disabled={renaming}
                  className="flex-1 min-w-0 px-2 py-1 rounded-md border border-easel-green text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green disabled:opacity-50"
                />
                <button
                  onClick={handleRenameSubmit}
                  disabled={renaming}
                  className="w-7 h-7 rounded-md bg-easel-green/10 text-easel-green flex items-center justify-center hover:bg-easel-green/20 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setDraftName(pack.name);
                    setEditing(false);
                  }}
                  disabled={renaming}
                  className="w-7 h-7 rounded-md bg-soft-grey/30 text-metadata-grey flex items-center justify-center hover:bg-soft-grey/50 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setDraftName(pack.name);
                  setEditing(true);
                }}
                disabled={renaming}
                className="group/name flex items-center gap-1.5 text-left cursor-pointer disabled:opacity-50"
              >
                <h3 className="font-garamond text-base font-semibold text-ink-black group-hover/name:text-easel-green transition-colors truncate">
                  {pack.name}
                </h3>
                <Pencil className="w-3 h-3 text-metadata-grey opacity-0 group-hover/name:opacity-100 transition-opacity shrink-0" />
              </button>
            )}
            {pack.description && (
              <p className="text-xs text-metadata-grey font-inter mt-0.5 line-clamp-2">
                {pack.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onDuplicate(pack.id)}
              disabled={renaming || deleting}
              title="Duplicate"
              className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              title={confirmDelete ? "Click again to confirm" : "Delete"}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                confirmDelete
                  ? "bg-red-50 text-red-600 hover:bg-red-100"
                  : "text-metadata-grey hover:text-red-600 hover:bg-red-50"
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-paper border border-soft-grey text-[11px] font-inter text-metadata-grey">
            <Layers className="w-3 h-3" />
            {entityCount} entities
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-paper border border-soft-grey text-[11px] font-inter text-metadata-grey">
            <Image className="w-3 h-3" />
            {assetCount} assets
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-paper border border-soft-grey text-[11px] font-inter text-metadata-grey">
            <MessageSquareQuote className="w-3 h-3" />
            {claimCount} claims
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-easel-green/5 border border-easel-green/20 text-[11px] font-inter text-easel-green font-medium">
            <Sparkles className="w-3 h-3" />
            {pack.confidence || 0}% confidence
          </span>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
            <Clock className="w-3 h-3" />
            <span>Created {createdDate}</span>
            {pack.lastOpenedAt && (
              <>
                <span className="text-soft-grey">·</span>
                <span>Opened {new Date(pack.lastOpenedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
              </>
            )}
            {pack.openCount ? (
              <>
                <span className="text-soft-grey">·</span>
                <span>{pack.openCount}× used</span>
              </>
            ) : null}
          </div>
          <button
            onClick={() => onOpen(pack)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ink-black text-white text-[11px] font-medium font-inter hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderOpen className="w-3 h-3" />
            Open in Editor
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Content preview strip */}
      {(entityCount > 0 || assetCount > 0) && (
        <div className="border-t border-soft-grey px-5 py-3 bg-paper/50">
          <div className="flex items-center gap-2 overflow-hidden">
            {pack.assets?.slice(0, 3).map((asset) => (
              <div
                key={asset.id}
                className="w-8 h-8 rounded-md bg-white border border-soft-grey overflow-hidden shrink-0"
              >
                <img
                  src={asset.thumbnail}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
            {pack.entities?.slice(0, 3).map((entity) => (
              <span
                key={entity.id}
                className="px-2 py-1 rounded-md bg-white border border-soft-grey text-[10px] font-inter text-metadata-grey whitespace-nowrap shrink-0"
              >
                {entity.title}
              </span>
            ))}
            {entityCount + assetCount > 6 && (
              <span className="px-2 py-1 rounded-md bg-white border border-soft-grey text-[10px] font-inter text-metadata-grey shrink-0">
                +{entityCount + assetCount - 6} more
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main page  */
/* ------------------------------------------------------------------ */

export default function SourcePackLibraryPage() {
  const navigate = useNavigate();
  const { organizationId } = useBrandConfig();
  const {
    packs,
    loading,
    error,
    renamePack,
    deletePack,
    recordOpen,
    duplicatePack,
    refetch,
  } = useSourcePackLibrary(organizationId);

  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "name" | "confidence">("recent");
  const [activeAction, setActiveAction] = useState<{
    type: "rename" | "delete" | "duplicate";
    id: string;
  } | null>(null);

  const filtered = useMemo(() => {
    let list = [...packs];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.contentType?.toLowerCase().includes(q)
      );
    }
    switch (sortBy) {
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "confidence":
        list.sort((a, b) => (b.confidence || 0) - (a.confidence || 0));
        break;
      case "recent":
      default:
        list.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
    }
    return list;
  }, [packs, query, sortBy]);

  async function handleOpen(pack: LibraryPack) {
    setActiveAction({ type: "rename", id: pack.id }); // reuse loading state
    await recordOpen(pack.id);
    setActiveAction(null);
    navigate("/studio/editor", { state: { sourcePack: pack } });
  }

  async function handleRename(id: string, name: string) {
    setActiveAction({ type: "rename", id });
    try {
      await renamePack(id, name);
    } catch {
      // error surfaced by hook
    }
    setActiveAction(null);
  }

  async function handleDuplicate(id: string) {
    setActiveAction({ type: "duplicate", id });
    try {
      await duplicatePack(id);
    } catch {
      // error surfaced by hook
    }
    setActiveAction(null);
  }

  async function handleDelete(id: string) {
    setActiveAction({ type: "delete", id });
    try {
      await deletePack(id);
    } catch {
      // error surfaced by hook
    }
    setActiveAction(null);
  }

  const isActioning = (id: string, type: "rename" | "delete" | "duplicate") =>
    activeAction?.id === id && activeAction?.type === type;

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Package className="w-5 h-5 text-easel-green" />
              <span className="text-xs font-medium text-easel-green font-inter uppercase tracking-wider">
                Source Packs
              </span>
            </div>
            <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-ink-black mb-2">
              Source Pack Library
            </h1>
            <p className="text-sm text-metadata-grey font-inter max-w-xl leading-relaxed">
              Curated brand material ready to feed into the Editor. Every pack is a snapshot of your brand intelligence at a point in time.
              {organizationId && (
                <>
                  {" "}
                  <span className="text-easel-green font-medium">Synced to your organization.</span>
                </>
              )}
            </p>
          </div>
          <button
            onClick={() => navigate("/studio/source-packs/builder")}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer shrink-0"
          >
            <PackageOpen className="w-3.5 h-3.5" />
            Build new pack
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-medium text-red-700 font-inter">{error}</p>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-red-200 text-[11px] font-medium text-red-700 font-inter hover:bg-red-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-5 h-5 text-ink-black animate-spin" />
          </div>
        ) : packs.length === 0 ? (
          <EmptyState onBuild={() => navigate("/studio/source-packs/builder")} />
        ) : (
          <>
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search packs..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-easel-green"
                />
                {query && (
                  <button
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-metadata-grey hover:text-ink-black cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-metadata-grey font-inter">
                  {filtered.length} pack{filtered.length !== 1 ? "s" : ""}
                </span>
                <div className="h-4 w-px bg-soft-grey" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "recent" | "name" | "confidence")
                  }
                  className="px-3 py-1.5 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green cursor-pointer"
                >
                  <option value="recent">Most recent</option>
                  <option value="name">Name</option>
                  <option value="confidence">Confidence</option>
                </select>
              </div>
            </div>

            {/* Grid */}
            <div className="space-y-4">
              {filtered.map((pack) => (
                <PackCard
                  key={pack.id}
                  pack={pack}
                  onOpen={handleOpen}
                  onRename={handleRename}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                  renaming={isActioning(pack.id, "rename")}
                  deleting={isActioning(pack.id, "delete")}
                />
              ))}
            </div>

            {filtered.length === 0 && query && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <AlertTriangle className="w-5 h-5 text-metadata-grey mb-2" />
                <p className="text-sm text-metadata-grey font-inter">
                  No packs match "{query}"
                </p>
                <button
                  onClick={() => setQuery("")}
                  className="text-xs text-easel-green font-inter mt-2 hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}