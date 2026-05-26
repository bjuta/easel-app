import { useState } from "react";
import { getChannelMeta, type PublishLog } from "@/hooks/usePublishConnectors";
import { ExternalLink, AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";

interface Props {
  logs: PublishLog[];
  loading: boolean;
}

const STATUS_ICONS: Record<string, React.ElementType> = {
  published: CheckCircle2,
  failed: AlertCircle,
  pending: Clock,
};

const STATUS_STYLES: Record<string, string> = {
  published: "text-emerald-700 bg-emerald-50 border-emerald-200",
  failed: "text-red-700 bg-red-50 border-red-200",
  pending: "text-amber-700 bg-amber-50 border-amber-200",
};

export default function PublishLogPanel({ logs, loading }: Props) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-8 text-center">
        <Loader2 className="w-5 h-5 text-metadata-grey animate-spin mx-auto" />
        <p className="text-xs text-metadata-grey font-inter mt-2">Loading publish history...</p>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-8 text-center">
        <i className="ri-share-forward-line text-2xl text-soft-grey block mb-2" />
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-1">No publishes yet</h3>
        <p className="text-xs text-metadata-grey font-inter max-w-sm mx-auto">
          Publish history will appear here once you push assets to connected channels.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between">
        <h3 className="font-inter text-sm font-semibold text-ink-black">Recent publishes</h3>
        <span className="text-xs text-metadata-grey font-inter">
          {logs.length} attempt{logs.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="divide-y divide-soft-grey">
        {logs.map((log) => {
          const Icon = STATUS_ICONS[log.status] || Clock;
          const style = STATUS_STYLES[log.status] || STATUS_STYLES.pending;
          const isExpanded = expandedId === log.id;

          return (
            <div key={log.id} className="px-5 py-3.5 hover:bg-paper/50 transition-colors">
              <button
                onClick={() => setExpandedId(isExpanded ? null : log.id)}
                className="w-full flex items-center gap-3 text-left"
              >
                <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${style}`}>
                  <Icon className="w-3 h-3" />
                  {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                </span>
                <span className="text-xs font-inter text-ink-black flex-1 min-w-0 truncate">
                  Asset #{log.asset_id}
                </span>
                {log.post_url && (
                  <a
                    href={log.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-metadata-grey hover:text-easel-green transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <span className="text-[11px] text-metadata-grey font-inter shrink-0">
                  {new Date(log.created_at).toLocaleDateString()}
                </span>
              </button>

              {isExpanded && (
                <div className="mt-2 pl-12 space-y-1">
                  {log.platform_post_id && (
                    <p className="text-[11px] text-metadata-grey font-inter">
                      Platform post ID: <span className="font-mono text-ink-black">{log.platform_post_id}</span>
                    </p>
                  )}
                  {log.published_format && (
                    <p className="text-[11px] text-metadata-grey font-inter">
                      Format: <span className="text-ink-black capitalize">{log.published_format}</span>
                    </p>
                  )}
                  {log.error_message && (
                    <p className="text-[11px] text-red-600 font-inter">Error: {log.error_message}</p>
                  )}
                  {log.post_url && (
                    <p className="text-[11px] font-inter">
                      <a
                        href={log.post_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-easel-green hover:underline"
                      >
                        View published post
                      </a>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}