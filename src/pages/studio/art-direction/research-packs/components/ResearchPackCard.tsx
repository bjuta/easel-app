import type { ResearchPack } from "@/lib/easel-api/artDirection";

const statusConfig: Record<string, { label: string; icon: string; color: string }> = {
  uploaded:          { label: "Uploaded",           icon: "ri-upload-2-line",         color: "bg-gray-100 text-gray-800" },
  imported:          { label: "Validation Reviewed", icon: "ri-check-line",            color: "bg-sky-100 text-sky-800" },
  mapped:            { label: "Mapped — Needs Review", icon: "ri-git-branch-line",    color: "bg-[#c45d3a]/10 text-[#c45d3a]" },
  reviewed:          { label: "Reviewed",           icon: "ri-eye-line",              color: "bg-amber-100 text-amber-800" },
  approved:          { label: "Approved",           icon: "ri-checkbox-circle-line",  color: "bg-green-100 text-green-800" },
  activated:         { label: "Activated",          icon: "ri-shield-check-line",     color: "bg-emerald-100 text-emerald-800" },
  validation_failed: { label: "Validation Failed",  icon: "ri-close-circle-line",     color: "bg-red-100 text-red-800" },
};

const reviewStatusConfig: Record<string, { label: string; color: string }> = {
  pending:   { label: "Pending",   color: "bg-amber-100 text-amber-800" },
  in_review: { label: "In Review", color: "bg-sky-100 text-sky-800" },
  approved:  { label: "Approved",  color: "bg-green-100 text-green-800" },
  rejected:  { label: "Rejected",  color: "bg-red-100 text-red-800" },
};

interface Props {
  pack: ResearchPack;
  isAdmin: boolean;
  isMappingInProgress: boolean;
  onViewReport: () => void;
  onMapPack: () => void;
  onViewMappingReport: () => void;
  onActivate?: () => void;
  onDeactivate?: () => void;
  onViewActivationReport?: () => void;
  isActivating?: boolean;
  isDeactivating?: boolean;
}

export default function ResearchPackCard({
  pack,
  isAdmin,
  isMappingInProgress,
  onViewReport,
  onMapPack,
  onViewMappingReport,
  onActivate,
  onDeactivate,
  onViewActivationReport,
  isActivating,
  isDeactivating,
}: Props) {
  const status = statusConfig[pack.status] || statusConfig.uploaded;
  const reviewStatus = reviewStatusConfig[pack.reviewStatus] || reviewStatusConfig.pending;

  const canMap =
    isAdmin &&
    (pack.status === "uploaded" || pack.status === "imported") &&
    pack.status !== "validation_failed";

  const hasMappingReport = pack.status === "mapped" || pack.status === "reviewed" || pack.status === "approved" || pack.status === "activated";
  const hasActivationReport = pack.status === "activated";

  const canActivate =
    isAdmin &&
    (pack.status === "mapped" || pack.status === "reviewed" || pack.status === "approved") &&
    pack.reviewStatus === "approved";

  const canDeactivate =
    isAdmin &&
    pack.status === "activated";

  return (
    <div className="bg-white rounded-lg border border-[#eceae6] p-5">
      {/* Header row */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-1">{pack.name}</h3>
          <p className="text-xs text-[#7a7068] font-inter">
            v{pack.version}
            {pack.fileSizeBytes && pack.fileSizeBytes > 0 && ` · ${(pack.fileSizeBytes / 1024 / 1024).toFixed(2)}MB`}
            {pack.fileChecksum && ` · SHA256 ${pack.fileChecksum.slice(0, 8)}…`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${reviewStatus.color}`}>
            {reviewStatus.label}
          </span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${status.color}`}>
            <i className={`${status.icon} text-[10px]`} />
            {status.label}
          </span>
        </div>
      </div>

      {/* Helper text for mapped status */}
      {pack.status === "mapped" && (
        <div className="mb-3 p-3 rounded-md bg-[#fff8f5] border border-[#c45d3a]/20">
          <p className="text-xs text-[#7a7068] font-inter">
            <i className="ri-information-line mr-1 text-[#c45d3a]" />
            The pack has passed structure validation. Its contents still need to be reviewed and approved before activation.
          </p>
        </div>
      )}

      {/* Helper text for activated status */}
      {pack.status === "activated" && (
        <div className="mb-3 p-3 rounded-md bg-emerald-50 border border-emerald-200">
          <p className="text-xs text-emerald-700 font-inter">
            <i className="ri-shield-check-line mr-1" />
            This pack is active. Its canonical knowledge records are now available in the engine.
          </p>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-4">
        <StatCell label="Schools" value={pack.numReferenceSchools} />
        <StatCell label="Specimens" value={pack.numSpecimens} />
        <StatCell label="Surfaces" value={pack.numSurfaces} />
        <StatCell label="Engine" value={`v${pack.validationEngineVersion || "0.1.0"}`} />
        <StatCell label="Uploaded" value={pack.uploadedAt ? new Date(pack.uploadedAt).toLocaleDateString() : "—"} />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={onViewReport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
        >
          <i className="ri-file-text-line text-xs" />
          Validation Report
        </button>

        {hasMappingReport && (
          <button
            onClick={onViewMappingReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-git-branch-line text-xs" />
            Mapping Report
          </button>
        )}

        {hasActivationReport && onViewActivationReport && (
          <button
            onClick={onViewActivationReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 text-xs font-inter font-medium text-emerald-700 hover:bg-emerald-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-shield-check-line text-xs" />
            Activation Report
          </button>
        )}

        {canMap && !isMappingInProgress && (
          <button
            onClick={onMapPack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#c45d3a]/40 bg-[#fff8f5] text-xs font-inter font-medium text-[#c45d3a] hover:bg-[#c45d3a] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-git-branch-line text-xs" />
            Map Pack Contents
          </button>
        )}

        {isMappingInProgress && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] whitespace-nowrap opacity-60">
            <i className="ri-loader-4-line animate-spin text-xs" />
            Mapping…
          </span>
        )}

        {canActivate && (
          <button
            onClick={onActivate}
            disabled={isActivating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-inter font-medium text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {isActivating ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-shield-check-line text-xs" />}
            {isActivating ? "Activating…" : "Activate Pack"}
          </button>
        )}

        {canDeactivate && (
          <button
            onClick={onDeactivate}
            disabled={isDeactivating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-inter font-medium text-red-700 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {isDeactivating ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-shield-flash-line text-xs" />}
            {isDeactivating ? "Deactivating…" : "Deactivate"}
          </button>
        )}
      </div>
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-[#faf9f7] rounded-md border border-[#eceae6] p-2 text-center">
      <p className="text-[10px] text-[#7a7068] font-inter">{label}</p>
      <p className="font-inter font-semibold text-[#2a1810] text-sm">{value}</p>
    </div>
  );
}