import { useState, useCallback } from "react";
import { easelClient } from "@/lib/easel-api";
import type { PostgrestError } from "@supabase/supabase-js";

export interface UseSupabaseMutationResult {
  insert: (
    data: Record<string, unknown> | Record<string, unknown>[]
  ) => Promise<{ data: unknown[] | null; error: string | null }>;
  update: (
    data: Record<string, unknown>,
    eq: Record<string, string | number | boolean | null>
  ) => Promise<{ data: unknown[] | null; error: string | null }>;
  remove: (
    eq: Record<string, string | number | boolean | null>
  ) => Promise<{ error: string | null }>;
  loading: boolean;
}

export function useSupabaseMutation(table: string): UseSupabaseMutationResult {
  const [loading, setLoading] = useState(false);

  const insert = useCallback(
    async (
      data: Record<string, unknown> | Record<string, unknown>[]
    ): Promise<{ data: unknown[] | null; error: string | null }> => {
      setLoading(true);
      let result;
      if (Array.isArray(data)) {
        result = await easelClient.createMany(table, data);
      } else {
        result = await easelClient.create(table, data);
      }
      setLoading(false);
      return { data: result.data ? [result.data] : null, error: result.error };
    },
    [table]
  );

  const update = useCallback(
    async (
      data: Record<string, unknown>,
      eq: Record<string, string | number | boolean | null>
    ): Promise<{ data: unknown[] | null; error: string | null }> => {
      setLoading(true);
      const result = await easelClient.updateWhere(table, eq, data);
      setLoading(false);
      return { data: result.data ? [result.data] : null, error: result.error };
    },
    [table]
  );

  const remove = useCallback(
    async (
      eq: Record<string, string | number | boolean | null>
    ): Promise<{ error: string | null }> => {
      setLoading(true);
      // For delete, use first eq match
      const entries = Object.entries(eq).filter(([, v]) => v !== null && v !== undefined);
      if (entries.length === 0) {
        setLoading(false);
        return { error: "No filter provided for delete" };
      }
      const [key, value] = entries[0];
      const result = await easelClient.delete(table, value as string | number);
      setLoading(false);
      return { error: result.error };
    },
    [table]
  );

  return { insert, update, remove, loading };
}