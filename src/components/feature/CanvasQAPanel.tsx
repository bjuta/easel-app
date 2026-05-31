import { useState, useCallback } from "react";
import { ArtDirectionService } from "@/lib/easel-api";
import type {
  CanvasQaOutput,
  CanvasQaInput,
  QaViolation,
  QaCategory,
  CanvasDocument,
} from "@/lib/easel-api/artDirection";

// ═══════════════════════════════════════════════════════════════
// Canvas QA Panel v0.8
// Evaluates rendered canvas documents against BDS/template/
// surface/accessibility/content rules.
// READ-ONLY — does NOT mutate canvas.
// ═══════════════════════════════════════════════════════════════

type QaButtonState = "idle" | "checking" | "passed" | "warnings" | "failed" | "error";
type SeverityFilter = "all" | "critical" | "error" | "warning" | "info";
type CategoryFilter = "all" | QaCategory;

interface CanvasQAPanelProps {
  /** Data needed to run QA */
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyId?: string;
  surface: string;
  formatTarget: string;
  canvasDocument: CanvasDocument | null;
  /** Callback when a violation is clicked — caller highlights the layer */
  onViolationLayerHighlight?: (layerId: string | null) => void;
  highlightedLayerId?: string | null;
  /** Compact mode for smaller panels */
  compact?: boolean;
  checkMode?: "advisory" | "strict";
}

// ── Severity config ──────────────────────────────────────────

