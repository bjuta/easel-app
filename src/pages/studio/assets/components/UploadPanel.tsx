import { useState, useRef, useCallback, useEffect } from "react";
import {
  X,
  Upload,
  Image,
  Film,
  Loader2,
  Tag,
  Check,
  FileVideo,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/easel-api/http";

interface UploadingFile {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  error?: string;
  url?: string;
}

interface UploadPanelProps {
  organizationId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUploaded: () => void;
  defaultTags: string[];
  folderId?: number | null;
}

function generateId() {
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

export default function UploadPanel({
  organizationId,
  isOpen,
  onClose,
  onUploaded,
  defaultTags,
  folderId,
}: UploadPanelProps) {
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const [tags, setTags] = useState<string[]>(defaultTags);
  const [tagInput, setTagInput] = useState("");
  const [globalStatus, setGlobalStatus] = useState<"idle" | "uploading" | "done">("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const reset = useCallback(() => {
    setFiles([]);
    setTags(defaultTags);
    setTagInput("");
    setGlobalStatus("idle");
  }, [defaultTags]);

  useEffect(() => {
    if (isOpen) reset();
  }, [isOpen, reset]);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const accepted = Array.from(fileList).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    const newFiles: UploadingFile[] = accepted.map((file) => ({
      id: generateId(),
      file,
      progress: 0,
      status: "uploading",
    }));
    setFiles((prev) => [...prev, ...newFiles]);
    setGlobalStatus("uploading");

    accepted.forEach((file, idx) => {
      const id = newFiles[idx].id;
      uploadFile(file, id);
    });
  }

  async function uploadFile(file: File, id: string) {
    if (!organizationId) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: "No organization selected" } : f
        )
      );
      return;
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");

    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, progress: 10 } : f)));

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
          setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, progress: putProgress } : f)));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`S3 upload failed (${xhr.status})`));
        };
        xhr.onerror = () => reject(new Error("S3 upload failed due to a network error"));
        xhr.send(file);
      });
    } catch (error) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: error instanceof Error ? error.message : "Upload failed", progress: 0 } : f
        )
      );
      return;
    }

    const publicUrl = `https://api.easelmode.com/v1/assets/${assetId}`;

    // Get dimensions for images
    const dimensions = await getImageDimensions(file);

    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, progress: 80, url: publicUrl } : f))
    );

    const completeRes = await apiFetch<{ data: { status?: string }; error: string | null }>(`/v1/assets/${assetId}/complete`, {
      method: "POST",
      body: { width: dimensions?.width ?? undefined, height: dimensions?.height ?? undefined, metadata: { source: "browser_upload" } },
    }).catch((err) => ({ data: null, error: err instanceof Error ? err.message : "Complete failed" }));

    if (!completeRes?.data) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: completeRes?.error || "Failed to complete upload", progress: 0 } : f
        )
      );
      return;
    }

    // Insert DB record
    const { error: dbError } = await supabase.from("studio_media_assets").insert({
      organization_id: organizationId,
      name: file.name.replace(/\.[^/.]+$/, ""),
      filename: safeName,
      original_url: publicUrl,
      storage_key: storageKey,
      type: file.type.startsWith("video/") ? "video" : "image",
      mime_type: file.type,
      size_bytes: file.size,
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
      tags,
      usage_count: 0,
      folder_id: folderId ?? null,
    });

    if (dbError) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, status: "error", error: dbError.message, progress: 0 } : f
        )
      );
      return;
    }

    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: "done", progress: 100 } : f))
    );

    // Check if all done
    setFiles((prev) => {
      const allDone = prev.every((f) => f.status === "done" || f.status === "error");
      if (allDone) {
        const hasErrors = prev.some((f) => f.status === "error");
        setGlobalStatus(hasErrors ? "idle" : "done");
        if (!hasErrors) onUploaded();
      }
      return prev;
    });
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((t) => t !== tag));
  }

  function addTag() {
    const raw = tagInput.trim().toLowerCase();
    if (!raw) return;
    const parts = raw.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    setTags((prev) => Array.from(new Set([...prev, ...parts])));
    setTagInput("");
  }

  if (!isOpen) return null;

  const allDone = files.every((f) => f.status === "done" || f.status === "error");
  const hasErrors = files.some((f) => f.status === "error");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-soft-grey shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-easel-green/10 flex items-center justify-center">
              <Upload className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-base font-semibold text-ink-black">Upload Assets</h2>
              <p className="text-[11px] text-metadata-grey font-inter">Images and videos to your media library</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Tags */}
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-2">
              <Tag className="w-3 h-3" />
              Tags for this batch
            </label>
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add tags, press Enter..."
                className="flex-1 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
              <button
                onClick={addTag}
                disabled={!tagInput.trim()}
                className="px-3 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-40"
              >
                Add
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-paper border border-soft-grey text-[11px] font-inter text-ink-black"
                  >
                    {tag}
                    <button
                      onClick={() => removeTag(tag)}
                      className="w-3.5 h-3.5 rounded-full flex items-center justify-center hover:bg-soft-grey/50 transition-colors"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Drop zone */}
          {files.length === 0 && (
            <div
              ref={dropRef}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                isDragging
                  ? "border-easel-green bg-easel-green/5"
                  : "border-soft-grey bg-paper hover:border-easel-green/40 hover:bg-easel-green/[0.02]"
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-soft-grey/40 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-5 h-5 text-metadata-grey" />
              </div>
              <p className="text-sm font-inter text-ink-black font-medium mb-1">
                Drop files here, or click to browse
              </p>
              <p className="text-[11px] text-metadata-grey font-inter">
                Supports images (JPG, PNG, WebP) and videos (MP4, WebM)
              </p>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={(e) => addFiles(e.target.files)}
                className="hidden"
              />
            </div>
          )}

          {/* File list */}
          {files.length > 0 && (
            <div className="space-y-2">
              {files.map((f) => (
                <div
                  key={f.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border ${
                    f.status === "error"
                      ? "border-red-200 bg-red-50"
                      : f.status === "done"
                      ? "border-easel-green/20 bg-easel-green/[0.02]"
                      : "border-soft-grey bg-white"
                  }`}
                >
                  <div className="w-10 h-10 rounded-md bg-paper flex items-center justify-center shrink-0">
                    {f.file.type.startsWith("video/") ? (
                      <FileVideo className="w-5 h-5 text-metadata-grey" />
                    ) : (
                      <Image className="w-5 h-5 text-metadata-grey" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-inter text-ink-black truncate">{f.file.name}</p>
                    <p className="text-[10px] text-metadata-grey font-inter">
                      {formatBytes(f.file.size)}
                    </p>
                    {f.status === "uploading" && (
                      <div className="w-full h-1.5 bg-soft-grey rounded-full mt-1.5 overflow-hidden">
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
                      <div className="w-6 h-6 rounded-full bg-easel-green/10 flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-easel-green" />
                      </div>
                    )}
                    {f.status === "uploading" && (
                      <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
                    )}
                    {f.status === "error" && (
                      <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center">
                        <X className="w-3.5 h-3.5 text-red-500" />
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Add more button */}
              {!allDone && (
                <button
                  onClick={() => inputRef.current?.click()}
                  className="w-full py-2.5 rounded-lg border border-dashed border-soft-grey text-xs font-inter text-metadata-grey hover:border-easel-green/40 hover:text-ink-black transition-colors flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Add more files
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-soft-grey shrink-0 flex items-center justify-between">
          <span className="text-[11px] text-metadata-grey font-inter">
            {files.filter((f) => f.status === "done").length} of {files.length} uploaded
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => {
                reset();
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
            >
              Close
            </button>
            {allDone && !hasErrors && (
              <button
                onClick={() => {
                  reset();
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:opacity-90 transition-opacity"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
