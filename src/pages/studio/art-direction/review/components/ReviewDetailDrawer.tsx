import type { ReviewQueueItem } from "@/lib/easel-api/artDirection";
import { useState } from "react";

interface Props {
  item: ReviewQueueItem;
  reviewing: string | null;
  note: string;
  onNoteChange: (v: string) => void;
  onReview: (id: string, action: "approve" | "reject" | "request_changes") => void;
  onClose: () => void;
}

type Tab = "summary" | "payload" | "provenance" | "warnings";

export default function ReviewDetailDrawer({ item, reviewing, note, onNoteChange, onReview, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("summary");
  const isActionable = item.status === "pending" || item.status === "needs_changes";

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl bg-white h-full flex flex-col overflow-hidden border-l border-[#eceae6]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#eceae6] flex items-start justify-between shrink-0">
          <div className="min-w-0 flex-1 pr-4">
            <p className="text-xs text-[#7a7068] font-inter mb-0.5">{item.itemType.replace(/_/g, " ")}</p>
            <h3 className="font-garamond text-lg font-semibold text-[#2a1810] leading-tight">{item.itemName}</h3>
            {item.sourcePath && (
              <p className="text-[10px] font-mono text-[#7a7068] mt-1 truncate">{item.sourcePath}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-[#faf9f7] text-[#7a7068] shrink-0 cursor-pointer"
          >
            <i className="ri-close-line" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#eceae6] px-5 shrink-0">
          {(["summary", "payload", "provenance", "warnings"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-2.5 text-xs font-inter font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap capitalize ${tab === t ? "border-[#c45d3a] text-[#2a1810]" : "border-transparent text-[#7a7068] hover:text-[#2a1810]"}`}
            >
              {t}
              {t === "warnings" && item.validationWarnings && item.validationWarnings.length > 0 && (
                <span className="ml-1 inline-flex items-center px-1.5 rounded-full text-[9px] bg-amber-100 text-amber-700">
                  {item.validationWarnings.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "summary" && (
            <div className="space-y-4">
              <InfoRow label="Item ID" value={item.itemId} mono />
              <InfoRow label="Source" value={item.source || "—"} />
              {item.sourcePath && <InfoRow label="Source Path" value={item.sourcePath} mono />}
              <InfoRow label="Confidence" value={item.confidence !== undefined ? `${Math.round(item.confidence * 100)}%` : "—"} />
              <InfoRow label="Risk Level" value={item.riskLevel || "—"} />
              <InfoRow label="Status" value={item.status} />
              <InfoRow label="Created By" value={item.createdBy || "—"} />
              {item.researchPackId && <InfoRow label="Research Pack ID" value={item.researchPackId} mono />}
              {item.reviewNotes && (
                <div>
                  <p className="text-xs font-inter font-medium text-[#7a7068] mb-1">Review Notes</p>
                  <p className="text-sm text-[#2a1810] font-inter bg-[#faf9f7] rounded-lg p-3 border border-[#eceae6]">{item.reviewNotes}</p>
                </div>
              )}
            </div>
          )}

          {tab === "payload" && (
            <div>
              {item.payloadJson && Object.keys(item.payloadJson).length > 0 ? (
                <>
                  <p className="text-xs text-[#7a7068] font-inter mb-3">Normalized JSON payload for this mapped record.</p>
                  <pre className="text-xs text-[#2a1810] bg-[#faf9f7] border border-[#eceae6] rounded-lg p-4 overflow-x-auto max-h-[60vh] overflow-y-auto">
                    {JSON.stringify(item.payloadJson, null, 2)}
                  </pre>
                </>
              ) : (
                <p className="text-sm text-[#7a7068] font-inter">No payload data available for this item.</p>
              )}
            </div>
          )}

          {tab === "provenance" && (
            <div>
              {item.provenanceJson && Object.keys(item.provenanceJson).length > 0 ? (
                <>
                  <p className="text-xs text-[#7a7068] font-inter mb-3">Where this record came from and how it was created.</p>
                  <div className="space-y-3">
                    {Object.entries(item.provenanceJson).map(([key, val]) => (
                      <div key={key}>
                        <p className="text-[10px] font-inter font-medium text-[#7a7068] uppercase tracking-wider mb-0.5">{key.replace(/_/g, " ")}</p>
                        <p className="text-sm text-[#2a1810] font-inter font-mono bg-[#faf9f7] rounded-md px-2 py-1 border border-[#eceae6]">
                          {String(val)}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#7a7068] font-inter">No provenance data available.</p>
              )}
            </div>
          )}

          {tab === "warnings" && (
            <div>
              {item.validationWarnings && item.validationWarnings.length > 0 ? (
                <ul className="space-y-2">
                  {item.validationWarnings.map((w, i) => (
                    <li key={i} className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                      <p className="text-xs font-inter font-semibold text-amber-800">{w.code}</p>
                      <p className="text-xs text-amber-700 font-inter mt-0.5">{w.message}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-8">
                  <i className="ri-checkbox-circle-line text-green-600 text-2xl block mb-2" />
                  <p className="text-sm text-[#7a7068] font-inter">No warnings for this item.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action bar */}
        {isActionable && (
          <div className="shrink-0 border-t border-[#eceae6] px-5 py-4 space-y-3">
            <textarea
              value={note}
              onChange={(e) => onNoteChange(e.target.value)}
              rows={2}
              placeholder="Add review notes…"
              className="w-full px-3 py-2 rounded-lg border border-[#eceae6] bg-white text-xs font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] resize-none"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => onReview(item.id, "request_changes")}
                disabled={reviewing === item.id}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-amber-200 text-xs font-inter font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <i className="ri-pencil-line text-xs" />
                Request Changes
              </button>
              <button
                onClick={() => onReview(item.id, "reject")}
                disabled={reviewing === item.id}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-xs font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <i className="ri-close-line text-xs" />
                Reject
              </button>
              <button
                onClick={() => onReview(item.id, "approve")}
                disabled={reviewing === item.id}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-green-600 text-xs font-inter font-medium text-white hover:bg-green-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {reviewing === item.id ? <i className="ri-loader-4-line animate-spin text-xs" /> : <i className="ri-check-line text-xs" />}
                Approve
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-inter font-medium text-[#7a7068] uppercase tracking-wider mb-0.5">{label}</p>
      <p className={`text-sm text-[#2a1810] ${mono ? "font-mono" : "font-inter"}`}>{value}</p>
    </div>
  );
}