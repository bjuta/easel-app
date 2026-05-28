import { useState, useEffect, useCallback, useMemo } from "react";
import {
  History,
  Search,
  Filter,
  Download,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  ShieldAlert,
  Info,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ProfileService } from "@/lib/easel-api";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { humanizeAction, actionIcon, severityColor, type AuditAction, type AuditSeverity, type AuditResourceType } from "@/lib/auditLog";

interface AuditLogEvent {
  id: number;
  actor_id: string;
  actor_role: string;
  action: AuditAction;
  resource_type: AuditResourceType;
  resource_id: string | null;
  resource_name: string | null;
  severity: AuditSeverity;
  details: Record<string, unknown>;
  created_at: string;
  actor_name?: string;
}

const ACTION_OPTIONS: { label: string; value: string }[] = [
  { label: "All actions", value: "" },
  { label: "Asset Create", value: "asset.create" },
  { label: "Asset Update", value: "asset.update" },
  { label: "Asset Delete", value: "asset.delete" },
  { label: "Asset Export", value: "asset.export" },
  { label: "Asset Publish", value: "asset.publish" },
  { label: "Asset Approve", value: "asset.approve" },
  { label: "Asset Reject", value: "asset.reject" },
  { label: "Brand Update", value: "brand.update" },
  { label: "Member Invite", value: "member.invite" },
  { label: "Member Remove", value: "member.remove" },
  { label: "Policy Update", value: "policy.update" },
  { label: "Plugin Change", value: "plugin" },
  { label: "Campaign", value: "campaign" },
  { label: "AI Generate", value: "ai.generate" },
  { label: "Settings", value: "settings" },
  { label: "Login/Logout", value: "login" },
];

const SEVERITY_OPTIONS: { label: string; value: string }[] = [
  { label: "All severities", value: "" },
  { label: "Info", value: "info" },
  { label: "Warning", value: "warning" },
  { label: "Critical", value: "critical" },
];

const RESOURCE_OPTIONS: { label: string; value: string }[] = [
  { label: "All resources", value: "" },
  { label: "Asset", value: "asset" },
  { label: "Brand Config", value: "brand_config" },
  { label: "Member", value: "member" },
  { label: "Campaign", value: "campaign" },
  { label: "Plugin", value: "plugin" },
  { label: "Policy", value: "policy" },
  { label: "Settings", value: "settings" },
  { label: "Session", value: "session" },
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatDetails(details: Record<string, unknown>): string {
  try {
    return JSON.stringify(details, null, 2);
  } catch {
    return "";
  }
}

function UserBadge({ name, role }: { name?: string; role: string }) {
  const initials = (name || "User")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className="flex items-center gap-2">
      <div className="w-6 h-6 rounded-full bg-paper flex items-center justify-center text-[9px] font-semibold text-ink-black">
        {initials}
      </div>
      <div className="min-w-0">
        <span className="text-[11px] font-medium text-ink-black block truncate">
          {name || "Unknown"}
        </span>
        <span className="text-[9px] text-metadata-grey font-inter capitalize">
          {role}
        </span>
      </div>
    </div>
  );
}

function SeverityIcon({ severity }: { severity: AuditSeverity }) {
  if (severity === "critical") return <ShieldAlert className="w-3.5 h-3.5 text-red-600" />;
  if (severity === "warning") return <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />;
  return <Info className="w-3.5 h-3.5 text-metadata-grey" />;
}

