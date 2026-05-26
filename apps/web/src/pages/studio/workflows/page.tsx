import { useState } from "react";
import { Link } from "react-router-dom";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useWorkflowRules, WorkflowRule } from "@/hooks/useWorkflowRules";
import { useScheduledJobs } from "@/hooks/useScheduledJobs";
import { useSubscription } from "@/hooks/useSubscription";
import RuleList from "./components/RuleList";
import RuleEditor from "./components/RuleEditor";
import ExecutionHistory from "./components/ExecutionHistory";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import {
  ArrowLeft,
  Plus,
  Zap,
  Loader2,
  Building2,
  History,
  Settings,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

function WorkflowsPageContent() {
  const { organizationId } = useBrandConfig();
  const { effectivePlan } = useSubscription(organizationId);
  const isTeamPlan = effectivePlan === "Team" || effectivePlan === "Enterprise";

  const {
    rules,
    executions,
    loading,
    executionsLoading,
    error,
    refresh,
    createRule,
    updateRule,
    deleteRule,
    toggleRuleEnabled,
  } = useWorkflowRules(organizationId);

  const { jobs, loading: jobsLoading, processingCount } = useScheduledJobs(organizationId);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<typeof rules[number] | null>(null);
  const [activeTab, setActiveTab] = useState<"rules" | "history" | "scheduled">("rules");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  function handleEdit(rule: typeof rules[number]) {
    setEditingRule(rule);
    setEditorOpen(true);
  }

  function handleNew() {
    setEditingRule(null);
    setEditorOpen(true);
  }

  function handleCloseEditor() {
    setEditorOpen(false);
    setEditingRule(null);
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      await deleteRule(id);
    } finally {
      setDeletingId(null);
    }
  }

  const pendingJobs = jobs.filter((j) => j.status === "pending" || j.status === "running");
  const completedJobs = jobs.filter((j) => j.status === "completed" || j.status === "failed" || j.status === "cancelled");

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h1 className="font-garamond text-2xl font-semibold text-ink-black">Workflow Rules</h1>
              <p className="text-xs text-metadata-grey font-inter mt-0.5">
                Automate actions when events happen in your studio.
              </p>
            </div>
          </div>
        </div>

        {/* No org warning */}
        {!organizationId && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <Building2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-inter font-medium">Select an Organization</p>
              <p className="text-xs text-amber-700 font-inter mt-0.5">
                Workflow rules are scoped to an organization. Choose one from the navbar dropdown.
              </p>
            </div>
          </div>
        )}

        {/* Plan gate */}
        {organizationId && !isTeamPlan && (
          <div className="mb-6">
            <UpgradeBanner
              feature="Workflow automation"
              requiredPlan="Team"
              currentPlan={effectivePlan}
            />
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            {error}
          </div>
        )}

        {/* Tabs + Actions */}
        {organizationId && isTeamPlan && (
          <>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1">
                <button
                  onClick={() => setActiveTab("rules")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors ${
                    activeTab === "rules"
                      ? "bg-ink-black text-white"
                      : "text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  Rules
                  <span className="text-[10px] font-inter ml-0.5 opacity-70">({rules.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab("scheduled")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors ${
                    activeTab === "scheduled"
                      ? "bg-ink-black text-white"
                      : "text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Scheduled
                  {processingCount > 0 && (
                    <span className="ml-0.5 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] flex items-center justify-center animate-pulse">
                      {processingCount}
                    </span>
                  )}
                  <span className="text-[10px] font-inter ml-0.5 opacity-70">({pendingJobs.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab("history")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors ${
                    activeTab === "history"
                      ? "bg-ink-black text-white"
                      : "text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  History
                  <span className="text-[10px] font-inter ml-0.5 opacity-70">({executions.length})</span>
                </button>
              </div>

              {activeTab === "rules" && (
                <button
                  onClick={handleNew}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Rule
                </button>
              )}
            </div>

            {activeTab === "rules" ? (
              <RuleList
                rules={rules}
                loading={loading}
                onToggle={toggleRuleEnabled}
                onDelete={handleDelete}
                onEdit={handleEdit}
              />
            ) : activeTab === "scheduled" ? (
              <ScheduledJobsPanel jobs={jobs} loading={jobsLoading} rules={rules} />
            ) : (
              <ExecutionHistory executions={executions} loading={executionsLoading} />
            )}
          </>
        )}
      </main>

      {/* Editor Modal */}
      {editorOpen && organizationId && isTeamPlan && (
        <RuleEditor
          rule={editingRule}
          organizationId={organizationId}
          onSave={createRule}
          onUpdate={updateRule}
          onClose={handleCloseEditor}
        />
      )}
    </div>
  );
}

function ScheduledJobsPanel({ jobs, loading, rules }: { jobs: ReturnType<typeof useScheduledJobs>["jobs"]; loading: boolean; rules: WorkflowRule[] }) {
  const ruleMap = new Map(rules.map((r) => [r.id, r]));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 text-metadata-grey animate-spin" />
        <span className="ml-2 text-sm text-metadata-grey font-inter">Loading scheduled jobs...</span>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mb-3">
          <Clock className="w-5 h-5 text-metadata-grey" />
        </div>
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-1">No scheduled jobs</h3>
        <p className="text-xs text-metadata-grey font-inter max-w-xs">
          Create a time-based workflow rule to see scheduled jobs here. Jobs fire automatically when their time arrives.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => {
        const rule = ruleMap.get(job.rule_id);
        const isPending = job.status === "pending";
        const isRunning = job.status === "running";
        const isCompleted = job.status === "completed";
        const isFailed = job.status === "failed";

        return (
          <div
            key={job.id}
            className={`bg-white rounded-lg border transition-all ${
              isPending
                ? "border-soft-grey"
                : isRunning
                ? "border-amber-200 bg-amber-50/30"
                : isCompleted
                ? "border-emerald-200 bg-emerald-50/30"
                : "border-red-200 bg-red-50/30"
            }`}
          >
            <div className="p-4 flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isPending
                    ? "bg-slate-50"
                    : isRunning
                    ? "bg-amber-50"
                    : isCompleted
                    ? "bg-emerald-50"
                    : "bg-red-50"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : isFailed ? (
                  <XCircle className="w-4 h-4 text-red-600" />
                ) : isRunning ? (
                  <Loader2 className="w-4 h-4 text-amber-600 animate-spin" />
                ) : (
                  <Clock className="w-4 h-4 text-slate-400" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <h4 className="font-inter text-sm font-semibold text-ink-black">
                    {rule?.name || `Rule #${job.rule_id}`}
                  </h4>
                  <span
                    className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full font-inter ${
                      isPending
                        ? "bg-slate-100 text-slate-600"
                        : isRunning
                        ? "bg-amber-100 text-amber-700"
                        : isCompleted
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
                <p className="text-xs text-metadata-grey font-inter mb-1">
                  Trigger: {job.trigger_event.replace(/_/g, " ")}
                  {job.asset_id && <> · Asset #{job.asset_id}</>}
                </p>
                <div className="flex items-center gap-3 text-[11px] text-metadata-grey font-inter">
                  <span>
                    Scheduled: {new Date(job.scheduled_at).toLocaleString()}
                  </span>
                  {job.executed_at && (
                    <span>
                      Executed: {new Date(job.executed_at).toLocaleString()}
                    </span>
                  )}
                </div>
                {job.error_message && (
                  <p className="mt-1.5 text-[11px] text-red-600 font-inter bg-red-50 px-2 py-1 rounded">
                    {job.error_message}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function WorkflowsPage() {
  return (
    <BrandConfigProvider>
      <WorkflowsPageContent />
    </BrandConfigProvider>
  );
}