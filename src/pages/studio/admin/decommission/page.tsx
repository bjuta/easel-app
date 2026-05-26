import { useState, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  Loader2,
  RotateCcw,
  Shield,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  StatusBadge,
  GateBadge,
  LoadingSpinner,
  EmptyState,
  ConfirmModal,
} from "../components/AdminComponents";

interface DecommissionUnit {
  id: string;
  name: string;
  state: string;
  files_affected: string[];
  grep_result: string;
  preflight_passed: boolean;
  execution_ready: boolean;
  executed: boolean;
  guard_clean: boolean;
  hardened: boolean;
  rollback_plan: string;
}

const UNITS: DecommissionUnit[] = [
  {
    id: "unit-seed102",
    name: "Seed 102 Relocation to QA Corpus",
    state: "executed",
    files_affected: ["/wp-content/uploads/easel/seed-102/"],
    grep_result: "0 references remaining in production templates",
    preflight_passed: true,
    execution_ready: true,
    executed: true,
    guard_clean: true,
    hardened: false,
    rollback_plan: "Restore from backup /wp-content/backups/seed-102-YYYY-MM-DD.zip",
  },
  {
    id: "unit-runtime-import",
    name: "Runtime Import Rewrite",
    state: "preflight_passed",
    files_affected: ["includes/class-easel-runtime-import.php"],
    grep_result: "Legacy import class still referenced by 2 campaign routes",
    preflight_passed: true,
    execution_ready: false,
    executed: false,
    guard_clean: false,
    hardened: false,
    rollback_plan: "Revert commit and re-activate legacy import class",
  },
  {
    id: "unit-industry-templates",
    name: "INDUSTRY_TEMPLATES Deletion",
    state: "draft_scaffold",
    files_affected: ["data/industry-templates.json", "templates/industry/"],
    grep_result: "12 references in campaign generation pipeline",
    preflight_passed: false,
    execution_ready: false,
    executed: false,
    guard_clean: false,
    hardened: false,
    rollback_plan: "Restore templates from git history tag v0.9",
  },
  {
    id: "unit-industry-packs",
    name: "INDUSTRY_PACKS Deletion",
    state: "draft_scaffold",
    files_affected: ["data/industry-packs.json"],
    grep_result: "8 references in pack assembly worker",
    preflight_passed: false,
    execution_ready: false,
    executed: false,
    guard_clean: false,
    hardened: false,
    rollback_plan: "Restore from backup table industry_packs_backup",
  },
  {
    id: "unit-wrapper-conversion",
    name: "generateBrandArtDirection Wrapper Conversion",
    state: "preflight_passed",
    files_affected: ["includes/class-easel-brand-direction.php"],
    grep_result: "Wrapper matches new Source Pack contract",
    preflight_passed: true,
    execution_ready: false,
    executed: false,
    guard_clean: false,
    hardened: false,
    rollback_plan: "Re-enable old wrapper function signature",
  },
  {
    id: "unit-fallback-deactivation",
    name: "Legacy Fallback Deactivation",
    state: "execution_ready",
    files_affected: ["includes/fallback/legacy-render.php"],
    grep_result: "Fallback still serving 2.3% of requests",
    preflight_passed: true,
    execution_ready: true,
    executed: false,
    guard_clean: false,
    hardened: false,
    rollback_plan: "Re-enable fallback via feature flag legacy_fallback_on",
  },
];

