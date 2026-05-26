import { useState } from "react";
import { X, Folder, FolderPlus, Loader2, ArrowRight } from "lucide-react";

interface FolderItem {
  id: number;
  name: string;
}

interface MoveToFolderModalProps {
  assetName: string;
  folders: FolderItem[];
  currentFolderId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onMove: (folderId: number | null) => void;
  onCreateNew: () => void;
  moving: boolean;
  disableSameCheck?: boolean;
}

export default function MoveToFolderModal({
  assetName,
  folders,
  currentFolderId,
  isOpen,
  onClose,
  onMove,
  onCreateNew,
  moving,
  disableSameCheck = false,
}: MoveToFolderModalProps) {
  const [selected, setSelected] = useState<number | null>(currentFolderId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-soft-grey">
          <div>
            <h2 className="font-garamond text-base font-semibold text-ink-black">Move to Folder</h2>
            <p className="text-[11px] text-metadata-grey font-inter truncate max-w-[220px]">
              {assetName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 max-h-72 overflow-y-auto">
          {/* Root / no folder */}
          <button
            onClick={() => setSelected(null)}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-inter flex items-center gap-2.5 transition-colors ${
              selected === null
                ? "bg-easel-green/10 text-easel-green border border-easel-green/20"
                : "text-ink-black hover:bg-paper"
            }`}
          >
            <Folder className="w-4 h-4" />
            All Assets (no folder)
          </button>

          {/* Folders list */}
          {folders.length > 0 && (
            <div className="mt-2 space-y-1">
              <p className="px-3 text-[10px] font-inter text-metadata-grey uppercase tracking-wider">
                Folders
              </p>
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  onClick={() => setSelected(folder.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-inter flex items-center gap-2.5 transition-colors ${
                    selected === folder.id
                      ? "bg-easel-green/10 text-easel-green border border-easel-green/20"
                      : "text-ink-black hover:bg-paper"
                  }`}
                >
                  <Folder className="w-4 h-4" />
                  {folder.name}
                </button>
              ))}
            </div>
          )}

          {folders.length === 0 && (
            <div className="text-center py-4">
              <Folder className="w-6 h-6 text-soft-grey mx-auto mb-1.5" />
              <p className="text-xs text-metadata-grey font-inter">No folders yet</p>
            </div>
          )}

          {/* Create new */}
          <button
            onClick={() => {
              onClose();
              onCreateNew();
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-inter flex items-center gap-2.5 text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors mt-2 border-t border-soft-grey pt-3"
          >
            <FolderPlus className="w-4 h-4" />
            Create new folder...
          </button>
        </div>

        <div className="px-5 py-3.5 border-t border-soft-grey flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onMove(selected)}
            disabled={moving || (!disableSameCheck && selected === currentFolderId)}
            className="px-4 py-2 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
          >
            {moving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" />
            )}
            Move
          </button>
        </div>
      </div>
    </div>
  );
}