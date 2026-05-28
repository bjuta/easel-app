import { useState, useEffect, useCallback } from "react";
import { Loader2, CheckCircle2, XCircle, AlertCircle, Clock } from "lucide-react";
import { AiGatewayService, type AiJob, type AiJobStatus } from "@/lib/easel-api/ai-gateway";

interface AIJobStatusPanelProps {
  jobId: string;
  onComplete?: (job: AiJob) => void;
  onError?: (error: string) => void;
  pollInterval?: number;
}

function statusIcon(status: AiJobStatus) {
  switch (status) {
    case "queued":
      return <Clock className="w-4 h-4 text-metadata-grey" />;
    case "running":
      return <Loader2 className="w-4 h-4 text-easel-green animate-spin" />;
    case "succeeded":
      return <CheckCircle2 className="w-4 h-4 text-easel-green" />;
    case "failed":
      return <XCircle className="w-4 h-4 text-red-500" />;
    case "cancelled":
      return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    default:
      return <Clock className="w-4 h-4 text-metadata-grey" />;
  }
}

function statusLabel(status: AiJobStatus) {
  const labels: Record<AiJobStatus, string> = {
    queued: "Queued",
    running: "Generating...",
    succeeded: "Complete",
    failed: "Failed",
    cancelled: "Cancelled",
  };
  return labels[status] ?? status;
}

function statusColor(status: AiJobStatus) {
  const colors: Record<AiJobStatus, string> = {
    queued: "text-metadata-grey",
    running: "text-easel-green",
    succeeded: "text-easel-green",
    failed: "text-red-500",
    cancelled: "text-yellow-500",
  };
  return colors[status] ?? "text-metadata-grey";
}

export default function AIJobStatusPanel({
  jobId,
  onComplete,
  onError,
  pollInterval = 3000,
}: AIJobStatusPanelProps) {
  const [job, setJob] = useState<AiJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJob = useCallback(async () => {
    const result = await AiGatewayService.getJob(jobId);
    if (result.error) {
      setError(result.error);
      onError?.(result.error);
      return;
    }
    if (result.data) {
      setJob(result.data);
      if (result.data.status === "succeeded") {
        onComplete?.(result.data);
      }
      if (result.data.status === "failed" && result.data.errorJson?.message) {
        onError?.(String(result.data.errorJson.message));
      }
    }
    setLoading(false);
  }, [jobId, onComplete, onError]);

  useEffect(() => {
    fetchJob();
    const interval = setInterval(fetchJob, pollInterval);
    return () => clearInterval(interval);
  }, [fetchJob, pollInterval]);

  if (loading && !job) {
    return (
      <div className="flex items-center gap-2 p-3 bg-white border border-soft-grey rounded-lg">
        <Loader2 className="w-4 h-4 text-easel-green animate-spin" />
        <span className="text-xs font-inter text-metadata-grey">Loading job status...</span>
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
        <XCircle className="w-4 h-4 text-red-500" />
        <span className="text-xs font-inter text-red-600">{error}</span>
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="bg-white border border-soft-grey rounded-lg p-3">
      <div className="flex items-center gap-2 mb-2">
        {statusIcon(job.status)}
        <span className={`text-xs font-medium font-inter ${statusColor(job.status)}`}>
          {statusLabel(job.status)}
        </span>
        <span className="text-[10px] text-metadata-grey font-inter ml-auto">
          {job.providerKey ?? "stub"} / {job.modelKey ?? "default"}
        </span>
      </div>
      {job.errorJson && (
        <div className="text-[11px] text-red-500 font-inter mt-1">
          {typeof job.errorJson.message === "string" ? job.errorJson.message : "An error occurred"}
        </div>
      )}
      {job.status === "running" && (
        <div className="w-full h-1 bg-soft-grey rounded-full mt-2 overflow-hidden">
          <div className="h-full bg-easel-green rounded-full animate-pulse" style={{ width: "60%" }} />
        </div>
      )}
    </div>
  );
}