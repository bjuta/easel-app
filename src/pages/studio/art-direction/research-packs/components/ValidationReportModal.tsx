import { useState } from "react";
import type { ResearchPack, ArtDirectionValidationReport } from "@/lib/easel-api/artDirection";

interface Props {
  pack: ResearchPack | null;
  report: ArtDirectionValidationReport | null;
  loading: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onMarkValidationReviewed: () => void;
}

export default function ValidationReportModal({ pack, report, loading, isAdmin, onClose, onMarkValidationReviewed }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [marking, setMarking] = useState(false);

  const toggle = (s: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s); else next.add(s);
      return next;
    });
  };

  const handleMark = async () => {
    setMarking(true);
    await onMarkValidationReviewed();
    setMarking(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl mx-4 bg-white rounded-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#eceae6] flex items-center justify-between shrink-0">
          <h3 className="font-garamond text-lg font-semibold text-[#2a1810]">Validation Report</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-[#faf9f7] text-[#7a7068] cursor-pointer">
            <i className="ri-close-line" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="text-center py-12">
              <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin block mb-3" />
              <p className="text-sm text-[#7a7068]">Loading validation report…</p>
            </div>
          ) : report ? (
            <>
              {/* Status banner */}
              <div className={`flex items-center gap-3 mb-5 p-3 rounded-lg ${report.valid ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
                <i className={`text-xl ${report.valid ? "ri-checkbox-circle-line text-green-600" : "ri-close-circle-line text-red-600"}`} />
                <div>
                  <p className="text-sm font-inter font-semibold text-[#2a1810]">
                    {report.valid ? "Validation Passed" : "Validation Failed"}
                  </p>
                  <p className="text-xs text-[#7a7068]">Engine v{report.engineVersion} · {report.totalFiles} total files</p>
                </div>
              </div>

              {/* Counts */}
              <div className="grid grid-cols-3 gap-2 mb-5">
                {[
                  { label: "Reference Schools", value: report.counts.referenceSchools, icon: "ri-school-line" },
                  { label: "Surface Systems", value: report.counts.surfaceSystems, icon: "ri-layout-line" },
                  { label: "Specimens", value: report.counts.specimens, icon: "ri-file-code-line" },
                  { label: "Taxonomies", value: report.counts.taxonomies, icon: "ri-node-tree" },
                  { label: "Examples", value: report.counts.examples, icon: "ri-image-line" },
                  { label: "Asset Refs", value: report.counts.assetReferences, icon: "ri-links-line" },
                ].map((c) => (
                  <div key={c.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3 text-center">
                    <i className={`${c.icon} text-[#7a7068] text-base block mb-1`} />
                    <p className="text-[10px] text-[#7a7068] font-inter">{c.label}</p>
                    <p className="font-inter font-semibold text-[#2a1810] text-sm">{c.value}</p>
                  </div>
                ))}
              </div>

              {/* Manifest */}
              {report.manifest && (
                <Accordion title="Manifest Preview" icon="ri-file-code-line" expanded={expanded.has("manifest")} onToggle={() => toggle("manifest")}>
                  <pre className="text-xs text-[#2a1810] bg-[#faf9f7] p-3 rounded-lg overflow-x-auto max-h-48 overflow-y-auto">
                    {JSON.stringify(report.manifest, null, 2)}
                  </pre>
                </Accordion>
              )}

              {/* Missing sections */}
              {report.missingSections.length > 0 && (
                <Accordion title={`Missing Sections (${report.missingSections.length})`} icon="ri-folder-warning-line" expanded={expanded.has("missing")} onToggle={() => toggle("missing")}>
                  <ul className="space-y-1">
                    {report.missingSections.map((s, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-amber-700 font-inter">
                        <i className="ri-alert-line text-xs shrink-0" /> {s}
                      </li>
                    ))}
                  </ul>
                </Accordion>
              )}

              {/* Invalid JSON */}
              {report.invalidJsonFiles.length > 0 && (
                <Accordion title={`Invalid JSON (${report.invalidJsonFiles.length})`} icon="ri-file-warning-line" expanded={expanded.has("invalid")} onToggle={() => toggle("invalid")}>
                  <ul className="space-y-1">
                    {report.invalidJsonFiles.map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-red-700 font-inter">
                        <i className="ri-close-circle-line text-xs shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                </Accordion>
              )}

              {/* Missing rights */}
              {report.missingRightsItems.length > 0 && (
                <Accordion title={`Missing Rights (${report.missingRightsItems.length})`} icon="ri-shield-cross-line" expanded={expanded.has("rights")} onToggle={() => toggle("rights")}>
                  <ul className="space-y-1">
                    {report.missingRightsItems.slice(0, 8).map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-amber-700 font-inter">
                        <i className="ri-alert-line text-xs shrink-0" /> {f}
                      </li>
                    ))}
                    {report.missingRightsItems.length > 8 && (
                      <li className="text-xs text-[#7a7068]">…and {report.missingRightsItems.length - 8} more</li>
                    )}
                  </ul>
                </Accordion>
              )}

              {/* Blocking errors */}
              {report.blockingErrors.length > 0 && (
                <div className="mt-4 bg-red-50 rounded-lg border border-red-200 p-4">
                  <h4 className="font-inter font-semibold text-red-800 text-sm mb-2 flex items-center gap-2">
                    <i className="ri-close-circle-line" /> Blocking Errors
                  </h4>
                  <ul className="space-y-1">
                    {report.blockingErrors.map((e, i) => (
                      <li key={i} className="text-xs text-red-700 font-inter">
                        <span className="font-semibold">{e.code}:</span> {e.message}
                        {e.path && <span className="text-red-400 ml-1">({e.path})</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {report.warnings.length > 0 && (
                <div className="mt-4 bg-amber-50 rounded-lg border border-amber-200 p-4">
                  <h4 className="font-inter font-semibold text-amber-800 text-sm mb-2 flex items-center gap-2">
                    <i className="ri-alert-line" /> Warnings
                  </h4>
                  <ul className="space-y-1">
                    {report.warnings.map((w, i) => (
                      <li key={i} className="text-xs text-amber-700 font-inter">
                        <span className="font-semibold">{w.code}:</span> {w.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Footer */}
              <div className="mt-6 flex items-center justify-between">
                <span className={`text-sm font-inter flex items-center gap-1.5 ${report.valid ? "text-green-700" : "text-red-700"}`}>
                  <i className={report.valid ? "ri-checkbox-circle-line" : "ri-close-circle-line"} />
                  {report.valid ? "No blocking errors" : `${report.blockingErrors.length} blocking error(s)`}
                </span>
                <div className="flex items-center gap-2">
                  {isAdmin && pack && (pack.status === "uploaded" || pack.status === "imported") && (
                    <button
                      disabled={!report.valid || marking}
                      onClick={handleMark}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                    >
                      {marking ? <i className="ri-loader-4-line animate-spin text-sm" /> : <i className="ri-send-plane-line text-sm" />}
                      Validation Reviewed
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-[#eceae6] text-[#7a7068] rounded-lg text-sm font-inter font-medium hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-sm text-[#7a7068]">No report available.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Accordion({ title, icon, expanded, onToggle, children }: {
  title: string; icon: string; expanded: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="border border-[#eceae6] rounded-lg overflow-hidden mb-3">
      <button onClick={onToggle} className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#faf9f7] transition-colors cursor-pointer">
        <div className="flex items-center gap-2">
          <i className={`${icon} text-[#7a7068] text-sm`} />
          <span className="text-sm font-inter font-medium text-[#2a1810]">{title}</span>
        </div>
        <i className={`${expanded ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"} text-[#7a7068]`} />
      </button>
      {expanded && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}