import { useState, useRef, useCallback, useEffect } from "react";
import { X, ZoomIn, ZoomOut, Crosshair, Save, FolderOpen, Upload, Trash2, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface CropPreset {
  id?: number;
  name: string;
  crop_data: {
    zoom: number;
    focalX: number;
    focalY: number;
  };
}

interface ImageCropStudioProps {
  imageUrl: string;
  onClose: () => void;
  onApply: (url: string, zoom: number, focalX: number, focalY: number) => void;
  currentZoom: number;
  currentFocalX: number;
  currentFocalY: number;
}

export default function ImageCropStudio({
  imageUrl,
  onClose,
  onApply,
  currentZoom,
  currentFocalX,
  currentFocalY,
}: ImageCropStudioProps) {
  const [zoom, setZoom] = useState(currentZoom);
  const [focalX, setFocalX] = useState(currentFocalX);
  const [focalY, setFocalY] = useState(currentFocalY);
  const [presets, setPresets] = useState<CropPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [activeImage, setActiveImage] = useState(imageUrl);
  const [loadingPresets, setLoadingPresets] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Load presets on mount
  useEffect(() => {
    async function loadPresets() {
      const { data } = await supabase.from("studio_crop_presets").select("*").order("created_at", { ascending: false }).limit(10);
      if (data) setPresets(data);
      setLoadingPresets(false);
    }
    loadPresets();
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;

    const { data, error } = await supabase.storage.from("studio-images").upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    });

    if (error) {
      console.error("Upload error:", error);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("studio-images").getPublicUrl(data.path);
    const publicUrl = urlData.publicUrl;
    setUploadedUrl(publicUrl);
    setActiveImage(publicUrl);
    setUploading(false);
  }

  async function savePreset() {
    if (!presetName.trim()) return;
    const cropData = { zoom, focalX, focalY };
    const { data, error } = await supabase
      .from("studio_crop_presets")
      .insert([{ name: presetName.trim(), crop_data: cropData }])
      .select()
      .single();

    if (!error && data) {
      setPresets((prev) => [data, ...prev]);
      setPresetName("");
      setShowSavePreset(false);
    }
  }

  function applyPreset(preset: CropPreset) {
    setZoom(preset.crop_data.zoom);
    setFocalX(preset.crop_data.focalX);
    setFocalY(preset.crop_data.focalY);
  }

  async function deletePreset(id: number) {
    await supabase.from("studio_crop_presets").delete().eq("id", id);
    setPresets((prev) => prev.filter((p) => p.id !== id));
  }

  function handleCropDrag(e: React.MouseEvent | React.TouchEvent) {
    if (!cropContainerRef.current) return;
    const rect = cropContainerRef.current.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    setFocalX(Math.max(0, Math.min(100, x)));
    setFocalY(Math.max(0, Math.min(100, y)));
  }

  const imageStyle: React.CSSProperties = {
    width: `${zoom}%`,
    height: `${zoom}%`,
    objectFit: "cover",
    objectPosition: `${focalX}% ${focalY}%`,
    transition: isDragging ? "none" : "all 0.2s ease",
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: `translate(-50%, -50%)`,
    minWidth: "100%",
    minHeight: "100%",
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-soft-grey">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-easel-green" />
            <h2 className="font-inter text-sm font-semibold text-ink-black">Image Studio</h2>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left — Crop Preview */}
          <div className="flex-1 bg-paper flex flex-col items-center justify-center p-3 lg:p-5 relative">
            <div
              ref={cropContainerRef}
              className="relative overflow-hidden rounded-lg border-2 border-soft-grey bg-deep-charcoal cursor-crosshair"
              style={{ width: 360, height: 480, maxWidth: "100%", maxHeight: "60vh" }}
              onMouseDown={(e) => {
                setIsDragging(true);
                handleCropDrag(e);
              }}
              onMouseMove={(e) => {
                if (isDragging) handleCropDrag(e);
              }}
              onMouseUp={() => setIsDragging(false)}
              onMouseLeave={() => setIsDragging(false)}
              onTouchStart={(e) => {
                setIsDragging(true);
                handleCropDrag(e);
              }}
              onTouchMove={(e) => {
                if (isDragging) handleCropDrag(e);
              }}
              onTouchEnd={() => setIsDragging(false)}
            >
              {activeImage ? (
                <img src={activeImage} alt="Crop preview" style={imageStyle} draggable={false} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-metadata-grey text-xs font-inter">
                  No image loaded
                </div>
              )}
              {/* Focal point indicator */}
              <div
                className="absolute w-4 h-4 rounded-full border-2 border-easel-green bg-easel-green/20 pointer-events-none transition-all"
                style={{
                  left: `${focalX}%`,
                  top: `${focalY}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <Crosshair className="w-2.5 h-2.5 text-easel-green" />
                </div>
              </div>
            </div>

            <p className="text-[10px] text-metadata-grey font-inter mt-2">
              Drag on the image to set focal point
            </p>
          </div>

          {/* Right — Controls */}
          <div className="w-full lg:w-[280px] border-t lg:border-t-0 lg:border-l border-soft-grey flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-4">
              {/* Upload */}
              <div>
                <h3 className="text-xs font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-2">
                  Upload
                </h3>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-soft-grey text-xs font-inter text-metadata-grey hover:border-easel-green/40 hover:text-ink-black transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading..." : "Upload new image"}
                </button>
                {uploadedUrl && (
                  <p className="text-[10px] text-easel-green font-inter mt-1 truncate">Uploaded successfully</p>
                )}
              </div>

              {/* Zoom */}
              <div>
                <h3 className="text-xs font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <ZoomIn className="w-3 h-3" />
                  Zoom & Crop
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-metadata-grey font-inter">Zoom</span>
                      <span className="text-[10px] text-metadata-grey font-inter">{zoom}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setZoom(Math.max(50, zoom - 10))}
                        className="w-6 h-6 rounded bg-soft-grey/50 flex items-center justify-center hover:bg-soft-grey transition-colors"
                      >
                        <ZoomOut className="w-3 h-3 text-metadata-grey" />
                      </button>
                      <input
                        type="range"
                        min={50}
                        max={200}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="flex-1 accent-easel-green"
                      />
                      <button
                        onClick={() => setZoom(Math.min(200, zoom + 10))}
                        className="w-6 h-6 rounded bg-soft-grey/50 flex items-center justify-center hover:bg-soft-grey transition-colors"
                      >
                        <ZoomIn className="w-3 h-3 text-metadata-grey" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-metadata-grey font-inter">Focal X</span>
                      <span className="text-[10px] text-metadata-grey font-inter">{Math.round(focalX)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={focalX}
                      onChange={(e) => setFocalX(Number(e.target.value))}
                      className="w-full accent-easel-green"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-metadata-grey font-inter">Focal Y</span>
                      <span className="text-[10px] text-metadata-grey font-inter">{Math.round(focalY)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={focalY}
                      onChange={(e) => setFocalY(Number(e.target.value))}
                      className="w-full accent-easel-green"
                    />
                  </div>
                </div>
              </div>

              {/* Presets */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-inter font-semibold text-metadata-grey uppercase tracking-wider flex items-center gap-1.5">
                    <FolderOpen className="w-3 h-3" />
                    Saved Presets
                  </h3>
                  <button
                    onClick={() => setShowSavePreset(!showSavePreset)}
                    className="text-[10px] text-easel-green font-inter hover:underline"
                  >
                    {showSavePreset ? "Cancel" : "Save current"}
                  </button>
                </div>

                {showSavePreset && (
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="Preset name..."
                      className="flex-1 px-2.5 py-1.5 rounded-md border border-soft-grey text-xs font-inter focus:outline-none focus:border-easel-green"
                    />
                    <button
                      onClick={savePreset}
                      disabled={!presetName.trim()}
                      className="w-7 h-7 rounded-md bg-easel-green text-white flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-40"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {loadingPresets ? (
                  <div className="text-[11px] text-metadata-grey font-inter py-2">Loading presets...</div>
                ) : presets.length === 0 ? (
                  <div className="text-[11px] text-metadata-grey font-inter py-2">No saved presets yet</div>
                ) : (
                  <div className="space-y-1.5">
                    {presets.map((preset) => (
                      <div
                        key={preset.id}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-paper hover:bg-soft-grey/30 transition-colors group"
                      >
                        <button
                          onClick={() => applyPreset(preset)}
                          className="flex-1 text-left text-xs font-inter text-ink-black truncate"
                        >
                          {preset.name}
                          <span className="text-[10px] text-metadata-grey ml-1">
                            Z:{preset.crop_data.zoom} F:{Math.round(preset.crop_data.focalX)},{Math.round(preset.crop_data.focalY)}
                          </span>
                        </button>
                        <button
                          onClick={() => preset.id && deletePreset(preset.id)}
                          className="w-5 h-5 rounded flex items-center justify-center text-metadata-grey hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Apply button */}
            <div className="p-4 border-t border-soft-grey">
              <button
                onClick={() => onApply(activeImage || imageUrl, zoom, focalX, focalY)}
                className="w-full py-2.5 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:opacity-90 transition-opacity"
              >
                Apply Crop & Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}