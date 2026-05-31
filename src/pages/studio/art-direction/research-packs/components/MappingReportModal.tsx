import type { ResearchPack, MappingResult } from "@/lib/easel-api/artDirection";

interface Props {
  pack: ResearchPack | null;
  report: MappingResult["mappingReport"] | null;
  onClose: () => void;
}

const typeLabels: Record<string, string> = {
  constitution: "Constitution",
  taxonomy: "Taxonomy",
  reference_school: "Reference School",
  surface_system: "Surface System",
  specimen: "Specimen",
  schema: "Schema",
  example: "Example",
};

const typeIcons: Record<string, string> = {
  constitution: "ri-book-2-line",
  taxonomy: "ri-node-tree",
  reference_school: "ri-school-line",
  surface_system: "ri-layout-line",
  specimen: "ri-file-code-line",
  schema: "ri-brackets-line",
  example: "ri-image-line",
};

export default function MappingReportModal({ pack, report, onClose }: Props) {
  if (!report) return null;

  const totalMapped = report.counts.mapped;
  const totalFailed = report.counts.failed;
  const totalSkipped = report.counts.skipped;
  const hasDuplicates = report.duplicateConflicts.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl mx-4 bg-white rounded-xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#eceae6] flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-garamond text-lg font-semibold text-[#2a1810]">Mapping Report</h3>
            {pack && <p className="text-xs text-[#7a7068] font-inter">{pack.name}</p>}
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-[#faf9f7] text-[#7a7068] cursor-pointer">
            <i className="ri-close-line" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {/* Status banner */}
          <div className="flex items-center gap-3 mb-5 p-3 rounded-lg bg-[#fff8f5] border border-[#c45d3a]/20">
            <i className="ri-git-branch-line text-[#c45d3a] text-xl" />
            <div>
              <p className="text-sm font-inter font-semibold text-[#2a1810]">Mapping Complete — Needs Review</p>
              <p className="text-xs text-[#7a7068]">
                Engine v{report.engineVersion} · {new Date(report.mappedAt).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
              <p className="text-[10px] text-green-700 font-inter font-medium mb-1">Mapped</p>
              <p className="font-inter font-bold text-green-800 text-xl">{totalMapped}</p>
              <p className="text-[10px] text-green-600 font-inter">review items created</p>
            </div>
            <div className={`${totalFailed > 0 ? "bg-red-50 border-red-200" : "bg-gray-50 border-gray-200"} border rounded-lg p-3 text-center`}>
              <p className={`text-[10px] ${totalFailed > 0 ? "text-red-700" : "text-gray-600"} font-inter font-medium mb-1`}>Failed</p>
              <p className={`font-inter font-bold text-xl ${totalFailed > 0 ? "text-red-800" : "text-gray-400"}`}>{totalFailed}</p>
              <p className={`text-[10px] ${totalFailed > 0 ? "text-red-600" : "text-gray-400"} font-inter`}>files not parsed</p>
            </div>
            <div className={`${totalSkipped > 0 ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-200"} border rounded-lg p-3 text-center`}>
              <p className={`text-[10px] ${totalSkipped > 0 ? "text-amber-700" : "text-gray-600"} font-inter font-medium mb-1`}>Skipped</p>
              <p className={`font-inter font-bold text-xl ${totalSkipped > 0 ? "text-amber-800" : "text-gray-400"}`}>{totalSkipped}</p>
              <p className={`text-[10px] ${totalSkipped > 0 ? "text-amber-600" : "text-gray-400"} font-inter`}>duplicates</p>
            </div>
          </div>

          {/* By type breakdown */}
          {Object.keys(report.byType).length > 0 && (
            <div className="mb-5">
              <h4 className="text-xs font-inter font-semibold text-[#7a7068] uppercase tracking-wider mb-3">Mapped by Type</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.entries(report.byType).map(([type, count]) => (
                  <div key={type} className="flex items-center gap-2 bg-[#faf9f7] rounded-lg border border-[#eceae6] px-3 py-2">
                    <i className={`${typeIcons[type] || "ri-file-line"} text-[#7a7068] text-sm`} />
                    <div>
                      <p className="text-[10px] text-[#7a7068] font-inter">{typeLabels[type] || type}</p>
                      <p className="text-sm font-inter font-semibold text-[#2a1810]">{count}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Schema versions */}
          {report.schemaVersions.length > 0 && (
            <div className="mb-5">
              <h4 className="text-xs font-inter font-semibold text-[#7a7068] uppercase tracking-wider mb-2">Schema Versions Detected</h4>
              <div className="flex flex-wrap gap-2">
                {report.schemaVersions.map((v) => (
                  <span key={v} className="inline-flex items-center px-2 py-1 rounded-md bg-[#faf9f7] border border-[#eceae6] text-xs font-inter text-[#2a1810]">
                    v{v}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Duplicate conflicts */}
          {hasDuplicates && (
            <div className="mb-5 p-4 rounded-lg bg-amber-50 border border-amber-200">
              <h4 className="font-inter font-semibold text-amber-800 text-sm mb-2 flex items-center gap-2">
                <i className="ri-error-warning-line" /> Duplicate Conflicts ({report.duplicateConflicts.length})
              </h4>
              <p className="text-xs text-amber-700 font-inter mb-2">
                These keys already exist from another pack. They were created with high risk_level for human review.
              </p>
              <ul className="space-y-1">
                {report.duplicateConflicts.slice(0, 8).map((c, i) => (
                  <li key={i} className="text-xs text-amber-700 font-inter">
                    <span className="font-semibold">{c.key}</span>
                    <span className="text-amber-500 ml-1">(existing pack: {c.existingPackId.slice(0, 8)}…)</span>
                  </li>
                ))}
                {report.duplicateConflicts.length > 8 && (
                  <li className="text-xs text-amber-600">…and {report.duplicateConflicts.length - 8} more</li>
                )}
              </ul>
            </div>
          )}

          {/* Failures */}
          {report.failures.length > 0 && (
            <div className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200">
              <h4 className="font-inter font-semibold text-red-800 text-sm mb-2 flex items-center gap-2">
                <i className="ri-close-circle-line" /> Failed Files ({report.failures.length})
              </h4>
              <ul className="space-y-1">
                {report.failures.slice(0, 10).map((f, i) => (
                  <li key={i} className="text-xs text-red-700 font-inter">
                    <span className="font-mono">{f.path}</span>
                    <span className="text-red-400 ml-2">— {f.reason}</span>
                  </li>
                ))}
                {report.failures.length > 10 && (
                  <li className="text-xs text-red-500">…and {report.failures.length - 10} more</li>
                )}
              </ul>
            </div>
          )}

          {/* Warnings */}
          {report.warnings.length > 0 && (
            <div className="mb-5 p-4 rounded-lg bg-amber-50 border border-amber-200">
              <h4 className="font-inter font-semibold text-amber-800 text-sm mb-2 flex items-center gap-2">
                <i className="ri-alert-line" /> Warnings ({report.warnings.length})
              </h4>
              <ul className="space-y-1">
                {report.warnings.slice(0, 10).map((w, i) => (
                  <li key={i} className="text-xs text-amber-700 font-inter">
                    <span className="font-semibold">{w.code}:</span> {w.message}
                    {w.path && <span className="text-amber-400 ml-1">({w.path})</span>}
                  </li>
                ))}
                {report.warnings.length > 10 && (
                  <li className="text-xs text-amber-500">…and {report.warnings.length - 10} more</li>
                )}
              </ul>
            </div>
          )}

          {/* Review items note */}
          <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
            <p className="text-xs text-[#7a7068] font-inter flex items-center gap-1.5">
              <i className="ri-shield-check-line text-[#c45d3a]" />
              <span>
                <span className="font-semibold text-[#2a1810]">{report.reviewItemIds.length} review item(s)</span> created in the Review Queue. None are active until approved by a product admin.
              </span>
            </p>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#eceae6] text-[#7a7068] rounded-lg text-sm font-inter font-medium hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}