import {
  Globe,
  Upload,
  FileSpreadsheet,
  FileText,
  Music,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Link,
} from "lucide-react";
import { useState } from "react";

const ICONS: Record<string, typeof Globe> = {
  website: Globe,
  upload: Upload,
  csv: FileSpreadsheet,
  wordpress: FileText,
  wakilisha: Music,
};

interface ConnectorDrawerProps {
  connectorKey: string | null;
  onClose: () => void;
  onConnect: (key: string, config: Record<string, unknown>) => void;
  connecting: boolean;
}

export default function ConnectorDrawer({
  connectorKey,
  onClose,
  onConnect,
  connecting,
}: ConnectorDrawerProps) {
  const [url, setUrl] = useState("");
  const [scanDepth, setScanDepth] = useState("medium");
  const [includeSitemap, setIncludeSitemap] = useState(true);
  const [includeImages, setIncludeImages] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [wpUrl, setWpUrl] = useState("");
  const [wpAuth, setWpAuth] = useState("public_rest");
  const [wpTypes, setWpTypes] = useState<string[]>(["posts", "pages", "media"]);
  const [csvType, setCsvType] = useState("mixed");
  const [csvHeader, setCsvHeader] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [uploadCategory, setUploadCategory] = useState("brand_assets");
  const [fileReading, setFileReading] = useState(false);

  if (!connectorKey) return null;

  const Icon = ICONS[connectorKey] || Globe;
  const titles: Record<string, string> = {
    website: "Connect Website",
    upload: "Upload Files & Brand Docs",
    csv: "Import CSV / Spreadsheet",
    wordpress: "Connect WordPress",
    wakilisha: "Connect WAKILISHA Registry Adapter",
  };

  const handleSubmit = async () => {
    const config: Record<string, unknown> = {};
    if (connectorKey === "website") {
      config.url = url;
      config.scanDepth = scanDepth;
      config.includeSitemap = includeSitemap;
      config.includeImages = includeImages;
    } else if (connectorKey === "upload") {
      if (!file) return;
      setFileReading(true);
      let width = 0;
      let height = 0;
      if (file.type.startsWith("image/")) {
        const img = new Image();
        const objUrl = URL.createObjectURL(file);
        await new Promise<void>((resolve) => {
          img.onload = () => {
            width = img.naturalWidth;
            height = img.naturalHeight;
            URL.revokeObjectURL(objUrl);
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            resolve();
          };
          img.src = objUrl;
        });
      }
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      config.fileName = file.name;
      config.fileType = file.type;
      config.fileSize = file.size;
      config.base64Content = base64;
      config.category = uploadCategory;
      config.width = width;
      config.height = height;
      setFileReading(false);
    } else if (connectorKey === "csv") {
      if (!file) return;
      setFileReading(true);
      const text = await file.text();
      config.csvText = text;
      config.fileName = file.name;
      config.contentType = csvType;
      config.hasHeader = csvHeader;
      setFileReading(false);
    } else if (connectorKey === "wordpress") {
      config.url = wpUrl;
      config.authMethod = wpAuth;
      config.contentTypes = wpTypes;
      config.includeImages = includeImages;
    } else if (connectorKey === "wakilisha") {
      config.url = url;
    }
    onConnect(connectorKey, config);
  };

  const isValid =
    (connectorKey === "website" && url.trim().length > 0) ||
    (connectorKey === "upload" && file !== null) ||
    (connectorKey === "csv" && file !== null) ||
    (connectorKey === "wordpress" && wpUrl.trim().length > 0) ||
    (connectorKey === "wakilisha" && url.trim().length > 0);

  const busy = connecting || fileReading;

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl overflow-y-auto">
        <div className="sticky top-0 bg-white z-10 border-b border-soft-grey px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center">
              <Icon className="w-5 h-5 text-ink-black" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">
                {titles[connectorKey] || "Connect Source"}
              </h2>
              <p className="text-xs text-metadata-grey font-inter">
                Configure how Easel ingests your source material
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-metadata-grey" />
          </button>
        </div>

        <div className="px-6 py-6 space-y-6">
          {/* Website */}
          {connectorKey === "website" && (
            <>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Website URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yourbrand.com"
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-easel-green transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Scan depth
                </label>
                <div className="flex gap-2">
                  {["shallow", "medium", "deep"].map((d) => (
                    <button
                      key={d}
                      onClick={() => setScanDepth(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium font-inter capitalize transition-colors ${
                        scanDepth === d
                          ? "bg-ink-black text-white"
                          : "bg-paper text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSitemap}
                    onChange={(e) => setIncludeSitemap(e.target.checked)}
                    className="w-4 h-4 rounded border-soft-grey text-easel-green accent-easel-green"
                  />
                  <span className="text-sm font-inter text-ink-black">
                    Include sitemap pages
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeImages}
                    onChange={(e) => setIncludeImages(e.target.checked)}
                    className="w-4 h-4 rounded border-soft-grey text-easel-green accent-easel-green"
                  />
                  <span className="text-sm font-inter text-ink-black">
                    Include images
                  </span>
                </label>
              </div>
              <div className="bg-paper rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-metadata-grey shrink-0 mt-0.5" />
                <p className="text-xs text-metadata-grey font-inter leading-relaxed">
                  Easel respects robots.txt and privacy signals. Only public
                  pages will be scanned.
                </p>
              </div>
            </>
          )}

          {/* Upload */}
          {connectorKey === "upload" && (
            <>
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  dragOver
                    ? "border-easel-green bg-easel-green/5"
                    : "border-soft-grey bg-paper"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const dropped = e.dataTransfer.files[0];
                  if (dropped) setFile(dropped);
                }}
              >
                <Upload className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
                <p className="text-sm font-medium text-ink-black font-inter mb-1">
                  Drag & drop files here
                </p>
                <p className="text-xs text-metadata-grey font-inter mb-3">
                  PDF, DOCX, CSV, PNG, JPG, SVG, MP4
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ink-black text-white rounded-lg text-xs font-medium font-inter cursor-pointer hover:bg-soft-black transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Browse files
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.docx,.csv,.png,.jpg,.jpeg,.svg,.mp4"
                    onChange={(e) => {
                      if (e.target.files?.[0]) setFile(e.target.files[0]);
                    }}
                  />
                </label>
              </div>
              {file && (
                <div className="flex items-center gap-3 bg-paper rounded-lg p-3">
                  <CheckCircle2 className="w-4 h-4 text-easel-green shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-black font-inter truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-metadata-grey font-inter">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    className="text-xs text-metadata-grey hover:text-red-500 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Upload category
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black bg-white focus:outline-none focus:border-easel-green transition-colors"
                >
                  <option value="brand_assets">Brand assets / Logos</option>
                  <option value="brand_guidelines">Brand guidelines</option>
                  <option value="product_data">Product / service data</option>
                  <option value="campaign_material">Campaign material</option>
                  <option value="testimonials">Testimonials / reviews</option>
                  <option value="team_photos">Team / people photos</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </>
          )}

          {/* CSV */}
          {connectorKey === "csv" && (
            <>
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  dragOver
                    ? "border-easel-green bg-easel-green/5"
                    : "border-soft-grey bg-paper"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const dropped = e.dataTransfer.files[0];
                  if (dropped) setFile(dropped);
                }}
              >
                <FileSpreadsheet className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
                <p className="text-sm font-medium text-ink-black font-inter mb-1">
                  Drop your CSV or spreadsheet
                </p>
                <p className="text-xs text-metadata-grey font-inter mb-3">
                  CSV, XLSX, ODS
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ink-black text-white rounded-lg text-xs font-medium font-inter cursor-pointer hover:bg-soft-black transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Browse
                  <input
                    type="file"
                    className="hidden"
                    accept=".csv,.xlsx,.ods"
                    onChange={(e) => {
                      if (e.target.files?.[0]) setFile(e.target.files[0]);
                    }}
                  />
                </label>
              </div>
              {file && (
                <div className="flex items-center gap-3 bg-paper rounded-lg p-3">
                  <CheckCircle2 className="w-4 h-4 text-easel-green shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-black font-inter truncate">
                      {file.name}
                    </p>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    className="text-xs text-metadata-grey hover:text-red-500 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Content type hint
                </label>
                <select
                  value={csvType}
                  onChange={(e) => setCsvType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black bg-white focus:outline-none focus:border-easel-green transition-colors"
                >
                  <option value="product">Product</option>
                  <option value="service">Service</option>
                  <option value="listing">Listing</option>
                  <option value="location">Location</option>
                  <option value="testimonial">Testimonial</option>
                  <option value="event">Event</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={csvHeader}
                  onChange={(e) => setCsvHeader(e.target.checked)}
                  className="w-4 h-4 rounded border-soft-grey text-easel-green accent-easel-green"
                />
                <span className="text-sm font-inter text-ink-black">
                  First row is header
                </span>
              </label>
            </>
          )}

          {/* WordPress */}
          {connectorKey === "wordpress" && (
            <>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  WordPress Site URL
                </label>
                <input
                  type="url"
                  value={wpUrl}
                  onChange={(e) => setWpUrl(e.target.value)}
                  placeholder="https://yourblog.com"
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-easel-green transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Authentication
                </label>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { value: "public_rest", label: "Public REST" },
                    { value: "app_password", label: "App Password" },
                    { value: "plugin_token", label: "Plugin Token" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setWpAuth(opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium font-inter transition-colors ${
                        wpAuth === opt.value
                          ? "bg-ink-black text-white"
                          : "bg-paper text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Content types to import
                </label>
                <div className="space-y-2">
                  {[
                    "posts",
                    "pages",
                    "media",
                    "categories",
                    "custom_post_types",
                  ].map((type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2.5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={wpTypes.includes(type)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setWpTypes([...wpTypes, type]);
                          } else {
                            setWpTypes(wpTypes.filter((t) => t !== type));
                          }
                        }}
                        className="w-4 h-4 rounded border-soft-grey text-easel-green accent-easel-green"
                      />
                      <span className="text-sm font-inter text-ink-black capitalize">
                        {type.replace(/_/g, " ")}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="w-4 h-4 rounded border-soft-grey text-easel-green accent-easel-green"
                />
                <span className="text-sm font-inter text-ink-black">
                  Include images
                </span>
              </label>
            </>
          )}

          {/* WAKILISHA Registry Adapter */}
          {connectorKey === "wakilisha" && (
            <>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  WAKILISHA Registry URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://registry.wakilisha.co"
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-easel-green transition-colors"
                />
              </div>
              <div className="bg-paper rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-metadata-grey shrink-0 mt-0.5" />
                <p className="text-xs text-metadata-grey font-inter leading-relaxed">
                  The WAKILISHA Registry Adapter imports artists, releases, charts, and guides into Easel as structured content entities. This is an optional specialist connector.
                  brands.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-soft-grey px-6 py-4 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors font-inter"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!isValid || busy}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium font-inter transition-colors ${
              isValid && !busy
                ? "bg-ink-black text-white hover:bg-soft-black"
                : "bg-soft-grey text-metadata-grey cursor-not-allowed"
            }`}
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {fileReading ? "Reading file..." : "Connecting..."}
              </>
            ) : (
              <>
                <Link className="w-4 h-4" />
                Connect source
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}