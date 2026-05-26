import { WorkflowExecution, getTriggerLabel, getActionLabel } from "@/hooks/useWorkflowRules";
import { CheckCircle2, XCircle, Loader2, Clock, AlertCircle } from "lucide-react";

interface Props {
  executions: WorkflowExecution[];
  loading: boolean;
}

function statusIcon(status: string) {
  switch (status) {
    case "completed":
      return <CheckCircle2 className="w-3.5 h-3.5 text-easel-green" />;
    case "failed":
      return <XCircle className="w-3.5 h-3.5 text-red-500" />;
    case "running":
      return <Loader2 className="w-3.5 h-3.5 text-amber-500 animate-spin" />;
    default:
      return <Clock className="w-3.5 h-3.5 text-metadata-grey" />;
  }
}

function statusBadge(status: string) {
  switch (status) {
    case "completed":
      return "bg-easel-green/10 text-easel-green";
    case "failed":
      return "bg-red-50 text-red-600";
    case "running":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-soft-grey text-metadata-grey";
  }
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function ExecutionHistory({ executions, loading }: Props) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
        <span className="ml-2 text-xs text-metadata-grey font-inter">Loading history...</span>
      </div>
    );
  }

  if (executions.length === 0) {
    return (
      <div className="text-center py-8">
        <Clock className="w-5 h-5 text-metadata-grey mx-auto mb-2" />
        <p className="text-xs text-metadata-grey font-inter">No executions yet.</p>
        <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
          Rules will appear here once triggered.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {executions.slice(0, 20).map((exec) => (
        <div
          key={exec.id}
          className="flex items-start gap-2.5 p-3 bg-white rounded-lg border border-soft-grey"
        >
          <div className="mt-0.5 shrink-0">{statusIcon(exec.status)}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <span className="text-xs font-medium text-ink-black font-inter">
                {exec.rule?.name || `Rule #${exec.rule_id}`}
              </span>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusBadge(exec.status)}`}>
                {exec.status}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter flex-wrap">
              <span>{getTriggerLabel(exec.trigger_event)}</span>
              <span>·</span>
              <span>{exec.trigger_resource_type} #{exec.trigger_resource_id}</span>
              <span>·</span>
              <span>{timeAgo(exec.created_at)}</span>
            </div>
            {exec.error_message && (
              <div className="mt-1.5 flex items-start gap-1.5 p-1.5 bg-red-50 rounded-md">
                <AlertCircle className="w-3 h-3 text-red-500 shrink-0 mt-0.5" />
                <span className="text-[11px] text-red-600 font-inter">{exec.error_message}</span>
              </div>
            )}
            {exec.status === "completed" && exec.action_result && (
              <div className="mt-1.5 text-[11px] text-metadata-grey font-inter">
                {Object.entries(exec.action_result).map(([k, v]) => (
                  <span key={k} className="inline-block mr-3">
                    {k}: <span className="font-medium text-ink-black">{String(v)}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}