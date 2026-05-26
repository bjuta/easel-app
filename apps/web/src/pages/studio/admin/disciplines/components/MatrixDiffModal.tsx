import { useState } from "react";
import {
  X,
  Plus,
  Minus,
  ArrowRightLeft,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import type { MatrixDiffResult, MatrixRow } from "../hooks/useMatrixRatification";

interface MatrixDiffModalProps {
  open: boolean;
  diff: MatrixDiffResult | null;
  currentRows: MatrixRow[];
  onClose: () => void;
  onRatify: (note: string) => void;
  ratifying: boolean;
  ratifyError: string | null;
}

export default function MatrixDiffModal({
  open,
  diff,
  currentRows,
  onClose,
  onRatify,
  ratifying,
  ratifyError,
}: MatrixDiffModalProps) {
  const [note, setNote] = useState("");
  const [activeSection, setActiveSection] = useState<"added" | "removed" | "changed" | "all">(
    "all"
  );

  if (!open || !diff) return null;

  const total = diff.added.length + diff.removed.length + diff.changed.length + diff.unchanged;
  const hasChanges = diff.added.length > 0 || diff.removed.length > 0 || diff.changed.length > 0;

  const filterSection = (rows: MatrixRow[], section: "added" | "removed") => {
    if (activeSection !== "all" && activeSection !== section) return [];
    return rows;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl border border-soft-grey shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-soft-grey flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-garamond text-base font-semibold text-ink-black">
              Review Matrix Changes
            </h3>
            <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
              {diff.previousVersionName
                ? `Comparing draft against ${diff.previousVersionName}`
                : "First ratification — no previous version"}
              {" "}· {total} total rows
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md hover:bg-paper flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary pills */}
        <div className="px-5 py-3 border-b border-soft-grey flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveSection("all")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-inter font-medium transition-colors whitespace-nowrap ${
              activeSection === "all"
                ? "bg-ink-black text-white"
                : "bg-paper text-metadata-grey hover:text-ink-black"
            }`}
          >
            <ArrowRightLeft className="w-3 h-3" />
            All ({total})
          </button>
          <button
            onClick={() => setActiveSection("added")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-inter font-medium transition-colors whitespace-nowrap ${
              activeSection === "added"
                ? "bg-green-700 text-white"
                : "bg-green-50 text-green-700 hover:bg-green-100"
            }`}
          >
            <Plus className="w-3 h-3" />
            Added ({diff.added.length})
          </button>
          <button
            onClick={() => setActiveSection("removed")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-inter font-medium transition-colors whitespace-nowrap ${
              activeSection === "removed"
                ? "bg-red-700 text-white"
                : "bg-red-50 text-red-700 hover:bg-red-100"
            }`}
          >
            <Minus className="w-3 h-3" />
            Removed ({diff.removed.length})
          </button>
          <button
            onClick={() => setActiveSection("changed")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-inter font-medium transition-colors whitespace-nowrap ${
              activeSection === "changed"
                ? "bg-amber-600 text-white"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            }`}
          >
            <ArrowRightLeft className="w-3 h-3" />
            Changed ({diff.changed.length})
          </button>
          <div className="ml-auto text-[10px] text-metadata-grey font-inter whitespace-nowrap">
            {diff.unchanged} unchanged
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Added */}
          {(activeSection === "all" || activeSection === "added") && diff.added.length > 0 && (
            <section>
              <h4 className="text-[10px] font-inter font-semibold text-green-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Plus className="w-3 h-3" /> Added Rows ({diff.added.length})
              </h4>
              <div className="bg-white rounded-lg border border-green-200 overflow-hidden">
                <table className="w-full text-left text-xs font-inter">
                  <thead>
                    <tr className="bg-green-50/60 border-b border-green-100 text-green-800">
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Discipline</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Axis</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Value</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Weight</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Confidence</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diff.added.map((row, i) => (
                      <tr key={i} className="border-b border-green-50 last:border-0 hover:bg-green-50/30">
                        <td className="px-3 py-2 font-medium text-ink-black">{row.discipline}</td>
                        <td className="px-3 py-2 text-metadata-grey">{row.axis}</td>
                        <td className="px-3 py-2 text-metadata-grey">{row.value}</td>
                        <td className="px-3 py-2 text-right font-semibold text-green-700">
                          {row.weight > 0 ? `+${row.weight.toFixed(2)}` : row.weight.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right text-metadata-grey">{row.confidence.toFixed(2)}</td>
                        <td className="px-3 py-2 text-[10px] text-metadata-grey capitalize">{row.source.replace("_", " ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Removed */}
          {(activeSection === "all" || activeSection === "removed") && diff.removed.length > 0 && (
            <section>
              <h4 className="text-[10px] font-inter font-semibold text-red-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Minus className="w-3 h-3" /> Removed Rows ({diff.removed.length})
              </h4>
              <div className="bg-white rounded-lg border border-red-200 overflow-hidden">
                <table className="w-full text-left text-xs font-inter">
                  <thead>
                    <tr className="bg-red-50/60 border-b border-red-100 text-red-800">
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Discipline</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Axis</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Value</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Weight</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Confidence</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diff.removed.map((row, i) => (
                      <tr key={i} className="border-b border-red-50 last:border-0 hover:bg-red-50/30">
                        <td className="px-3 py-2 font-medium text-ink-black">{row.discipline}</td>
                        <td className="px-3 py-2 text-metadata-grey">{row.axis}</td>
                        <td className="px-3 py-2 text-metadata-grey">{row.value}</td>
                        <td className="px-3 py-2 text-right font-semibold text-red-700">
                          {row.weight > 0 ? `+${row.weight.toFixed(2)}` : row.weight.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right text-metadata-grey">{row.confidence.toFixed(2)}</td>
                        <td className="px-3 py-2 text-[10px] text-metadata-grey capitalize">{row.source.replace("_", " ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Changed */}
          {(activeSection === "all" || activeSection === "changed") && diff.changed.length > 0 && (
            <section>
              <h4 className="text-[10px] font-inter font-semibold text-amber-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <ArrowRightLeft className="w-3 h-3" /> Changed Rows ({diff.changed.length})
              </h4>
              <div className="bg-white rounded-lg border border-amber-200 overflow-hidden">
                <table className="w-full text-left text-xs font-inter">
                  <thead>
                    <tr className="bg-amber-50/60 border-b border-amber-100 text-amber-800">
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Discipline</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Axis</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold">Value</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Weight</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Δ Wt</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Confidence</th>
                      <th className="px-3 py-2 text-[10px] uppercase tracking-wide font-semibold text-right">Δ Conf</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diff.changed.map((c, i) => (
                      <tr key={i} className="border-b border-amber-50 last:border-0 hover:bg-amber-50/30">
                        <td className="px-3 py-2 font-medium text-ink-black">{c.discipline}</td>
                        <td className="px-3 py-2 text-metadata-grey">{c.axis}</td>
                        <td className="px-3 py-2 text-metadata-grey">{c.value}</td>
                        <td className="px-3 py-2 text-right">
                          <span className="text-metadata-grey line-through">{c.oldWeight.toFixed(2)}</span>
                          {" "}
                          <span className="font-semibold text-ink-black">{c.newWeight.toFixed(2)}</span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <span
                            className={`font-semibold ${
                              c.weightDelta > 0 ? "text-green-700" : c.weightDelta < 0 ? "text-red-700" : "text-metadata-grey"
                            }`}
                          >
                            {c.weightDelta > 0 ? "+" : ""}
                            {c.weightDelta.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <span className="text-metadata-grey line-through">{c.oldConfidence.toFixed(2)}</span>
                          {" "}
                          <span className="font-semibold text-ink-black">{c.newConfidence.toFixed(2)}</span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <span
                            className={`font-semibold ${
                              c.confidenceDelta > 0 ? "text-green-700" : c.confidenceDelta < 0 ? "text-red-700" : "text-metadata-grey"
                            }`}
                          >
                            {c.confidenceDelta > 0 ? "+" : ""}
                            {c.confidenceDelta.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* No changes */}
          {!hasChanges && (
            <div className="text-center py-8">
              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <p className="text-xs font-inter font-medium text-ink-black">No changes detected</p>
              <p className="text-[10px] text-metadata-grey font-inter mt-1">
                {diff.previousVersionName
                  ? "Current matrix matches the previous published version exactly."
                  : "This is the first ratification. All rows are new."}
              </p>
            </div>
          )}

          {/* Error */}
          {ratifyError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-inter text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {ratifyError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-soft-grey bg-paper/50 shrink-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex-1 w-full sm:w-auto">
              <label className="block text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1">
                Ratification Note
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black focus:outline-none focus:ring-1 focus:ring-ink-black/20 bg-white"
                placeholder="e.g. Added luxury discipline, tightened editorial weights..."
              />
            </div>
            <div className="flex items-center gap-2 ml-auto shrink-0">
              <button
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                onClick={() => onRatify(note)}
                disabled={ratifying}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {ratifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {ratifying ? "Publishing..." : "Ratify Matrix"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}