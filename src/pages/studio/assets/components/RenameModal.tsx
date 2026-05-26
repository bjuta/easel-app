import { useState, useEffect, useRef } from "react";
import {
  X,
  Type,
  Save,
  Loader2,
} from "lucide-react";

interface MediaAsset {
  id: number;
  name: string;
}

interface RenameModalProps {
  asset: MediaAsset | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: number, newName: string) => void;
  saving: boolean;
}

export default function RenameModal({
  asset,
  isOpen,
  onClose,
  onSave,
  saving,
}: RenameModalProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (asset) {
      setValue(asset.name);
      // Focus and select after modal opens
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [asset]);

  function handleSave() {
    const trimmed = value.trim();
    if (!trimmed || !asset) return;
    onSave(asset.id, trimmed);
  }

  if (!isOpen || !asset) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-soft-grey">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-easel-green/10 flex items-center justify-center">
              <Type className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-base font-semibold text-ink-black">Rename Asset</h2>
              <p className="text-[11px] text-metadata-grey font-inter truncate max-w-[200px]">
                {asset.name}
              </p>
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
            New name
          </label>
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSave();
              }
              if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Enter new name..."
            className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
          <p className="text-[11px] text-metadata-grey font-inter mt-2">
            Press Enter to save, Escape to cancel.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-soft-grey flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !value.trim() || value.trim() === asset.name}
            className="px-4 py-2 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Save Name
          </button>
        </div>
      </div>
    </div>
  );
}