import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { PreflightScores } from "@/lib/easelAdminApi";

const DIMENSIONS: Array<{ key: keyof PreflightScores; label: string }> = [
  { key: "discipline_fidelity", label: "Discipline Fidelity" },
  { key: "corporate_readiness", label: "Corporate Readiness" },
  { key: "visual_quality", label: "Visual Quality" },
  { key: "compositional_logic", label: "Compositional Logic" },
  { key: "content_clarity", label: "Content Clarity" },
  { key: "technical_cleanliness", label: "Technical Cleanliness" },
  { key: "diversity_contribution", label: "Diversity Contribution" },
  { key: "atom_usefulness", label: "Atom Usefulness" },
];

function Bar({ value }: { value: number }) {
  const pct = Math.round((value || 0) * 100);
  const color =
    pct >= 80 ? "bg-green-500" : pct >= 65 ? "bg-yellow-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-paper rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] font-inter font-medium text-metadata-grey w-8 text-right">{pct}%</span>
    </div>
  );
}

export default function PreflightScorePanel({ scores }: { scores?: PreflightScores }) {
  if (!scores || scores.overall === undefined) {
    return (
      <div className="rounded-lg bg-paper border border-soft-grey px-3 py-2.5">
        <p className="text-[10px] font-inter text-metadata-grey">No preflight scores recorded.</p>
      </div>
    );
  }

  const overallPct = Math.round((scores.overall || 0) * 100);
  const passed = overallPct >= 65;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {passed ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span className="text-xs font-inter font-medium text-ink-black">Preflight Score</span>
        </div>
        <span
          className={`text-xs font-inter font-semibold ${
            passed ? "text-green-700" : "text-amber-700"
          }`}
        >
          {overallPct}%
        </span>
      </div>

      <div className="space-y-2">
        {DIMENSIONS.map((d) => (
          <div key={d.key}>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[10px] font-inter text-metadata-grey">{d.label}</span>
            </div>
            <Bar value={scores[d.key] || 0} />
          </div>
        ))}
      </div>
    </div>
  );
}