import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";

const CURSOR_PALETTE = [
  "#4ade80", "#f472b6", "#60a5fa", "#fbbf24",
  "#a78bfa", "#34d399", "#fb7185", "#22d3ee",
];

function hashToColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CURSOR_PALETTE[Math.abs(hash) % CURSOR_PALETTE.length];
}

export interface PresenceUser {
  userId: string;
  name: string;
  color: string;
  cursorX: number;
  cursorY: number;
  activeField: string | null;
  lastSeen: number;
  workingOn?: {
    assetId: string | null;
    assetTitle: string | null;
    field: string | null;
  } | null;
}

export function usePresence(channelName: string) {
  const [users, setUsers] = useState<PresenceUser[]>([]);
  const [myField, setMyField] = useState<string | null>(null);
  const [workingOn, setWorkingOn] = useState<{ assetId: string | null; assetTitle: string | null; field: string | null } | null>(null);
  const mousePos = useRef({ x: 50, y: 50 });
  const myIdRef = useRef<string>("");
  const myNameRef = useRef<string>("You");
  const myColorRef = useRef<string>(CURSOR_PALETTE[0]);

  // Resolve current user info once
  useEffect(() => {
    async function resolveUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        myIdRef.current = session.user.id;
        myColorRef.current = hashToColor(session.user.id);
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", session.user.id)
          .maybeSingle();
        myNameRef.current =
          profile?.full_name ||
          session.user.email?.split("@")[0] ||
          "Someone";
      }
    }
    resolveUser();
  }, []);

  // Join presence channel
  useEffect(() => {
    if (!channelName) return;

    const channel = supabase.channel(`presence:${channelName}`, {
      config: {
        presence: {
          key: myIdRef.current || "anonymous",
        },
      },
    });

    let trackInterval: ReturnType<typeof setInterval> | null = null;

    channel
      .on("presence", { event: "sync" }, () => {
        const newState = channel.presenceState<Record<string, unknown>>();
        const others: PresenceUser[] = [];
        Object.keys(newState).forEach((key) => {
          const presences = newState[key] as Array<{
            user_id?: string;
            name?: string;
            color?: string;
            cursor_x?: number;
            cursor_y?: number;
            active_field?: string | null;
            online_at?: string;
            working_on?: { assetId: string | null; assetTitle: string | null; field: string | null } | null;
          }>;
          presences.forEach((p) => {
            if (p.user_id && p.user_id !== myIdRef.current) {
              others.push({
                userId: p.user_id,
                name: p.name || "Someone",
                color: p.color || "#4ade80",
                cursorX: typeof p.cursor_x === "number" ? p.cursor_x : 50,
                cursorY: typeof p.cursor_y === "number" ? p.cursor_y : 50,
                activeField: p.active_field || null,
                lastSeen: Date.now(),
                workingOn: p.working_on || null,
              });
            }
          });
        });
        setUsers(others);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          trackInterval = setInterval(() => {
            channel.track({
              user_id: myIdRef.current,
              name: myNameRef.current,
              color: myColorRef.current,
              cursor_x: mousePos.current.x,
              cursor_y: mousePos.current.y,
              active_field: myField,
              working_on: workingOn,
              online_at: new Date().toISOString(),
            });
          }, 80);
        }
      });

    return () => {
      if (trackInterval) clearInterval(trackInterval);
      channel.unsubscribe();
    };
  }, [channelName, myField, workingOn]);

  const updateCursor = useCallback((xPct: number, yPct: number) => {
    mousePos.current = { x: xPct, y: yPct };
  }, []);

  const updateWorkingOn = useCallback((assetId: string | null, assetTitle: string | null, field: string | null) => {
    setWorkingOn({ assetId, assetTitle, field });
  }, []);

  return { users, updateCursor, setMyField, updateWorkingOn, myColor: myColorRef.current };
}

// Dashboard-scoped presence: anyone in the organization
export function useOrgPresence(organizationId: string | number | null | undefined) {
  const [users, setUsers] = useState<PresenceUser[]>([]);
  const myIdRef = useRef<string>("");
  const myNameRef = useRef<string>("You");
  const myColorRef = useRef<string>(CURSOR_PALETTE[0]);
  const workingOnRef = useRef<{ assetId: string | null; assetTitle: string | null; field: string | null } | null>(null);
  const isOnlineRef = useRef(true);

  useEffect(() => {
    async function resolveUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        myIdRef.current = session.user.id;
        myColorRef.current = hashToColor(session.user.id);
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", session.user.id)
          .maybeSingle();
        myNameRef.current = profile?.full_name || session.user.email?.split("@")[0] || "Someone";
      }
    }
    resolveUser();
  }, []);

  useEffect(() => {
    if (!organizationId) return;
    const channel = supabase.channel(`presence:org:${organizationId}`, {
      config: { presence: { key: myIdRef.current || "anonymous" } },
    });

    let trackInterval: ReturnType<typeof setInterval> | null = null;

    channel
      .on("presence", { event: "sync" }, () => {
        const newState = channel.presenceState<Record<string, unknown>>();
        const others: PresenceUser[] = [];
        Object.keys(newState).forEach((key) => {
          const presences = newState[key] as Array<{
            user_id?: string;
            name?: string;
            color?: string;
            cursor_x?: number;
            cursor_y?: number;
            active_field?: string | null;
            online_at?: string;
            working_on?: { assetId: string | null; assetTitle: string | null; field: string | null } | null;
          }>;
          presences.forEach((p) => {
            if (p.user_id && p.user_id !== myIdRef.current) {
              others.push({
                userId: p.user_id,
                name: p.name || "Someone",
                color: p.color || "#4ade80",
                cursorX: typeof p.cursor_x === "number" ? p.cursor_x : 50,
                cursorY: typeof p.cursor_y === "number" ? p.cursor_y : 50,
                activeField: p.active_field || null,
                lastSeen: Date.now(),
                workingOn: p.working_on || null,
              });
            }
          });
        });
        setUsers(others);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          trackInterval = setInterval(() => {
            if (!isOnlineRef.current) return;
            channel.track({
              user_id: myIdRef.current,
              name: myNameRef.current,
              color: myColorRef.current,
              cursor_x: 50,
              cursor_y: 50,
              active_field: null,
              working_on: workingOnRef.current,
              online_at: new Date().toISOString(),
            });
          }, 3000);
        }
      });

    return () => {
      if (trackInterval) clearInterval(trackInterval);
      channel.unsubscribe();
    };
  }, [organizationId]);

  const updateWorkingOn = useCallback((assetId: string | null, assetTitle: string | null, field: string | null) => {
    workingOnRef.current = { assetId, assetTitle, field };
  }, []);

  return { users, updateWorkingOn };
}