import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Trash2,
  RotateCcw,
  Clock,
  X,
  Loader2,
  WifiOff,
  Cloud,
  ArrowRight,
  HardDrive,
} from "lucide-react";
import { getAllDrafts, deleteDraft, type DraftRecord } from "@/lib/idbDraftCache";
import { useOffline } from "@/hooks/useOffline";

interface DraftManagerPanelProps {
  organizationId: string | number | null | undefined;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function DraftManagerPanel({ organizationId }: DraftManagerPanelProps) {
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const { pendingCount, isSyncing, isOnline } = useOffline();

  const loadDrafts = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getAllDrafts();
      const filtered = organizationId
        ? all.filter((d) => d.organizationId === String(organizationId))
        : all;
      setDrafts(filtered);
    } catch {
      setDrafts([]);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  async function handleDiscard(id: string) {
    await deleteDraft(id);
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  }

  const totalDrafts = drafts.length;

  return (
    <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      <button
        onClick={() => {
          if (!expanded) loadDrafts();
          setExpanded((v) => !v);
        }}
        className="w-full flex items-center justify-between p-4 hover:bg-paper/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <HardDrive className="w-4 h-4 text-easel-green" />
            {totalDrafts > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] bg-ink-black text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-white">
                {totalDrafts}
              </span>
            )}
          </div>
          <h3 className="font-inter text-sm font-medium text-ink-black">Local Drafts</h3>
        </div>
        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full">
              <WifiOff className="w-2.5 h-2.5" />
              Offline
            </span>
          )}
          {pendingCount > 0 && (
            <span className="flex items-center gap-1 text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-full">
              {isSyncing ? (
                <Loader2 className="w-2.5 h-2.5 animate-spin" />
              ) : (
                <Cloud className="w-2.5 h-2.5" />
              )}
              {pendingCount} pending
            </span>
          )}
          <ArrowRight
            className={`w-3.5 h-3.5 text-metadata-grey transition-transform ${expanded ? "rotate-90" : ""}`}
          />
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4">
          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
              <span className="text-xs text-metadata-grey">Loading drafts...</span>
            </div>
          ) : drafts.length === 0 ? (
            <div className="py-5 text-center">
              <FileText className="w-5 h-5 text-soft-grey mx-auto mb-1.5" />
              <p className="text-xs text-metadata-grey">No local drafts</p>
              <p className="text-[11px] text-metadata-grey mt-0.5">
                Drafts are auto-saved when you work offline.
              </p>
            </div>
          ) : (
            <div className="space-y-2 mt-1">
              {drafts.map((draft) => {
                const snap = draft.snapshot as Record<string, unknown>;
                const title = (snap.headline as string) || draft.title || "Untitled Draft";
                const isDraftAsset = draft.id.startsWith("draft-");
                const resumeTo = isDraftAsset
                  ? "/studio/editor"
                  : `/studio/editor?asset=${draft.id}`;

                return (
                  <div
                    key={draft.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-md bg-paper hover:bg-paper/80 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-md bg-white border border-soft-grey flex items-center justify-center shrink-0">
                      <FileText className="w-3.5 h-3.5 text-metadata-grey" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-ink-black truncate">
                          {title}
                        </span>
                        {isDraftAsset && (
                          <span className="text-[9px] text-metadata-grey bg-soft-grey/50 px-1 py-0.5 rounded">
                            unsaved
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Clock className="w-3 h-3 text-metadata-grey shrink-0" />
                        <span className="text-[10px] text-metadata-grey">
                          {formatDate(draft.updatedAt)}
                        </span>
                        {draft.organizationId && (
                          <span className="text-[9px] text-metadata-grey truncate">
                            org #{String(draft.organizationId).slice(0, 6)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        to={resumeTo}
                        state={{ draftSnapshot: draft.snapshot }}
                        className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-easel-green hover:bg-easel-green/10 transition-colors"
                        title="Resume editing"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => handleDiscard(draft.id)}
                        className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors"
                        title="Discard draft"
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
      )}
    </div>
  );
}