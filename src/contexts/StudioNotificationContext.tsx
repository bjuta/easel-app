import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Clock,
  X,
  AtSign,
  Send,
} from "lucide-react";
import { easelClient } from "@/lib/easel-api";
import { supabase } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

interface NotifData {
  id: number;
  title: string;
  body: string | null;
  type: string;
  request_id: number | null;
  asset_id: number | null;
  metadata: Record<string, unknown> | null;
}

interface GroupedToast {
  groupKey: string;
  ids: number[];
  count: number;
  title: string;
  body: string | null;
  type: string;
  request_id: number | null;
  asset_id: number | null;
  metadata: Record<string, unknown> | null;
  timeoutId: ReturnType<typeof setTimeout>;
}

interface StudioNotificationContextValue {
  toasts: GroupedToast[];
  dismissToast: (groupKey: string) => void;
  toastCount: number;
  muteSounds: boolean;
  setMuteSounds: (v: boolean) => void;
}

const StudioNotificationContext = createContext<StudioNotificationContextValue>({
  toasts: [],
  dismissToast: () => {},
  toastCount: 0,
  muteSounds: false,
  setMuteSounds: () => {},
});

function notifIcon(type: string) {
  switch (type) {
    case "review_approved":
      return <CheckCircle2 className="w-4 h-4 text-easel-green shrink-0" />;
    case "review_rejected":
      return <XCircle className="w-4 h-4 text-red-500 shrink-0" />;
    case "review_comment":
      return <MessageSquare className="w-4 h-4 text-amber-600 shrink-0" />;
    case "mention":
      return <AtSign className="w-4 h-4 text-sky-600 shrink-0" />;
    case "approval_request":
      return <Send className="w-4 h-4 text-violet-600 shrink-0" />;
    default:
      return <Bell className="w-4 h-4 text-metadata-grey shrink-0" />;
  }
}

function notifLink(n: {
  request_id: number | null;
  asset_id: number | null;
  metadata: Record<string, unknown> | null;
}): string {
  const commentId = n.metadata?.comment_id ?? null;
  if (n.request_id) return `/studio/approvals/${n.request_id}`;
  if (n.asset_id) {
    if (commentId) return `/studio/editor?asset=${n.asset_id}&comment=${commentId}`;
    return `/studio/editor?asset=${n.asset_id}`;
  }
  return "/studio/approvals";
}

function getGroupKey(n: {
  request_id: number | null;
  asset_id: number | null;
  id: number;
}): string {
  if (n.request_id) return `request:${n.request_id}`;
  if (n.asset_id) return `asset:${n.asset_id}`;
  return `notif:${n.id}`;
}

function groupLabel(groupKey: string): string | null {
  if (groupKey.startsWith("request:")) return `Request #${groupKey.split(":")[1]}`;
  if (groupKey.startsWith("asset:")) return `Asset`;
  return null;
}

/* ── subtle notification chime via Web Audio API ── */
function playNotificationSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const t = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, t);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    gain1.gain.setValueAtTime(0.06, t);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc1.start(t);
    osc1.stop(t + 0.15);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(700, t + 0.08);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    gain2.gain.setValueAtTime(0.05, t + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc2.start(t + 0.08);
    osc2.stop(t + 0.24);

    setTimeout(() => {
      ctx.close();
    }, 400);
  } catch {
    // silently skip
  }
}

/* ── haptic feedback for mobile ── */
function vibrate() {
  try {
    if (navigator.vibrate) {
      navigator.vibrate([40, 30, 20]);
    }
  } catch {
    // ignore
  }
}