export function EnterpriseAuditLogPanel({ limit = 100 }: { limit?: number }) {
  const { org } = useAdminOrg();
  const [events, setEvents] = useState<AuditLogEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [resourceFilter, setResourceFilter] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    if (!org) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let query = supabase
      .from("studio_audit_log")
      .select("*")
      .eq("organization_id", org.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (actionFilter) {
      if (actionFilter === "plugin") {
        query = query.like("action", "plugin.%");
      } else if (actionFilter === "campaign") {
        query = query.like("action", "campaign.%");
      } else if (actionFilter === "settings") {
        query = query.like("action", "settings.%");
      } else if (actionFilter === "login") {
        query = query.in("action", ["login", "logout"]);
      } else {
        query = query.eq("action", actionFilter);
      }
    }

    if (severityFilter) query = query.eq("severity", severityFilter);
    if (resourceFilter) query = query.eq("resource_type", resourceFilter);

    const { data, error } = await query;

    if (error) {
      console.error("Failed to load audit log:", error);
      setEvents([]);
      setLoading(false);
      return;
    }

    const uids = [...new Set((data ?? []).map((e) => e.actor_id).filter(Boolean))];
    let profileMap: Record<string, string> = {};
    if (uids.length > 0) {
      const profiles = await Promise.all(uids.map((uid) => ProfileService.getProfile(uid)));
      profileMap = Object.fromEntries(
        profiles.filter((result) => result.data).map((result) => [
          result.data!.id,
          result.data!.display_name || result.data!.full_name || "User",
        ])
      );
    }

    const enriched = (data ?? []).map((e) => ({
      ...e,
      actor_name: profileMap[e.actor_id] || e.actor_id.slice(0, 8),
    }));

    setEvents(enriched);
    setLoading(false);
  }, [org, limit, actionFilter, severityFilter, resourceFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return events;
    const q = search.toLowerCase();
    return events.filter(
      (e) =>
        e.action.toLowerCase().includes(q) ||
        (e.resource_name ?? "").toLowerCase().includes(q) ||
        (e.resource_type ?? "").toLowerCase().includes(q) ||
        (e.actor_name ?? "").toLowerCase().includes(q)
    );
  }, [events, search]);

  const handleExport = useCallback(async () => {
    if (!org || events.length === 0) return;
    setExporting(true);

    const headers = [
      "ID",
      "Date",
      "Actor",
      "Role",
      "Action",
      "Resource Type",
      "Resource ID",
      "Resource Name",
      "Severity",
      "Details",
    ];

    const rows = events.map((e) => [
      e.id,
      new Date(e.created_at).toLocaleString(),
      e.actor_name || e.actor_id,
      e.actor_role,
      e.action,
      e.resource_type,
      e.resource_id || "",
      e.resource_name || "",
      e.severity,
      JSON.stringify(e.details),
    ]);

    const csv = [headers, ...rows]
      .map((r) =>
        r
          .map((c) => {
            const s = String(c ?? "");
            if (s.includes('"') || s.includes(",") || s.includes("\n")) {
              return `"${s.replace(/"/g, '""')}"`;
            }
            return s;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${org.id}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExporting(false);
  }, [org, events]);

  const grouped = useMemo(() => {
    const map: Record<string, AuditLogEvent[]> = {};
    filtered.forEach((e) => {
      const dateKey = new Date(e.created_at).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(e);
    });
    return map;
  }, [filtered]);

  return (
    <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      <div className="px-4 py-3 border-b border-soft-grey">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-ink-black" />
            <h3 className="text-xs font-inter font-semibold text-ink-black">
              Enterprise Audit Log
            </h3>
            <span className="text-[10px] text-metadata-grey font-inter bg-paper px-1.5 py-0.5 rounded">
              {events.length} events
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              disabled={exporting || events.length === 0}
              className="inline-flex items-center gap-1 text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              CSV
            </button>
            <button
              onClick={load}
              className="text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-metadata-grey" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actions, resources, users..."
              className="w-full text-[11px] font-inter text-ink-black pl-7 pr-3 py-1.5 border border-soft-grey rounded-md focus:outline-none focus:border-ink-black"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="text-[11px] font-inter text-ink-black border border-soft-grey rounded-md px-2 py-1.5 bg-white focus:outline-none focus:border-ink-black"
          >
            {ACTION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-[11px] font-inter text-ink-black border border-soft-grey rounded-md px-2 py-1.5 bg-white focus:outline-none focus:border-ink-black"
          >
            {SEVERITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="text-[11px] font-inter text-ink-black border border-soft-grey rounded-md px-2 py-1.5 bg-white focus:outline-none focus:border-ink-black"
          >
            {RESOURCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="max-h-[560px] overflow-y-auto">
        {loading ? (
          <div className="px-4 py-8 flex items-center justify-center gap-2 text-[11px] text-metadata-grey font-inter">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Loading audit trail...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Filter className="w-5 h-5 text-soft-grey mx-auto mb-2" />
            <p className="text-[11px] text-metadata-grey font-inter">
              {search || actionFilter || severityFilter || resourceFilter
                ? "No events match your filters."
                : "No audit events yet. Actions across the studio will appear here."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-soft-grey/60">
            {Object.entries(grouped).map(([date, items]) => (
              <div key={date}>
                <div className="px-4 py-1.5 bg-paper/50">
                  <span className="text-[10px] font-semibold text-metadata-grey font-inter uppercase tracking-wide">
                    {date}
                  </span>
                </div>
                {items.map((event) => {
                  const isExpanded = expandedId === event.id;
                  return (
                    <div
                      key={event.id}
                      className="px-4 py-3 hover:bg-paper/30 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 ${severityColor(event.severity)}`}>
                          <i className={`${actionIcon(event.action)} text-[13px]`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-[11px] font-medium text-ink-black">
                              {humanizeAction(event.action)}
                            </span>
                            <span className="text-[10px] text-metadata-grey font-inter">
                              {event.resource_type}
                            </span>
                            {event.resource_name && (
                              <span className="text-[10px] font-medium text-ink-black truncate max-w-[140px]">
                                {event.resource_name}
                              </span>
                            )}
                            <span
                              className={`text-[9px] font-medium font-inter px-1.5 py-0.5 rounded ${severityColor(event.severity)}`}
                            >
                              {event.severity}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <UserBadge name={event.actor_name} role={event.actor_role} />
                            <span className="text-[10px] text-soft-grey font-inter">
                              {timeAgo(event.created_at)}
                            </span>
                          </div>

                          {/* Expandable details */}
                          {Object.keys(event.details).length > 0 && (
                            <button
                              onClick={() =>
                                setExpandedId(isExpanded ? null : event.id)
                              }
                              className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                              {isExpanded ? "Hide details" : "Details"}
                            </button>
                          )}

                          {isExpanded && (
                            <div className="mt-2 bg-paper rounded-md p-2.5 border border-soft-grey/60">
                              <pre className="text-[10px] font-mono text-metadata-grey whitespace-pre-wrap break-all">
                                {formatDetails(event.details)}
                              </pre>
                            </div>
                          )}
                        </div>
                        <SeverityIcon severity={event.severity} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}