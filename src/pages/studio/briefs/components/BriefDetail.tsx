import { useState } from "react";
import {
  X,
  CheckCircle2,
  FileText,
  User,
  Mail,
  Building2,
  Calendar,
  Tag,
  Clock,
  ArrowLeft,
  Edit3,
  Loader2,
  AlertCircle,
  UserCheck,
  ChevronDown,
} from "lucide-react";
import type { BriefRequest } from "@/hooks/useBriefRequests";
import { useTeamCapacity } from "@/hooks/useTeamCapacity";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

interface BriefDetailProps {
  brief: BriefRequest;
  onClose: () => void;
  onApprove: (id: number) => void;
  onReject: (id: number, reason: string) => void;
  onStatusChange: (id: number, status: string) => void;
  onAssign: (id: number, userId: string | null) => void;
  approving: boolean;
  rejecting: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  in_progress: "In Progress",
  approved: "Approved",
  rejected: "Rejected",
  completed: "Completed",
};

const PRIORITY_COLORS: Record<string, { bg: string; text: string }> = {
  low: { bg: "bg-slate-50", text: "text-slate-600" },
  medium: { bg: "bg-amber-50", text: "text-amber-600" },
  high: { bg: "bg-orange-50", text: "text-orange-600" },
  urgent: { bg: "bg-red-50", text: "text-red-600" },
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function BriefDetail({
  brief,
  onClose,
  onApprove,
  onReject,
  onStatusChange,
  onAssign,
  approving,
  rejecting,
}: BriefDetailProps) {
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const { organizationId } = useBrandConfig();
  const { members, assignBrief } = useTeamCapacity(organizationId);

  const priorityStyle = PRIORITY_COLORS[brief.priority] || PRIORITY_COLORS.medium;

  const assignedMember = members.find((m) => m.id === brief.assigned_to);

  async function handleAssign(userId: string | null) {
    await assignBrief(brief.id, userId);
    onAssign(brief.id, userId);
    setAssignOpen(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-soft-grey px-5 py-4 flex items-center justify-between rounded-t-xl z-10">
          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center">
              <FileText className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <h2 className="text-sm font-inter font-semibold text-ink-black">
                Brief #{brief.id}
              </h2>
              <p className="text-[11px] text-metadata-grey font-inter">
                {STATUS_LABELS[brief.status] || brief.status}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-5">
          {/* Meta row */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2.5 py-1 rounded-md text-[11px] font-inter font-medium ${priorityStyle.bg} ${priorityStyle.text}`}>
              {brief.priority} priority
            </span>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-inter font-medium bg-soft-grey/50 text-metadata-grey">
              {brief.format_requested}
            </span>
            {brief.due_date && (
              <span className="px-2.5 py-1 rounded-md text-[11px] font-inter font-medium bg-sky-50 text-sky-600 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Due {new Date(brief.due_date).toLocaleDateString()}
              </span>
            )}
            {brief.asset_id && (
              <span className="px-2.5 py-1 rounded-md text-[11px] font-inter font-medium bg-emerald-50 text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Asset #{brief.asset_id} linked
              </span>
            )}
          </div>

          {/* Assignment block */}
          <div className="bg-paper rounded-lg p-4 border border-soft-grey">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-inter font-medium text-metadata-grey flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                Assignment
              </h3>
              <div className="relative">
                <button
                  onClick={() => setAssignOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black hover:bg-paper transition-colors"
                >
                  {assignedMember ? (
                    <>
                      <div className="w-5 h-5 rounded-full bg-violet-100 flex items-center justify-center text-[9px] font-inter font-semibold text-violet-700">
                        {getInitials(assignedMember.full_name || "TM")}
                      </div>
                      <span className="max-w-[120px] truncate">{assignedMember.full_name || "Team Member"}</span>
                    </>
                  ) : (
                    <span className="text-metadata-grey">Unassigned</span>
                  )}
                  <ChevronDown className="w-3 h-3 text-metadata-grey" />
                </button>
                {assignOpen && (
                  <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl border border-soft-grey shadow-xl z-20 py-1">
                    <button
                      onClick={() => handleAssign(null)}
                      className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:bg-paper transition-colors"
                    >
                      Unassigned
                    </button>
                    <div className="border-t border-soft-grey/50 my-1" />
                    {members.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => handleAssign(m.id)}
                        className={`w-full text-left px-3 py-2 text-xs font-inter flex items-center gap-2 hover:bg-paper transition-colors ${
                          brief.assigned_to === m.id ? "bg-violet-50 text-violet-700 font-medium" : "text-ink-black"
                        }`}
                      >
                        <div className="w-6 h-6 rounded-full bg-soft-grey/40 flex items-center justify-center text-[9px] font-inter font-semibold text-metadata-grey">
                          {getInitials(m.full_name || "TM")}
                        </div>
                        <span className="truncate">{m.full_name || m.email || "Team Member"}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {assignedMember && (
              <div className="mt-2 flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
                <span>Assigned {brief.assigned_at ? new Date(brief.assigned_at).toLocaleDateString() : "recently"}</span>
                <span className="text-soft-grey">·</span>
                <span className="capitalize">{assignedMember.role}</span>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <h1 className="text-lg font-garamond font-semibold text-ink-black mb-1">
              {brief.title}
            </h1>
          </div>

          {/* Description */}
          {brief.description && (
            <div className="bg-paper rounded-lg p-4 border border-soft-grey">
              <h3 className="text-xs font-inter font-medium text-metadata-grey mb-2 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Description & Requirements
              </h3>
              <p className="text-sm font-inter text-ink-black whitespace-pre-wrap leading-relaxed">
                {brief.description}
              </p>
            </div>
          )}

          {/* Requester info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-2.5 bg-paper rounded-lg p-3 border border-soft-grey">
              <User className="w-4 h-4 text-metadata-grey shrink-0" />
              <div>
                <p className="text-[10px] text-metadata-grey font-inter">Requested by</p>
                <p className="text-xs font-inter font-medium text-ink-black">{brief.requester_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 bg-paper rounded-lg p-3 border border-soft-grey">
              <Mail className="w-4 h-4 text-metadata-grey shrink-0" />
              <div>
                <p className="text-[10px] text-metadata-grey font-inter">Email</p>
                <p className="text-xs font-inter font-medium text-ink-black">{brief.requester_email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 bg-paper rounded-lg p-3 border border-soft-grey">
              <Building2 className="w-4 h-4 text-metadata-grey shrink-0" />
              <div>
                <p className="text-[10px] text-metadata-grey font-inter">Team</p>
                <p className="text-xs font-inter font-medium text-ink-black">
                  {brief.requester_team || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-paper rounded-lg p-4 border border-soft-grey">
            <h3 className="text-xs font-inter font-medium text-metadata-grey mb-3 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Timeline
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-inter">
                <div className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                <span className="text-metadata-grey">Submitted:</span>
                <span className="text-ink-black">
                  {new Date(brief.created_at).toLocaleString()}
                </span>
              </div>
              {brief.approved_at && (
                <div className="flex items-center gap-2 text-xs font-inter">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-metadata-grey">
                    {brief.status === "rejected" ? "Rejected" : "Approved"}:
                  </span>
                  <span className="text-ink-black">
                    {new Date(brief.approved_at).toLocaleString()}
                  </span>
                </div>
              )}
              {brief.assigned_to && assignedMember && (
                <div className="flex items-center gap-2 text-xs font-inter">
                  <div className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                  <span className="text-metadata-grey">Assigned to:</span>
                  <span className="text-ink-black">{assignedMember.full_name || assignedMember.email || "Team Member"}</span>
                </div>
              )}
              {brief.rejection_reason && (
                <div className="flex items-start gap-2 text-xs font-inter mt-1">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                  <div className="bg-red-50 rounded-md px-3 py-2 border border-red-100 text-red-700">
                    <span className="font-medium">Reason:</span> {brief.rejection_reason}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Status transitions */}
          {brief.status !== "rejected" && (
            <div className="bg-paper rounded-lg p-4 border border-soft-grey">
              <h3 className="text-xs font-inter font-medium text-metadata-grey mb-3">
                Update Status
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                {brief.status === "submitted" && (
                  <>
                    <button
                      onClick={() => onStatusChange(brief.id, "in_progress")}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-inter font-medium hover:bg-amber-100 transition-colors"
                    >
                      Mark In Progress
                    </button>
                    <button
                      onClick={() => onApprove(brief.id)}
                      disabled={approving}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-inter font-medium hover:bg-emerald-100 transition-colors disabled:opacity-50 flex items-center gap-1"
                    >
                      {approving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                      Approve & Create Asset
                    </button>
                    <button
                      onClick={() => setShowRejectForm(true)}
                      disabled={rejecting}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-inter font-medium hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </>
                )}
                {brief.status === "in_progress" && (
                  <>
                    <button
                      onClick={() => onApprove(brief.id)}
                      disabled={approving}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-inter font-medium hover:bg-emerald-100 transition-colors disabled:opacity-50 flex items-center gap-1"
                    >
                      {approving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                      Approve & Create Asset
                    </button>
                    <button
                      onClick={() => setShowRejectForm(true)}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-inter font-medium hover:bg-red-100 transition-colors"
                    >
                      Reject
                    </button>
                  </>
                )}
                {brief.status === "approved" && (
                  <button
                    onClick={() => onStatusChange(brief.id, "completed")}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 text-xs font-inter font-medium hover:bg-slate-100 transition-colors"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Reject form */}
          {showRejectForm && (
            <div className="bg-red-50 rounded-lg p-4 border border-red-100">
              <h3 className="text-xs font-inter font-medium text-red-700 mb-2">
                Rejection Reason
              </h3>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-red-200 text-xs font-inter text-ink-black focus:outline-none focus:border-red-400 resize-none bg-white"
                placeholder="Explain why this brief is being rejected..."
              />
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() => {
                    if (rejectReason.trim()) {
                      onReject(brief.id, rejectReason);
                      setShowRejectForm(false);
                      setRejectReason("");
                    }
                  }}
                  disabled={rejecting || !rejectReason.trim()}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-inter font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {rejecting ? "Rejecting..." : "Confirm Rejection"}
                </button>
                <button
                  onClick={() => {
                    setShowRejectForm(false);
                    setRejectReason("");
                  }}
                  className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-inter font-medium hover:bg-red-100 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}