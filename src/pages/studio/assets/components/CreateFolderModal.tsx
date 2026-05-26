import { useState } from "react";
import { X, FolderPlus, Loader2, Save } from "lucide-react";

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
  saving: boolean;
}

export default function CreateFolderModal({
  isOpen,
  onClose,
  onCreate,
  saving,
}: CreateFolderModalProps) {
  const [name, setName] = useState("");

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setName("");
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-soft-grey">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-easel-green/10 flex items-center justify-center">
              <FolderPlus className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-base font-semibold text-ink-black">New Folder</h2>
              <p className="text-[11px] text-metadata-grey font-inter">Organize your assets</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <label className="block text-[11px] font-inter text-metadata-grey uppercase tracking-wider mb-1.5">
            Folder name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmit();
              }
              if (e.key === "Escape") {
                onClose();
              }
            }}
            autoFocus
            placeholder="e.g. Campaign Q2, Product Shots..."
            className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>

        <div className="px-5 py-3.5 border-t border-soft-grey flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving || !name.trim()}
            className="px-4 py-2 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Create
          </button>
        </div>
      </div>
    </div>
  );
}