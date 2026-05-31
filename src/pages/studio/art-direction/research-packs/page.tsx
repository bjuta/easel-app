import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useSessionContext } from "@/contexts/SessionContext";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useIsProductAdmin } from "@/hooks/useIsProductAdmin";
import { ArtDirectionService } from "@/lib/easel-api";
import type {
  ResearchPack,
  ArtDirectionValidationReport,
  MappingResult,
  ActivationResult,
  ActivationReport,
} from "@/lib/easel-api/artDirection";
import ResearchPackUploadModal from "./components/ResearchPackUploadModal";
import ValidationReportModal from "./components/ValidationReportModal";
import MappingReportModal from "./components/MappingReportModal";
import ActivationReportModal from "./components/ActivationReportModal";
import ActivationConfirmModal from "./components/ActivationConfirmModal";
import DeactivationConfirmModal from "./components/DeactivationConfirmModal";
import ResearchPackCard from "./components/ResearchPackCard";

const FETCH_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

// ─── Page ─────────────────────────────────────────────────────

export default function ArtDirectionResearchPacksPage() {
  // ── Auth / Org / Admin ──────────────────────────────────────
  const { loading: authLoading, isAuthenticated, me, activeOrganization } = useSessionContext();
  const { organizationId: brandConfigOrgId, isLoading: orgContextLoading } = useBrandConfig();
  const { isAdmin, loading: adminLoading } = useIsProductAdmin();

  // Fallback org ID chain
  const selectedOrganizationId = (() => {
    const raw = localStorage.getItem("studio_active_org");
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  })();

  const userOrgId =
    me?.memberships?.[0]?.organizationId != null
      ? Number(me.memberships[0].organizationId)
      : null;

  const activeOrgId =
    activeOrganization?.organizationId != null
      ? Number(activeOrganization.organizationId)
      : null;

  const organizationId =
    brandConfigOrgId ?? activeOrgId ?? userOrgId ?? selectedOrganizationId;

  const orgResolved = !authLoading && !orgContextLoading;

  // Temporary console logs for debugging
  useEffect(() => {
    console.log("[ResearchPacks] user:", me);
    console.log("[ResearchPacks] activeOrganization:", activeOrganization);
    console.log("[ResearchPacks] organizationId:", organizationId);
    console.log("[ResearchPacks] isProductAdmin:", isAdmin);
  }, [me, activeOrganization, organizationId, isAdmin]);

  // ── Packs state ─────────────────────────────────────────────
  const [packs, setPacks] = useState<ResearchPack[]>([]);
  const [packsLoading, setPacksLoading] = useState(false);
  const [packsError, setPacksError] = useState<string | null>(null);
  const [orgMissingError, setOrgMissingError] = useState(false);
  const hasFetchedRef = useRef(false);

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

  // Activation
  const [activationConfirmId, setActivationConfirmId] = useState<string | null>(null);
  const [activationInProgress, setActivationInProgress] = useState<string | null>(null);
  const [activationResult, setActivationResult] = useState<ActivationResult | null>(null);
  const [activationReportId, setActivationReportId] = useState<string | null>(null);
  const [activationReport, setActivationReport] = useState<ActivationReport | null>(null);
  const [activationReportLoading, setActivationReportLoading] = useState(false);

  // Deactivation
  const [deactivationConfirmId, setDeactivationConfirmId] = useState<string | null>(null);
  const [deactivationInProgress, setDeactivationInProgress] = useState<string | null>(null);

  // ── Load packs ────────────────────────────────────────────────
  const loadPacks = useCallback(async () => {
    if (!organizationId) {
      setOrgMissingError(true);
      setPacksLoading(false);
      return;
    }

    setOrgMissingError(false);
    setPacksLoading(true);
    setPacksError(null);

    const url = `/v1/art-direction/research-packs?organizationId=${encodeURIComponent(String(organizationId))}`;
    console.log("[ResearchPacks] listResearchPacks URL:", url);

    try {
      const result = await withTimeout(
        ArtDirectionService.listResearchPacks(String(organizationId)),
        FETCH_TIMEOUT_MS,
        "listResearchPacks"
      );
      if (result.error) {
        setPacksError(result.error);
      } else {
        setPacks(result.data || []);
      }
    } catch (err) {
      setPacksError(err instanceof Error ? err.message : "Failed to load research packs");
    } finally {
      setPacksLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    if (!orgResolved) return;
    if (hasFetchedRef.current) return;

    if (organizationId) {
      hasFetchedRef.current = true;
      loadPacks();
    } else {
      setOrgMissingError(true);
      setPacksLoading(false);
      hasFetchedRef.current = true;
    }
  }, [orgResolved, organizationId, loadPacks]);

  // Reset fetch flag when org changes so we can re-fetch
  useEffect(() => {
    hasFetchedRef.current = false;
  }, [organizationId]);

  // ── Handlers ────────────────────────────────────────────────
  const handleUpload = async (file: File) => {
    if (!organizationId) return;
    setUploading(true);
    setPacksError(null);
    const { data, error: err } = await ArtDirectionService.uploadResearchPack(String(organizationId), file);
    if (err) {
      setPacksError(err);
    } else if (data) {
      await loadPacks();
      setShowUpload(false);
    }
    setUploading(false);
  };

  const handleViewValidationReport = async (packId: string) => {
    setValidationPackId(packId);
    setValidating(true);
    setPacksError(null);
    const { data, error: err } = await ArtDirectionService.getResearchPackValidationReport(packId);
    if (err) {
      setPacksError(err);
      setValidationReport(null);
    } else {
      setValidationReport(data);
    }
    setValidating(false);
  };

  const handleMarkValidationReviewed = async (packId: string) => {
    const { error: err } = await ArtDirectionService.updateResearchPackStatus(packId, "imported", "pending");
    if (err) {
      setPacksError(err);
    } else {
      await loadPacks();
      setValidationPackId(null);
      setValidationReport(null);
    }
  };

  const handleMapPack = async (packId: string) => {
    setMappingInProgress(packId);
    setMappingPhase("reading ZIP");
    setPacksError(null);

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
      setPacksError(err);
    } else if (data) {
      setMappingPackId(packId);
      setMappingReport(data.mappingReport);
      await loadPacks();
    }
  };

  const handleViewMappingReport = async (packId: string) => {
    setMappingPackId(packId);
    const { data, error: err } = await ArtDirectionService.getResearchPackMappingReport(packId);
    if (err) setPacksError(err);
    else setMappingReport(data);
  };

  const handleActivate = async (packId: string) => {
    setActivationInProgress(packId);
    setActivationConfirmId(null);
    setPacksError(null);
    const { data, error: err } = await ArtDirectionService.activateResearchPack(packId);
    setActivationInProgress(null);
    if (err) {
      setPacksError(err);
    } else if (data) {
      setActivationResult(data);
      await loadPacks();
    }
  };

  const handleDeactivate = async (packId: string) => {
    setDeactivationInProgress(packId);
    setDeactivationConfirmId(null);
    setPacksError(null);
    const { data, error: err } = await ArtDirectionService.deactivateResearchPack(packId);
    setDeactivationInProgress(null);
    if (err) {
      setPacksError(err);
    } else if (data) {
      await loadPacks();
    }
  };

  const handleViewActivationReport = async (packId: string) => {
    setActivationReportId(packId);
    setActivationReportLoading(true);
    setPacksError(null);
    const { data, error: err } = await ArtDirectionService.getResearchPackActivationReport(packId);
    if (err) {
      setPacksError(err);
      setActivationReport(null);
    } else {
      setActivationReport(data);
    }
    setActivationReportLoading(false);
  };

  // ── Auth guard (redirect if not authenticated) ───────────────
  useEffect(() => {
    if (orgResolved && !isAuthenticated) {
      window.location.replace("/auth");
    }
  }, [orgResolved, isAuthenticated]);

  // ── Render ──────────────────────────────────────────────────
  const showSkeleton = authLoading || orgContextLoading;

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header — always render */}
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
              <p className="text-sm text-[#7a7068]">
                Upload, validate, map, and manage research packs for art direction generation.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/studio/art-direction/knowledge"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#eceae6] rounded-lg text-sm font-inter font-medium text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
              >
                <i className="ri-book-open-line text-sm" />
                Active Knowledge
              </Link>
              {isAdmin && !adminLoading && (
                <button
                  onClick={() => setShowUpload(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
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

        {/* Skeleton while auth/org resolving */}
        {showSkeleton && (
          <div className="space-y-4">
            <div className="h-4 bg-[#eceae6] rounded w-1/3 animate-pulse" />
            <div className="h-32 bg-[#eceae6] rounded-lg animate-pulse" />
            <div className="h-32 bg-[#eceae6] rounded-lg animate-pulse" />
          </div>
        )}

        {/* Organization missing error card */}
        {!showSkeleton && orgMissingError && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-700 font-inter">Organization context unavailable</p>
              <p className="text-xs text-red-600 font-inter mt-1">
                We couldn&apos;t determine which organization to load research packs for. Please try again or select an organization from the studio sidebar.
              </p>
              <button
                onClick={() => {
                  hasFetchedRef.current = false;
                  loadPacks();
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-700 rounded-md text-xs font-medium hover:bg-red-200 transition-colors cursor-pointer"
              >
                <i className="ri-refresh-line" />
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Packs loading spinner (inline, never full-screen) */}
        {packsLoading && (
          <div className="py-12 text-center">
            <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin block mb-3" />
            <p className="text-sm text-[#7a7068]">Loading research packs...</p>
          </div>
        )}

        {/* Error banner */}
        {!packsLoading && packsError && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-red-700 font-inter">{packsError}</p>
              <button
                onClick={() => {
                  hasFetchedRef.current = false;
                  loadPacks();
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-700 rounded-md text-xs font-medium hover:bg-red-200 transition-colors cursor-pointer"
              >
                <i className="ri-refresh-line" />
                Retry
              </button>
            </div>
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

        {/* Activation progress banner */}
        {activationInProgress && (
          <div className="mb-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-3">
            <i className="ri-loader-4-line text-emerald-600 animate-spin text-lg" />
            <div>
              <p className="text-sm font-inter font-medium text-[#2a1810]">Activating research pack…</p>
              <p className="text-xs text-[#7a7068] font-inter">Promoting approved records into canonical engine knowledge.</p>
            </div>
          </div>
        )}

        {/* Deactivation progress banner */}
        {deactivationInProgress && (
          <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200 flex items-center gap-3">
            <i className="ri-loader-4-line text-red-500 animate-spin text-lg" />
            <div>
              <p className="text-sm font-inter font-medium text-[#2a1810]">Deactivating research pack…</p>
              <p className="text-xs text-[#7a7068] font-inter">Archiving active records. No data is being deleted.</p>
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

        {/* Activation Report Modal */}
        {activationReportId && (
          <ActivationReportModal
            pack={packs.find((p) => p.id === activationReportId) || null}
            report={activationReport}
            loading={activationReportLoading}
            onClose={() => {
              setActivationReportId(null);
              setActivationReport(null);
            }}
          />
        )}

        {/* Activation Confirm Modal */}
        {activationConfirmId && (
          <ActivationConfirmModal
            pack={packs.find((p) => p.id === activationConfirmId) || null}
            onClose={() => setActivationConfirmId(null)}
            onConfirm={() => handleActivate(activationConfirmId)}
          />
        )}

        {/* Deactivation Confirm Modal */}
        {deactivationConfirmId && (
          <DeactivationConfirmModal
            pack={packs.find((p) => p.id === deactivationConfirmId) || null}
            onClose={() => setDeactivationConfirmId(null)}
            onConfirm={() => handleDeactivate(deactivationConfirmId)}
          />
        )}

        {/* Activation success modal */}
        {activationResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-xl border border-[#eceae6] shadow-xl max-w-lg w-full p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-emerald-100">
                  <i className="ri-shield-check-line text-emerald-600 text-lg" />
                </div>
                <div>
                  <h3 className="font-garamond text-xl font-semibold text-[#2a1810]">Activation Complete</h3>
                  <p className="text-xs text-[#7a7068] font-inter">Batch {activationResult.activationBatchId.slice(0, 8)}</p>
                </div>
              </div>
              <div className="space-y-3 mb-6">
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-emerald-50 rounded-lg p-3 text-center border border-emerald-100">
                    <p className="text-lg font-semibold text-emerald-700 font-inter">{activationResult.totalActivated}</p>
                    <p className="text-[10px] text-emerald-600 font-inter">Activated</p>
                  </div>
                  <div className="bg-amber-50 rounded-lg p-3 text-center border border-amber-100">
                    <p className="text-lg font-semibold text-amber-700 font-inter">{activationResult.totalSkipped}</p>
                    <p className="text-[10px] text-amber-600 font-inter">Skipped</p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-3 text-center border border-red-100">
                    <p className="text-lg font-semibold text-red-700 font-inter">{activationResult.totalConflicts}</p>
                    <p className="text-[10px] text-red-600 font-inter">Conflicts</p>
                  </div>
                </div>
                {activationResult.conflicts.length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-100">
                    <p className="text-xs font-medium text-red-700 font-inter mb-1">Conflicts detected</p>
                    <ul className="space-y-1">
                      {activationResult.conflicts.slice(0, 5).map((c, i) => (
                        <li key={i} className="text-xs text-red-600 font-inter">
                          {c.type} — {c.key} v{c.version}: {c.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActivationResult(null)}
                  className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <i className="ri-check-line text-sm" />
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!packsLoading && !packsError && !orgMissingError && packs.length === 0 && (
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
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
              >
                <i className="ri-upload-2-line text-sm" />
                Upload First Pack
              </button>
            )}
          </div>
        )}

        {/* Pack list */}
        {!packsLoading && !packsError && packs.length > 0 && (
          <div className="space-y-3">
            {packs.map((pack) => (
              <ResearchPackCard
                key={pack.id}
                pack={pack}
                isAdmin={isAdmin}
                isMappingInProgress={mappingInProgress === pack.id}
                isActivating={activationInProgress === pack.id}
                isDeactivating={deactivationInProgress === pack.id}
                onViewReport={() => handleViewValidationReport(pack.id)}
                onMapPack={() => handleMapPack(pack.id)}
                onViewMappingReport={() => handleViewMappingReport(pack.id)}
                onActivate={() => setActivationConfirmId(pack.id)}
                onDeactivate={() => setDeactivationConfirmId(pack.id)}
                onViewActivationReport={() => handleViewActivationReport(pack.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}