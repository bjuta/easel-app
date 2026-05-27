import { useState, useEffect, useCallback, useRef } from "react";
import { easelClient } from "@/lib/easel-api";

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

    let queryPromise: Promise<{ data: T[] | null; error: string | null }>;
    
    if (single && eq?.id) {
      queryPromise = easelClient.get<T>(table, eq.id as string, columns).then(r => ({
        data: r.data ? [r.data] : [],
        error: r.error,
      }));
    } else {
      queryPromise = easelClient.list<T>(table, {
        columns,
        eq: eq as Record<string, string | number | boolean | null>,
        orderColumn,
        orderAscending,
        limit,
      }).then(r => ({ data: r.data, error: r.error }));
    }

    try {
      queryPromise.then(({ data: result, error: err }) => {
        if (err) {
          setError(err);
        } else if (single) {
          setSingleData(
            result && result.length > 0
              ? (transformRef.current
                  ? transformRef.current(result[0] as Record<string, unknown>)
                  : (result[0] as T))
              : null
          );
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
        setLoading(false);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed");
      setLoading(false);
    }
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