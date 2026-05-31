import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Upload,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Shield,
  ChevronRight,
  Package,
  Send,
  Check,
  X,
  Info,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { ArtDirectionService } from "@/lib/easel-api";
import type { ResearchPack, ArtDirectionValidationReport } from "@/lib/easel-api/artDirection";

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  uploaded: { label: "Uploaded", color: "bg-gray-100 text-gray-800", icon: Upload },
  validating: { label: "Validating", color: "bg-blue-100 text-blue-800", icon: RefreshCw },
  validation_failed: { label: "Validation Failed", color: "bg-red-100 text-red-800", icon: XCircle },
  needs_review: { label: "Needs Review", color: "bg-orange-100 text-orange-800", icon: AlertTriangle },
  partially_approved: { label: "Partially Approved", color: "bg-amber-100 text-amber-800", icon: CheckCircle2 },
  approved: { label: "Approved", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  activated: { label: "Activated", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle },
};

export default function ArtDirectionResearchPacksPage() {
  const { organizationId } = useAuthGuard();
  const [packs, setPacks] = useState<ResearchPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [validationReport, setValidationReport] = useState<ArtDirectionValidationReport | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error: err } = await ArtDirectionService.listResearchPacks();
      if (err) setError(err);
      else setPacks(data || []);
      setLoading(false);
    }
    load();
  }, []);

  const handleUpload = async (file: File) => {
    setUploading(true);
    const { data, error: err } = await ArtDirectionService.uploadResearchPack(file);
    if (err) setError(err);
    else if (data) {
      setPacks((prev) => [...prev, data]);
      setShowUpload(false);
    }
    setUploading(false);
  };

  const handleViewReport = async (packId: string) => {
    setSelectedPack(packId);
    setValidating(true);
    const { data, error: err } = await ArtDirectionService.getResearchPackValidationReport(packId);
    if (err) setError(err);
    else setValidationReport(data);
    setValidating(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-[#c45d3a] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#7a7068]">Loading research packs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Art Direction
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-md bg-[#2a1810] flex items-center justify-center">
                  <Package className="w-4 h-4 text-white" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">
                  Research Packs
                </h1>
              </div>
              <p className="text-sm text-[#7a7068]">
                Upload, validate, and manage research packs for art direction generation.
              </p>
            </div>
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Upload Pack
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {/* Upload Modal */}
        {showUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/60" onClick={() => setShowUpload(false)} />
            <div className="relative z-10 w-full max-w-lg mx-4 bg-white rounded-xl shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#eceae6] flex items-center justify-between">
                <h3 className="font-garamond text-lg font-semibold text-[#2a1810]">Upload Research Pack</h3>
                <button
                  onClick={() => setShowUpload(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-[#faf9f7] text-[#7a7068] hover:text-[#2a1810]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6">
                <p className="text-sm text-[#7a7068] font-inter mb-4">
                  Upload a structured Easel research pack. The pack must include a manifest, schemas,
                  reference schools, surface systems, specimens, and examples.
                </p>
                <div className="border-2 border-dashed border-[#eceae6] rounded-lg p-8 text-center">
                  <Upload className="w-8 h-8 text-[#7a7068] mx-auto mb-3" />
                  <p className="text-sm font-inter text-[#2a1810] mb-1">Drag and drop a .zip file</p>
                  <p className="text-xs text-[#7a7068] font-inter mb-3">or click to browse</p>
                  <input
                    type="file"
                    accept=".zip"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUpload(file);
                    }}
                    className="hidden"
                    id="research-pack-upload"
                  />
                  <label
                    htmlFor="research-pack-upload"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploading ? "Uploading..." : "Select File"}
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Validation Report Modal */}
        {selectedPack && validationReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/60" onClick={() => { setSelectedPack(null); setValidationReport(null); }} />
            <div className="relative z-10 w-full max-w-2xl mx-4 bg-white rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="px-6 py-4 border-b border-[#eceae6] flex items-center justify-between shrink-0">
                <h3 className="font-garamond text-lg font-semibold text-[#2a1810]">Validation Report</h3>
                <button
                  onClick={() => { setSelectedPack(null); setValidationReport(null); }}
                  className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-[#faf9f7] text-[#7a7068] hover:text-[#2a1810]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                <div className="space-y-3">
                  <ValidationItem label="Manifest" status={validationReport.manifest} />
                  <ValidationItem label="Schemas" status={validationReport.schemas} />
                  <ValidationItem label="Reference Schools" status={validationReport.referenceSchools.status} count={validationReport.referenceSchools.count} />
                  <ValidationItem label="Taxonomies" status={validationReport.taxonomies} />
                  <ValidationItem label="Surface Systems" status={validationReport.surfaceSystems.status} count={validationReport.surfaceSystems.count} />
                  <ValidationItem label="Specimens" status={validationReport.specimens.status} count={validationReport.specimens.count} extra={`${validationReport.specimens.missingRights} missing rights`} />
                  <ValidationItem label="Examples" status={validationReport.examples} />
                  <ValidationItem label="Assets" status={validationReport.assets} />
                  <ValidationItem label="Licensing" status={validationReport.licensing} />
                </div>

                {validationReport.warnings.length > 0 && (
                  <div className="mt-4 bg-amber-50 rounded-lg border border-amber-200 p-4">
                    <h4 className="font-inter font-semibold text-amber-800 text-sm mb-2">Warnings</h4>
                    <ul className="space-y-1">
                      {validationReport.warnings.map((w, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-amber-700 font-inter">
                          <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                          {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {validationReport.blockingErrors.length > 0 && (
                  <div className="mt-4 bg-red-50 rounded-lg border border-red-200 p-4">
                    <h4 className="font-inter font-semibold text-red-800 text-sm mb-2">Blocking Errors</h4>
                    <ul className="space-y-1">
                      {validationReport.blockingErrors.map((e, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-red-700 font-inter">
                          <XCircle className="w-3 h-3 shrink-0 mt-0.5" />
                          {e}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {validationReport.blockingErrors.length === 0 && (
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-green-700 font-inter">
                      <CheckCircle2 className="w-4 h-4" />
                      No blocking errors found
                    </div>
                    <button
                      onClick={() => { setSelectedPack(null); setValidationReport(null); }}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" />
                      Send to Review
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Pack list */}
        {packs.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-[#faf9f7] border border-[#eceae6] flex items-center justify-center mx-auto mb-4">
              <Package className="w-7 h-7 text-[#7a7068]" />
            </div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">
              No research packs yet
            </h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">
              Upload structured research packs to train Easel&apos;s art direction engine.
            </p>
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Upload First Pack
            </button>
          </div>
        )}

        {packs.length > 0 && (
          <div className="space-y-3">
            {packs.map((pack) => {
              const status = statusConfig[pack.status] || statusConfig.uploaded;
              const StatusIcon = status.icon;
              return (
                <div key={pack.id} className="bg-white rounded-lg border border-[#eceae6] p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-1">
                        {pack.name}
                      </h3>
                      <p className="text-xs text-[#7a7068] font-inter">
                        v{pack.version} — Imported by {pack.importedBy} on{" "}
                        {new Date(pack.importedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${status.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {status.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-4">
                    <div className="bg-[#faf9f7] rounded-md border border-[#eceae6] p-2 text-center">
                      <p className="text-[10px] text-[#7a7068] font-inter">Schools</p>
                      <p className="font-inter font-semibold text-[#2a1810] text-sm">{pack.numReferenceSchools}</p>
                    </div>
                    <div className="bg-[#faf9f7] rounded-md border border-[#eceae6] p-2 text-center">
                      <p className="text-[10px] text-[#7a7068] font-inter">Specimens</p>
                      <p className="font-inter font-semibold text-[#2a1810] text-sm">{pack.numSpecimens}</p>
                    </div>
                    <div className="bg-[#faf9f7] rounded-md border border-[#eceae6] p-2 text-center">
                      <p className="text-[10px] text-[#7a7068] font-inter">Surfaces</p>
                      <p className="font-inter font-semibold text-[#2a1810] text-sm">{pack.numSurfaces}</p>
                    </div>
                    <div className="bg-[#faf9f7] rounded-md border border-[#eceae6] p-2 text-center">
                      <p className="text-[10px] text-[#7a7068] font-inter">Review</p>
                      <p className="font-inter font-semibold text-[#2a1810] text-sm">{pack.reviewStatus}</p>
                    </div>
                    <div className="bg-[#faf9f7] rounded-md border border-[#eceae6] p-2 text-center">
                      <p className="text-[10px] text-[#7a7068] font-inter">Activation</p>
                      <p className="font-inter font-semibold text-[#2a1810] text-sm">{pack.activationStatus}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleViewReport(pack.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Report
                    </button>
                    <button
                      disabled
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] cursor-not-allowed opacity-50 whitespace-nowrap"
                    >
                      <Info className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <span className="ml-auto text-[10px] text-[#7a7068] font-inter">
                      {validating && selectedPack === pack.id && "Validating..."}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function ValidationItem({
  label,
  status,
  count,
  extra,
}: {
  label: string;
  status: string;
  count?: number;
  extra?: string;
}) {
  const color = status === "valid" ? "text-green-600" : status === "error" ? "text-red-600" : "text-amber-600";
  const Icon = status === "valid" ? CheckCircle2 : status === "error" ? XCircle : AlertTriangle;

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-[#eceae6]">
      <span className="text-sm font-inter text-[#2a1810]">{label}</span>
      <div className="flex items-center gap-2">
        {count !== undefined && <span className="text-xs text-[#7a7068] font-inter">{count} found</span>}
        {extra && <span className="text-xs text-amber-600 font-inter">{extra}</span>}
        <span className={`inline-flex items-center gap-1 text-xs font-inter font-medium ${color}`}>
          <Icon className="w-3.5 h-3.5" />
          {status}
        </span>
      </div>
    </div>
  );
}