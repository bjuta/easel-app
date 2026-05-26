import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface UseSupabaseQueryOptions<T> {
  table: string;
  columns?: string;
  eq?: Record<string, string | number | boolean | null>;
  orderColumn?: string;
  orderAscending?: boolean;
  limit?: number;
  enabled?: boolean;
  single?: boolean;
  transform?: (row: Record<string, unknown>) => T;
}

export interface UseSupabaseQueryResult<T> {
  data: T[];
  singleData: T | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  setData: React.Dispatch<React.SetStateAction<T[]>>;
}

export function useSupabaseQuery<T>(
  options: UseSupabaseQueryOptions<T>
): UseSupabaseQueryResult<T> {
  const {
    table,
    columns = "*",
    eq,
    orderColumn,
    orderAscending = false,
    limit,
    enabled = true,
    single = false,
    transform,
  } = options;

  const [data, setData] = useState<T[]>([]);
  const [singleData, setSingleData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const transformRef = useRef(transform);
  transformRef.current = transform;

  // Stable dependency for eq object contents
  const eqKey = eq ? JSON.stringify(eq) : "";

  const fetch = useCallback(async () => {
    if (!enabled) {
      setData([]);
      setSingleData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let query = supabase.from(table).select(columns);

    if (eq) {
      for (const [key, value] of Object.entries(eq)) {
        if (value === null || value === undefined) continue;
        query = query.eq(key, value);
      }
    }

    if (orderColumn) {
      query = query.order(orderColumn, { ascending: orderAscending });
    }

    if (limit) {
      query = query.limit(limit);
    }

    try {
      if (single) {
        const { data: result, error: err } = await query.maybeSingle();
        if (err) {
          setError(err.message);
        } else if (result) {
          setSingleData(
            transformRef.current
              ? transformRef.current(result as Record<string, unknown>)
              : (result as T)
          );
        } else {
          setSingleData(null);
        }
      } else {
        const { data: result, error: err } = await query;
        if (err) {
          setError(err.message);
        } else if (result) {
          setData(
            transformRef.current
              ? (result as Record<string, unknown>[]).map((r) =>
                  transformRef.current(r)
                )
              : (result as T[])
          );
        } else {
          setData([]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed");
    }

    setLoading(false);
  }, [table, columns, eqKey, orderColumn, orderAscending, limit, enabled, single]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return {
    data,
    singleData,
    loading,
    error,
    refresh: fetch,
    setData,
  };
}