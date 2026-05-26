import { useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { PostgrestError } from "@supabase/supabase-js";

export interface UseSupabaseMutationResult {
  insert: (
    data: Record<string, unknown> | Record<string, unknown>[]
  ) => Promise<{ data: unknown[] | null; error: PostgrestError | null }>;
  update: (
    data: Record<string, unknown>,
    eq: Record<string, string | number | boolean | null>
  ) => Promise<{ data: unknown[] | null; error: PostgrestError | null }>;
  remove: (
    eq: Record<string, string | number | boolean | null>
  ) => Promise<{ error: PostgrestError | null }>;
  loading: boolean;
}

export function useSupabaseMutation(table: string): UseSupabaseMutationResult {
  const [loading, setLoading] = useState(false);

  const insert = useCallback(
    async (
      data: Record<string, unknown> | Record<string, unknown>[]
    ): Promise<{ data: unknown[] | null; error: PostgrestError | null }> => {
      setLoading(true);
      const { data: result, error } = await supabase
        .from(table)
        .insert(data)
        .select();
      setLoading(false);
      return { data: result, error };
    },
    [table]
  );

  const update = useCallback(
    async (
      data: Record<string, unknown>,
      eq: Record<string, string | number | boolean | null>
    ): Promise<{ data: unknown[] | null; error: PostgrestError | null }> => {
      setLoading(true);
      let query = supabase.from(table).update(data);
      for (const [key, value] of Object.entries(eq)) {
        if (value === null || value === undefined) continue;
        query = query.eq(key, value);
      }
      const { data: result, error } = await query.select();
      setLoading(false);
      return { data: result, error };
    },
    [table]
  );

  const remove = useCallback(
    async (
      eq: Record<string, string | number | boolean | null>
    ): Promise<{ error: PostgrestError | null }> => {
      setLoading(true);
      let query = supabase.from(table).delete();
      for (const [key, value] of Object.entries(eq)) {
        if (value === null || value === undefined) continue;
        query = query.eq(key, value);
      }
      const { error } = await query;
      setLoading(false);
      return { error };
    },
    [table]
  );

  return { insert, update, remove, loading };
}