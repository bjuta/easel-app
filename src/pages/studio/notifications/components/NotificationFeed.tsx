import { useEffect, useState, useCallback, useRef } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  Clock,
  Inbox,
  Filter,
  ChevronRight,
  MessageSquare,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

interface Notification {
  id: number;
  type: string;
  title: string;
  body: string | null;
  actor_email: string | null;
  actor_name: string | null;
  request_id: number | null;
  asset_id: number | null;
  read: boolean;
  created_at: string;
}

type FilterMode = "all" | "unread" | "read";

function notifTimeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function formatDateGroup(date: string): string {
  const d = new Date(date);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  if (isToday) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return "Yesterday";

  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function notifIcon(type: string) {
  switch (type) {
    case "review_approved":
      return (
        <div className="w-8 h-8 rounded-full bg-easel-green/10 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4 text-easel-green" />
        </div>
      );
    case "review_rejected":
      return (
        <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center shrink-0">
          <XCircle className="w-4 h-4 text-red-500" />
        </div>
      );
    case "review_comment":
      return (
        <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4 text-amber-600" />
        </div>
      );
    default:
      return (
        <div className="w-8 h-8 rounded-full bg-paper flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4 text-metadata-grey" />
        </div>
      );
  }
}

function notifLink(n: Notification): string {
  if (n.request_id) return `/studio/approvals/${n.request_id}`;
  if (n.asset_id) return `/studio/editor?asset=${n.asset_id}`;
  return "/studio/approvals";
}

export default function NotificationFeed() {
  const { organizationId, user } = useBrandConfig();
  const navigate = useNavigate();
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [marking, setMarking] = useState<Set<number>>(new Set());
  const listRef = useRef<HTMLDivElement>(null);

  const fetchNotifs = useCallback(async () => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("studio_notifications")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (!error && data) {
      setNotifs(data as Notification[]);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchNotifs();
  }, [fetchNotifs]);

  // Realtime subscription
  useEffect(() => {
    if (!organizationId) return;
    const channel = supabase
      .channel(`notif-feed-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "studio_notifications",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const newNotif = payload.new as Notification;
          setNotifs((prev) => {
            if (prev.some((n) => n.id === newNotif.id)) return prev;
            return [newNotif, ...prev].slice(0, 100);
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "studio_notifications",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const updated = payload.new as Notification;
          setNotifs((prev) =>
            prev.map((n) => (n.id === updated.id ? updated : n))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId]);

  async function markAsRead(ids: number[]) {
    if (!ids.length) return;
    setMarking((prev) => new Set([...prev, ...ids]));
    await supabase
      .from("studio_notifications")
      .update({ read: true })
      .in("id", ids);
    setNotifs((prev) =>
      prev.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n))
    );
    setMarking((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }

  async function markAllRead() {
    const unread = notifs.filter((n) => !n.read).map((n) => n.id);
    await markAsRead(unread);
  }

  const filtered = notifs.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "read") return n.read;
    return true;
  });

  const unreadCount = notifs.filter((n) => !n.read).length;

  // Group by date
  const groups: Record<string, Notification[]> = {};
  for (const n of filtered) {
    const key = formatDateGroup(n.created_at);
    if (!groups[key]) groups[key] = [];
    groups[key].push(n);
  }
  const groupKeys = Object.keys(groups);

  if (!organizationId) {
    return (
      <div className="bg-white rounded-lg border border-soft-grey p-6 text-center">
        <ShieldAlert className="w-7 h-7 text-metadata-grey mx-auto mb-2" />
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-1">
          Select an Organization
        </h3>
        <p className="text-xs text-metadata-grey">
          Choose an organization from the navbar to view your notifications.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1">
          {(
            [
              { key: "all", label: "All" },
              { key: "unread", label: `Unread${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
              { key: "read", label: "Read" },
            ] as { key: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium font-inter transition-colors whitespace-nowrap ${
                filter === tab.key
                  ? "bg-ink-black text-white"
                  : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-easel-green bg-easel-green/10 hover:bg-easel-green/20 transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white rounded-lg border border-soft-grey p-10 text-center">
          <Loader2 className="w-5 h-5 animate-spin text-metadata-grey mx-auto" />
          <p className="text-xs text-metadata-grey mt-2">Loading notifications…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg border border-soft-grey p-12 text-center">
          <Inbox className="w-10 h-10 text-soft-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-medium">
            {filter === "unread"
              ? "No unread notifications"
              : filter === "read"
              ? "No read notifications yet"
              : "No notifications yet"}
          </p>
          <p className="text-xs text-metadata-grey mt-1">
            {filter === "all"
              ? "When review actions, approvals, or comments happen, they’ll show up here."
              : "Try switching to a different filter."}
          </p>
        </div>
      ) : (
        <div ref={listRef} className="space-y-6">
          {groupKeys.map((group) => (
            <div key={group}>
              <h3 className="font-inter text-[11px] font-semibold text-metadata-grey uppercase tracking-wider mb-2 px-1">
                {group}
              </h3>
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                {groups[group].map((n, i) => {
                  const isMarking = marking.has(n.id);
                  return (
                    <div
                      key={n.id}
                      className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                        i !== groups[group].length - 1
                          ? "border-b border-soft-grey"
                          : ""
                      } ${n.read ? "opacity-70" : "bg-paper/30"}`}
                    >
                      {notifIcon(n.type)}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={notifLink(n)}
                            onClick={() => {
                              if (!n.read) markAsRead([n.id]);
                            }}
                            className="flex-1 min-w-0"
                          >
                            <p className="text-xs font-medium text-ink-black leading-snug">
                              {n.title}
                            </p>
                            {n.body && (
                              <p className="text-[11px] text-metadata-grey mt-0.5 line-clamp-2">
                                {n.body}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className="text-[10px] text-metadata-grey flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {notifTimeAgo(n.created_at)}
                              </span>
                              {n.actor_name && (
                                <span className="text-[10px] text-metadata-grey">
                                  by {n.actor_name}
                                </span>
                              )}
                              {!n.read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-easel-green shrink-0" />
                              )}
                            </div>
                          </Link>

                          <div className="flex items-center gap-1 shrink-0">
                            {!n.read && (
                              <button
                                onClick={() => markAsRead([n.id])}
                                disabled={isMarking}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-soft-grey/50 transition-colors text-metadata-grey"
                                title="Mark as read"
                              >
                                {isMarking ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                            <Link
                              to={notifLink(n)}
                              onClick={() => {
                                if (!n.read) markAsRead([n.id]);
                              }}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-soft-grey/50 transition-colors text-metadata-grey"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}