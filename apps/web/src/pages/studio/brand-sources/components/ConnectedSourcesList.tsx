import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Loader2,
  ChevronRight,
  RefreshCw,
  Settings,
  Unlink,
  ExternalLink,
  Activity,
} from "lucide-react";
import type { Connector } from "../types";

const STATUS_STYLES: Record<string, string> = {
  healthy: "text-emerald-700 bg-emerald-50",
  syncing: "text-blue-700 bg-blue-50",
  needs_review: "text-amber-700 bg-amber-50",
  failed: "text-red-700 bg-red-50",
  expired: "text-stone-600 bg-stone-100",
  disconnected: "text-stone-500 bg-stone-100",
};

const STATUS_LABELS: Record<string, string> = {
  healthy: "Healthy",
  syncing: "Syncing",
  needs_review: "Needs review",
  failed: "Failed",
  expired: "Expired",
  disconnected: "Disconnected",
};

interface ConnectedSourcesListProps {
  connectors: Connector[];
  onView: (connector: Connector) => void;
  onSync: (connector: Connector) => void;
  onSettings: (connector: Connector) => void;
  onDisconnect: (connector: Connector) => void;
  onHealthCheck?: (connector: Connector) => void;
  healthCheckingIds?: (string | number)[];
}

export default function ConnectedSourcesList({
  connectors,
  onView,
  onSync,
  onSettings,
  onDisconnect,
  onHealthCheck,
  healthCheckingIds,
}: ConnectedSourcesListProps) {
  if (connectors.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-8 text-center">
        <Unlink className="w-8 h-8 text-soft-grey mx-auto mb-3" />
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-1">
          No connected sources yet
        </h3>
        <p className="text-xs text-metadata-grey font-inter max-w-sm mx-auto">
          Connect a website, upload files, or import a spreadsheet to start
          building your brand intelligence.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between">
        <h3 className="font-inter text-sm font-semibold text-ink-black">
          Connected sources
        </h3>
        <span className="text-xs text-metadata-grey font-inter">
          {connectors.length} source{connectors.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="divide-y divide-soft-grey">
        {connectors.map((connector) => (
          <div
            key={connector.id}
            className="px-5 py-4 flex items-center gap-4 hover:bg-paper/50 transition-colors group"
          >
            <div
              className={`w-2 h-2 rounded-full shrink-0 ${
                connector.status === "healthy"
                  ? "bg-emerald-500"
                  : connector.status === "syncing"
                  ? "bg-blue-500"
                  : connector.status === "needs_review"
                  ? "bg-amber-500"
                  : "bg-red-400"
              }`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-sm font-medium text-ink-black font-inter truncate">
                  {connector.display_name || connector.connector_type}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    STATUS_STYLES[connector.status] || STATUS_STYLES.healthy
                  }`}
                >
                  {(() => {
                    const icons: Record<string, typeof CheckCircle2> = {
                      healthy: CheckCircle2,
                      syncing: Loader2,
                      needs_review: AlertCircle,
                      failed: XCircle,
                      expired: Clock,
                      disconnected: XCircle,
                    };
                    const SIcon = icons[connector.status] || CheckCircle2;
                    return (
                      <SIcon
                        className={`w-3 h-3 ${
                          connector.status === "syncing" ? "animate-spin" : ""
                        }`}
                      />
                    );
                  })()}
                  {STATUS_LABELS[connector.status] || connector.status}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-metadata-grey font-inter">
                <span className="capitalize">{connector.connector_type}</span>
                <span className="w-1 h-1 rounded-full bg-soft-grey" />
                <span>{connector.items_found} items found</span>
                {connector.last_synced_at && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-soft-grey" />
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {(() => {
                        const diff =
                          Date.now() -
                          new Date(connector.last_synced_at).getTime();
                        const m = Math.floor(diff / 60000);
                        if (m < 60) return `${m}m ago`;
                        const h = Math.floor(m / 60);
                        if (h < 24) return `${h}h ago`;
                        return `${Math.floor(h / 24)}d ago`;
                      })()}
                    </span>
                  </>
                )}
                {connector.last_health_checked_at && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-soft-grey" />
                    <span className="flex items-center gap-1" title="Last health check">
                      <Activity className="w-3 h-3" />
                      {(() => {
                        const diff =
                          Date.now() -
                          new Date(connector.last_health_checked_at).getTime();
                        const m = Math.floor(diff / 60000);
                        if (m < 60) return `${m}m ago`;
                        const h = Math.floor(m / 60);
                        if (h < 24) return `${h}h ago`;
                        return `${Math.floor(h / 24)}d ago`;
                      })()}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onView(connector)}
                className="w-7 h-7 rounded-md hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
                title="View details"
              >
                <ExternalLink className="w-3.5 h-3.5 text-metadata-grey" />
              </button>
              <button
                onClick={() => onHealthCheck?.(connector)}
                disabled={healthCheckingIds?.includes(connector.id)}
                className="w-7 h-7 rounded-md hover:bg-soft-grey/50 flex items-center justify-center transition-colors disabled:opacity-50"
                title="Check health"
              >
                {healthCheckingIds?.includes(connector.id) ? (
                  <Loader2 className="w-3.5 h-3.5 text-metadata-grey animate-spin" />
                ) : (
                  <Activity className="w-3.5 h-3.5 text-metadata-grey" />
                )}
              </button>
              <button
                onClick={() => onSync(connector)}
                className="w-7 h-7 rounded-md hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
                title="Re-scan"
              >
                <RefreshCw className="w-3.5 h-3.5 text-metadata-grey" />
              </button>
              <button
                onClick={() => onSettings(connector)}
                className="w-7 h-7 rounded-md hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
                title="Settings"
              >
                <Settings className="w-3.5 h-3.5 text-metadata-grey" />
              </button>
              <button
                onClick={() => onDisconnect(connector)}
                className="w-7 h-7 rounded-md hover:bg-red-50 flex items-center justify-center transition-colors"
                title="Disconnect"
              >
                <Unlink className="w-3.5 h-3.5 text-metadata-grey hover:text-red-500" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}