import { useState, useEffect, useCallback } from "react";
import { CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { AiGatewayService, type AiArtifact } from "@/lib/easel-api/ai-gateway";

interface AISuggestionReviewPanelProps {
  jobId: string;
  onReview?: (artifact: AiArtifact, status: "approved" | "rejected") => void;
}

export default function AISuggestionReviewPanel({
  jobId,
  onReview,
}: AISuggestionReviewPanelProps) {
  const [artifacts, setArtifacts] = useState<AiArtifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchArtifacts = useCallback(async () => {
    setLoading(true);
    const result = await AiGatewayService.getJobArtifacts(jobId);
    if (result.error) {
      setError(result.error);
    } else {
      setArtifacts(result.data ?? []);
      setError(null);
    }
    setLoading(false);
  }, [jobId]);

  useEffect(() => {
    fetchArtifacts();
  }, [fetchArtifacts]);

  async function handleReview(artifactId: string, status: "approved" | "rejected") {
    setUpdating(artifactId);
    const result = await AiGatewayService.updateArtifactReview(artifactId, status);
    if (!result.error && result.data) {
      setArtifacts((prev) =>
        prev.map((a) => (a.id === artifactId ? { ...a, reviewStatus: status } : a))
      );
      onReview?.(result.data, status);
    }
    setUpdating(null);
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-4 bg-white border border-soft-grey rounded-lg">
        <Loader2 className="w-4 h-4 text-easel-green animate-spin" />
        <span className="text-xs font-inter text-metadata-grey">Loading suggestions...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
        <AlertCircle className="w-4 h-4 text-red-500" />
        <span className="text-xs font-inter text-red-600">{error}</span>
      </div>
    );
  }

  if (artifacts.length === 0) {
    return (
      <div className="p-4 bg-white border border-soft-grey rounded-lg">
        <p className="text-xs font-inter text-metadata-grey">No AI suggestions available for review.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {artifacts.map((artifact) => (
        <div
          key={artifact.id}
          className={`bg-white border rounded-lg p-4 ${
            artifact.reviewStatus === "approved"
              ? "border-easel-green/40 bg-easel-green/5"
              : artifact.reviewStatus === "rejected"
              ? "border-red-200 bg-red-50"
              : "border-soft-grey"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {artifact.reviewStatus === "approved" && (
                <CheckCircle2 className="w-4 h-4 text-easel-green" />
              )}
              {artifact.reviewStatus === "rejected" && (
                <XCircle className="w-4 h-4 text-red-500" />
              )}
              {artifact.reviewStatus === "needs_review" && (
                <AlertCircle className="w-4 h-4 text-yellow-500" />
              )}
              <span className="text-xs font-medium font-inter text-ink-black capitalize">
                {artifact.artifactType.replace("_", " ")}
              </span>
              <span className="text-[10px] font-inter text-metadata-grey">
                {String(artifact.provenanceJson?.provider ?? "unknown")} / {String(artifact.provenanceJson?.model ?? "default")}
              </span>
            </div>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                artifact.reviewStatus === "approved"
                  ? "bg-easel-green/10 text-easel-green"
                  : artifact.reviewStatus === "rejected"
                  ? "bg-red-100 text-red-600"
                  : "bg-yellow-100 text-yellow-600"
              }`}
            >
              {artifact.reviewStatus.replace("_", " ")}
            </span>
          </div>

          <pre className="text-[11px] font-inter text-metadata-grey bg-paper rounded-md p-3 overflow-x-auto max-h-48">
            {JSON.stringify(artifact.payloadJson, null, 2)}
          </pre>

          {artifact.reviewStatus === "needs_review" && (
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => handleReview(artifact.id, "approved")}
                disabled={updating === artifact.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-medium font-inter bg-easel-green text-white hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                {updating === artifact.id ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                Approve
              </button>
              <button
                onClick={() => handleReview(artifact.id, "rejected")}
                disabled={updating === artifact.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-medium font-inter text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
              >
                <XCircle className="w-3 h-3" />
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}