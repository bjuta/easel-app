import { useState, useRef, useCallback } from "react";
import { X, Upload, Plus, Minus, ImageIcon, Link2, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { AdminApiService } from "@/lib/easel-api/admin";
import type { AtomAssignment } from "@/lib/easelAdminApi";
import { DEFAULT_ATOM_CONFIDENCE } from "../../config/adminConstants";

interface ImportSpecimenModalProps {
  open: boolean;
  orgId: number;
  onClose: () => void;
  onSuccess: () => void;
}

const SOURCE_TYPES = [
  "seed_102",
  "generated_specimen",
  "historical_reference",
  "internal_design",
  "partner_submission",
] as const;

const ROLES = ["exemplar", "counter_example", "edge_case", "hybrid", "reference"] as const;

const FORMATS = ["portrait", "landscape", "square", "banner", "story", "carousel"] as const;

function AtomEditorMini({
  atoms,
  onChange,
}: {
  atoms: AtomAssignment[];
  onChange: (atoms: AtomAssignment[]) => void;
}) {
  const updateAtom = (i: number, field: keyof AtomAssignment, val: string | number) => {
    const updated = atoms.map((a, idx) => (idx === i ? { ...a, [field]: val } : a));
    onChange(updated);
  };
  const removeAtom = (i: number) => onChange(atoms.filter((_, idx) => idx !== i));
  const addAtom = () =>
    onChange([
      ...atoms,
      { axis: "", value: "", strength: "secondary", confidence: DEFAULT_ATOM_CONFIDENCE, evidence: "" },
    ]);

  return (
    <div className="space-y-2">
      {atoms.map((atom, i) => (
        <div key={i} className="rounded-lg border border-soft-grey bg-paper p-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              value={atom.axis}
              onChange={(e) => updateAtom(i, "axis", e.target.value)}
              className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder="Axis"
            />
            <input
              value={atom.value}
              onChange={(e) => updateAtom(i, "value", e.target.value)}
              className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder="Value"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={atom.strength}
              onChange={(e) => updateAtom(i, "strength", e.target.value)}
              className="text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none"
            >
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="supporting">Supporting</option>
            </select>
            <input
              type="number"
              min={0}
              max={1}
              step={0.01}
              value={atom.confidence}
              onChange={(e) => updateAtom(i, "confidence", parseFloat(e.target.value))}
              className="w-20 text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none"
            />
            <button
              onClick={() => removeAtom(i)}
              className="ml-auto p-1 rounded border border-red-100 text-red-600 hover:bg-red-50 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}
      <button
        onClick={addAtom}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:border-metadata-grey/40 transition-colors w-full justify-center"
      >
        <Plus className="w-3 h-3" />
        Add atom
      </button>
    </div>
  );
}

export default function ImportSpecimenModal({ open, orgId, onClose, onSuccess }: ImportSpecimenModalProps) {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [title, setTitle] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [sourceType, setSourceType] = useState<string>("seed_102");
  const [role, setRole] = useState<string>("exemplar");
  const [format, setFormat] = useState<string>("portrait");
  const [primaryDiscipline, setPrimaryDiscipline] = useState("");
  const [disciplineTags, setDisciplineTags] = useState("");
  const [useCases, setUseCases] = useState("");
  const [atoms, setAtoms] = useState<AtomAssignment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setTitle("");
    setPreviewUrl("");
    setSourceType("seed_102");
    setRole("exemplar");
    setFormat("portrait");
    setPrimaryDiscipline("");
    setDisciplineTags("");
    setUseCases("");
    setAtoms([]);
    setError(null);
    setUploading(false);
    setSubmitting(false);
    if (fileRef.current) fileRef.current.value = "";
  }, []);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const ext = file.name.split(".").pop() || "png";
    const path = `specimens/${orgId}/${Date.now()}.${ext}`;
    const { data, error: upErr } = await supabase.storage.from("studio-images").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });
    if (upErr || !data) {
      setError("Upload failed: " + (upErr?.message || "unknown"));
      setUploading(false);
      return;
    }
    const { data: urlData } = supabase.storage.from("studio-images").getPublicUrl(data.path);
    setPreviewUrl(urlData.publicUrl);
    setUploading(false);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!previewUrl.trim()) {
      setError("A preview image or URL is required.");
      return;
    }
    setSubmitting(true);
    setError(null);

    const tags = disciplineTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const cases = useCases
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const { error: insertErr } = await AdminApiService.create("admin_specimens", {
      id: crypto.randomUUID(),
      title: title.trim(),
      status: "needs_review",
      founder_review_status: "pending",
      role,
      source_type: sourceType,
      format,
      primary_discipline: primaryDiscipline.trim() || null,
      discipline_tags: tags,
      use_case_affinity: cases,
      preview_url: previewUrl.trim(),
      extracted_atoms: atoms.length ? atoms : [],
      corrected_atoms: [],
      coverage_warnings: [],
      curator_notes: "",
      organization_id: orgId,
    });

    if (insertErr) {
      setError("Failed to create specimen: " + insertErr);
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onSuccess();
    handleClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose} />
      <div className="relative bg-white rounded-xl border border-soft-grey shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-soft-grey">
          <h3 className="text-sm font-inter font-semibold text-ink-black">Import Specimen</h3>
          <button onClick={handleClose} className="p-1.5 rounded-md hover:bg-paper transition-colors text-metadata-grey">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Mode toggle */}
          <div className="flex rounded-lg border border-soft-grey overflow-hidden">
            <button
              onClick={() => setMode("upload")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-inter font-medium transition-colors ${
                mode === "upload" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:bg-paper"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Image
            </button>
            <button
              onClick={() => { setMode("url"); setPreviewUrl(""); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-inter font-medium transition-colors ${
                mode === "url" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:bg-paper"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Paste URL
            </button>
          </div>

          {/* Image input */}
          {mode === "upload" ? (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              {previewUrl ? (
                <div className="relative rounded-lg border border-soft-grey overflow-hidden">
                  <img src={previewUrl} alt="Preview" className="w-full h-40 object-cover object-top" />
                  <button
                    onClick={() => { setPreviewUrl(""); if (fileRef.current) fileRef.current.value = ""; }}
                    className="absolute top-2 right-2 p-1 rounded-md bg-white/90 border border-soft-grey text-ink-black hover:bg-white transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="w-full flex flex-col items-center justify-center gap-2 py-8 rounded-lg border-2 border-dashed border-soft-grey hover:border-metadata-grey/40 hover:bg-paper/50 transition-colors"
                >
                  {uploading ? (
                    <Loader2 className="w-5 h-5 text-metadata-grey animate-spin" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-metadata-grey" />
                  )}
                  <span className="text-xs font-inter text-metadata-grey">
                    {uploading ? "Uploading..." : "Click to upload an image"}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Image URL
              </label>
              <input
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
                placeholder="https://..."
              />
              {previewUrl && (
                <div className="mt-2 rounded-lg border border-soft-grey overflow-hidden">
                  <img src={previewUrl} alt="Preview" className="w-full h-32 object-cover object-top" />
                </div>
              )}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder="e.g. Minimalist Brand Hero Banner"
            />
          </div>

          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Source Type
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none"
              >
                {SOURCE_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Primary Discipline
              </label>
              <input
                value={primaryDiscipline}
                onChange={(e) => setPrimaryDiscipline(e.target.value)}
                className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
                placeholder="e.g. editorial"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
              Discipline Tags <span className="text-[10px] text-metadata-grey/60">(comma separated)</span>
            </label>
            <input
              value={disciplineTags}
              onChange={(e) => setDisciplineTags(e.target.value)}
              className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder="editorial, fashion, minimal"
            />
          </div>

          <div>
            <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
              Use Case Affinity <span className="text-[10px] text-metadata-grey/60">(comma separated)</span>
            </label>
            <input
              value={useCases}
              onChange={(e) => setUseCases(e.target.value)}
              className="w-full text-xs font-inter bg-white rounded-lg border border-soft-grey px-3 py-2 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder="hero, product, announcement"
            />
          </div>

          {/* Initial atoms */}
          <div>
            <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-2">
              Initial Atoms
            </label>
            <AtomEditorMini atoms={atoms} onChange={setAtoms} />
          </div>

          {/* Error */}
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
            disabled={submitting || uploading}
            className="px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {submitting ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                Importing...
              </span>
            ) : (
              "Import Specimen"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}