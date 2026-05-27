import { useState } from "react";
import { getChannelMeta, type PublishConnector } from "@/hooks/usePublishConnectors";
import {
  X,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Hash,
  FileText,
  Rocket,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  connectors: PublishConnector[];
  assetId: number;
  assetTitle: string;
  onPublish: (connectorId: number, assetId: number, options: Record<string, unknown>) => Promise<{
    success: boolean;
    postId?: string;
    url?: string;
    error?: string;
  }>;
}

export default function PublishDrawer({
  isOpen,
  onClose,
  connectors,
  assetId,
  assetTitle,
  onPublish,
}: Props) {
  const [selectedConnector, setSelectedConnector] = useState<number | null>(null);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [result, setResult] = useState<{
    connectorId: number;
    success: boolean;
    url?: string;
    error?: string;
  } | null>(null);
  const [wpStatus, setWpStatus] = useState("publish");

  if (!isOpen) return null;

  const activeConnectors = connectors.filter((c) => c.status === "connected");

  const handlePublish = async (connectorId: number) => {
    setPublishingId(connectorId);
    setResult(null);

    const connector = connectors.find((c) => c.id === connectorId);
    const options: Record<string, unknown> = {};

    if (connector?.channel_key === "wordpress") {
      options.post_type = "posts";
      options.publish_status = wpStatus;
    }

    const res = await onPublish(connectorId, assetId, options);

    setResult({
      connectorId,
      success: res.success,
      url: res.url,
      error: res.error,
    });
    setPublishingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center pointer-events-none">
      <div className="absolute inset-0 bg-black/20 pointer-events-auto" onClick={onClose} />
      <div className="relative bg-white w-full sm:w-[440px] sm:rounded-xl sm:mx-4 sm:my-8 rounded-t-xl max-h-[90vh] overflow-y-auto pointer-events-auto shadow-xl border border-soft-grey">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
              <Rocket className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink-black font-inter">Publish Asset</h3>
              <p className="text-[11px] text-metadata-grey font-inter truncate max-w-[260px]">{assetTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-metadata-grey" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5">
          {activeConnectors.length === 0 ? (
            <div className="text-center py-6">
              <i className="ri-plug-line text-2xl text-soft-grey block mb-2" />
              <h4 className="text-sm font-semibold text-ink-black font-inter mb-1">No channels connected</h4>
              <p className="text-xs text-metadata-grey font-inter max-w-xs mx-auto mb-4">
                Connect a publish channel first to distribute this asset.
              </p>
              <button
                onClick={() => {
                  onClose();
                  window.REACT_APP_NAVIGATE?.("/studio/publish-connectors");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors"
              >
                Go to Publish Connectors
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* WordPress options */}
              {selectedConnector !== null &&
                connectors.find((c) => c.id === selectedConnector)?.channel_key === "wordpress" && (
                  <div className="p-3 bg-paper rounded-lg border border-soft-grey space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-ink-black font-inter">
                      <FileText className="w-3.5 h-3.5 text-metadata-grey" />
                      WordPress publish status
                    </label>
                    <select
                      value={wpStatus}
                      onChange={(e) => setWpStatus(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    >
                      <option value="publish">Publish immediately</option>
                      <option value="draft">Save as draft</option>
                      <option value="private">Private</option>
                      <option value="pending">Pending review</option>
                    </select>
                  </div>
                )}

              {activeConnectors.map((conn) => {
                const meta = getChannelMeta(conn.channel_key);
                const isSelected = selectedConnector === conn.id;
                const isPublishing = publishingId === conn.id;
                const res = result?.connectorId === conn.id ? result : null;

                return (
                  <div
                    key={conn.id}
                    className={`rounded-xl border p-4 transition-all ${
                      isSelected ? "border-easel-green bg-emerald-50/30" : "border-soft-grey bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-paper flex items-center justify-center">
                        <i className={`${meta.icon} text-base ${meta.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-ink-black font-inter truncate">
                          {conn.display_name || meta.label}
                        </h4>
                        <p className="text-[10px] text-metadata-grey font-inter">{meta.label}</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedConnector(isSelected ? null : conn.id);
                          setResult(null);
                        }}
                        className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors font-inter ${
                          isSelected
                            ? "bg-easel-green text-white"
                            : "bg-soft-grey/40 text-metadata-grey hover:text-ink-black"
                        }`}
                      >
                        {isSelected ? "Selected" : "Select"}
                      </button>
                    </div>

                    {isSelected && !res && (
                      <button
                        onClick={() => handlePublish(conn.id)}
                        disabled={isPublishing}
                        className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors disabled:opacity-50"
                      >
                        {isPublishing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Rocket className="w-3.5 h-3.5" />
                        )}
                        {isPublishing ? "Publishing..." : `Publish to ${meta.label}`}
                      </button>
                    )}

                    {res && (
                      <div
                        className={`mt-2 p-2.5 rounded-lg border flex items-start gap-2 ${
                          res.success
                            ? "bg-emerald-50 border-emerald-200"
                            : "bg-red-50 border-red-200"
                        }`}
                      >
                        {res.success ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-[11px] font-inter leading-relaxed ${
                              res.success ? "text-emerald-800" : "text-red-700"
                            }`}
                          >
                            {res.success
                              ? `Published successfully to ${meta.label}.`
                              : res.error || "Publish failed"}
                          </p>
                          {res.url && (
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-easel-green hover:underline font-inter mt-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              View post
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
