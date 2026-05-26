import { useState, useEffect } from "react";
import {
  X,
  Tag,
  Save,
  Loader2,
} from "lucide-react";

interface MediaAsset {
  id: number;
  name: string;
  tags: string[];
}

interface TagEditorModalProps {
  asset: MediaAsset | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: number, tags: string[]) => void;
  saving: boolean;
}

export default function TagEditorModal({
  asset,
  isOpen,
  onClose,
  onSave,
  saving,
}: TagEditorModalProps) {
  const [tags, setTags] = useState<string[]>([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    if (asset) setTags([...asset.tags]);
  }, [asset]);

  function addTag() {
    const raw = input.trim().toLowerCase();
    if (!raw) return;
    const parts = raw.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    setTags((prev) => Array.from(new Set([...prev, ...parts])));
    setInput("");
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((t) => t !== tag));
  }

  if (!isOpen || !asset) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-soft-grey">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-easel-green/10 flex items-center justify-center">
              <Tag className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-base font-semibold text-ink-black">Edit Tags</h2>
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

        <div className="p-5 space-y-4">
          {/* Add input */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add tag and press Enter..."
              className="flex-1 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
            <button
              onClick={addTag}
              disabled={!input.trim()}
              className="px-3 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-40"
            >
              Add
            </button>
          </div>

          {/* Tags list */}
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper border border-soft-grey text-xs font-inter text-ink-black"
                >
                  {tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-soft-grey/50 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <Tag className="w-6 h-6 text-soft-grey mx-auto mb-2" />
              <p className="text-xs text-metadata-grey font-inter">No tags yet</p>
              <p className="text-[11px] text-metadata-grey font-inter mt-0.5">
                Add tags to organize and find this asset faster
              </p>
            </div>
          )}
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
            onClick={() => onSave(asset.id, tags)}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Save Tags
          </button>
        </div>
      </div>
    </div>
  );
}