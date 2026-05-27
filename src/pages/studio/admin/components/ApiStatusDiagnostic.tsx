import { useState, useEffect, useCallback } from "react";
import { Activity, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { easelApiConfig } from "@/lib/easel-api/config";
import { checkApiHealth, getLastApiHealthCheck } from "@/lib/easel-api/health";
import { getLastFailedApiRequest } from "@/lib/easel-api/http";

export default function ApiStatusDiagnostic() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "checking" | "connected" | "unavailable">("idle");
  const [error, setError] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const check = useCallback(async () => {
    setStatus("checking");
    setError(null);
    try {
      const result = await checkApiHealth();
      if (result?.ok) {
        setStatus("connected");
      } else {
        setStatus("unavailable");
        setError("Health check returned non-OK");
      }
    } catch (err) {
      setStatus("unavailable");
      setError(err instanceof Error ? err.message : "Unknown error");
    }
    setCheckedAt(new Date());
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const statusLabel =
    status === "connected"
      ? "Connected"
      : status === "unavailable"
      ? "Unavailable"
      : status === "checking"
      ? "Checking..."
      : "Idle";

  const statusColor =
    status === "connected"
      ? "text-green-700 bg-green-50 border-green-200"
      : status === "unavailable"
      ? "text-red-700 bg-red-50 border-red-200"
      : "text-metadata-grey bg-paper border-soft-grey";

  const lastHealthCheck = getLastApiHealthCheck();
  const lastFailedRequest = getLastFailedApiRequest();

  return (
    <div className="border border-dashed border-soft-grey rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-paper/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-metadata-grey" />
          <span className="text-[10px] font-inter font-medium uppercase tracking-wider text-metadata-grey">
            API Status
          </span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-inter font-medium border ${statusColor}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status === "connected"
                  ? "bg-green-600"
                  : status === "unavailable"
                  ? "bg-red-600"
                  : status === "checking"
                  ? "bg-amber-500 animate-pulse"
                  : "bg-metadata-grey"
              }`}
            />
            {statusLabel}
          </span>
        </div>
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-metadata-grey" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-metadata-grey" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-3 space-y-2 border-t border-dashed border-soft-grey pt-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            <span className="text-[10px] font-inter text-metadata-grey">Current Environment</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {import.meta.env.MODE}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.transport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">API URL</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right truncate">
              {easelApiConfig.apiBaseUrl}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">App URL</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right truncate">
              {easelApiConfig.appUrl}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Mode</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.isHttpTransport ? "HTTP" : "Supabase"}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Org Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.organizationsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Brands Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.brandsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Brand Sources Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.brandSourcesTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Assets Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.assetsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Design Schools Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.designSchoolsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Templates Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.templatesTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Specimens Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.specimensTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Campaigns Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.campaignsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Generation Jobs Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.generationJobsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Review Queue Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.reviewQueueTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Exports Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.exportsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Export Rendering Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.exportRenderingTransport}
            </span>
            <span className="text-[10px] font-inter text-metadata-grey">Source Sync Jobs Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.sourceSyncJobsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">DNA Jobs Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.dnaJobsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Specimen Batch Jobs Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.specimenBatchJobsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Campaign Generation Jobs Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.campaignGenerationJobsTransport}
            </span>

            <span className="text-[10px] font-inter text-metadata-grey">Artwork Generation Jobs Transport</span>
            <span className="text-[10px] font-inter font-medium text-ink-black text-right">
              {easelApiConfig.artworkGenerationJobsTransport}
            </span>
          </div>

          <div className="border-t border-dashed border-soft-grey pt-2 space-y-1">
            <p className="text-[10px] font-inter uppercase tracking-wider text-metadata-grey">Staging Checklist</p>
            <p className="text-[10px] font-inter text-ink-black">
              API Base URL: <span className="font-medium">{easelApiConfig.apiBaseUrl}</span>
            </p>
            <p className="text-[10px] font-inter text-ink-black">
              Transport flags: <span className="font-medium">configured per service</span>
            </p>
            <p className="text-[10px] font-inter text-ink-black">
              Last API health check:{" "}
              <span className="font-medium">
                {lastHealthCheck
                  ? `${lastHealthCheck.checkedAt} (${lastHealthCheck.ok ? "ok" : `failed: ${lastHealthCheck.error || "unknown"}`})`
                  : "not checked yet"}
              </span>
            </p>
            <p className="text-[10px] font-inter text-ink-black break-all">
              Last failed request:{" "}
              <span className="font-medium">
                {lastFailedRequest
                  ? `${lastFailedRequest.endpoint} [${lastFailedRequest.statusCode ?? "no-status"}] ${lastFailedRequest.errorMessage || "unknown error"}`
                  : "none recorded"}
              </span>
            </p>
          </div>

          {checkedAt && (
            <p className="text-[9px] font-inter text-metadata-grey">
              Last checked: {checkedAt.toLocaleTimeString()}
            </p>
          )}

          {error && (
            <p className="text-[9px] font-inter text-red-600 bg-red-50 rounded px-2 py-1">
              {error}
            </p>
          )}

          <button
            onClick={check}
            disabled={status === "checking"}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[9px] font-inter font-medium border border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-50"
          >
            {status === "checking" && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
            Re-check
          </button>
        </div>
      )}
    </div>
  );
}
