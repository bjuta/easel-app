import { useState } from "react";
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";

interface FolderItem {
  id: number;
  name: string;
  count: number;
}

interface FolderSidebarProps {
  folders: FolderItem[];
  selectedFolderId: number | null;
  onSelectFolder: (id: number | null) => void;
  onCreateFolder: () => void;
  onRenameFolder: (id: number, name: string) => void;
  onDeleteFolder: (id: number) => void;
  totalCount: number;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  renamingId: number | null;
  deletingId: number | null;
  onDropAsset?: (assetId: number, folderId: number | null) => void;
}

export default function FolderSidebar({
  folders,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  totalCount,
  isMobileOpen,
  onToggleMobile,
  renamingId,
  deletingId,
  onDropAsset,
}: FolderSidebarProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | "all" | null>(null);

  function startEdit(folder: FolderItem) {
    setEditingId(folder.id);
    setEditName(folder.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
  }

  function submitEdit(id: number) {
    const trimmed = editName.trim();
    if (!trimmed) {
      cancelEdit();
      return;
    }
    onRenameFolder(id, trimmed);
    setEditingId(null);
    setEditName("");
  }

  function handleDragOver(e: React.DragEvent, id: number | "all") {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverId(id);
  }

  function handleDragLeave() {
    setDragOverId(null);
  }

  function handleDrop(e: React.DragEvent, folderId: number | null) {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);
    const data = e.dataTransfer.getData("application/json");
    if (!data) return;
    try {
      const parsed = JSON.parse(data);
      if (typeof parsed.id === "number") {
        onDropAsset?.(parsed.id, folderId);
      }
    } catch {
      // ignore invalid drop data
    }
  }

  return (
    <>
      {/* Mobile toggle button */}
      <div className="lg:hidden mb-3">
        <button
          onClick={onToggleMobile}
          className="w-full flex items-center justify-between px-3 py-2.5 bg-white border border-soft-grey rounded-lg text-sm font-inter text-ink-black"
        >
          <span className="flex items-center gap-2">
            <Folder className="w-4 h-4 text-easel-green" />
            {selectedFolderId === null
              ? "All Assets"
              : folders.find((f) => f.id === selectedFolderId)?.name ?? "Folder"}
          </span>
          {isMobileOpen ? (
            <ChevronDown className="w-4 h-4 text-metadata-grey" />
          ) : (
            <ChevronRight className="w-4 h-4 text-metadata-grey" />
          )}
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={`${
          isMobileOpen ? "block" : "hidden"
        } lg:block w-full lg:w-56 shrink-0 space-y-1`}
      >
        <div className="bg-white border border-soft-grey rounded-xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-soft-grey">
            <span className="text-[11px] font-inter text-metadata-grey uppercase tracking-wider font-medium">
              Folders
            </span>
            <button
              onClick={onCreateFolder}
              className="w-6 h-6 rounded flex items-center justify-center text-metadata-grey hover:text-easel-green hover:bg-easel-green/10 transition-colors"
              title="New folder"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* All Assets */}
          <button
            onClick={() => onSelectFolder(null)}
            onDragOver={(e) => handleDragOver(e, "all")}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, null)}
            className={`w-full text-left px-3.5 py-2.5 text-xs font-inter flex items-center gap-2.5 transition-colors ${
              dragOverId === "all"
                ? "bg-easel-green/15 ring-1 ring-inset ring-easel-green/30"
                : selectedFolderId === null
                ? "bg-easel-green/5 text-easel-green font-medium"
                : "text-ink-black hover:bg-paper"
            }`}
          >
            {selectedFolderId === null ? (
              <FolderOpen className="w-4 h-4" />
            ) : (
              <Folder className="w-4 h-4 text-metadata-grey" />
            )}
            <span className="flex-1">All Assets</span>
            <span className="text-[10px] text-metadata-grey bg-paper px-1.5 py-0.5 rounded-full">
              {totalCount}
            </span>
          </button>

          {/* Folder list */}
          {folders.map((folder) => (
            <div
              key={folder.id}
              onDragOver={(e) => handleDragOver(e, folder.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, folder.id)}
              className={`group relative border-t border-soft-grey/50 ${
                dragOverId === folder.id
                  ? "bg-easel-green/15 ring-1 ring-inset ring-easel-green/30"
                  : selectedFolderId === folder.id
                  ? "bg-easel-green/5 text-easel-green"
                  : "text-ink-black hover:bg-paper"
              }`}
            >
              {/* Delete confirmation overlay */}
              {confirmDeleteId === folder.id && (
                <div className="absolute inset-0 z-10 bg-white/95 backdrop-blur-sm flex items-center justify-between px-3.5">
                  <span className="text-[11px] font-inter text-red-600 truncate max-w-[80px]">
                    Delete?
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(null);
                      }}
                      className="w-5 h-5 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFolder(folder.id);
                        setConfirmDeleteId(null);
                      }}
                      disabled={deletingId === folder.id}
                      className="w-5 h-5 rounded flex items-center justify-center text-red-600 hover:bg-red-50"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              {editingId === folder.id ? (
                /* Inline rename */
                <div className="flex items-center gap-1.5 px-3 py-1.5">
                  <Folder className="w-4 h-4 text-easel-green shrink-0" />
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitEdit(folder.id);
                      if (e.key === "Escape") cancelEdit();
                    }}
                    autoFocus
                    className="flex-1 min-w-0 px-2 py-1 text-xs font-inter text-ink-black bg-white border border-easel-green/30 rounded focus:outline-none focus:border-easel-green"
                  />
                  <button
                    onClick={() => submitEdit(folder.id)}
                    disabled={renamingId === folder.id || !editName.trim()}
                    className="w-5 h-5 rounded flex items-center justify-center text-easel-green hover:bg-easel-green/10 disabled:opacity-40"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="w-5 h-5 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                /* Normal folder row */
                <div className="flex items-center px-3.5 py-2.5">
                  <button
                    onClick={() => onSelectFolder(folder.id)}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left text-xs font-inter"
                  >
                    {selectedFolderId === folder.id ? (
                      <FolderOpen className="w-4 h-4 shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 text-metadata-grey shrink-0" />
                    )}
                    <span className="flex-1 truncate">{folder.name}</span>
                    <span className="text-[10px] text-metadata-grey bg-paper px-1.5 py-0.5 rounded-full shrink-0">
                      {folder.count}
                    </span>
                  </button>

                  {/* Hover actions */}
                  <div className="hidden group-hover:flex items-center gap-0.5 ml-1 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEdit(folder);
                      }}
                      className="w-5 h-5 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                      title="Rename"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (folder.count > 0) {
                          setConfirmDeleteId(folder.id);
                        } else {
                          onDeleteFolder(folder.id);
                        }
                      }}
                      disabled={deletingId === folder.id}
                      className="w-5 h-5 rounded flex items-center justify-center text-metadata-grey hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {folders.length === 0 && (
            <div className="px-3.5 py-4 text-center">
              <Folder className="w-5 h-5 text-soft-grey mx-auto mb-1.5" />
              <p className="text-[11px] text-metadata-grey font-inter">No folders yet</p>
              <button
                onClick={onCreateFolder}
                className="text-[11px] text-easel-green font-inter mt-1 hover:underline"
              >
                Create one
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}