import { useEffect, useState, useCallback, useRef } from "react";
import {
  Search,
  Grid3X3,
  List,
  Filter,
  ArrowUpDown,
  Upload,
  Image,
  Film,
  CheckCircle2,
  Trash2,
  Tag,
  X,
  PackageOpen,
  Building2,
  ArrowRight,
  Loader2,
  Link2,
  AlertTriangle,
  FileVideo,
  FolderInput,
} from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/easel-api/http";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { BrandConfigProvider } from "@/contexts/BrandConfigContext";
import AssetCard from "./components/AssetCard";
import AssetListItem from "./components/AssetListItem";
import UploadPanel from "./components/UploadPanel";
import TagEditorModal from "./components/TagEditorModal";
import CropModal from "./components/CropModal";
import PreviewLightbox from "./components/PreviewLightbox";
import RenameModal from "./components/RenameModal";
import FolderSidebar from "./components/FolderSidebar";
import CreateFolderModal from "./components/CreateFolderModal";
import MoveToFolderModal from "./components/MoveToFolderModal";
import MobileAssetView from "./components/MobileAssetView";
import { useMobileDetect } from "@/hooks/useMobileDetect";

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

interface PageUploadFile {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

type ViewMode = "grid" | "list";
type SortMode = "newest" | "oldest" | "az" | "za" | "most_used";

function generateUploadId() {
  return Math.random().toString(36).substring(2, 9);
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function getImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/")) {
      resolve(null);
      return;
    }
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export default function StudioAssetManager() {
  return (
    <BrandConfigProvider>
      <AssetManagerContent />
    </BrandConfigProvider>
  );
}

function AssetManagerContent() {
  const { organizationId } = useBrandConfig();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [tagAsset, setTagAsset] = useState<MediaAsset | null>(null);
  const [savingTags, setSavingTags] = useState(false);
  const [cropAsset, setCropAsset] = useState<MediaAsset | null>(null);
  const [renameAsset, setRenameAsset] = useState<MediaAsset | null>(null);
  const [savingRename, setSavingRename] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [noOrg, setNoOrg] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  // Folder state
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [folderSidebarOpen, setFolderSidebarOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [savingFolder, setSavingFolder] = useState(false);
  const [moveToFolderAsset, setMoveToFolderAsset] = useState<MediaAsset | null>(null);
  const [movingToFolder, setMovingToFolder] = useState(false);
  const [renamingFolderId, setRenamingFolderId] = useState<number | null>(null);
  const [deletingFolderId, setDeletingFolderId] = useState<number | null>(null);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [movingBulkToFolder, setMovingBulkToFolder] = useState(false);

  // Lightbox state
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  // Inline drop-zone state
  const [pageDragging, setPageDragging] = useState(false);
  const [pageUploads, setPageUploads] = useState<PageUploadFile[]>([]);
  const pageDropRef = useRef<HTMLDivElement>(null);
  const pageInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Inline page drop-zone upload logic
  async function uploadPageFile(file: File, id: string) {
    if (!organizationId) {
      setPageUploads((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status: "error", error: "No organization selected" } : f))
      );
      return;
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");

    setPageUploads((prev) => prev.map((f) => (f.id === id ? { ...f, progress: 10 } : f)));

    let assetId = "";
    let storageKey = "";
    try {
      const uploadUrlRes = await apiFetch<{ data: { assetId: string; uploadUrl: string; headers?: Record<string, string>; storageKey: string }; error: string | null }>("/v1/assets/upload-url", {
        method: "POST",
        body: {
          organizationId: String(organizationId),
          filename: safeName,
          contentType: file.type,
          sizeBytes: file.size,
          folderId: selectedFolderId ? String(selectedFolderId) : undefined,
        },
      });

      if (!uploadUrlRes?.data) throw new Error(uploadUrlRes?.error || "Failed to get upload URL");
      assetId = uploadUrlRes.data.assetId;
      storageKey = uploadUrlRes.data.storageKey;

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", uploadUrlRes.data.uploadUrl);
        Object.entries(uploadUrlRes.data.headers ?? {}).forEach(([key, value]) => xhr.setRequestHeader(key, value));
        xhr.upload.onprogress = (event) => {
          if (!event.lengthComputable) return;
          const putProgress = 10 + Math.round((event.loaded / event.total) * 60);
          setPageUploads((prev) => prev.map((f) => (f.id === id ? { ...f, progress: putProgress } : f)));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`S3 upload failed (${xhr.status})`));
        };
        xhr.onerror = () => reject(new Error("S3 upload failed due to a network error"));
        xhr.send(file);
      });
    } catch (error) {
      setPageUploads((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: error instanceof Error ? error.message : "Upload failed", progress: 0 } : f
        )
      );
      return;
    }

    const publicUrl = `https://api.easelmode.com/v1/assets/${assetId}`;

    const dimensions = await getImageDimensions(file);

    setPageUploads((prev) => prev.map((f) => (f.id === id ? { ...f, progress: 80 } : f)));

    const completeRes = await apiFetch<{ data: { status?: string }; error: string | null }>(`/v1/assets/${assetId}/complete`, {
      method: "POST",
      body: { width: dimensions?.width ?? undefined, height: dimensions?.height ?? undefined, metadata: { source: "browser_upload" } },
    }).catch((err) => ({ data: null, error: err instanceof Error ? err.message : "Complete failed" }));

    if (!completeRes?.data) {
      setPageUploads((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: completeRes?.error || "Failed to complete upload", progress: 0 } : f
        )
      );
      return;
    }

    const { error: dbError } = await supabase.from("studio_media_assets").insert({
      organization_id: organizationId,
      name: file.name.replace(/\.[^/.]+$/, ""),
      filename: safeName,
      original_url: publicUrl,
      type: file.type.startsWith("video/") ? "video" : "image",
      mime_type: file.type,
      size_bytes: file.size,
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
      tags: [],
      usage_count: 0,
      folder_id: selectedFolderId,
      storage_key: storageKey,
    });

    if (dbError) {
      setPageUploads((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: dbError.message, progress: 0 } : f
        )
      );
      return;
    }

    setPageUploads((prev) => prev.map((f) => (f.id === id ? { ...f, status: "done", progress: 100 } : f)));
    fetchAssets();
  }

  function addPageFiles(fileList: FileList | null) {
    if (!fileList) return;
    const accepted = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    const newFiles: PageUploadFile[] = accepted.map((file) => ({
      id: generateUploadId(),
      file,
      progress: 0,
      status: "uploading",
    }));
    setPageUploads((prev) => [...prev, ...newFiles]);
    accepted.forEach((file, idx) => {
      uploadPageFile(file, newFiles[idx].id);
    });
  }

  // Global drag handlers for the whole page
  useEffect(() => {
    function onDragOver(e: DragEvent) {
      if (e.dataTransfer?.types.includes("Files")) {
        e.preventDefault();
        setPageDragging(true);
      }
    }
    function onDragLeave(e: DragEvent) {
      if (e.relatedTarget === null) {
        setPageDragging(false);
      }
    }
    function onDrop(e: DragEvent) {
      e.preventDefault();
      setPageDragging(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        addPageFiles(e.dataTransfer.files);
      }
    }
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [organizationId]);

  async function fetchAssets() {
    setLoading(true);
    setSelectedIds([]);

    if (!organizationId) {
      setNoOrg(true);
      setAssets([]);
      setAllTags([]);
      setLoading(false);
      return;
    }
    setNoOrg(false);

    const { data, error } = await supabase
      .from("studio_media_assets")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch assets error:", error);
      showToast("Failed to load assets", "error");
      setAssets([]);
    } else {
      setAssets((data || []) as MediaAsset[]);
      // Collect all tags
      const tagSet = new Set<string>();
      (data || []).forEach((a: MediaAsset) => a.tags?.forEach((t) => tagSet.add(t)));
      setAllTags(Array.from(tagSet).sort());
    }
    setLoading(false);
  }

  async function fetchFolders() {
    if (!organizationId) return;
    const { data, error } = await supabase
      .from("studio_folders")
      .select("id, name")
      .eq("organization_id", organizationId)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      console.error("Fetch folders error:", error);
      return;
    }
    setFolders((data || []) as FolderItem[]);
  }

  useEffect(() => {
    fetchAssets();
    fetchFolders();
  }, [organizationId]);

  // Keyboard shortcut: / to focus search
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  async function handleRename(id: number, newName: string) {
    setSavingRename(true);
    const { error } = await supabase
      .from("studio_media_assets")
      .update({ name: newName })
      .eq("id", id);
    setSavingRename(false);

    if (error) {
      showToast("Failed to rename asset", "error");
      return;
    }

    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, name: newName } : a))
    );
    setRenameAsset(null);
    showToast("Asset renamed");
  }

  async function handleCreateFolder(name: string) {
    if (!organizationId) return;
    setSavingFolder(true);
    const { error } = await supabase
      .from("studio_folders")
      .insert({ organization_id: organizationId, name })
      .select()
      .single();
    setSavingFolder(false);

    if (error) {
      showToast("Failed to create folder", "error");
      return;
    }
    setCreateFolderOpen(false);
    fetchFolders();
    showToast("Folder created");
  }

  async function handleMoveToFolder(assetId: number, folderId: number | null) {
    setMovingToFolder(true);
    const { error } = await supabase
      .from("studio_media_assets")
      .update({ folder_id: folderId })
      .eq("id", assetId);
    setMovingToFolder(false);

    if (error) {
      showToast("Failed to move asset", "error");
      return;
    }

    setAssets((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, folder_id: folderId } : a))
    );
    setMoveToFolderAsset(null);
    showToast("Asset moved");
  }

  async function handleBulkMoveToFolder(folderId: number | null) {
    if (selectedIds.length === 0) return;
    setMovingBulkToFolder(true);

    const { error } = await supabase
      .from("studio_media_assets")
      .update({ folder_id: folderId })
      .in("id", selectedIds);

    setMovingBulkToFolder(false);

    if (error) {
      showToast("Failed to move assets", "error");
      return;
    }

    setAssets((prev) =>
      prev.map((a) =>
        selectedIds.includes(a.id) ? { ...a, folder_id: folderId } : a
      )
    );
    setSelectedIds([]);
    setBulkMoveOpen(false);
    showToast(`${selectedIds.length} assets moved`);
  }

  async function handleRenameFolder(id: number, name: string) {
    setRenamingFolderId(id);
    const { error } = await supabase
      .from("studio_folders")
      .update({ name })
      .eq("id", id);
    setRenamingFolderId(null);

    if (error) {
      showToast("Failed to rename folder", "error");
      return;
    }
    setFolders((prev) =>
      prev.map((f) => (f.id === id ? { ...f, name } : f))
    );
    showToast("Folder renamed");
  }

  async function handleDeleteFolder(id: number) {
    setDeletingFolderId(id);
    const { error } = await supabase
      .from("studio_folders")
      .delete()
      .eq("id", id);
    setDeletingFolderId(null);

    if (error) {
      showToast("Failed to delete folder", "error");
      return;
    }
    setFolders((prev) => prev.filter((f) => f.id !== id));
    if (selectedFolderId === id) {
      setSelectedFolderId(null);
    }
    showToast("Folder deleted");
  }

  async function deleteAsset(id: number) {
    setDeletingId(id);
    const asset = assets.find((a) => a.id === id);

    // Delete from storage if path matches org
    if (asset && organizationId) {
      const path = asset.original_url.split("/studio-images/").pop();
      if (path && path.startsWith(String(organizationId))) {
        await supabase.storage.from("studio-images").remove([path]);
      }
    }

    const { error } = await supabase.from("studio_media_assets").delete().eq("id", id);
    setDeletingId(null);

    if (error) {
      showToast("Failed to delete asset", "error");
      return;
    }

    setAssets((prev) => prev.filter((a) => a.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    showToast("Asset deleted");
  }

  async function bulkDelete() {
    const toDelete = selectedIds;
    for (const id of toDelete) {
      const asset = assets.find((a) => a.id === id);
      if (asset && organizationId) {
        const path = asset.original_url.split("/studio-images/").pop();
        if (path && path.startsWith(String(organizationId))) {
          await supabase.storage.from("studio-images").remove([path]);
        }
      }
      await supabase.from("studio_media_assets").delete().eq("id", id);
    }
    setAssets((prev) => prev.filter((a) => !toDelete.includes(a.id)));
    setSelectedIds([]);
    showToast(`${toDelete.length} assets deleted`);
  }

  async function saveTags(id: number, newTags: string[]) {
    setSavingTags(true);
    const { error } = await supabase
      .from("studio_media_assets")
      .update({ tags: newTags })
      .eq("id", id);
    setSavingTags(false);

    if (error) {
      showToast("Failed to save tags", "error");
      return;
    }

    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, tags: newTags } : a))
    );
    setTagAsset(null);
    showToast("Tags updated");
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function selectAll() {
    setSelectedIds(filtered.map((a) => a.id));
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  function copyUrl(url: string) {
    navigator.clipboard.writeText(url).then(() => {
      showToast("URL copied to clipboard");
    });
  }

  // Filter & sort
  let filtered = assets.filter((a) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q));
    const matchesType = filterType === "all" || a.type === filterType;
    const matchesFolder = selectedFolderId === null || a.folder_id === selectedFolderId;
    return matchesSearch && matchesType && matchesFolder;
  });

  filtered = [...filtered].sort((a, b) => {
    switch (sortMode) {
      case "newest":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "oldest":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case "az":
        return a.name.localeCompare(b.name);
      case "za":
        return b.name.localeCompare(a.name);
      case "most_used":
        return b.usage_count - a.usage_count;
      default:
        return 0;
    }
  });

  const imageCount = assets.filter((a) => a.type === "image").length;
  const videoCount = assets.filter((a) => a.type === "video").length;
  const usedCount = assets.filter((a) => a.usage_count > 0).length;

  const { isMobile } = useMobileDetect();

  // Mobile view
  if (isMobile) {
    return (
      <div className="min-h-screen bg-paper font-inter">
        <MobileAssetView
          assets={filtered}
          folders={folders}
          loading={loading}
          noOrg={noOrg}
          selectedFolderId={selectedFolderId}
          onSelectFolder={setSelectedFolderId}
          onPreview={(a) => setPreviewIndex(filtered.findIndex((x) => x.id === a.id))}
          onEditTags={(a) => setTagAsset(a)}
          onDelete={deleteAsset}
          onCrop={(a) => setCropAsset(a)}
          onCopyUrl={copyUrl}
          onRename={(a) => setRenameAsset(a)}
          onMoveToFolder={(a) => setMoveToFolderAsset(a)}
          onUploadClick={() => setUploadOpen(true)}
          deletingId={deletingId}
        />

        {/* Shared modals work on both views */}
        <UploadPanel
          organizationId={organizationId}
          isOpen={uploadOpen}
          onClose={() => setUploadOpen(false)}
          onUploaded={fetchAssets}
          defaultTags={[]}
          folderId={selectedFolderId}
        />
        <TagEditorModal
          asset={tagAsset}
          isOpen={!!tagAsset}
          onClose={() => setTagAsset(null)}
          onSave={saveTags}
          saving={savingTags}
        />
        <CropModal
          assetId={cropAsset?.id ?? null}
          imageUrl={cropAsset?.original_url ?? ""}
          isOpen={!!cropAsset}
          onClose={() => setCropAsset(null)}
          onSaved={fetchAssets}
        />
        <PreviewLightbox
          assets={filtered}
          currentIndex={previewIndex ?? 0}
          isOpen={previewIndex !== null}
          onClose={() => setPreviewIndex(null)}
          onNavigate={setPreviewIndex}
          onToggleSelect={toggleSelect}
          selectedIds={selectedIds}
          onCopyUrl={copyUrl}
          onEditTags={(a) => setTagAsset(a)}
          onDelete={deleteAsset}
          onCrop={(a) => setCropAsset(a)}
          onRename={(a) => setRenameAsset(a)}
          onMoveToFolder={(a) => setMoveToFolderAsset(a)}
        />
        <RenameModal
          asset={renameAsset}
          isOpen={!!renameAsset}
          onClose={() => setRenameAsset(null)}
          onSave={handleRename}
          saving={savingRename}
        />
        <MoveToFolderModal
          assetName={moveToFolderAsset?.name ?? ""}
          folders={folders}
          currentFolderId={moveToFolderAsset?.folder_id ?? null}
          isOpen={!!moveToFolderAsset}
          onClose={() => setMoveToFolderAsset(null)}
          onMove={(folderId) => {
            if (moveToFolderAsset) handleMoveToFolder(moveToFolderAsset.id, folderId);
          }}
          onCreateNew={() => setCreateFolderOpen(true)}
          moving={movingToFolder}
        />
        {toast && (
          <div className="fixed bottom-6 right-6 z-50">
            <div className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-inter ${toast.type === "error" ? "bg-red-50 border border-red-200 text-red-700" : "bg-ink-black text-white"}`}>
              {toast.type === "error" ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              {toast.message}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Desktop view below
  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Folder Sidebar */}
          <FolderSidebar
            folders={folders.map((f) => ({
              id: f.id,
              name: f.name,
              count: assets.filter((a) => a.folder_id === f.id).length,
            }))}
            selectedFolderId={selectedFolderId}
            onSelectFolder={(id) => setSelectedFolderId(id)}
            onCreateFolder={() => setCreateFolderOpen(true)}
            onRenameFolder={handleRenameFolder}
            onDeleteFolder={handleDeleteFolder}
            totalCount={assets.length}
            isMobileOpen={folderSidebarOpen}
            onToggleMobile={() => setFolderSidebarOpen((p) => !p)}
            renamingId={renamingFolderId}
            deletingId={deletingFolderId}
            onDropAsset={handleMoveToFolder}
          />

          {/* Main content */}
          <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-garamond text-3xl font-semibold text-ink-black mb-1">Media Library</h1>
            <p className="text-sm text-metadata-grey">
              {assets.length} assets · {imageCount} images · {videoCount} videos · {usedCount} in use
            </p>
          </div>
          <button
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Upload Assets
          </button>
        </div>

        {/* No org */}
        {noOrg && (
          <div className="mb-6 p-6 bg-white rounded-lg border border-soft-grey text-center">
            <Building2 className="w-8 h-8 text-soft-grey mx-auto mb-3" />
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">Select an Organization</h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              Choose an organization to see and manage your media assets.
            </p>
            <Link
              to="/studio/organizations"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Go to Organizations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Stats cards */}
        {!noOrg && assets.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <p className="text-[11px] text-metadata-grey font-inter uppercase tracking-wider mb-1">Total</p>
              <p className="font-garamond text-2xl font-semibold text-ink-black">{assets.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <p className="text-[11px] text-metadata-grey font-inter uppercase tracking-wider mb-1">Images</p>
              <p className="font-garamond text-2xl font-semibold text-ink-black flex items-center gap-1.5">
                <Image className="w-4 h-4 text-easel-green" />
                {imageCount}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <p className="text-[11px] text-metadata-grey font-inter uppercase tracking-wider mb-1">Videos</p>
              <p className="font-garamond text-2xl font-semibold text-ink-black flex items-center gap-1.5">
                <Film className="w-4 h-4 text-easel-green" />
                {videoCount}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <p className="text-[11px] text-metadata-grey font-inter uppercase tracking-wider mb-1">In Use</p>
              <p className="font-garamond text-2xl font-semibold text-ink-black flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-easel-green" />
                {usedCount}
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or tag... Press / to focus"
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
            {/* View toggle */}
            <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1">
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

            {/* Type filter */}
            <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg px-2 py-1">
              <Filter className="w-3.5 h-3.5 text-metadata-grey ml-1" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="text-xs font-inter text-ink-black bg-transparent outline-none py-1 pr-2"
              >
                <option value="all">All Types</option>
                <option value="image">Images</option>
                <option value="video">Videos</option>
              </select>
            </div>

            {/* Sort */}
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
                <option value="most_used">Most used</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk bar */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between p-3 mb-6 bg-easel-green/5 border border-easel-green/20 rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-xs font-inter text-ink-black">
                {selectedIds.length} selected
              </span>
              <button
                onClick={selectAll}
                className="text-[11px] text-easel-green font-inter hover:underline"
              >
                Select all {filtered.length}
              </button>
              <button
                onClick={clearSelection}
                className="text-[11px] text-metadata-grey font-inter hover:text-ink-black transition-colors"
              >
                Clear
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setBulkMoveOpen(true)}
                className="px-3 py-1.5 rounded-md text-xs font-inter text-ink-black border border-soft-grey hover:bg-paper transition-colors flex items-center gap-1"
              >
                <FolderInput className="w-3 h-3" />
                Move to Folder
              </button>
              <button
                onClick={() => {
                  if (selectedIds.length === 1) {
                    const asset = assets.find((a) => a.id === selectedIds[0]);
                    if (asset) setTagAsset(asset);
                  }
                }}
                disabled={selectedIds.length !== 1}
                className="px-3 py-1.5 rounded-md text-xs font-inter text-ink-black border border-soft-grey hover:bg-paper transition-colors disabled:opacity-40 flex items-center gap-1"
              >
                <Tag className="w-3 h-3" />
                Edit Tags
              </button>
              <button
                onClick={bulkDelete}
                className="px-3 py-1.5 rounded-md text-xs font-inter text-red-600 border border-red-200 hover:bg-red-50 transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Inline bulk drop zone */}
        {!noOrg && (
          <div
            ref={pageDropRef}
            onClick={() => pageInputRef.current?.click()}
            className={`mb-6 rounded-xl border-2 border-dashed transition-all cursor-pointer select-none ${
              pageDragging
                ? "border-easel-green bg-easel-green/10 scale-[1.01] shadow-lg shadow-easel-green/10"
                : pageUploads.length > 0
                ? "border-soft-grey bg-white"
                : "border-soft-grey bg-paper hover:border-easel-green/40 hover:bg-easel-green/[0.02]"
            }`}
          >
            <input
              ref={pageInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={(e) => addPageFiles(e.target.files)}
              className="hidden"
            />

            {pageUploads.length === 0 ? (
              <div className="py-6 px-4 text-center">
                <div className="w-12 h-12 rounded-full bg-soft-grey/40 flex items-center justify-center mx-auto mb-3">
                  <Upload className={`w-5 h-5 transition-colors ${pageDragging ? "text-easel-green" : "text-metadata-grey"}`} />
                </div>
                <p className={`text-sm font-inter font-medium mb-1 transition-colors ${pageDragging ? "text-easel-green" : "text-ink-black"}`}>
                  {pageDragging ? "Drop files to upload" : "Drag & drop files here"}
                </p>
                <p className="text-[11px] text-metadata-grey font-inter">
                  or click to browse · Images & videos accepted
                </p>
              </div>
            ) : (
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-inter font-medium text-ink-black">
                    Uploading {pageUploads.filter((f) => f.status === "uploading").length} of {pageUploads.length}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPageUploads([]);
                    }}
                    className="text-[11px] text-metadata-grey hover:text-ink-black font-inter px-2 py-1 rounded hover:bg-soft-grey/30 transition-colors"
                  >
                    Clear
                  </button>
                </div>
                {pageUploads.map((f) => (
                  <div
                    key={f.id}
                    className={`flex items-center gap-3 p-2.5 rounded-lg border ${
                      f.status === "error"
                        ? "border-red-200 bg-red-50"
                        : f.status === "done"
                        ? "border-easel-green/20 bg-easel-green/[0.02]"
                        : "border-soft-grey bg-white"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-md bg-paper flex items-center justify-center shrink-0">
                      {f.file.type.startsWith("video/") ? (
                        <FileVideo className="w-4 h-4 text-metadata-grey" />
                      ) : (
                        <Image className="w-4 h-4 text-metadata-grey" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-inter text-ink-black truncate">{f.file.name}</p>
                      <p className="text-[10px] text-metadata-grey font-inter">{formatBytes(f.file.size)}</p>
                      {f.status === "uploading" && (
                        <div className="w-full h-1.5 bg-soft-grey rounded-full mt-1 overflow-hidden">
                          <div
                            className="h-full bg-easel-green rounded-full transition-all duration-300"
                            style={{ width: `${f.progress}%` }}
                          />
                        </div>
                      )}
                      {f.status === "error" && f.error && (
                        <p className="text-[10px] text-red-500 font-inter mt-0.5">{f.error}</p>
                      )}
                    </div>
                    <div className="shrink-0">
                      {f.status === "done" && (
                        <CheckCircle2 className="w-4 h-4 text-easel-green" />
                      )}
                      {f.status === "uploading" && (
                        <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
                      )}
                      {f.status === "error" && (
                        <X className="w-4 h-4 text-red-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="aspect-square bg-soft-grey/40 animate-pulse" />
                <div className="p-3 space-y-2">
                  <div className="h-4 bg-soft-grey/40 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-soft-grey/30 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <PackageOpen className="w-12 h-12 text-soft-grey mx-auto mb-4" />
            <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
              {assets.length === 0 ? "Your media library is empty" : "No matching assets"}
            </h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto">
              {assets.length === 0
                ? "Upload your first images or videos to start building your brand asset library."
                : "Try adjusting your search or filters to find what you're looking for."}
            </p>
            {assets.length === 0 ? (
              <button
                onClick={() => setUploadOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload Assets
              </button>
            ) : (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setFilterType("all");
                }}
                className="text-sm text-easel-green hover:underline font-inter"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                selected={selectedIds.includes(asset.id)}
                onToggleSelect={() => toggleSelect(asset.id)}
                onPreview={() => setPreviewIndex(filtered.findIndex((a) => a.id === asset.id))}
                onEditTags={(a) => setTagAsset(a)}
                onDelete={deleteAsset}
                onCrop={(a) => setCropAsset(a)}
                onCopyUrl={copyUrl}
                onRename={(a) => setRenameAsset(a)}
                onMoveToFolder={(a) => setMoveToFolderAsset(a)}
                isDeleting={deletingId === asset.id}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
            {filtered.map((asset, i) => (
              <AssetListItem
                key={asset.id}
                asset={asset}
                selected={selectedIds.includes(asset.id)}
                onToggleSelect={() => toggleSelect(asset.id)}
                onPreview={() => setPreviewIndex(filtered.findIndex((a) => a.id === asset.id))}
                onEditTags={(a) => setTagAsset(a)}
                onDelete={deleteAsset}
                onCrop={(a) => setCropAsset(a)}
                onCopyUrl={copyUrl}
                onRename={(a) => setRenameAsset(a)}
                onMoveToFolder={(a) => setMoveToFolderAsset(a)}
                isDeleting={deletingId === asset.id}
                isLast={i === filtered.length - 1}
              />
            ))}
          </div>
        )}

        {/* Tag cloud when searching */}
        {allTags.length > 0 && !searchQuery && (
          <div className="mt-8">
            <p className="text-[11px] text-metadata-grey font-inter uppercase tracking-wider mb-2">All Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchQuery(tag)}
                  className="px-2.5 py-1 rounded-full bg-white border border-soft-grey text-xs font-inter text-metadata-grey hover:border-easel-green hover:text-ink-black transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}
          </div>
        </div>
      </main>

      {/* Upload Panel */}
      <UploadPanel
        organizationId={organizationId}
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={fetchAssets}
        defaultTags={[]}
        folderId={selectedFolderId}
      />

      {/* Tag Editor */}
      <TagEditorModal
        asset={tagAsset}
        isOpen={!!tagAsset}
        onClose={() => setTagAsset(null)}
        onSave={saveTags}
        saving={savingTags}
      />

      {/* Crop Modal */}
      <CropModal
        assetId={cropAsset?.id ?? null}
        imageUrl={cropAsset?.original_url ?? ""}
        isOpen={!!cropAsset}
        onClose={() => setCropAsset(null)}
        onSaved={fetchAssets}
      />

      {/* Preview Lightbox */}
      <PreviewLightbox
        assets={filtered}
        currentIndex={previewIndex ?? 0}
        isOpen={previewIndex !== null}
        onClose={() => setPreviewIndex(null)}
        onNavigate={setPreviewIndex}
        onToggleSelect={toggleSelect}
        selectedIds={selectedIds}
        onCopyUrl={copyUrl}
        onEditTags={(a) => setTagAsset(a)}
        onDelete={deleteAsset}
        onCrop={(a) => setCropAsset(a)}
        onRename={(a) => setRenameAsset(a)}
        onMoveToFolder={(a) => setMoveToFolderAsset(a)}
      />

      {/* Rename Modal */}
      <RenameModal
        asset={renameAsset}
        isOpen={!!renameAsset}
        onClose={() => setRenameAsset(null)}
        onSave={handleRename}
        saving={savingRename}
      />

      {/* Create Folder Modal */}
      <CreateFolderModal
        isOpen={createFolderOpen}
        onClose={() => setCreateFolderOpen(false)}
        onCreate={handleCreateFolder}
        saving={savingFolder}
      />

      {/* Move to Folder Modal */}
      <MoveToFolderModal
        assetName={moveToFolderAsset?.name ?? ""}
        folders={folders}
        currentFolderId={moveToFolderAsset?.folder_id ?? null}
        isOpen={!!moveToFolderAsset}
        onClose={() => setMoveToFolderAsset(null)}
        onMove={(folderId) => {
          if (moveToFolderAsset) {
            handleMoveToFolder(moveToFolderAsset.id, folderId);
          }
        }}
        onCreateNew={() => setCreateFolderOpen(true)}
        moving={movingToFolder}
      />

      {/* Bulk Move to Folder Modal */}
      <MoveToFolderModal
        assetName={`${selectedIds.length} selected assets`}
        folders={folders}
        currentFolderId={null}
        isOpen={bulkMoveOpen}
        onClose={() => setBulkMoveOpen(false)}
        onMove={handleBulkMoveToFolder}
        onCreateNew={() => setCreateFolderOpen(true)}
        moving={movingBulkToFolder}
        disableSameCheck={true}
      />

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
