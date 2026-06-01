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
} from "lucide-react";
import { AdminApiService } from "@/lib/easel-api/admin";
import { useAdminOrg } from "@/hooks/useAdminOrg";

interface AdminNotification {
  id: number;
  module: string;
  type: "blocker" | "stale" | "warning" | "info";
  message: string;
  read: boolean;
  created_at: string;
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
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    if (!org?.id) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Keep the bell lightweight. Older builds used this component as a global
      // health scanner and polled several experimental /v1/admin/* endpoints on
      // every admin page. Those endpoints are not required for the Training Data
      // approval/activation loop and their 500s made healthy pages look broken.
      const { data: notifs, error } = await AdminApiService.list<AdminNotification>("admin_notifications", {
        eq: { organization_id: org.id, read: false },
        orderColumn: "created_at",
        orderAscending: false,
        limit: 20,
      });

      if (error) {
        setNotifications([]);
        return;
      }

      const fresh = notifs || [];
      const prevIds = new Set(prevNotifsRef.current.map((n) => n.id));
      fresh.forEach((n) => {
        if (!prevIds.has(n.id)) pushToast(n);
      });
      prevNotifsRef.current = fresh;
      setNotifications(fresh);
    } catch (err) {
      console.warn("[NotificationBell] notification fetch failed", err);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [org?.id, pushToast]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    return () => {
      toasts.forEach((t) => clearTimeout(t.timeoutId));
    };
  }, [toasts]);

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
    await AdminApiService.update("admin_notifications", id, { read: true });
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const getIcon = (type: AdminNotification["type"]) => {
    switch (type) {
      case "blocker":
        return <AlertCircle className="w-3.5 h-3.5 text-red-500" />;
      case "warning":
      case "stale":
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
      case "info":
        return <Info className="w-3.5 h-3.5 text-blue-500" />;
      default:
        return <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />;
    }
  };

  const unreadCount = notifications.length;

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          className="relative p-1.5 rounded-lg hover:bg-soft-grey/50 transition-colors text-metadata-grey hover:text-ink-black"
          aria-label="Admin notifications"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-semibold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute left-0 top-full mt-2 w-80 bg-white rounded-xl border border-soft-grey shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink-black">Notifications</h3>
              <button onClick={() => setOpen(false)} className="p-1 rounded hover:bg-soft-grey/50">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-metadata-grey">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" />
                  No unread admin notifications.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div key={notif.id} className="p-3 border-b border-soft-grey last:border-0 hover:bg-soft-grey/20">
                    <div className="flex items-start gap-2">
                      {getIcon(notif.type)}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-ink-black">{notif.message}</p>
                        <p className="text-[10px] text-metadata-grey mt-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(notif.created_at).toLocaleString()}
                        </p>
                      </div>
                      <button
                        onClick={() => markRead(notif.id)}
                        className="text-[10px] text-metadata-grey hover:text-ink-black"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-4 right-4 z-[60] space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="w-80 bg-white rounded-xl border border-soft-grey shadow-lg p-3 pointer-events-auto flex items-start gap-2"
          >
            {getIcon(toast.type)}
            <p className="flex-1 text-xs text-ink-black">{toast.message}</p>
            <button onClick={() => dismissToast(toast.id)} className="p-1 rounded hover:bg-soft-grey/50">
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
