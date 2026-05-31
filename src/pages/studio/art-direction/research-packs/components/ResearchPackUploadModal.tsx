import { useState } from "react";

interface Props {
  onClose: () => void;
  onUpload: (file: File) => void;
  uploading: boolean;
}

export default function ResearchPackUploadModal({ onClose, onUpload, uploading }: Props) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.toLowerCase().endsWith(".zip")) onUpload(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 bg-white rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#eceae6] flex items-center justify-between">
          <h3 className="font-garamond text-lg font-semibold text-[#2a1810]">Upload Research Pack</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-[#faf9f7] text-[#7a7068] cursor-pointer">
            <i className="ri-close-line" />
          </button>
        </div>
        <div className="p-6">
          <p className="text-sm text-[#7a7068] font-inter mb-4">
            Upload a structured Easel Art Direction Research Pack ZIP. The pack must include a manifest, schemas, reference schools, surface systems, specimens, and examples.
          </p>
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive ? "border-[#c45d3a] bg-[#fff8f5]" : "border-[#eceae6]"}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <i className="ri-file-zip-line text-3xl text-[#7a7068] mb-3 block" />
            <p className="text-sm font-inter text-[#2a1810] mb-1">Drag and drop a .zip file</p>
            <p className="text-xs text-[#7a7068] font-inter mb-4">or click to browse</p>
            <input
              type="file"
              accept=".zip"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); }}
              className="hidden"
              id="rp-upload-input"
            />
            <label
              htmlFor="rp-upload-input"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors cursor-pointer whitespace-nowrap"
            >
              {uploading ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-upload-2-line text-sm" />}
              {uploading ? "Uploading & Validating…" : "Select File"}
            </label>
          </div>
          <div className="mt-4 space-y-1.5">
            <p className="text-[10px] text-[#7a7068] font-inter flex items-center gap-1">
              <i className="ri-shield-line text-xs" /> Max file size: 50MB
            </p>
            <p className="text-[10px] text-[#7a7068] font-inter flex items-center gap-1">
              <i className="ri-close-circle-line text-xs" /> Executable files, scripts, and path traversal are rejected
            </p>
            <p className="text-[10px] text-[#7a7068] font-inter flex items-center gap-1">
              <i className="ri-lock-2-line text-xs" /> Only product admins can upload research packs
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}