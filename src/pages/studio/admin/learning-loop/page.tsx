import { useState, useCallback } from "react";
import {
  BrainCircuit,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Activity,
  Play,
  Pause,
  RefreshCw,
  ChevronDown,
  Zap,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  HealthCard,
  StatusBadge,
  LoadingSpinner,
  EmptyState,
  ConfirmModal,
  LiveIndicator,
} from "../components/AdminComponents";
import { useLivePolling } from "@/hooks/useLivePolling";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";

interface LearningStatus {
  editor_telemetry: { state: string; events_count: number; error_count: number };
  per_brand_learner: { state: string; last_run: string };
  global_aggregator: { state: string; active: boolean };
  privacy_audit: { state: string; pass: boolean };
  learned_bias_rows: number;
  blockers: Array<{ id: string; label: string; status: "pass" | "fail" | "warning"; severity: string }>;
}

export default function LearningLoopPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const {
    data: status,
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
      if (!org) return null;
      try {
        const { data, error } = await supabase
          .from("admin_learning_loop")
          .select("*")
          .eq("id", 1)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (error) throw error;
        if (!data) return null;
        return {
          editor_telemetry: data.editor_telemetry as LearningStatus["editor_telemetry"],
          per_brand_learner: data.per_brand_learner as LearningStatus["per_brand_learner"],
          global_aggregator: data.global_aggregator as LearningStatus["global_aggregator"],
          privacy_audit: data.privacy_audit as LearningStatus["privacy_audit"],
          learned_bias_rows: data.learned_bias_rows,
          blockers: (data.blockers || []) as LearningStatus["blockers"],
        } as LearningStatus;
      } catch (e) {
        console.warn("admin_learning_loop table not available; returning empty state.", e);
        return null;
      }
    },
    intervalMs: 15000,
  });

  const [globalModal, setGlobalModal] = useState(false);

  const handleGlobalToggle = useCallback(async () => {
    if (!status || !org) return;
    const newActive = !status.global_aggregator.active;
    try {
      const { error } = await supabase
        .from("admin_learning_loop")
        .update({
          global_aggregator: { ...status.global_aggregator, active: newActive, state: newActive ? "ready" : "draft" },
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1)
        .eq("organization_id", org.id);
      if (!error) {
        try {
          await supabase.from("admin_notifications").insert({
            module: "learning-loop",
            type: "info",
            message: `Global aggregator ${newActive ? "activated" : "deactivated"} by founder`,
            read: false,
            organization_id: org.id,
          });
        } catch (e) {
          console.warn("admin_notifications table not available.", e);
        }
      }
    } catch (e) {
      console.warn("admin_learning_loop table not available.", e);
    }
    setGlobalModal(false);
    refresh();
  }, [status, refresh, org]);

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

  // Compute simplified health score
  let health = 100;
  if (status) {
    if (status.editor_telemetry.error_count > 0) health -= 15;
    if (!status.privacy_audit.pass) health -= 25;
    if (status.blockers.some((b) => b.status === "fail")) health -= 20;
    if (!status.global_aggregator.active) health -= 10;
    if (status.per_brand_learner.state !== "ready") health -= 10;
    if (health < 0) health = 0;
  }

  const failingBlockers = status?.blockers.filter((b) => b.status === "fail") || [];
  const warningBlockers = status?.blockers.filter((b) => b.status === "warning") || [];

  const issues = [
    ...(status && status.editor_telemetry.error_count > 0
      ? [{
          id: "telemetry-errors",
          label: `${status.editor_telemetry.error_count} telemetry error${status.editor_telemetry.error_count > 1 ? "s" : ""}`,
          action: "Run Telemetry Guard",
          actionFn: undefined as (() => void) | undefined,
        }]
      : []),
    ...(status && !status.privacy_audit.pass
      ? [{
          id: "privacy-fail",
          label: "Privacy audit failed — global learning is blocked",
          action: "View Rules",
          actionFn: undefined,
        }]
      : []),
    ...failingBlockers.map((b) => ({
      id: b.id,
      label: b.label,
      action: "Review",
      actionFn: undefined,
    })),
    ...warningBlockers.map((b) => ({
      id: b.id,
      label: b.label,
      action: undefined,
      actionFn: undefined,
    })),
  ];

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Learning Loop"
        subtitle="Composer telemetry, per-brand learner, global aggregation, and privacy gate."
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

      {loading && !status ? (
        <LoadingSpinner text="Loading learning loop state..." />
      ) : !status ? (
        <EmptyState
          title="No learning loop data"
          message="Learning loop status has not been initialized for this organization."
        />
      ) : (
        <div className="space-y-6">
          {/* Health Score */}
          <div className="bg-white rounded-lg border border-soft-grey p-5">
            <div className="flex items-center gap-3 mb-4">
              <BrainCircuit className="w-5 h-5 text-ink-black" />
              <h2 className="text-sm font-inter font-semibold text-ink-black">Composer Health Score</h2>
              <span
                className={`ml-auto text-2xl font-inter font-bold ${
                  health >= 80 ? "text-green-600" : health >= 50 ? "text-amber-600" : "text-red-600"
                }`}
              >
                {health}
              </span>
            </div>
            <div className="h-2 bg-paper rounded-full overflow-hidden mb-4">
              <div
                className={`h-full rounded-full transition-all ${
                  health >= 80 ? "bg-green-500" : health >= 50 ? "bg-amber-500" : "bg-red-500"
                }`}
                style={{ width: `${health}%` }}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <HealthCard
                label="Telemetry"
                value={status.editor_telemetry.error_count > 0 ? `${status.editor_telemetry.error_count} errors` : "Healthy"}
                status={status.editor_telemetry.error_count > 0 ? "warning" : "pass"}
              />
              <HealthCard
                label="Learner"
                value={status.per_brand_learner.state}
                status={status.per_brand_learner.state === "ready" ? "pass" : "warning"}
              />
              <HealthCard
                label="Privacy"
                value={status.privacy_audit.pass ? "Pass" : "Blocked"}
                status={status.privacy_audit.pass ? "pass" : "fail"}
              />
              <HealthCard
                label="Global"
                value={status.global_aggregator.active ? "Active" : "Paused"}
                status={status.global_aggregator.active ? "pass" : "not_run"}
              />
            </div>
          </div>

          {/* Issues */}
          {issues.length > 0 && (
            <div className="bg-white rounded-lg border border-red-200 p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <h3 className="text-sm font-inter font-semibold text-ink-black">
                  {issues.length} Active Issue{issues.length > 1 ? "s" : ""}
                </h3>
              </div>
              <div className="space-y-2">
                {issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="flex items-center justify-between rounded-lg bg-paper border border-soft-grey px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      <p className="text-xs font-inter text-ink-black">{issue.label}</p>
                    </div>
                    {issue.action && (
                      <button
                        className="px-2.5 py-1 rounded-md bg-ink-black text-white text-[10px] font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
                      >
                        {issue.action}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="bg-white rounded-lg border border-soft-grey p-5">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-ink-black" />
              <h3 className="text-sm font-inter font-semibold text-ink-black">Actions</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setGlobalModal(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                  status.global_aggregator.active
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-green-600 text-white hover:bg-green-700"
                }`}
              >
                {status.global_aggregator.active ? (
                  <>
                    <Pause className="w-3.5 h-3.5" /> Pause Global Aggregator
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" /> Activate Global Aggregator
                  </>
                )}
              </button>
              <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap">
                <RefreshCw className="w-3.5 h-3.5" /> Run Telemetry Guard
              </button>
              <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap">
                <Activity className="w-3.5 h-3.5" /> Run Learner Dry Run
              </button>
            </div>
          </div>

          {/* Privacy Rules Summary */}
          <div className="bg-white rounded-lg border border-soft-grey p-5">
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-4 h-4 text-ink-black" />
              <h3 className="text-sm font-inter font-semibold text-ink-black">Privacy Rules</h3>
              <StatusBadge status={status.privacy_audit.pass ? "pass" : "fail"} size="sm" />
            </div>
            <div className="space-y-1">
              {[
                "No raw source payloads in global learning",
                "No source URLs, customer names, or tenant-identifying metadata",
                "Abstracted atom behavior only after audit passes",
                "Founder approval required for non-zero global learned weights",
              ].map((rule, i) => (
                <div key={i} className="flex items-start gap-2 rounded-lg bg-paper border border-soft-grey px-3 py-2">
                  <Lock className="w-3.5 h-3.5 text-metadata-grey shrink-0 mt-0.5" />
                  <p className="text-xs font-inter text-ink-black">{rule}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={globalModal}
        title={status?.global_aggregator.active ? "Deactivate Global Aggregator" : "Activate Global Aggregator"}
        message={
          status?.global_aggregator.active
            ? "Deactivating the global aggregator will stop all global weight updates. Per-brand learning will continue unaffected."
            : "Activating the global aggregator will apply learned weights across all brands. Privacy audit must pass first."
        }
        confirmLabel={status?.global_aggregator.active ? "Deactivate" : "Activate"}
        confirmVariant={status?.global_aggregator.active ? "warning" : "primary"}
        requireNote
        onConfirm={handleGlobalToggle}
        onCancel={() => setGlobalModal(false)}
      />
    </AdminLayout>
  );
}