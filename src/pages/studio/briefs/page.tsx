import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useBriefRequests } from "@/hooks/useBriefRequests";
import { hasPlanAtLeast, useSubscription } from "@/hooks/useSubscription";
import { supabase } from "@/lib/supabase";
import BriefList from "./components/BriefList";
import BriefIntakeForm from "./components/BriefIntakeForm";
import BriefDetail from "./components/BriefDetail";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import {
  ArrowLeft,
  FileText,
  Plus,
  Building2,
  Loader2,
} from "lucide-react";

function BriefsPageContent() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { organizationId } = useBrandConfig();
  const { effectivePlan } = useSubscription(organizationId);
  const isTeamPlan = hasPlanAtLeast(effectivePlan, "team");

  const {
    briefs,
    loading,
    error,
    briefCounts,
    refresh,
    createBrief,
    updateBrief,
    deleteBrief,
    approveBrief,
    rejectBrief,
  } = useBriefRequests(organizationId);

  const [statusFilter, setStatusFilter] = useState("all");
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);

  const selectedBrief = id ? briefs.find((b) => String(b.id) === id) : null;

  async function handleCreateBrief(brief: Parameters<typeof createBrief>[0]) {
    setSubmitting(true);
    try {
      await createBrief(brief);
      setIntakeOpen(false);
    } catch (e) {
      console.error(e);
    }
    setSubmitting(false);
  }

  async function handleApprove(briefId: number) {
    setApprovingId(briefId);
    try {
      const session = await supabase.auth.getSession();
      const approverId = session.data.session?.user?.id || "";
      await approveBrief(briefId, approverId);
    } catch (e) {
      console.error(e);
    }
    setApprovingId(null);
  }

  async function handleReject(briefId: number, reason: string) {
    setRejectingId(briefId);
    try {
      const session = await supabase.auth.getSession();
      const approverId = session.data.session?.user?.id || "";
      await rejectBrief(briefId, reason, approverId);
    } catch (e) {
      console.error(e);
    }
    setRejectingId(null);
  }

  async function handleStatusChange(briefId: number, status: string) {
    try {
      await updateBrief(briefId, { status });
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-[1400px] mx-auto px-4 md:px-6 py-6">
        {/* Breadcrumb */}
        <div className="mb-5">
          <button
            onClick={() => navigate("/studio")}
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-3 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center">
                <FileText className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h1 className="font-garamond text-2xl font-semibold text-ink-black">
                  Creative Briefs
                </h1>
                <p className="text-xs text-metadata-grey font-inter mt-0.5">
                  Manage content requests from teams across your organization.
                </p>
              </div>
            </div>
            {organizationId && isTeamPlan && (
              <button
                onClick={() => setIntakeOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-black/80 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                New Brief
              </button>
            )}
          </div>
        </div>

        {/* No org warning */}
        {!organizationId && (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <Building2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-inter font-medium">Select an Organization</p>
              <p className="text-xs text-amber-700 font-inter mt-0.5">
                Briefs are scoped to an organization. Choose one from the navbar dropdown.
              </p>
            </div>
          </div>
        )}

        {/* Plan gate */}
        {organizationId && !isTeamPlan && (
          <div className="mb-5">
            <UpgradeBanner
              feature="Creative briefs"
              requiredPlan="Team"
              currentPlan={effectivePlan}
            />
          </div>
        )}

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            {error}
          </div>
        )}

        {/* Quick stats */}
        {organizationId && isTeamPlan && !loading && (
          <div className="flex items-center gap-2 md:gap-3 mb-5 overflow-x-auto pb-1">
            {[
              { label: "Submitted", count: briefCounts.submitted, bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
              { label: "In Progress", count: briefCounts.in_progress, bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
              { label: "Approved", count: briefCounts.approved, bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
              { label: "Rejected", count: briefCounts.rejected, bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
              { label: "Completed", count: briefCounts.completed, bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200" },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${stat.border} ${stat.bg} min-w-fit flex-shrink-0`}
              >
                <span className={`text-xs font-inter font-semibold ${stat.text}`}>
                  {stat.count}
                </span>
                <span className="text-[11px] font-inter text-metadata-grey">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Main content */}
        {organizationId && isTeamPlan && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-5 h-5 text-metadata-grey animate-spin" />
                <span className="ml-2 text-sm text-metadata-grey font-inter">Loading briefs...</span>
              </div>
            ) : (
              <BriefList
                briefs={briefs}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                onApprove={handleApprove}
                onReject={(id) => handleReject(id, "")}
                onDelete={deleteBrief}
                approvingId={approvingId}
                rejectingId={rejectingId}
              />
            )}
          </>
        )}
      </main>

      {/* Intake form modal */}
      <BriefIntakeForm
        isOpen={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        onSubmit={handleCreateBrief}
        submitting={submitting}
      />

      {/* Detail modal */}
      {selectedBrief && (
        <BriefDetail
          brief={selectedBrief}
          onClose={() => navigate("/studio/briefs")}
          onApprove={handleApprove}
          onReject={handleReject}
          onStatusChange={handleStatusChange}
          onAssign={(id, userId) => {
            // handled inside BriefDetail via assignBrief, but we refresh here
            console.log("Assigned brief", id, "to", userId);
          }}
          approving={approvingId === selectedBrief.id}
          rejecting={rejectingId === selectedBrief.id}
        />
      )}
    </div>
  );
}

export default function BriefsPage() {
  return (
    <BrandConfigProvider>
      <BriefsPageContent />
    </BrandConfigProvider>
  );
}
