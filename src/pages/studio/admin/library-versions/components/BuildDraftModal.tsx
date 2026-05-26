import { useState, useRef, useCallback } from "react";
import { X, Loader2, BookOpen, FilePlus } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface BuildDraftModalProps {
  open: boolean;
  orgId: number;
  activeVersionId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BuildDraftModal({ open, orgId, activeVersionId, onClose, onSuccess }: BuildDraftModalProps) {
  const [name, setName] = useState("");
  const [copyFromActive, setCopyFromActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setName("");
    setCopyFromActive(!!activeVersionId);
    setError(null);
    setSubmitting(false);
  }, [activeVersionId]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    const draftName = name.trim() || `Draft ${new Date().toLocaleDateString()}`;
    setSubmitting(true);
    setError(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id || "admin";

    const newVersionId = crypto.randomUUID();

    // 1. Insert new draft version
    const { error: insertErr } = await supabase.from("admin_library_versions").insert({
      id: newVersionId,
      name: draftName,
      status: "draft",
      atom_count: 0,
      specimen_count: 0,
      counter_example_count: 0,
      disciplines: [],
      created_by: userId,
      organization_id: orgId,
    });

    if (insertErr) {
      setError("Failed to create draft: " + insertErr.message);
      setSubmitting(false);
      return;
    }

    // 2. Copy atoms from active version if requested
    if (copyFromActive && activeVersionId) {
      const { data: atoms, error: atomsErr } = await supabase
        .from("admin_library_atoms")
        .select("*")
        .eq("version_id", activeVersionId)
        .eq("organization_id", orgId);

      if (atomsErr) {
        setError("Draft created but failed to copy atoms: " + atomsErr.message);
        setSubmitting(false);
        onSuccess();
        handleClose();
        return;
      }

      if (atoms && atoms.length > 0) {
        const newAtoms = atoms.map((atom) => ({
          ...atom,
          id: crypto.randomUUID(),
          version_id: newVersionId,
          created_at: new Date().toISOString(),
        }));

        // Insert in batches of 50 to avoid payload size limits
        const batchSize = 50;
        for (let i = 0; i < newAtoms.length; i += batchSize) {
          const batch = newAtoms.slice(i, i + batchSize);
          const { error: batchErr } = await supabase.from("admin_library_atoms").insert(batch);
          if (batchErr) {
            setError(`Copied ${i} of ${newAtoms.length} atoms. Error: ${batchErr.message}`);
            setSubmitting(false);
            onSuccess();
            handleClose();
            return;
          }
        }

        // Update atom_count on the draft
        await supabase
          .from("admin_library_versions")
          .update({ atom_count: newAtoms.length })
          .eq("id", newVersionId)
          .eq("organization_id", orgId);
      }
    }

    setSubmitting(false);
    onSuccess();
    handleClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose} />
      <div className="relative bg-white rounded-xl border border-soft-grey shadow-xl w-full max-w-md flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-soft-grey">
          <h3 className="text-sm font-inter font-semibold text-ink-black">Build Draft Library</h3>
          <button onClick={handleClose} className="p-1.5 rounded-md hover:bg-paper transition-colors text-metadata-grey">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
              Draft Name
            </label>
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder={`Draft ${new Date().toLocaleDateString()}`}
              onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
            />
          </div>

          {activeVersionId && (
            <div className="flex items-start gap-3 rounded-lg border border-soft-grey p-3">
              <input
                type="checkbox"
                id="copy-active"
                checked={copyFromActive}
                onChange={(e) => setCopyFromActive(e.target.checked)}
                className="mt-0.5 rounded border-soft-grey accent-ink-black"
              />
              <div className="flex-1">
                <label htmlFor="copy-active" className="flex items-center gap-1.5 text-xs font-inter font-medium text-ink-black cursor-pointer">
                  <BookOpen className="w-3.5 h-3.5 text-metadata-grey" />
                  Copy atoms from active version
                </label>
                <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
                  Seeds the draft with all canonical atoms from the currently active library.
                </p>
              </div>
            </div>
          )}

          {!activeVersionId && (
            <div className="flex items-start gap-3 rounded-lg bg-paper border border-soft-grey p-3">
              <FilePlus className="w-4 h-4 text-metadata-grey shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-inter font-medium text-ink-black">Empty draft</p>
                <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
                  No active library found. The draft will start empty. You can populate it later from approved specimens.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-xs font-inter text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-soft-grey bg-paper/30">
          <button
            onClick={handleClose}
            className="px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-white transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {submitting ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                Building...
              </span>
            ) : (
              "Build Draft"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}