export function StudioNotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const { organizationId, user } = useBrandConfig();
  const [toasts, setToasts] = useState<GroupedToast[]>([]);
  const prevNotifIdsRef = useRef<Set<number>>(new Set());
  const soundEnabledRef = useRef(false);
  const [muteSounds, setMuteSoundsState] = useState(false);

  // Fetch mute_sounds preference
  useEffect(() => {
    if (!user?.id || !organizationId) return;
    const fetchMute = async () => {
      const { data } = await easelClient.list<{ mute_sounds: boolean }>(
        "studio_notification_settings",
        {
          eq: { user_id: user.id, organization_id: organizationId },
          limit: 1,
        }
      );
      if (data[0] && data[0].mute_sounds != null) {
        setMuteSoundsState(data[0].mute_sounds);
      }
    };
    fetchMute();
  }, [user?.id, organizationId]);

  const setMuteSounds = useCallback((v: boolean) => {
    setMuteSoundsState(v);
  }, []);

  // Enable sound after first user interaction (browser policy)
  useEffect(() => {
    const unlock = () => {
      soundEnabledRef.current = true;
    };
    window.addEventListener("click", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const dismissToast = useCallback((groupKey: string) => {
    setToasts((prev) => {
      const g = prev.find((x) => x.groupKey === groupKey);
      if (g) clearTimeout(g.timeoutId);
      return prev.filter((x) => x.groupKey !== groupKey);
    });
  }, []);

  const pushToast = useCallback(
    (n: NotifData) => {
      if (!muteSounds && soundEnabledRef.current) {
        playNotificationSound();
      }
      if (!muteSounds) {
        vibrate();
      }

      const groupKey = getGroupKey(n);

      setToasts((prev) => {
        const existing = prev.find((t) => t.groupKey === groupKey);
        if (existing) {
          // Update existing group toast
          clearTimeout(existing.timeoutId);
          const timeoutId = setTimeout(() => {
            setToasts((p) => p.filter((t) => t.groupKey !== groupKey));
          }, 5000);

          return prev.map((t) =>
            t.groupKey === groupKey
              ? {
                  ...t,
                  ids: [...t.ids, n.id],
                  count: t.count + 1,
                  title: n.title,
                  body: n.body,
                  type: n.type,
                  request_id: n.request_id,
                  asset_id: n.asset_id,
                  metadata: n.metadata,
                  timeoutId,
                }
              : t
          );
        }

        // New toast
        const timeoutId = setTimeout(() => {
          setToasts((p) => p.filter((t) => t.groupKey !== groupKey));
        }, 5000);

        return [
          ...prev,
          {
            groupKey,
            ids: [n.id],
            count: 1,
            title: n.title,
            body: n.body,
            type: n.type,
            request_id: n.request_id,
            asset_id: n.asset_id,
            metadata: n.metadata,
            timeoutId,
          },
        ];
      });
    },
    [muteSounds]
  );

  // Cleanup toasts on unmount
  useEffect(() => {
    return () => {
      toasts.forEach((t) => clearTimeout(t.timeoutId));
    };
  }, []);

  // Realtime subscription: seed IDs then listen for INSERTs
  useEffect(() => {
    if (!organizationId) return;

    const seedIds = async () => {
      const { data } = await easelClient.list<{ id: number }>(
        "studio_notifications",
        {
          eq: { organization_id: organizationId, read: false },
          orderColumn: "created_at",
          orderAscending: false,
          limit: 50,
        }
      );
      (data || []).forEach((n) => prevNotifIdsRef.current.add(n.id));
    };
    seedIds();

    const channel = supabase
      .channel(`studio-global-toasts-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "studio_notifications",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const n = payload.new as {
            id: number;
            title: string;
            body: string | null;
            type: string;
            read: boolean;
            request_id: number | null;
            asset_id: number | null;
            metadata: Record<string, unknown> | null;
          };
          if (n.read || prevNotifIdsRef.current.has(n.id)) return;
          prevNotifIdsRef.current.add(n.id);
          pushToast(n);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, pushToast]);

  const value = {
    toasts,
    dismissToast,
    toastCount: toasts.reduce((sum, t) => sum + t.count, 0),
    muteSounds,
    setMuteSounds,
  };

  return (
    <StudioNotificationContext.Provider value={value}>
      {children}

      {/* Global toast layer */}
      <div className="fixed top-[60px] right-4 z-[60] flex flex-col gap-2 w-[360px] max-w-[calc(100vw-32px)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.groupKey}
            className="relative bg-white rounded-lg border border-soft-grey shadow-lg overflow-hidden animate-in slide-in-from-right-2 fade-in duration-300 pointer-events-auto"
          >
            <div className="absolute top-2 right-2">
              <button
                type="button"
                onClick={() => dismissToast(t.groupKey)}
                className="inline-flex items-center justify-center w-5 h-5 rounded-full text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="px-4 py-3 pr-8">
              <div className="flex items-start gap-2.5">
                {notifIcon(t.type)}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-ink-black leading-snug">
                    {t.count > 1
                      ? `${t.count} new updates${groupLabel(t.groupKey) ? ` on ${groupLabel(t.groupKey)}` : ""}`
                      : t.title}
                  </p>
                  {t.count > 1 ? (
                    <p className="text-[11px] text-metadata-grey mt-0.5 line-clamp-2">
                      Latest: {t.title}
                      {t.body ? ` — ${t.body}` : ""}
                    </p>
                  ) : (
                    t.body && (
                      <p className="text-[11px] text-metadata-grey mt-0.5 line-clamp-2">
                        {t.body}
                      </p>
                    )
                  )}
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] text-metadata-grey flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Just now
                    </span>
                    {t.count > 1 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-easel-green/10 text-easel-green font-medium">
                        {t.count}
                      </span>
                    )}
                    <button
                      onClick={() => {
                        dismissToast(t.groupKey);
                        navigate(notifLink({ request_id: t.request_id, asset_id: t.asset_id, metadata: t.metadata }));
                      }}
                      className="text-[10px] text-blue-600 hover:underline font-medium"
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            </div>
            {/* Progress bar */}
            <div className="absolute bottom-0 left-0 h-[2px] bg-soft-grey/60 w-full">
              <div className="h-full bg-easel-green animate-[toast-progress_5s_linear_forwards] w-full origin-left" />
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes toast-progress {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </StudioNotificationContext.Provider>
  );
}

export function useStudioNotifications() {
  return useContext(StudioNotificationContext);
}