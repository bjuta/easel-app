import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BrandConfigProvider,
  useBrandConfig,
} from "@/contexts/BrandConfigContext";
import { mediaApi, type MediaAsset } from "@/lib/mediaApi";
import { organizationApi } from "@/lib/organizationApi";
import { SafeMediaPreview } from "@/components/media/SafeMediaPreview";
import UploadPanel from "./components/UploadPanel";
import {
  Building2,
  Calendar,
  ChevronDown,
  Grid3X3,
  ImagePlus,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Archive,
  X,
  LayoutList,
} from "lucide-react";

type ViewMode = "grid" | "list";

function formatSize(bytes: number | null | undefined) {
  if (!bytes || Number.isNaN(bytes)) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i += 1;
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[i]}`;
}

function formatDate(value: string | null) {
  if (!value) return "Unknown";
  const d = new Date(value);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return "Uploaded today";
  return d.toLocaleDateString();
}

function AssetsSurface() {
  const { organizationId, organizations, setActiveOrganization, refreshOrgs } =
    useBrandConfig();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newOrg, setNewOrg] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [showUploader, setShowUploader] = useState(false);

  const load = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await mediaApi.list({
        organization_id: organizationId,
        status: "active",
        search: query || undefined,
      });
      setItems(res.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load assets.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedOrg = useMemo(
    () => organizations.find((o) => String(o.id) === String(organizationId)) ?? null,
    [organizationId, organizations],
  );

  const handleCreateOrg = async () => {
    if (!newOrg.trim()) return;
    setCreateBusy(true);
    try {
      const { organization } = await organizationApi.create({ name: newOrg.trim() });
      await refreshOrgs();
      setActiveOrganization(organization.id);
      setNewOrg("");
      setIsCreateOpen(false);
    } finally {
      setCreateBusy(false);
    }
  };

  const onArchive = async (id: string) => {
    await mediaApi.archive(id);
    if (selected?.id === id) setSelected(null);
    await load();
  };

  const onDelete = async (id: string) => {
    await mediaApi.delete(id);
    if (selected?.id === id) setSelected(null);
    await load();
  };

  const hasOrgs = organizations.length > 0;

  return (
    <div className="min-h-screen bg-paper p-6 md:p-8 font-inter">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="font-garamond text-3xl font-semibold text-ink-black">
              Assets Library
            </h1>
            <p className="text-sm text-metadata-grey mt-1">
              Upload, organize, and reuse brand images across Easel.
            </p>
          </div>
          {hasOrgs && (
            <button
              onClick={() => setShowUploader(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-ink-black text-white text-sm font-medium hover:bg-soft-black transition-colors"
            >
              <ImagePlus className="w-4 h-4" />
              Upload Assets
            </button>
          )}
        </header>

        {!hasOrgs ? (
          <section className="bg-white border border-soft-grey rounded-2xl p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-paper border border-soft-grey mx-auto mb-4 flex items-center justify-center">
              <Building2 className="w-6 h-6 text-easel-green" />
            </div>
            <h2 className="font-garamond text-2xl text-ink-black font-semibold mb-2">
              Create your first organization to start building your media library.
            </h2>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-ink-black text-white text-sm font-medium"
            >
              Create Organization
            </button>
          </section>
        ) : (
          <>
            <section className="bg-white border border-soft-grey rounded-2xl p-4 md:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="relative">
                  <button
                    onClick={() => setOrgMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-full border border-soft-grey px-3 py-1.5 text-xs text-ink-black bg-paper"
                  >
                    Organization: <span className="font-medium">{selectedOrg?.name}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {orgMenuOpen && (
                    <div className="absolute mt-2 z-20 w-64 bg-white border border-soft-grey rounded-lg shadow-lg p-2">
                      {organizations.map((org) => (
                        <button
                          key={org.id}
                          onClick={() => {
                            setActiveOrganization(org.id);
                            setOrgMenuOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-md text-sm hover:bg-paper"
                        >
                          {org.name}
                        </button>
                      ))}
                      <button
                        onClick={() => {
                          setOrgMenuOpen(false);
                          setIsCreateOpen(true);
                        }}
                        className="w-full text-left px-3 py-2 rounded-md text-sm text-easel-green hover:bg-paper"
                      >
                        + Create Organization
                      </button>
                    </div>
                  )}
                </div>
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-metadata-grey" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search assets"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-soft-grey text-sm bg-white"
                  />
                </div>
                <div className="inline-flex rounded-lg border border-soft-grey overflow-hidden">
                  <button onClick={() => setViewMode("grid")} className={`px-3 py-2 ${viewMode === "grid" ? "bg-paper" : "bg-white"}`}><Grid3X3 className="w-4 h-4" /></button>
                  <button onClick={() => setViewMode("list")} className={`px-3 py-2 border-l border-soft-grey ${viewMode === "list" ? "bg-paper" : "bg-white"}`}><LayoutList className="w-4 h-4" /></button>
                </div>
              </div>
            </section>

            {loading && <div className="rounded-xl border border-soft-grey bg-white p-8 text-metadata-grey flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Loading media library…</div>}
            {error && <div className="rounded-xl border border-red-200 bg-red-50 p-6"><p className="text-sm text-red-600 mb-3">Could not load assets: {error}</p><button onClick={() => void load()} className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded-lg border border-red-200 bg-white"><RefreshCw className="w-3.5 h-3.5" />Retry</button></div>}

            {!loading && !error && (
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5">
                <section className="bg-white border border-soft-grey rounded-2xl p-4">
                  {items.length === 0 ? (
                    <div className="py-16 text-center">
                      <p className="font-garamond text-2xl text-ink-black">No assets yet</p>
                      <p className="text-sm text-metadata-grey mt-2">Upload your first image to start building this organization’s media library.</p>
                      <button onClick={() => setShowUploader(true)} className="mt-4 px-4 py-2.5 rounded-lg bg-ink-black text-white text-sm">Upload Assets</button>
                    </div>
                  ) : (
                    <div className={viewMode === "grid" ? "grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-4" : "space-y-2"}>
                      {items.map((asset) => (
                        <article key={asset.id} className={`group border border-soft-grey rounded-xl overflow-hidden ${viewMode === "list" ? "flex items-center gap-3 p-2" : ""}`}>
                          <button onClick={() => setSelected(asset)} className={viewMode === "list" ? "w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-paper" : "w-full"}>
                            <div className={viewMode === "list" ? "w-full h-full" : "h-36 bg-paper"}>
                              <SafeMediaPreview src={asset.thumbnail_url || asset.public_url} alt={asset.file_name} className="w-full h-full object-cover" />
                            </div>
                          </button>
                          <div className="p-3 flex-1 min-w-0">
                            <p className="text-sm font-medium text-ink-black truncate">{asset.file_name}</p>
                            <div className="text-xs text-metadata-grey mt-1 space-y-0.5">
                              <p>{asset.asset_type || asset.mime_type || "image"}</p>
                              <p>{formatSize(asset.size_bytes)} · {formatDate(asset.created_at)}</p>
                              <p>Status: {asset.status || "active"}</p>
                            </div>
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity mt-2 flex gap-2">
                              <button onClick={() => setSelected(asset)} className="text-xs px-2 py-1 border rounded-md">View</button>
                              <button onClick={() => void onArchive(asset.id)} className="text-xs px-2 py-1 border rounded-md">Archive</button>
                              <button onClick={() => void onDelete(asset.id)} className="text-xs px-2 py-1 border rounded-md">Delete</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <aside className="bg-white border border-soft-grey rounded-2xl p-4 min-h-[420px]">
                  {!selected ? <p className="text-sm text-metadata-grey">Select an asset to view details.</p> : (
                    <div className="space-y-3">
                      <div className="h-56 rounded-xl bg-paper overflow-hidden"><SafeMediaPreview src={selected.preview_url || selected.public_url} alt={selected.file_name} className="w-full h-full object-contain" /></div>
                      <h3 className="text-base font-semibold text-ink-black break-all">{selected.file_name}</h3>
                      <div className="text-xs text-metadata-grey space-y-1">
                        <p>MIME: {selected.mime_type || "—"}</p>
                        <p>Size: {formatSize(selected.size_bytes)}</p>
                        <p>Storage: {selected.storage_provider || "platform"}</p>
                        <p className="break-all">URL: {selected.public_url || "—"}</p>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button onClick={() => void onArchive(selected.id)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-sm"><Archive className="w-4 h-4" />Archive</button>
                        <button onClick={() => void onDelete(selected.id)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border text-sm"><Trash2 className="w-4 h-4" />Delete</button>
                      </div>
                    </div>
                  )}
                </aside>
              </div>
            )}
          </>
        )}
      </div>

      <UploadPanel
        organizationId={organizationId ? Number(organizationId) : null}
        isOpen={showUploader}
        onClose={() => setShowUploader(false)}
        onUploaded={() => void load()}
        defaultTags={[]}
      />

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-xl border border-soft-grey p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-ink-black">Create Organization</h3>
              <button onClick={() => setIsCreateOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <input value={newOrg} onChange={(e) => setNewOrg(e.target.value)} placeholder="Organization name" className="w-full rounded-lg border border-soft-grey px-3 py-2 text-sm" />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setIsCreateOpen(false)} className="px-3 py-2 text-sm">Cancel</button>
              <button disabled={!newOrg.trim() || createBusy} onClick={() => void handleCreateOrg()} className="px-3 py-2 rounded-lg bg-ink-black text-white text-sm">{createBusy ? "Creating..." : "Create Organization"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioAssetsPage() {
  return (
    <BrandConfigProvider>
      <AssetsSurface />
    </BrandConfigProvider>
  );
}