const SEV: Record<string, { label: string; icon: string; color: string; bg: string; border: string }> = {
  critical: { label: "Critical", icon: "ri-forbid-2-line", color: "text-red-900", bg: "bg-red-100", border: "border-red-300" },
  error: { label: "Error", icon: "ri-error-warning-line", color: "text-red-700", bg: "bg-red-50", border: "border-red-200" },
  warning: { label: "Warning", icon: "ri-alert-line", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
  info: { label: "Info", icon: "ri-information-line", color: "text-sky-700", bg: "bg-sky-50", border: "border-sky-200" },
};

const CAT_COLORS: Record<string, string> = {
  brand: "bg-[#c45d3a]/10 text-[#c45d3a]",
  surface: "bg-indigo-100 text-indigo-800",
  layout: "bg-emerald-100 text-emerald-800",
  accessibility: "bg-purple-100 text-purple-800",
  content: "bg-amber-100 text-amber-800",
  cta: "bg-orange-100 text-orange-800",
  logo: "bg-yellow-100 text-yellow-800",
  typography: "bg-pink-100 text-pink-800",
  color: "bg-teal-100 text-teal-800",
};

// ── Score ring ──────────────────────────────────────────────

function ScoreRing({ score, status }: { score: number; status: CanvasQaOutput["status"] }) {
  const colorMap = {
    pass: "text-emerald-600",
    warning: "text-amber-500",
    fail: "text-red-600",
  };
  const bgMap = {
    pass: "bg-emerald-50 border-emerald-200",
    warning: "bg-amber-50 border-amber-200",
    fail: "bg-red-50 border-red-200",
  };
  return (
    <div className={`w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center ${bgMap[status]}`}>
      <p className={`text-lg font-garamond font-bold ${colorMap[status]}`}>{score}</p>
      <p className="text-[8px] font-inter text-[#7a7068] uppercase tracking-wide">score</p>
    </div>
  );
}

// ── QA Run Button ─────────────────────────────────────────────

function QaButton({ state, onClick }: { state: QaButtonState; onClick: () => void }) {
  const cfg: Record<QaButtonState, { label: string; icon: string; style: string; pulse?: boolean }> = {
    idle: { label: "Run QA Check", icon: "ri-shield-check-line", style: "bg-[#2a1810] text-white hover:bg-[#1e1814]" },
    checking: { label: "Checking…", icon: "ri-loader-4-line", style: "bg-[#c45d3a] text-white", pulse: true },
    passed: { label: "QA Passed", icon: "ri-checkbox-circle-line", style: "bg-emerald-600 text-white" },
    warnings: { label: "Warnings Found", icon: "ri-alert-line", style: "bg-amber-500 text-white" },
    failed: { label: "QA Failed", icon: "ri-error-warning-line", style: "bg-red-600 text-white" },
    error: { label: "Run QA Check", icon: "ri-shield-check-line", style: "bg-[#2a1810] text-white hover:bg-[#1e1814]" },
  };
  const c = cfg[state];
  return (
    <button
      onClick={onClick}
      disabled={state === "checking"}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${c.style}`}
    >
      <i className={`${c.icon} text-xs ${c.pulse ? "animate-spin" : ""}`} />
      {c.label}
    </button>
  );
}

// ── Violation card ────────────────────────────────────────────

function ViolationCard({
  violation,
  highlighted,
  onHover,
  onClick,
}: {
  violation: QaViolation;
  highlighted: boolean;
  onHover: (id: string | null) => void;
  onClick: (layerId?: string) => void;
}) {
  const sev = SEV[violation.severity] || SEV.info;
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className={`rounded-lg border p-3 transition-all cursor-pointer ${sev.bg} ${sev.border} ${highlighted ? "ring-2 ring-[#c45d3a]/40" : ""}`}
      onMouseEnter={() => violation.layerId && onHover(violation.layerId)}
      onMouseLeave={() => onHover(null)}
      onClick={() => {
        setExpanded(!expanded);
        onClick(violation.layerId);
      }}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <div className="flex items-start gap-1.5 min-w-0">
          <i className={`${sev.icon} ${sev.color} text-sm shrink-0 mt-0.5`} />
          <p className={`text-xs font-inter font-semibold ${sev.color} leading-snug`}>{violation.message}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium ${CAT_COLORS[violation.category] || "bg-gray-100 text-gray-700"}`}>
            {violation.category}
          </span>
          <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium ${sev.bg} ${sev.color} border ${sev.border}`}>
            {sev.label}
          </span>
        </div>
      </div>

      {violation.layerId && (
        <p className="text-[9px] font-mono text-[#7a7068] mb-1">Layer: {violation.layerId}</p>
      )}

      <div className="flex items-center gap-1.5">
        <p className="text-[9px] font-inter text-[#7a7068] uppercase tracking-wide">
          {violation.ruleSource.replace(/_/g, " ")}
        </p>
        {violation.autoFixable && (
          <span className="px-1 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-inter font-medium">Auto-fixable</span>
        )}
        <button
          className="ml-auto text-[9px] font-inter text-[#7a7068] hover:text-[#2a1810] transition-colors"
          onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
        >
          {expanded ? "Less" : "More"}
        </button>
      </div>

      {expanded && (
        <div className="mt-2 pt-2 border-t border-black/10 space-y-2">
          <div>
            <p className="text-[9px] text-[#7a7068] font-inter uppercase tracking-wide mb-0.5">Why it matters</p>
            <p className="text-xs text-[#2a1810] font-inter">{violation.whyItMatters}</p>
          </div>
          <div>
            <p className="text-[9px] text-[#7a7068] font-inter uppercase tracking-wide mb-0.5">Suggested fix</p>
            <p className="text-xs text-[#2a1810] font-inter">{violation.suggestedFix}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Panel ────────────────────────────────────────────────

export default function CanvasQAPanel({
  organizationId,
  brandId,
  brandDesignSystemId,
  templateFamilyId,
  surface,
  formatTarget,
  canvasDocument,
  onViolationLayerHighlight,
  highlightedLayerId,
  compact = false,
  checkMode = "advisory",
}: CanvasQAPanelProps) {
  const [qaState, setQaState] = useState<QaButtonState>("idle");
  const [qaOutput, setQaOutput] = useState<CanvasQaOutput | null>(null);
  const [qaError, setQaError] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [activeTab, setActiveTab] = useState<"violations" | "recommendations" | "autofixes" | "checks">("violations");

  const runQa = useCallback(async () => {
    if (!canvasDocument) {
      setQaError("No canvas document to check.");
      setQaState("error");
      return;
    }
    if (!brandDesignSystemId) {
      setQaError("Brand design system ID is required.");
      setQaState("error");
      return;
    }

    setQaState("checking");
    setQaError(null);

    const input: CanvasQaInput = {
      organizationId,
      brandId,
      brandDesignSystemId,
      templateFamilyId,
      surface,
      formatTarget,
      canvasDocument: canvasDocument as unknown as Record<string, unknown>,
      checkMode,
    };

    const result = await ArtDirectionService.runCanvasQaCheck(input);
    if (result.error || !result.data) {
      setQaError(result.error || "QA check failed.");
      setQaState("error");
      return;
    }

    const output = result.data;
    setQaOutput(output);

    if (output.status === "pass") setQaState("passed");
    else if (output.status === "warning") setQaState("warnings");
    else setQaState("failed");
  }, [canvasDocument, organizationId, brandId, brandDesignSystemId, templateFamilyId, surface, formatTarget, checkMode]);

  // Category counts
  const CATEGORIES: CategoryFilter[] = ["all", "brand", "surface", "layout", "accessibility", "content", "cta", "logo", "typography", "color"];
  const SEVERITIES: SeverityFilter[] = ["all", "critical", "error", "warning", "info"];

  const filteredViolations = (qaOutput?.violations || []).filter((v) => {
    const matchSev = severityFilter === "all" || v.severity === severityFilter;
    const matchCat = categoryFilter === "all" || v.category === categoryFilter;
    return matchSev && matchCat;
  });

  const criticalCount = qaOutput?.violations.filter((v) => v.severity === "critical").length ?? 0;
  const errorCount = qaOutput?.violations.filter((v) => v.severity === "error").length ?? 0;
  const warningCount = qaOutput?.violations.filter((v) => v.severity === "warning").length ?? 0;
  const infoCount = qaOutput?.violations.filter((v) => v.severity === "info").length ?? 0;

  const statusColors = {
    pass: "text-emerald-700",
    warning: "text-amber-700",
    fail: "text-red-700",
  };

  const statusIcons = {
    pass: "ri-checkbox-circle-line",
    warning: "ri-alert-line",
    fail: "ri-error-warning-line",
  };

  if (compact && !qaOutput) {
    // Compact idle state
    return (
      <div className="flex items-center gap-2">
        <QaButton state={qaState} onClick={runQa} />
        {qaError && <p className="text-[10px] text-red-600 font-inter">{qaError}</p>}
      </div>
    );
  }

  if (compact && qaOutput) {
    // Compact result state
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 ${statusColors[qaOutput.status]}`}>
            <i className={`${statusIcons[qaOutput.status]} text-sm`} />
            <span className="text-xs font-inter font-semibold">Score: {qaOutput.score}/100</span>
          </div>
          <QaButton state={qaState} onClick={runQa} />
        </div>
        <p className="text-[10px] text-[#7a7068] font-inter">{qaOutput.summary}</p>
        {/* Top 3 violations */}
        {filteredViolations.slice(0, 3).map((v) => {
          const sev = SEV[v.severity] || SEV.info;
          return (
            <div key={v.id} className={`flex items-start gap-1.5 p-2 rounded-lg border ${sev.bg} ${sev.border}`}
              onMouseEnter={() => v.layerId && onViolationLayerHighlight?.(v.layerId)}
              onMouseLeave={() => onViolationLayerHighlight?.(null)}
              onClick={() => v.layerId && onViolationLayerHighlight?.(v.layerId)}
            >
              <i className={`${sev.icon} ${sev.color} text-xs shrink-0 mt-0.5`} />
              <p className={`text-[10px] font-inter ${sev.color} leading-snug`}>{v.message}</p>
            </div>
          );
        })}
        {filteredViolations.length > 3 && (
          <p className="text-[9px] text-[#7a7068] font-inter">+{filteredViolations.length - 3} more violations</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 flex items-center justify-center rounded-md bg-[#2a1810] shrink-0">
            <i className="ri-shield-check-line text-white text-xs" />
          </div>
          <div>
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm">Canvas QA Check</h4>
            <p className="text-[10px] text-[#7a7068] font-inter">v0.8 · {checkMode} mode · {formatTarget.replace(/_/g, " ")}</p>
          </div>
        </div>
        <QaButton state={qaState} onClick={runQa} />
      </div>

      {/* No canvas notice */}
      {!canvasDocument && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
          <i className="ri-alert-line text-amber-600 shrink-0 mt-0.5 text-sm" />
          <p className="text-xs text-amber-700 font-inter">Render a preview first, then run QA check.</p>
        </div>
      )}

      {/* Error */}
      {qaError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2">
          <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5 text-sm" />
          <div>
            <p className="text-xs font-inter font-semibold text-red-800">QA check failed</p>
            <p className="text-[10px] text-red-700 font-inter mt-0.5">{qaError}</p>
          </div>
        </div>
      )}

      {/* FAILED QA notice — does NOT block preview */}
      {qaOutput && qaOutput.status === "fail" && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
          <i className="ri-error-warning-line text-red-600 text-sm shrink-0" />
          <p className="text-xs text-red-700 font-inter">
            <strong>QA Failed.</strong> Canvas preview remains visible but is marked as not brand-safe.
          </p>
        </div>
      )}

      {/* Results */}
      {qaOutput && (
        <>
          {/* Score overview */}
          <div className="flex items-center gap-4">
            <ScoreRing score={qaOutput.score} status={qaOutput.status} />
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-inter font-semibold ${statusColors[qaOutput.status]} mb-1`}>
                <i className={`${statusIcons[qaOutput.status]} mr-1`} />
                {qaOutput.status === "pass" ? "QA Passed" : qaOutput.status === "warning" ? "Warnings" : "QA Failed"}
              </p>
              <p className="text-[10px] text-[#7a7068] font-inter">{qaOutput.summary}</p>
              <div className="flex gap-2 mt-1.5 flex-wrap">
                {criticalCount > 0 && <span className="text-[9px] font-inter font-medium text-red-900 bg-red-100 border border-red-200 px-1.5 py-0.5 rounded-full">{criticalCount} critical</span>}
                {errorCount > 0 && <span className="text-[9px] font-inter font-medium text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full">{errorCount} error{errorCount !== 1 ? 's' : ''}</span>}
                {warningCount > 0 && <span className="text-[9px] font-inter font-medium text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">{warningCount} warning{warningCount !== 1 ? 's' : ''}</span>}
                {infoCount > 0 && <span className="text-[9px] font-inter font-medium text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded-full">{infoCount} info</span>}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 flex-wrap">
            {(["violations", "checks", "recommendations", "autofixes"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-2.5 py-1.5 rounded-md text-[10px] font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7]"
                }`}
              >
                {tab === "violations" && `Violations (${qaOutput.violations.length})`}
                {tab === "checks" && `Checks (${qaOutput.checks.length})`}
                {tab === "recommendations" && `Recs (${qaOutput.recommendations.length})`}
                {tab === "autofixes" && `Auto-fixes (${qaOutput.autoFixSuggestions.length})`}
              </button>
            ))}
          </div>

          {/* Violations tab */}
          {activeTab === "violations" && (
            <div className="space-y-3">
              {/* Filters */}
              <div className="flex flex-wrap gap-2">
                {/* Severity filter */}
                <div className="flex items-center gap-1 flex-wrap">
                  {SEVERITIES.map((sev) => (
                    <button
                      key={sev}
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-2 py-1 rounded text-[9px] font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        severityFilter === sev ? "bg-[#2a1810] text-white" : "text-[#7a7068] hover:text-[#2a1810] bg-[#faf9f7] border border-[#eceae6]"
                      }`}
                    >
                      {sev === "all" ? "All" : sev.charAt(0).toUpperCase() + sev.slice(1)}
                    </button>
                  ))}
                </div>
                {/* Category filter */}
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
                  className="px-2 py-1 rounded border border-[#eceae6] bg-white text-[10px] font-inter text-[#2a1810] focus:outline-none cursor-pointer"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat === "all" ? "All categories" : cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                  ))}
                </select>
                <span className="text-[9px] text-[#7a7068] font-inter self-center ml-auto">{filteredViolations.length} of {qaOutput.violations.length}</span>
              </div>

              {filteredViolations.length === 0 && (
                <div className="text-center py-8">
                  <i className="ri-checkbox-circle-line text-emerald-500 text-2xl" />
                  <p className="text-sm text-[#7a7068] font-inter mt-2">No violations match filters.</p>
                </div>
              )}

              <div className="space-y-2">
                {filteredViolations.map((v) => (
                  <ViolationCard
                    key={v.id}
                    violation={v}
                    highlighted={highlightedLayerId === v.layerId}
                    onHover={(id) => onViolationLayerHighlight?.(id)}
                    onClick={(layerId) => layerId && onViolationLayerHighlight?.(layerId)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Checks tab */}
          {activeTab === "checks" && (
            <div className="space-y-2">
              {qaOutput.checks.map((check, i) => (
                <div key={i} className={`p-3 rounded-lg border ${check.passed ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"}`}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <i className={`${check.passed ? "ri-checkbox-circle-line text-emerald-600" : "ri-error-warning-line text-red-500"} text-sm`} />
                      <p className="font-inter font-semibold text-[#2a1810] text-xs">{check.category}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {check.score !== undefined && (
                        <span className="text-[9px] font-mono text-[#7a7068]">{Math.round(check.score * 100)}%</span>
                      )}
                      <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium ${check.passed ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                        {check.passed ? "Pass" : "Fail"}
                      </span>
                    </div>
                  </div>
                  {check.violations && check.violations.length > 0 && (
                    <p className="text-[9px] text-[#7a7068] font-inter">{check.violations.length} violation{check.violations.length !== 1 ? 's' : ''}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Recommendations tab */}
          {activeTab === "recommendations" && (
            <div className="space-y-2">
              {qaOutput.recommendations.length === 0 ? (
                <p className="text-sm text-[#7a7068] font-inter text-center py-8">No recommendations.</p>
              ) : qaOutput.recommendations.map((rec) => {
                const priColors = { high: "bg-red-100 text-red-800", medium: "bg-amber-100 text-amber-800", low: "bg-green-100 text-green-800" };
                return (
                  <div key={rec.id} className="p-3 bg-white rounded-lg border border-[#eceae6]">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <p className="font-inter font-semibold text-[#2a1810] text-xs leading-snug">{rec.message}</p>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium ${priColors[rec.priority]}`}>{rec.priority}</span>
                        {rec.estimatedEffort && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium bg-[#faf9f7] border border-[#eceae6] text-[#7a7068]">{rec.estimatedEffort}</span>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-[#7a7068] font-inter">{rec.action}</p>
                    <span className={`mt-1 inline-block px-1.5 py-0.5 rounded text-[9px] font-inter font-medium ${CAT_COLORS[rec.category] || "bg-gray-100 text-gray-700"}`}>
                      {rec.category}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Auto-fixes tab */}
          {activeTab === "autofixes" && (
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 mb-3">
                <i className="ri-information-line text-amber-600 shrink-0 mt-0.5 text-sm" />
                <p className="text-xs text-amber-700 font-inter">
                  <strong>v0.8 — Suggestions only.</strong> Auto-fix suggestions are displayed but not applied. Canvas mutations come in a future patch.
                </p>
              </div>
              {qaOutput.autoFixSuggestions.length === 0 ? (
                <p className="text-sm text-[#7a7068] font-inter text-center py-8">No auto-fix suggestions.</p>
              ) : qaOutput.autoFixSuggestions.map((fix) => (
                <div key={fix.id} className="p-3 bg-white rounded-lg border border-[#eceae6]"
                  onMouseEnter={() => fix.targetLayerId && onViolationLayerHighlight?.(fix.targetLayerId)}
                  onMouseLeave={() => onViolationLayerHighlight?.(null)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-inter font-semibold text-[#2a1810] text-xs">{fix.description}</p>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-inter font-medium ${CAT_COLORS[fix.category] || "bg-gray-100 text-gray-700"}`}>
                      {fix.category}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#7a7068] font-inter">{fix.reason}</p>
                  {fix.targetLayerId && (
                    <p className="text-[9px] font-mono text-[#7a7068] mt-0.5">Applies to: {fix.targetLayerId}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Provenance */}
          <div className="pt-3 border-t border-[#eceae6]">
            <p className="text-[9px] text-[#7a7068] font-inter">
              Checker v{qaOutput.provenance.checkerVersion} · {qaOutput.provenance.checkMode} mode · {new Date(qaOutput.provenance.checkedAt).toLocaleString()}
            </p>
          </div>
        </>
      )}
    </div>
  );
}