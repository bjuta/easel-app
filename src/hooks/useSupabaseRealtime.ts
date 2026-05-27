import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface UseSupabaseRealtimeOptions<T> {
  table: string;
  filter?: string;
  enabled?: boolean;
  onInsert?: (payload: T) => void;
  onUpdate?: (payload: T) => void;
  onDelete?: (id: number) => void;
}

export function useSupabaseRealtime<T>(
  options: UseSupabaseRealtimeOptions<T>
): void {
  const { table, filter, enabled = true, onInsert, onUpdate, onDelete } =
    options;

  const onInsertRef = useRef(onInsert);
  const onUpdateRef = useRef(onUpdate);
  const onDeleteRef = useRef(onDelete);

  onInsertRef.current = onInsert;
  onUpdateRef.current = onUpdate;
  onDeleteRef.current = onDelete;

  useEffect(() => {
    if (!enabled) return;

    const channelName = `${table}-realtime-${filter || "all"}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter,
        },
        (payload) => {
          if (payload.eventType === "INSERT" && onInsertRef.current) {
            onInsertRef.current(payload.new as T);
          } else if (payload.eventType === "UPDATE" && onUpdateRef.current) {
            onUpdateRef.current(payload.new as T);
          } else if (payload.eventType === "DELETE" && onDeleteRef.current) {
            const old = payload.old as Record<string, unknown>;
            onDeleteRef.current(old.id as number);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, filter, enabled]);
}