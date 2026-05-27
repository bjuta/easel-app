import { useState, useEffect, useCallback, useRef } from "react";
import {
  Bell,
  X,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  Loader2,
  Clock,
  Settings,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";

interface AdminNotification {
  id: number;
  module: string;
  type: "blocker" | "stale" | "warning" | "info";
  message: string;
  read: boolean;
  created_at: string;
}

interface SystemIssue {
  module: string;
  type: "blocker" | "warning";
  message: string;
  count: number;
}

interface AdminToast {
  id: number;
  message: string;
  type: AdminNotification["type"];
  timeoutId: ReturnType<typeof setTimeout>;
}

export default function NotificationBell() {
  const { org } = useAdminOrg();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [issues, setIssues] = useState<SystemIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Toast state for real-time threshold / system notifications
  const [toasts, setToasts] = useState<AdminToast[]>([]);
  const prevNotifsRef = useRef<AdminNotification[]>([]);

  const pushToast = useCallback((notif: AdminNotification) => {
    const id = notif.id;
    const timeoutId = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);

    setToasts((prev) => [
      ...prev.filter((t) => t.id !== id),
      { id, message: notif.message, type: notif.type, timeoutId },
    ]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => {
      const toast = prev.find((t) => t.id === id);
      if (toast) clearTimeout(toast.timeoutId);
      return prev.filter((t) => t.id !== id);
    });
  }, []);

  const fetchData = useCallback(async () => {
    if (!org) {
      setNotifications([]);
      setIssues([]);
      setLoading(false);
      return;
    }
    setLoading(true);

    // Unread notifications scoped to org
    const { data: notifs } = await supabase
      .from("admin_notifications")
      .select("*")
      .eq("organization_id", org.id)
      .eq("read", false)
      .order("created_at", { ascending: false })
      .limit(20);

    const fresh = notifs || [];
    // Detect new unread notifications for toast
    const prevIds = new Set(prevNotifsRef.current.map((n) => n.id));
    fresh.forEach((n) => {
      if (!prevIds.has(n.id)) {
        pushToast(n);
      }
    });
    prevNotifsRef.current = fresh;

    setNotifications(fresh);

    // Auto-scan for blockers across modules scoped to org
    const detectedIssues: SystemIssue[] = [];

    // Specimens with coverage warnings
    const { data: warningSpecimens } = await supabase
      .from("admin_specimens")
      .select("id, coverage_warnings")
      .eq("organization_id", org.id)
      .not("coverage_warnings", "is", null)
      .neq("coverage_warnings", "[]");
    const warnCount = (warningSpecimens || []).length;
    if (warnCount > 0) {
      detectedIssues.push({
        module: "design-library",
        type: "warning",
        message: `${warnCount} specimen(s) have coverage warnings`,
        count: warnCount,
      });
    }

    // Shadow diffs with blocker severity
    const { data: blockers } = await supabase
      .from("admin_test_shadow_diffs")
      .select("id")
      .eq("organization_id", org.id)
      .in("severity", ["blocker", "critical"]);
    const diffCount = (blockers || []).length;
    if (diffCount > 0) {
      detectedIssues.push({
        module: "test-bench",
        type: "blocker",
        message: `${diffCount} shadow diff blocker(s) detected`,
        count: diffCount,
      });
    }

    // Rollout phases with health watch / blocked
    const { data: rolloutIssues } = await supabase
      .from("admin_rollout_phases")
      .select("id, label, health, checks")
      .eq("organization_id", org.id)
      .or("health.eq.watch,health.eq.rollback_recommended,health.eq.blocked");
    (rolloutIssues || []).forEach((phase) => {
      const failedChecks = (phase.checks || []).filter(
        (c: { status?: string }) => c.status === "fail" || c.status === "warning"
      );
      if (failedChecks.length > 0 || ["watch", "rollback_recommended", "blocked"].includes(phase.health)) {
        detectedIssues.push({
          module: "runtime-rollout",
          type: phase.health === "blocked" ? "blocker" : "warning",
          message: `${phase.label}: ${failedChecks.length > 0 ? failedChecks.length + " check(s) flagged" : "health is " + phase.health}`,
          count: 1,
        });
      }
    });

    // Learning loop blockers
    const { data: loop } = await supabase
      .from("admin_learning_loop")
      .select("blockers")
      .eq("id", 1)
      .eq("organization_id", org.id)
      .maybeSingle();
    if (loop?.blockers) {
      const loopBlockers = (loop.blockers as Array<{ status?: string; severity?: string }>).filter(
        (b) => b.status === "fail" || b.severity === "blocker"
      );
      const loopWarnings = (loop.blockers as Array<{ status?: string; severity?: string }>).filter(
        (b) => b.status === "warning" || b.severity === "warning"
      );
      if (loopBlockers.length > 0) {
        detectedIssues.push({
          module: "learning-loop",
          type: "blocker",
          message: `${loopBlockers.length} learning loop blocker(s) active`,
          count: loopBlockers.length,
        });
      }
      if (loopWarnings.length > 0) {
        detectedIssues.push({
          module: "learning-loop",
          type: "warning",
          message: `${loopWarnings.length} learning loop warning(s) active`,
          count: loopWarnings.length,
        });
      }
    }

    setIssues(detectedIssues);
    setLoading(false);
  }, [org, pushToast]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Real-time subscription for instant notification updates
  useEffect(() => {
    if (!org) return;

    const channel = supabase
      .channel(`admin-notifications-${org.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admin_notifications",
          filter: `organization_id=eq.${org.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newNotif = payload.new as AdminNotification;
            if (!newNotif.read) {
              pushToast(newNotif);
              setNotifications((prev) => {
                if (prev.some((n) => n.id === newNotif.id)) return prev;
                return [newNotif, ...prev].slice(0, 20);
              });
            }
          } else {
            fetchData();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [org, fetchData, pushToast]);

  // Cleanup toasts on unmount
  useEffect(() => {
    return () => {
      toasts.forEach((t) => clearTimeout(t.timeoutId));
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const markRead = async (id: number) => {
    await supabase.from("admin_notifications").update({ read: true }).eq("id", id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const totalCount = notifications.length + issues.reduce((s, i) => s + i.count, 0);

  const moduleRoute = (mod: string) => {
    const map: Record<string, string> = {
      "design-library": "/studio/admin/design-library",
      "library-versions": "/studio/admin/library-versions",
      disciplines: "/studio/admin/disciplines",
      "test-bench": "/studio/admin/test-bench",
      "runtime-rollout": "/studio/admin/runtime-rollout",
      "learning-loop": "/studio/admin/learning-loop",
      settings: "/studio/admin/settings",
    };
    return map[mod] || "/studio/admin";
  };

  function toastAccentClass(type: AdminNotification["type"]) {
    switch (type) {
      case "blocker":
        return "border-l-red-400";
      case "warning":
        return "border-l-amber-400";
      case "stale":
        return "border-l-metadata-grey";
      default:
        return "border-l-blue-400";
    }
  }

  function toastIcon(type: AdminNotification["type"]) {
    switch (type) {
      case "blocker":
        return <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />;
      case "warning":
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case "info":
      default:
        return <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper border border-soft-grey transition-colors"
        title="Admin notifications"
      >
        <Bell className="w-3.5 h-3.5" />
        {totalCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 flex items-center justify-center px-1 rounded-full bg-red-600 text-white text-[10px] font-inter font-bold">
            {totalCount > 9 ? "9+" : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-soft-grey shadow-xl z-[90] overflow-hidden">
          <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
            <h3 className="text-xs font-inter font-semibold text-ink-black">
              Notifications
            </h3>
            <span className="text-[10px] text-metadata-grey font-inter">
              {totalCount} active
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && (
              <p className="px-4 py-4 text-xs text-metadata-grey font-inter text-center">
                Scanning modules...
              </p>
            )}

            {!loading && notifications.length === 0 && issues.length === 0 && (
              <div className="px-4 py-6 text-center">
                <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-2" />
                <p className="text-xs font-inter text-metadata-grey">
                  All systems clear
                </p>
              </div>
            )}

            {/* Stored notifications */}
            {notifications.map((n) => (
              <div
                key={n.id}
                className="px-4 py-3 border-b border-soft-grey last:border-0 hover:bg-paper/50 transition-colors"
              >
                <div className="flex items-start gap-2">
                  {n.type === "blocker" ? (
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                  ) : n.type === "warning" ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  ) : n.module === "settings" ? (
                    <Settings className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-inter font-medium text-ink-black leading-snug">
                      {n.message}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-metadata-grey font-inter capitalize">
                        {n.module.replace(/-/g, " ")}
                      </span>
                      <span className="text-[10px] text-metadata-grey font-inter">
                        {new Date(n.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    {n.module === "settings" && (
                      <a
                        href={moduleRoute(n.module)}
                        onClick={(e) => {
                          e.preventDefault();
                          setOpen(false);
                          window.REACT_APP_NAVIGATE?.(moduleRoute(n.module));
                        }}
                        className="text-[10px] font-inter text-blue-600 hover:underline mt-0.5 inline-block"
                      >
                        Open settings
                      </a>
                    )}
                  </div>
                  <button
                    onClick={() => markRead(n.id)}
                    className="shrink-0 w-5 h-5 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                    title="Mark as read"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}

            {/* Auto-detected issues */}
            {issues.map((issue, idx) => (
              <div
                key={`issue-${idx}`}
                className="px-4 py-3 border-b border-soft-grey last:border-0 hover:bg-paper/50 transition-colors"
              >
                <div className="flex items-start gap-2">
                  {issue.type === "blocker" ? (
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-inter font-medium text-ink-black leading-snug">
                      {issue.message}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-metadata-grey font-inter capitalize">
                        {issue.module.replace(/-/g, " ")}
                      </span>
                      <a
                        href={moduleRoute(issue.module)}
                        onClick={(e) => {
                          e.preventDefault();
                          setOpen(false);
                          window.REACT_APP_NAVIGATE?.(moduleRoute(issue.module));
                        }}
                        className="text-[10px] font-inter text-blue-600 hover:underline"
                      >
                        Open module
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-soft-grey bg-paper/50">
              <button
                onClick={async () => {
                  const ids = notifications.map((n) => n.id);
                  await supabase
                    .from("admin_notifications")
                    .update({ read: true })
                    .in("id", ids);
                  setNotifications([]);
                }}
                className="w-full text-center text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
              >
                Mark all as read
              </button>
            </div>
          )}
        </div>
      )}

      {/* Admin Toast Layer */}
      <div className="fixed top-[60px] right-4 z-[60] flex flex-col gap-2 w-[320px] max-w-[calc(100vw-32px)]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`relative w-full text-left bg-white rounded-lg border border-soft-grey shadow-lg overflow-hidden transition-all duration-300 hover:shadow-xl animate-in slide-in-from-top-2 ${toastAccentClass(t.type)}`}
          >
            <div className="absolute top-2 right-2">
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="inline-flex items-center justify-center w-5 h-5 rounded-full text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="px-4 py-3 pr-8">
              <div className="flex items-start gap-2">
                {toastIcon(t.type)}
                <p className="text-xs font-medium text-ink-black leading-snug">{t.message}</p>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-metadata-grey pl-5">
                <Clock className="w-3 h-3" />
                <span>Just now</span>
                <span className="text-soft-grey">·</span>
                <button
                  onClick={() => {
                    dismissToast(t.id);
                    setOpen(false);
                    window.REACT_APP_NAVIGATE?.("/studio/admin/settings");
                  }}
                  className="text-blue-600 hover:underline font-medium"
                >
                  Open settings
                </button>
              </div>
            </div>
            {/* Progress bar */}
            <div className="absolute bottom-0 left-0 h-[3px] bg-soft-grey/60 w-full">
              <div className="h-full bg-ink-black/20 animate-[admin-toast-progress_6s_linear_forwards] w-full origin-left" />
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes admin-toast-progress {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </div>
  );
}