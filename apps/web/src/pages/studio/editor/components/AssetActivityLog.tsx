import { useState, useCallback, useRef, useEffect } from "react";
import {
  X,
  Clock,
  RefreshCw,
  Loader2,
  Save,
  Download,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Sparkles,
  Send,
  GitCommit,
  User,
  ChevronDown,
  ChevronUp,
  FileText,
  Image,
  Zap,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";
import { supabase } from "@/lib/supabase";

interface AuditLogEntry {
  id: number;
  organization_id: number;
  actor_id: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  resource_name: string | null;
  details: Record<string, unknown> | null;
  severity: string;
  created_at: string;
}

function transformAuditLog(row: Record<string, unknown>): AuditLogEntry {
  return {
    id: row.id as number,
    organization_id: row.organization_id as number,
    actor_id: row.actor_id as string,
    actor_role: row.actor_role as string,
    action: row.action as string,
    resource_type: row.resource_type as string,
    resource_id: (row.resource_id as string) || null,
    resource_name: (row.resource_name as string) || null,
    details:
      typeof row.details === "string"
        ? JSON.parse(row.details)
        : (row.details as Record<string, unknown>) || {},
    severity: (row.severity as string) || "info",
    created_at: row.created_at as string,
  };
}

interface AssetActivityLogProps {
  assetId: string | null;
  assetName?: string;
  isOpen: boolean;
  onClose: () => void;
}

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(date: string): string {
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function actionIcon(action: string) {
  if (action.includes("create")) return <FileText className="w-3.5 h-3.5" />;
  if (action.includes("update") || action.includes("save")) return <Save className="w-3.5 h-3.5" />;
  if (action.includes("export")) return <Download className="w-3.5 h-3.5" />;
  if (action.includes("approve")) return <ShieldCheck className="w-3.5 h-3.5" />;
  if (action.includes("reject")) return <XCircle className="w-3.5 h-3.5" />;
  if (action.includes("comment")) return <MessageSquare className="w-3.5 h-3.5" />;
  if (action.includes("generate") || action.includes("ai")) return <Sparkles className="w-3.5 h-3.5" />;
  if (action.includes("request")) return <Send className="w-3.5 h-3.5" />;
  if (action.includes("publish")) return <Zap className="w-3.5 h-3.5" />;
  return <GitCommit className="w-3.5 h-3.5" />;
}

function actionColor(action: string, severity: string): string {
  if (severity === "critical") return "bg-red-50 text-red-600 border-red-200";
  if (severity === "warning") return "bg-amber-50 text-amber-600 border-amber-200";
  if (action.includes("approve")) return "bg-emerald-50 text-emerald-600 border-emerald-200";
  if (action.includes("create")) return "bg-blue-50 text-blue-600 border-blue-200";
  if (action.includes("export")) return "bg-violet-50 text-violet-600 border-violet-200";
  if (action.includes("generate") || action.includes("ai")) return "bg-purple-50 text-purple-600 border-purple-200";
  if (action.includes("comment")) return "bg-sky-50 text-sky-600 border-sky-200";
  return "bg-paper text-metadata-grey border-soft-grey";
}

function humanizeAction(action: string): string {
  const map: Record<string, string> = {
    "asset.create": "Created asset",
    "asset.update": "Saved changes",
    "asset.export": "Exported asset",
    "asset.approve": "Approved asset",
    "asset.reject": "Rejected asset",
    "asset.comment": "Left a comment",
    "ai.generate": "Generated with AI",
    "template.apply": "Applied template",
    "asset.publish": "Published asset",
  };
  return map[action] || action.replace(/\./g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

function groupByDate(entries: AuditLogEntry[]): Array<{ label: string; items: AuditLogEntry[] }> {
  const groups: Record<string, AuditLogEntry[]> = {};
  const now = new Date();

  for (const entry of entries) {
    const d = new Date(entry.created_at);
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    if (isToday) {
      (groups["Today"] ||= []).push(entry);
      continue;
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      d.getDate() === yesterday.getDate() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      (groups["Yesterday"] ||= []).push(entry);
      continue;
    }

    const label = d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    (groups[label] ||= []).push(entry);
  }

  return Object.entries(groups).map(([label, items]) => ({ label, items }));
}

function ActivityItem({ entry, actorName }: { entry: AuditLogEntry; actorName: string }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails = entry.details && Object.keys(entry.details).length > 0;

  return (
    <div className="flex items-start gap-3 group">
      {/* Icon */}
      <div
        className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${actionColor(
          entry.action,
          entry.severity
        )}`}
      >
        {actionIcon(entry.action)}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="text-xs font-medium text-ink-black leading-snug">
              <span className="font-semibold">{actorName}</span>{" "}
              {humanizeAction(entry.action)}
              {entry.resource_name && (
                <span className="text-metadata-grey"> — {entry.resource_name}</span>
              )}
            </p>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-[10px] text-metadata-grey flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {timeAgo(entry.created_at)}
              </span>
              <span className="text-[10px] text-metadata-grey bg-paper px-1.5 py-0.5 rounded-full capitalize">
                {entry.actor_role}
              </span>
              {entry.severity !== "info" && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full capitalize ${
                    entry.severity === "critical"
                      ? "bg-red-50 text-red-600"
                      : "bg-amber-50 text-amber-600"
                  }`}
                >
                  {entry.severity}
                </span>
              )}
            </div>
          </div>
          {hasDetails && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-metadata-grey hover:text-ink-black transition-colors shrink-0 mt-0.5"
            >
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        {expanded && hasDetails && (
          <div className="mt-2 p-2.5 rounded-md bg-paper border border-soft-grey text-[11px] font-mono text-metadata-grey space-y-1">
            {Object.entries(entry.details || {}).map(([key, value]) => (
              <div key={key} className="flex gap-2">
                <span className="text-ink-black font-medium shrink-0">{key}:</span>
                <span className="truncate">
                  {typeof value === "string" ? value : JSON.stringify(value)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssetActivityLog({
  assetId,
  assetName,
  isOpen,
  onClose,
}: AssetActivityLogProps) {
  const {
    data: entries,
    loading,
    refresh: refetch,
    setData: setEntries,
  } = useSupabaseQuery<AuditLogEntry>({
    table: "studio_audit_log",
    eq: assetId ? { resource_type: "asset", resource_id: assetId } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    limit: 100,
    enabled: !!assetId,
    transform: transformAuditLog,
  });

  useSupabaseRealtime<AuditLogEntry>({
    table: "studio_audit_log",
    filter: assetId ? `resource_id=eq.${assetId}` : undefined,
    enabled: !!assetId,
    onInsert: (newEntry) => {
      setEntries((prev) => {
        if (prev.some((e) => e.id === newEntry.id)) return prev;
        return [newEntry, ...prev];
      });
    },
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const [actorCache, setActorCache] = useState<Record<string, string>>();

  // Resolve actor names from profiles / org members
  const resolveActorName = useCallback(
    async (actorId: string) => {
      if (actorCache[actorId]) return actorCache[actorId];
      if (actorId === "anonymous") return "Anonymous";

      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, display_name, email")
          .eq("id", actorId)
          .maybeSingle();

        if (profile) {
          const name =
            profile.display_name || profile.full_name || profile.email || actorId;
          setActorCache((prev) => ({ ...prev, [actorId]: name }));
          return name;
        }
      } catch {
        // ignore
      }

      setActorCache((prev) => ({ ...prev, [actorId]: actorId.slice(0, 8) }));
      return actorId.slice(0, 8);
    },
    [actorCache]
  );

  // Resolve names for all entries
  useEffect(() => {
    for (const entry of entries) {
      if (!actorCache[entry.actor_id]) {
        resolveActorName(entry.actor_id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  if (!isOpen) return null;

  const groups = groupByDate(entries);

  return (
    <div className="absolute top-14 right-3 z-40 w-80 max-h-[calc(100%-80px)] bg-white rounded-xl border border-soft-grey shadow-lg flex flex-col overflow-hidden animate-in slide-in-from-right-2 fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-soft-grey shrink-0">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-metadata-grey" />
          <div>
            <h3 className="text-xs font-semibold font-inter text-ink-black">Activity Log</h3>
            {assetName && (
              <p className="text-[10px] text-metadata-grey truncate max-w-[180px]">{assetName}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => refetch()}
            disabled={loading}
            className="w-7 h-7 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-5">
        {loading && entries.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 space-y-2">
            <Loader2 className="w-5 h-5 animate-spin text-metadata-grey" />
            <p className="text-xs text-metadata-grey font-inter">Loading activity…</p>
          </div>
        )}

        {!loading && entries.length === 0 && (
          <div className="text-center py-8">
            <Image className="w-8 h-8 text-soft-grey mx-auto mb-2" />
            <p className="text-xs text-metadata-grey font-medium">No activity yet</p>
            <p className="text-[11px] text-metadata-grey mt-1">
              Saves, exports, approvals, and AI generations will appear here.
            </p>
          </div>
        )}

        {groups.map((group) => (
          <div key={group.label}>
            <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-2 sticky top-0 bg-white py-1 z-10">
              {group.label}
            </h4>
            <div className="space-y-4">
              {group.items.map((entry) => (
                <ActivityItem
                  key={entry.id}
                  entry={entry}
                  actorName={actorCache[entry.actor_id] || "Loading…"}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="shrink-0 px-4 py-2 border-t border-soft-grey bg-paper/50">
        <p className="text-[10px] text-metadata-grey font-inter text-center">
          {entries.length} event{entries.length !== 1 ? "s" : ""} tracked
        </p>
      </div>
    </div>
  );
}