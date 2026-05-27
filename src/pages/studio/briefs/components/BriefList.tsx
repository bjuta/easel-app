import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Clock, Mail, User, Building2, ArrowRight, FileText, CheckCircle2, XCircle, Loader2, Trash2, Edit3, UserCheck } from "lucide-react";

export interface BriefRequest {
  id: number;
  organization_id: number;
  requester_name: string;
  requester_email: string;
  requester_team: string | null;
  title: string;
  description: string | null;
  format_requested: string;
  campaign_id: number | null;
  due_date: string | null;
  priority: string;
  status: string;
  asset_id: number | null;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string | null;
  assigned_to: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string; icon: React.ElementType }> = {
  submitted: { bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200", icon: FileText },
  in_progress: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", icon: Clock },
  approved: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", icon: CheckCircle2 },
  rejected: { bg: "bg-red-50", text: "text-red-700", border: "border-red-200", icon: XCircle },
  completed: { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200", icon: CheckCircle2 },
};

const PRIORITY_STYLES: Record<string, string> = {
  low: "text-slate-600 bg-slate-50",
  medium: "text-amber-600 bg-amber-50",
  high: "text-orange-600 bg-orange-50",
  urgent: "text-red-600 bg-red-50",
};

interface BriefListProps {
  briefs: BriefRequest[];
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onDelete: (id: number) => void;
  approvingId: number | null;
  rejectingId: number | null;
}

export default function BriefList({
  briefs,
  statusFilter,
  onStatusFilterChange,
  onApprove,
  onReject,
  onDelete,
  approvingId,
  rejectingId,
}: BriefListProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = briefs
    .filter((b) => (statusFilter === "all" ? true : b.status === statusFilter))
    .filter(
      (b) =>
        searchQuery === "" ||
        b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.requester_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.description && b.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

  const tabs = [
    { key: "all", label: "All" },
    { key: "submitted", label: "Submitted" },
    { key: "in_progress", label: "In Progress" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <div>
      {/* Filter bar */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center bg-white rounded-lg border border-soft-grey p-1">
          {tabs.map((tab) => {
            const count = tab.key === "all" ? briefs.length : briefs.filter((b) => b.status === tab.key).length;
            return (
              <button
                key={tab.key}
                onClick={() => onStatusFilterChange(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors ${
                  statusFilter === tab.key
                    ? "bg-ink-black text-white"
                    : "text-metadata-grey hover:text-ink-black"
                }`}
              >
                {tab.label}
                <span className="ml-1.5 text-[10px] opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <input
          type="text"
          placeholder="Search briefs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-easel-green w-48"
        />
      </div>

      {/* Briefs grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-soft-grey">
          <FileText className="w-8 h-8 text-soft-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-inter">No briefs found</p>
          <p className="text-xs text-metadata-grey/70 font-inter mt-1">
            {searchQuery ? "Try adjusting your search" : "Brief requests will appear here"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((brief) => {
            const statusStyle = STATUS_STYLES[brief.status] || STATUS_STYLES.submitted;
            const StatusIcon = statusStyle.icon;
            const priorityClass = PRIORITY_STYLES[brief.priority] || PRIORITY_STYLES.medium;

            return (
              <div
                key={brief.id}
                className="bg-white rounded-xl border border-soft-grey p-5 hover:shadow-sm transition-shadow cursor-pointer group"
                onClick={() => navigate(`/studio/briefs/${brief.id}`)}
              >
                <div className="flex items-start justify-between mb-3">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-inter font-medium uppercase tracking-wide border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                  >
                    <StatusIcon className="w-3 h-3" />
                    {brief.status.replace("_", " ")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {brief.assigned_to && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-inter font-medium bg-sky-50 text-sky-700 border border-sky-200">
                        <UserCheck className="w-3 h-3" />
                        Assigned
                      </span>
                    )}
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-inter font-medium uppercase tracking-wide ${priorityClass}`}
                    >
                      {brief.priority}
                    </span>
                  </div>
                </div>

                <h3 className="text-sm font-inter font-semibold text-ink-black mb-1.5 leading-snug">
                  {brief.title}
                </h3>
                {brief.description && (
                  <p className="text-xs text-metadata-grey font-inter mb-3 line-clamp-2">
                    {brief.description}
                  </p>
                )}

                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
                    <User className="w-3 h-3 shrink-0" />
                    {brief.requester_name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
                    <Mail className="w-3 h-3 shrink-0" />
                    {brief.requester_email}
                  </div>
                  {brief.requester_team && (
                    <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
                      <Building2 className="w-3 h-3 shrink-0" />
                      {brief.requester_team}
                    </div>
                  )}
                  {brief.due_date && (
                    <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
                      <Calendar className="w-3 h-3 shrink-0" />
                      Due {new Date(brief.due_date).toLocaleDateString()}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-soft-grey">
                  {brief.status === "submitted" && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onApprove(brief.id);
                        }}
                        disabled={approvingId === brief.id}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-inter font-medium hover:bg-emerald-100 transition-colors disabled:opacity-50"
                      >
                        {approvingId === brief.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onReject(brief.id);
                        }}
                        disabled={rejectingId === brief.id}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-inter font-medium hover:bg-red-100 transition-colors disabled:opacity-50"
                      >
                        {rejectingId === brief.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        Reject
                      </button>
                    </>
                  )}
                  {brief.status === "approved" && brief.asset_id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/studio/editor?id=${brief.asset_id}`);
                      }}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 text-xs font-inter font-medium hover:bg-violet-100 transition-colors"
                    >
                      <Edit3 className="w-3 h-3" />
                      Open Asset
                    </button>
                  )}
                  {brief.status === "approved" && !brief.asset_id && (
                    <span className="flex-1 text-center text-[11px] text-metadata-grey font-inter">
                      Approved (no asset created)
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(brief.id);
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}