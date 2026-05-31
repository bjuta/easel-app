import type { ResearchPack, ActivationReport } from "@/lib/easel-api/artDirection";

interface Props {
  pack: ResearchPack | null;
  report: ActivationReport | null;
  loading: boolean;
  onClose: () => void;
}

export default function ActivationReportModal({ pack, report, loading, onClose }: Props) {
  if (!pack) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl border border-[#eceae6] shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810]">Activation Report</h3>
            <p className="text-xs text-[#7a7068] font-inter">{pack.name}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-sm" />
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin" />
          </div>
        )}

        {!loading && !report && (
          <p className="text-sm text-[#7a7068] font-inter text-center py-8">No activation report available.</p>
        )}

        {!loading && report && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-4 gap-2">
              <div className="bg-emerald-50 rounded-lg p-3 text-center border border-emerald-100">
                <p className="text-lg font-semibold text-emerald-700 font-inter">{report.totalActivated}</p>
                <p className="text-[10px] text-emerald-600 font-inter">Activated</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 text-center border border-amber-100">
                <p className="text-lg font-semibold text-amber-700 font-inter">{report.totalSkipped}</p>
                <p className="text-[10px] text-amber-600 font-inter">Skipped</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3 text-center border border-red-100">
                <p className="text-lg font-semibold text-red-700 font-inter">{report.totalConflicts}</p>
                <p className="text-[10px] text-red-600 font-inter">Conflicts</p>
              </div>
              <div className="bg-[#faf9f7] rounded-lg p-3 text-center border border-[#eceae6]">
                <p className="text-lg font-semibold text-[#2a1810] font-inter">{report.totalApproved}</p>
                <p className="text-[10px] text-[#7a7068] font-inter">Approved</p>
              </div>
            </div>

            {/* Batch info */}
            <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] space-y-1">
              <p className="text-xs text-[#7a7068] font-inter">
                <span className="font-medium text-[#2a1810]">Batch ID:</span> {report.activationBatchId}
              </p>
              <p className="text-xs text-[#7a7068] font-inter">
                <span className="font-medium text-[#2a1810]">Activated at:</span>{" "}
                {new Date(report.activatedAt).toLocaleString()}
              </p>
              <p className="text-xs text-[#7a7068] font-inter">
                <span className="font-medium text-[#2a1810]">Engine:</span> v{report.engineVersion}
              </p>
            </div>

            {/* Counts by type */}
            {Object.keys(report.activatedCounts).length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-[#2a1810] font-inter mb-2">Activated by Type</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(report.activatedCounts).map(([type, count]) => (
                    <div key={type} className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-100">
                      <span className="text-xs text-emerald-700 font-inter capitalize">{type.replace(/_/g, " ")}</span>
                      <span className="text-xs font-semibold text-emerald-800 font-inter">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skipped reasons */}
            {report.skippedReasons && report.skippedReasons.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-[#2a1810] font-inter mb-2">Skipped Records</h4>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {report.skippedReasons.slice(0, 20).map((s, i) => (
                    <div key={i} className="flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100">
                      <i className="ri-alert-line text-amber-500 text-xs mt-0.5" />
                      <div>
                        <p className="text-xs text-amber-700 font-inter">{s.reason}</p>
                        <p className="text-[10px] text-amber-600 font-inter font-mono">{s.reviewId.slice(0, 8)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Conflicts */}
            {report.conflicts && report.conflicts.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-[#2a1810] font-inter mb-2">Conflicts</h4>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {report.conflicts.slice(0, 20).map((c, i) => (
                    <div key={i} className="flex items-start gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-100">
                      <i className="ri-close-circle-line text-red-500 text-xs mt-0.5" />
                      <div>
                        <p className="text-xs text-red-700 font-inter">
                          {c.type} — <span className="font-mono">{c.key}</span> v{c.version}
                        </p>
                        <p className="text-[10px] text-red-600 font-inter">{c.reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}