export default function DecommissionPage() {
  const [units, setUnits] = useState<DecommissionUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUnit, setSelectedUnit] = useState<DecommissionUnit | null>(null);
  const [executeModal, setExecuteModal] = useState<DecommissionUnit | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setUnits(UNITS);
      setLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleExecute = () => {
    if (!executeModal) return;
    setUnits((prev) =>
      prev.map((u) =>
        u.id === executeModal.id
          ? { ...u, executed: true, guard_clean: true, state: "executed" }
          : u
      )
    );
    setExecuteModal(null);
    setSelectedUnit(null);
  };

  const executedCount = units.filter((u) => u.executed).length;
  const readyCount = units.filter((u) => u.execution_ready && !u.executed).length;

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Decommission"
        subtitle="Remove legacy runtime constructs: seed-102 relocation, import rewrite, template deletion, fallback deactivation, and post-decommission hardening."
      />

      {loading ? (
        <LoadingSpinner text="Loading decommission state..." />
      ) : (
        <>
          {/* Progress */}
          <div className="mb-6 bg-white rounded-lg border border-soft-grey p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-inter font-medium text-ink-black">
                Decommission Progress
              </span>
              <span className="text-xs font-inter text-metadata-grey">
                {executedCount} / {units.length} units
              </span>
            </div>
            <div className="w-full h-2 bg-paper rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all"
                style={{ width: `${(executedCount / units.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <HealthCard label="Executed" value={executedCount} status="pass" />
            <HealthCard label="Ready to Execute" value={readyCount} status={readyCount > 0 ? "warning" : "pass"} />
            <HealthCard label="Preflight Passed" value={units.filter((u) => u.preflight_passed && !u.executed && !u.execution_ready).length} />
            <HealthCard label="Draft Scaffold" value={units.filter((u) => !u.preflight_passed).length} />
          </div>

          {/* Unit cards */}
          <div className="grid grid-cols-1 gap-3">
            {units.map((unit) => (
              <div
                key={unit.id}
                className={`bg-white rounded-lg border p-4 transition-colors ${
                  selectedUnit?.id === unit.id ? "border-ink-black" : "border-soft-grey hover:border-metadata-grey/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-xs font-inter font-semibold text-ink-black">{unit.name}</h3>
                      <GateBadge state={unit.state} />
                    </div>
                    <p className="text-[10px] text-metadata-grey font-inter mb-2">ID: {unit.id}</p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                      <MiniCheck label="Preflight" pass={unit.preflight_passed} />
                      <MiniCheck label="Execution Ready" pass={unit.execution_ready} />
                      <MiniCheck label="Executed" pass={unit.executed} />
                      <MiniCheck label="Hardened" pass={unit.hardened} />
                    </div>

                    <div className="bg-paper rounded-lg p-2.5 border border-soft-grey mb-2">
                      <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide mb-1">
                        Files / Paths Affected
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {unit.files_affected.map((f) => (
                          <code key={f} className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-soft-grey text-metadata-grey">
                            {f}
                          </code>
                        ))}
                      </div>
                    </div>

                    <p className="text-[10px] text-metadata-grey font-inter">
                      <span className="font-semibold">Grep result:</span> {unit.grep_result}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      onClick={() => setSelectedUnit(selectedUnit?.id === unit.id ? null : unit)}
                      className="px-2.5 py-1.5 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
                    >
                      {selectedUnit?.id === unit.id ? "Close" : "Details"}
                    </button>
                    {unit.execution_ready && !unit.executed && (
                      <button
                        onClick={() => setExecuteModal(unit)}
                        className="px-2.5 py-1.5 rounded bg-red-600 text-white text-[10px] font-inter font-medium hover:bg-red-700 transition-colors whitespace-nowrap inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Execute
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                {selectedUnit?.id === unit.id && (
                  <div className="mt-4 pt-4 border-t border-soft-grey space-y-3">
                    <div>
                      <p className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1">
                        Rollback Plan
                      </p>
                      <p className="text-xs font-inter text-ink-black bg-paper rounded-lg p-3 border border-soft-grey">
                        {unit.rollback_plan}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-3.5 h-3.5 text-metadata-grey" />
                      <p className="text-[10px] text-metadata-grey font-inter">
                        Destructive action requires confirm phrase, named decision note, and audit log entry.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={!!executeModal}
        title={`Execute Decommission: ${executeModal?.name}`}
        message={`This destructive action will remove or rewrite legacy runtime constructs. Rollback plan: ${executeModal?.rollback_plan}. Regression must pass before execution is safe.`}
        confirmLabel="Execute Decommission"
        confirmVariant="danger"
        requireNote
        onConfirm={handleExecute}
        onCancel={() => setExecuteModal(null)}
      />
    </AdminLayout>
  );
}

function HealthCard({ label, value, status }: { label: string; value: number; status?: "pass" | "fail" | "warning" | "not_run" }) {
  return (
    <div className="bg-white rounded-lg border border-soft-grey p-4">
      <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <span className="text-lg font-inter font-semibold text-ink-black">{value}</span>
        {status && <StatusBadge status={status} size="sm" />}
      </div>
    </div>
  );
}

function MiniCheck({ label, pass }: { label: string; pass: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${pass ? "bg-green-50" : "bg-gray-50"}`}>
      {pass ? (
        <CheckCircle2 className="w-3 h-3 text-green-600 shrink-0" />
      ) : (
        <XCircle className="w-3 h-3 text-gray-400 shrink-0" />
      )}
      <span className={`text-[10px] font-inter ${pass ? "text-green-700" : "text-gray-400"}`}>{label}</span>
    </div>
  );
}