export interface UseSupabaseRealtimeOptions<T> {
  table: string;
  filter?: string;
  enabled?: boolean;
  onInsert?: (payload: T) => void;
  onUpdate?: (payload: T) => void;
  onDelete?: (id: number) => void;
}

export function useSupabaseRealtime<T>(
  _options: UseSupabaseRealtimeOptions<T>
): void {
  // Supabase is auth/session-only in the production studio. Product-table
  // realtime subscriptions are intentionally disabled until an Easel API
  // realtime transport exists.
}
