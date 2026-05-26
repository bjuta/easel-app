import { useState, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Activity,
  Lock,
  Unlock,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  HealthCard,
  GateBadge,
  StatusBadge,
  LoadingSpinner,
  EmptyState,
  ConfirmModal,
  LiveIndicator,
} from "../components/AdminComponents";
import { useLivePolling } from "@/hooks/useLivePolling";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";

interface RolloutPhase {
  id: string;
  label: string;
  state: string;
  health: string;
  route_enabled: boolean;
  observation_window_days: number;
  successful_routes: number;
  fallback_rate: number;
  blocker_rate: number;
  p0_p1_count: number;
  privacy_failures: number;
  checks: Array<{ id: string; label: string; status: "pass" | "fail" | "warning" | "not_run"; severity: string }>;
}

export default function RuntimeRolloutPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const {
    data: phases,
    loading,
    isLive,
    isStale,
    lastUpdated,
    pause,
    resume,
    refresh,
    paused,
  } = useLivePolling({
    fetcher: async () => {
      if (!org) return [];
      const { data, error } = await supabase
        .from("admin_rollout_phases")
        .select("*")
        .eq("organization_id", org.id)
        .order("id");
      if (error) throw error;
      return (data || []) as RolloutPhase[];
    },
    intervalMs: 4000,
  });

  const [selectedPhase, setSelectedPhase] = useState<RolloutPhase | null>(null);
  const [actionModal, setActionModal] = useState<{ phase: RolloutPhase; action: "activate" | "pause" | "rollback" } | null>(null);

  const handleAction = useCallback(async () => {
    if (!actionModal || !org) return;
    const { phase, action } = actionModal;
    let newState = phase.state;
    let newRouteEnabled = phase.route_enabled;
    if (action === "activate") { newState = "ready"; newRouteEnabled = true; }
    else if (action === "pause") { newState = "paused"; newRouteEnabled = false; }
    else if (action === "rollback") { newState = "rolled_back"; newRouteEnabled = false; }
    const { error } = await supabase
      .from("admin_rollout_phases")
      .update({ state: newState, route_enabled: newRouteEnabled })
      .eq("id", phase.id)
      .eq("organization_id", org.id);
    if (!error) {
      await supabase.from("admin_notifications").insert({
        module: "runtime-rollout",
        type: action === "rollback" ? "blocker" : "info",
        message: `Phase ${phase.label}: ${action} action executed`,
        read: false,
        organization_id: org.id,
      });
    }
    setActionModal(null);
    refresh();
  }, [actionModal, refresh, org]);

  const currentPhases = phases || [];
  const selected = selectedPhase
    ? currentPhases.find((p) => p.id === selectedPhase.id) || null
    : null;

  if (orgLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner text="Checking organization access..." />
        </div>
      </AdminLayout>
    );
  }

  if (!org) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <EmptyState
            title="Admin access required"
            message="You need to be an active admin or owner of an organization to access the admin modules. Contact your organization founder to request access."
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Runtime Rollout"
        subtitle="Safe migration from legacy runtime paths to Source Pack composer runtime. Percentage cutovers, telemetry, rollback monitors."
        status={
          <LiveIndicator
            isLive={isLive}
            isStale={isStale}
            lastUpdated={lastUpdated}
            onPause={pause}
            onResume={resume}
            onRefresh={refresh}
            paused={paused}
          />
        }
      />

      {loading && currentPhases.length === 0 ? (
        <LoadingSpinner text="Loading rollout state..." />
      ) : (
        <>
          {/* Timeline */}
          <div className="relative mb-8">
            <div className="absolute top-6 left-0 right-0 h-[2px] bg-soft-grey" />
            <div className="relative flex items-start justify-between">
              {currentPhases.map((phase, i) => {
                const active = ["ready", "complete"].includes(phase.state);
                const failed = phase.state === "rolled_back" || phase.state === "blocked";
                const isSelected = selected?.id === phase.id;
                return (
                  <button
                    key={phase.id}
                    onClick={() => setSelectedPhase(phase)}
                    className="flex flex-col items-center gap-2 z-10 group"
                  >
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors ${
                        failed
                          ? "bg-red-50 border-red-200 text-red-600"
                          : active
                          ? "bg-ink-black border-ink-black text-white"
                          : "bg-white border-soft-grey text-metadata-grey group-hover:border-metadata-grey"
                      } ${isSelected ? "ring-2 ring-offset-2 ring-ink-black/20" : ""}`}
                    >
                      {failed ? (
                        <RotateCcw className="w-4 h-4" />
                      ) : active ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <span className="text-[10px] font-inter font-bold">{i + 1}</span>
                      )}
                    </div>
                    <span className="text-[10px] font-inter font-medium text-ink-black text-center max-w-[80px] leading-tight">
                      {phase.label}
                    </span>
                    <GateBadge state={phase.state} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Phase detail */}
          {selected ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-garamond text-base font-semibold text-ink-black">{selected.label}</h3>
                  <p className="text-xs text-metadata-grey font-inter">Phase ID: {selected.id}</p>
                </div>
                <div className="flex items-center gap-2">
                  {selected.route_enabled ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-inter font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full">
                      <Unlock className="w-3 h-3" /> Route enabled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-inter font-medium text-metadata-grey bg-paper px-2 py-1 rounded-full">
                      <Lock className="w-3 h-3" /> Route disabled
                    </span>
                  )}
                </div>
              </div>

              {/* Telemetry cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <HealthCard label="Successful Routes" value={selected.successful_routes.toLocaleString()} />
                <HealthCard label="Fallback Rate" value={`${(selected.fallback_rate * 100).toFixed(2)}%`} status={selected.fallback_rate > 0.05 ? "warning" : "pass"} />
                <HealthCard label="Blocker Rate" value={`${(selected.blocker_rate * 100).toFixed(2)}%`} status={selected.blocker_rate > 0.03 ? "warning" : "pass"} />
                <HealthCard label="P0/P1 Count" value={selected.p0_p1_count} status={selected.p0_p1_count > 0 ? "fail" : "pass"} />
              </div>

              {/* Checks */}
              <div className="bg-white rounded-lg border border-soft-grey p-4">
                <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-3">
                  Phase Checks
                </h4>
                <div className="space-y-2">
                  {selected.checks.length === 0 ? (
                    <p className="text-xs text-metadata-grey font-inter">No checks for this phase yet.</p>
                  ) : (
                    selected.checks.map((c) => (
                      <div
                        key={c.id}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
                          c.status === "pass" ? "bg-green-50/50" : c.status === "fail" ? "bg-red-50/50" : "bg-amber-50/50"
                        }`}
                      >
                        {c.status === "pass" ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                        ) : c.status === "fail" ? (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        )}
                        <span className="text-xs font-inter text-ink-black flex-1">{c.label}</span>
                        <StatusBadge status={c.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {selected.state !== "complete" && selected.state !== "rolled_back" && (
                  <>
                    {!selected.route_enabled && (
                      <button
                        onClick={() => setActionModal({ phase: selected, action: "activate" })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-600 text-white text-xs font-inter font-medium hover:bg-green-700 transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Activate Route
                      </button>
                    )}
                    {selected.route_enabled && (
                      <button
                        onClick={() => setActionModal({ phase: selected, action: "pause" })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-inter font-medium hover:bg-amber-700 transition-colors whitespace-nowrap"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        Pause Route
                      </button>
                    )}
                    <button
                      onClick={() => setActionModal({ phase: selected, action: "rollback" })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-inter font-medium hover:bg-red-700 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Force Rollback
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              title="Select a rollout phase"
              message="Click any phase on the timeline above to view telemetry, checks, and available actions."
            />
          )}
        </>
      )}

      <ConfirmModal
        open={!!actionModal}
        title={
          actionModal?.action === "activate"
            ? "Activate Guarded Route"
            : actionModal?.action === "pause"
            ? "Pause Route"
            : "Force Rollback"
        }
        message={
          actionModal?.action === "activate"
            ? `Activating ${actionModal.phase.label} will begin serving the new runtime to users. Ensure the prior phase health report is clean.`
            : actionModal?.action === "pause"
            ? `Pausing ${actionModal.phase.label} will temporarily disable the route. Existing sessions will complete but new sessions will not enter this phase.`
            : `Rolling back ${actionModal.phase.label} will revert to the previous stable runtime. This is a disruptive action.`
        }
        confirmLabel={
          actionModal?.action === "activate" ? "Activate" : actionModal?.action === "pause" ? "Pause" : "Rollback"
        }
        confirmVariant={actionModal?.action === "rollback" ? "danger" : actionModal?.action === "pause" ? "warning" : "primary"}
        requireNote
        onConfirm={handleAction}
        onCancel={() => setActionModal(null)}
      />
    </AdminLayout>
  );
}