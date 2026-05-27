import { useCallback, useEffect, useRef, useState } from "react";

interface LivePollingOptions<T> {
  fetcher: () => Promise<T> | T;
  intervalMs?: number;
  enabled?: boolean;
  onError?: (err: unknown) => void;
  simulateDrift?: (prev: T) => T;
}

interface LivePollingState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isLive: boolean;
  isStale: boolean;
}

interface LivePollingControls {
  pause: () => void;
  resume: () => void;
  refresh: () => void;
  paused: boolean;
}

export function useLivePolling<T>(
  options: LivePollingOptions<T>
): LivePollingState<T> & LivePollingControls {
  const {
    fetcher,
    intervalMs = 5000,
    enabled = true,
    onError,
    simulateDrift,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [paused, setPaused] = useState(false);
  const [isStale, setIsStale] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const staleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const initialRef = useRef(true);

  // Keep latest callbacks / data in refs so tick stays stable
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const simulateDriftRef = useRef(simulateDrift);
  simulateDriftRef.current = simulateDrift;
  const dataRef = useRef(data);
  dataRef.current = data;
  const intervalMsRef = useRef(intervalMs);
  intervalMsRef.current = intervalMs;

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (staleTimeoutRef.current) {
      clearTimeout(staleTimeoutRef.current);
      staleTimeoutRef.current = null;
    }
  }, []);

  const tick = useCallback(async () => {
    if (!mountedRef.current || paused) return;

    try {
      let result: Awaited<T> = await fetcherRef.current();

      // If simulateDrift is provided and we have previous data, apply it
      if (simulateDriftRef.current && dataRef.current) {
        result = await Promise.resolve(simulateDriftRef.current(dataRef.current));
      }

      if (mountedRef.current) {
        setData(result);
        setLastUpdated(new Date());
        setError(null);
        setIsStale(false);

        // Mark stale if next tick doesn't happen within 2x interval
        if (staleTimeoutRef.current) clearTimeout(staleTimeoutRef.current);
        staleTimeoutRef.current = setTimeout(() => {
          if (mountedRef.current) setIsStale(true);
        }, intervalMsRef.current * 2 + 1000);
      }
    } catch (err) {
      if (mountedRef.current) {
        const msg = err instanceof Error ? err.message : "Update failed";
        setError(msg);
        onErrorRef.current?.(err);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [paused]);

  // ── Effect: initial fetch + interval ──
  // We intentionally do NOT depend on `tick` or `fetcher` so that data
  // updates don't recreate the interval and cause a re-fetch loop.
  useEffect(() => {
    mountedRef.current = true;

    if (!enabled || paused) {
      clearTimers();
      return () => {
        mountedRef.current = false;
        clearTimers();
      };
    }

    // Initial fetch only on first mount or when re-enabling/resuming
    if (initialRef.current) {
      initialRef.current = false;
      setLoading(true);
      tick();
    }

    // Start interval with a stable callback wrapper
    intervalRef.current = setInterval(() => {
      tick();
    }, intervalMs);

    return () => {
      mountedRef.current = false;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, paused, intervalMs, clearTimers]);

  const pause = useCallback(() => {
    setPaused(true);
    clearTimers();
  }, [clearTimers]);

  const resume = useCallback(() => {
    setPaused(false);
    setIsStale(false);
    initialRef.current = true;
  }, []);

  const refresh = useCallback(() => {
    setIsStale(false);
    setLoading(true);
    tick();
  }, [tick]);

  return {
    data,
    loading,
    error,
    lastUpdated,
    isLive: enabled && !paused && !isStale,
    isStale,
    pause,
    resume,
    refresh,
    paused,
  };
}