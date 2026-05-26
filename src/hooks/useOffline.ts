import { useState, useEffect, useCallback, useRef } from "react";
import {
  getSyncQueue,
  removeSyncQueueItem,
  updateSyncQueueItem,
  pendingSyncCount,
  type SyncQueueItem,
} from "@/lib/idbDraftCache";
import { supabase } from "@/lib/supabase";

export interface OfflineState {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncError: string | null;
  lastSyncedAt: number | null;
}

export function useOffline() {
  const [state, setState] = useState<OfflineState>({
    isOnline: navigator.onLine,
    isSyncing: false,
    pendingCount: 0,
    lastSyncError: null,
    lastSyncedAt: null,
  });

  const syncInProgress = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await pendingSyncCount();
      setState((s) => ({ ...s, pendingCount: count }));
    } catch {
      // silently fail
    }
  }, []);

  // Update online status
  useEffect(() => {
    const onOnline = () => {
      setState((s) => ({ ...s, isOnline: true, lastSyncError: null }));
    };
    const onOffline = () => {
      setState((s) => ({ ...s, isOnline: false }));
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Poll pending count
  useEffect(() => {
    refreshPendingCount();
    const id = setInterval(refreshPendingCount, 5000);
    return () => clearInterval(id);
  }, [refreshPendingCount]);

  // Auto-sync when coming back online
  useEffect(() => {
    if (!state.isOnline || syncInProgress.current) return;
    drainSyncQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isOnline]);

  const drainSyncQueue = useCallback(async () => {
    if (syncInProgress.current) return;
    syncInProgress.current = true;
    setState((s) => ({ ...s, isSyncing: true, lastSyncError: null }));

    try {
      const queue = await getSyncQueue();
      let successCount = 0;
      let lastError: string | null = null;

      for (const item of queue) {
        try {
          await replaySyncItem(item);
          await removeSyncQueueItem(item.id!);
          successCount++;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          lastError = msg;
          // Increment attempts, remove if too many
          const updated: SyncQueueItem = {
            ...item,
            attempts: (item.attempts || 0) + 1,
            lastError: msg,
          };
          if (updated.attempts >= 5) {
            await removeSyncQueueItem(item.id!);
          } else {
            await updateSyncQueueItem(updated);
          }
        }
      }

      setState((s) => ({
        ...s,
        isSyncing: false,
        lastSyncError: lastError,
        lastSyncedAt: Date.now(),
        pendingCount: Math.max(0, s.pendingCount - successCount),
      }));
    } catch (err) {
      setState((s) => ({
        ...s,
        isSyncing: false,
        lastSyncError: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      syncInProgress.current = false;
      await refreshPendingCount();
    }
  }, [refreshPendingCount]);

  return { ...state, drainSyncQueue, refreshPendingCount };
}

async function replaySyncItem(item: SyncQueueItem): Promise<void> {
  const { type, payload } = item;

  if (type === "save" || type === "update") {
    const assetData = payload as Record<string, unknown>;
    const assetId = payload.id as number | undefined;

    if (assetId) {
      const { error } = await supabase
        .from("studio_assets")
        .update(assetData)
        .eq("id", assetId);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("studio_assets").insert([assetData]);
      if (error) throw new Error(error.message);
    }
  } else if (type === "delete") {
    const assetId = payload.id as number;
    const { error } = await supabase.from("studio_assets").delete().eq("id", assetId);
    if (error) throw new Error(error.message);
  }
}