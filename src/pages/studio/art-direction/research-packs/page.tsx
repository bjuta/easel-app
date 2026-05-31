import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useIsProductAdmin } from "@/hooks/useIsProductAdmin";
import { ArtDirectionService } from "@/lib/easel-api";
import type {
  ResearchPack,
  ArtDirectionValidationReport,
  MappingResult,
} from "@/lib/easel-api/artDirection";
import ResearchPackUploadModal from "./components/ResearchPackUploadModal";
import ValidationReportModal from "./components/ValidationReportModal";
import MappingReportModal from "./components/MappingReportModal";
import ResearchPackCard from "./components/ResearchPackCard";

// ─── Page ─────────────────────────────────────────────────────

export default function ArtDirectionResearchPacksPage() {
  const { organizationId } = useAuthGuard();
  const { isAdmin, loading: adminLoading } = useIsProductAdmin();
  const [packs, setPacks] = useState<ResearchPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Upload
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Validation report
  const [validationPackId, setValidationPackId] = useState<string | null>(null);
  const [validationReport, setValidationReport] = useState<ArtDirectionValidationReport | null>(null);
  const [validating, setValidating] = useState(false);

  // Mapping
  const [mappingPackId, setMappingPackId] = useState<string | null>(null);
  const [mappingInProgress, setMappingInProgress] = useState<string | null>(null);
  const [mappingReport, setMappingReport] = useState<MappingResult["mappingReport"] | null>(null);
  const [mappingPhase, setMappingPhase] = useState<string>("");

  const loadPacks = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setError(null);
    const { data, error: err } = await ArtDirectionService.listResearchPacks(organizationId);
    if (err) setError(err);
    else setPacks(data || []);
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    loadPacks();
  }, [loadPacks]);

  const handleUpload = async (file: File) => {
    if (!organizationId) return;
    setUploading(true);
    setError(null);
    const { data, error: err } = await ArtDirectionService.uploadResearchPack(organizationId, file);
    if (err) {
      setError(err);
    } else if (data) {
      await loadPacks();
      setShowUpload(false);
    }
    setUploading(false);
  };

  const handleViewValidationReport = async (packId: string) => {
    setValidationPackId(packId);
    setValidating(true);
    setError(null);
    const { data, error: err } = await ArtDirectionService.getResearchPackValidationReport(packId);
    if (err) {
      setError(err);
      setValidationReport(null);
    } else {
      setValidationReport(data);
    }
    setValidating(false);
  };

  const handleMarkValidationReviewed = async (packId: string) => {
    const { error: err } = await ArtDirectionService.updateResearchPackStatus(packId, "imported", "pending");
    if (err) {
      setError(err);
    } else {
      await loadPacks();
      setValidationPackId(null);
      setValidationReport(null);
    }
  };

  const handleMapPack = async (packId: string) => {
    setMappingInProgress(packId);
    setMappingPhase("reading ZIP");
    setError(null);

    const phases = ["reading ZIP", "parsing folders", "normalizing records", "creating review items"];
    let phaseIdx = 0;
    const phaseInterval = setInterval(() => {
      phaseIdx = (phaseIdx + 1) % phases.length;
      setMappingPhase(phases[phaseIdx]);
    }, 1800);

    const { data, error: err } = await ArtDirectionService.mapResearchPack(packId);
    clearInterval(phaseInterval);
    setMappingInProgress(null);
    setMappingPhase("");

    if (err) {
      setError(err);
    } else if (data) {
      setMappingPackId(packId);
      setMappingReport(data.mappingReport);
      await loadPacks();
    }
  };

  const handleViewMappingReport = async (packId: string) => {
    setMappingPackId(packId);
    const { data, error: err } = await ArtDirectionService.getResearchPackMappingReport(packId);
    if (err) setError(err);
    else setMappingReport(data);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin block mb-3" />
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
            <i className="ri-arrow-left-s-line text-sm" />
            Back to Art Direction
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#2a1810]">
                  <i className="ri-box-3-line text-white text-sm" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">Research Packs</h1>
              </div>
              <p className="text-sm text-[#7a7068]">Upload, validate, map, and manage research packs for art direction generation.</p>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && !adminLoading && (
                <button
                  onClick={() => setShowUpload(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
                >
                  <i className="ri-upload-2-line text-sm" />
                  Upload Pack
                </button>
              )}
              {!isAdmin && !adminLoading && (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#faf9f7] border border-[#eceae6] rounded-lg text-sm font-inter text-[#7a7068]">
                  <i className="ri-lock-2-line text-sm" />
                  Admin-only
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {/* Mapping progress banner */}
        {mappingInProgress && (
          <div className="mb-4 p-4 rounded-lg bg-[#fff8f5] border border-[#c45d3a]/30 flex items-center gap-3">
            <i className="ri-loader-4-line text-[#c45d3a] animate-spin text-lg" />
            <div>
              <p className="text-sm font-inter font-medium text-[#2a1810]">Mapping pack contents…</p>
              <p className="text-xs text-[#7a7068] font-inter capitalize">{mappingPhase}</p>
            </div>
          </div>
        )}

        {/* Upload Modal */}
        {showUpload && (
          <ResearchPackUploadModal
            onClose={() => setShowUpload(false)}
            onUpload={handleUpload}
            uploading={uploading}
          />
        )}

        {/* Validation Report Modal */}
        {validationPackId && (
          <ValidationReportModal
            pack={packs.find((p) => p.id === validationPackId) || null}
            report={validationReport}
            loading={validating}
            isAdmin={isAdmin}
            onClose={() => {
              setValidationPackId(null);
              setValidationReport(null);
            }}
            onMarkValidationReviewed={() => handleMarkValidationReviewed(validationPackId)}
          />
        )}

        {/* Mapping Report Modal */}
        {mappingPackId && mappingReport && (
          <MappingReportModal
            pack={packs.find((p) => p.id === mappingPackId) || null}
            report={mappingReport}
            onClose={() => {
              setMappingPackId(null);
              setMappingReport(null);
            }}
          />
        )}

        {/* Empty state */}
        {packs.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 flex items-center justify-center rounded-full bg-[#faf9f7] border border-[#eceae6] mx-auto mb-4">
              <i className="ri-box-3-line text-[#7a7068] text-2xl" />
            </div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">No research packs yet</h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">
              Upload structured research packs to build Easel&apos;s art direction engine.
            </p>
            {isAdmin && (
              <button
                onClick={() => setShowUpload(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
              >
                <i className="ri-upload-2-line text-sm" />
                Upload First Pack
              </button>
            )}
          </div>
        )}

        {/* Pack list */}
        {packs.length > 0 && (
          <div className="space-y-3">
            {packs.map((pack) => (
              <ResearchPackCard
                key={pack.id}
                pack={pack}
                isAdmin={isAdmin}
                isMappingInProgress={mappingInProgress === pack.id}
                onViewReport={() => handleViewValidationReport(pack.id)}
                onMapPack={() => handleMapPack(pack.id)}
                onViewMappingReport={() => handleViewMappingReport(pack.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}