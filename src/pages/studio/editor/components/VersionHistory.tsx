import { useEffect, useState } from "react";
import { X, History, RotateCcw, GitCompare, Clock, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AssetVersion {
  id: number;
  version_number: number;
  snapshot: Record<string, unknown>;
  change_summary: string;
  created_at: string;
}

interface VersionHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  assetId: string | null;
  onRestore: (snapshot: Record<string, unknown>) => void;
  onCompare: (version: AssetVersion) => void;
}

export default function VersionHistory({ isOpen, onClose, assetId, onRestore, onCompare }: VersionHistoryProps) {
  const [versions, setVersions] = useState<AssetVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen || !assetId) return;
    async function fetchVersions() {
      const { data } = await supabase
        .from("studio_asset_versions")
        .select("*")
        .eq("asset_id", assetId)
        .order("version_number", { ascending: false });
      setVersions(data || []);
      setLoading(false);
    }
    fetchVersions();
  }, [isOpen, assetId]);

  function timeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[95vh] flex flex-col overflow-hidden mx-2 sm:mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-soft-grey shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center">
              <History className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">Version History</h2>
              <p className="text-xs text-metadata-grey font-inter">{versions.length} saved versions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Versions list */}
        <div className="flex-1 overflow-y-auto p-5">
          {!assetId ? (
            <div className="text-center py-8 text-metadata-grey text-sm font-inter">
              Save this asset first to start tracking versions.
            </div>
          ) : loading ? (
            <div className="text-center py-8 text-metadata-grey text-sm font-inter">Loading versions...</div>
          ) : versions.length === 0 ? (
            <div className="text-center py-8 text-metadata-grey text-sm font-inter">
              No versions yet. Save the asset to create your first version.
            </div>
          ) : (
            <div className="space-y-2">
              {versions.map((version) => {
                const isExpanded = expandedId === version.id;
                const snap = version.snapshot as Record<string, unknown> || {};
                return (
                  <div
                    key={version.id}
                    className={`rounded-lg border transition-all ${
                      isExpanded ? "border-easel-green/40 bg-paper/50" : "border-soft-grey hover:border-deep-charcoal/20"
                    }`}
                  >
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : version.id)}
                      className="w-full flex items-center gap-3 p-3 text-left"
                    >
                      <div className="w-7 h-7 rounded-full bg-ink-black text-white flex items-center justify-center text-[10px] font-inter font-bold shrink-0">
                        v{version.version_number}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-inter font-medium text-ink-black truncate">
                          {version.change_summary || `Version ${version.version_number}`}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-metadata-grey mt-0.5">
                          <Clock className="w-3 h-3" />
                          {formatDate(version.created_at)} · {timeAgo(version.created_at)}
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-metadata-grey shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-metadata-grey shrink-0" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-3 pb-3 pt-0">
                        <div className="ml-10 space-y-2">
                          <div className="p-2 rounded-md bg-white border border-soft-grey">
                            <p className="text-[10px] text-metadata-grey font-inter mb-1">Snapshot</p>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] font-inter">
                              <div className="flex justify-between">
                                <span className="text-metadata-grey">Template</span>
                                <span className="text-ink-black">{String(snap.templateFamily || "—")}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-metadata-grey">Color</span>
                                <span className="text-ink-black">{String(snap.colorMode || "—")}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-metadata-grey">Format</span>
                                <span className="text-ink-black">{String(snap.format || "—")}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-metadata-grey">Headline</span>
                                <span className="text-ink-black truncate max-w-[80px]">{String(snap.headline || "—")}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => onRestore(snap)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-ink-black text-white text-[10px] font-inter font-medium hover:bg-soft-black transition-colors"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Restore
                            </button>
                            <button
                              onClick={() => onCompare(version)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-soft-grey text-metadata-grey text-[10px] font-inter font-medium hover:border-deep-charcoal/30 hover:text-ink-black transition-colors"
                            >
                              <GitCompare className="w-3 h-3" />
                              Compare
                            </button>
                          </div>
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