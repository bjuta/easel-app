import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface AnalyticsEvent {
  id: number;
  organization_id: number;
  user_id: string | null;
  event_type: string;
  resource_type: string | null;
  resource_id: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DailyBucket {
  date: string;
  label: string;
  assets_created: number;
  assets_approved: number;
  assets_exported: number;
  ai_generations: number;
  ai_analyses: number;
  campaigns_created: number;
  sessions: number;
}

export interface MemberStats {
  user_id: string;
  assets_created: number;
  assets_approved: number;
  ai_generations: number;
  last_active: string;
}

export interface FormatBreakdown {
  format: string;
  count: number;
}

export interface TemplateUsage {
  template_family: string;
  count: number;
}

export interface QualityTrend {
  date: string;
  label: string;
  avg_score: number | null;
  count: number;
}

export interface AggregatedAnalytics {
  events: AnalyticsEvent[];
  daily: DailyBucket[];
  members: MemberStats[];
  formats: FormatBreakdown[];
  templates: TemplateUsage[];
  qualityTrend: QualityTrend[];
  totals: {
    assets_created: number;
    assets_approved: number;
    assets_exported: number;
    ai_generations: number;
    ai_analyses: number;
    campaigns_created: number;
    sessions: number;
    avg_ai_score: number | null;
  };
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

function buildDateRange(days: number): string[] {
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function dateLabel(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00");
  if (days <= 7) {
    return d.toLocaleDateString("en-US", { weekday: "short" });
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function useStudioAnalytics(
  organizationId: number | null,
  days = 30
): AggregatedAnalytics {
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!organizationId) {
      setEvents([]);
      setLoading(false);
      return;
    }

    async function fetchEvents() {
      setLoading(true);
      setError(null);

      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      cutoff.setHours(0, 0, 0, 0);

      const { data, error: fetchErr } = await supabase
        .from("studio_analytics_events")
        .select("*")
        .eq("organization_id", organizationId)
        .gte("created_at", cutoff.toISOString())
        .order("created_at", { ascending: true });

      if (fetchErr) {
        setError(fetchErr.message);
        setEvents([]);
      } else {
        setEvents((data || []) as AnalyticsEvent[]);
      }
      setLoading(false);
    }

    fetchEvents();
  }, [organizationId, days, refreshKey]);

  const dateRange = useMemo(() => buildDateRange(days), [days]);

  const daily = useMemo(() => {
    const bucket = new Map<string, DailyBucket>();
    dateRange.forEach((d) => {
      bucket.set(d, {
        date: d,
        label: dateLabel(d, days),
        assets_created: 0,
        assets_approved: 0,
        assets_exported: 0,
        ai_generations: 0,
        ai_analyses: 0,
        campaigns_created: 0,
        sessions: 0,
      });
    });

    events.forEach((e) => {
      const d = new Date(e.created_at);
      d.setHours(0, 0, 0, 0);
      const key = d.toISOString().slice(0, 10);
      const b = bucket.get(key);
      if (!b) return;

      switch (e.event_type) {
        case "asset_created":
          b.assets_created++;
          break;
        case "asset_approved":
          b.assets_approved++;
          break;
        case "asset_exported":
          b.assets_exported++;
          break;
        case "ai_copy_generated":
          b.ai_generations++;
          break;
        case "ai_copy_analyzed":
          b.ai_analyses++;
          break;
        case "campaign_created":
          b.campaigns_created++;
          break;
        case "session_start":
          b.sessions++;
          break;
      }
    });

    return Array.from(bucket.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [events, dateRange, days]);

  const members = useMemo(() => {
    const map = new Map<string, MemberStats>();
    events.forEach((e) => {
      if (!e.user_id) return;
      const m = map.get(e.user_id) || {
        user_id: e.user_id,
        assets_created: 0,
        assets_approved: 0,
        ai_generations: 0,
        last_active: e.created_at,
      };
      if (e.event_type === "asset_created") m.assets_created++;
      if (e.event_type === "asset_approved") m.assets_approved++;
      if (e.event_type === "ai_copy_generated") m.ai_generations++;
      if (new Date(e.created_at) > new Date(m.last_active)) {
        m.last_active = e.created_at;
      }
      map.set(e.user_id, m);
    });
    return Array.from(map.values()).sort((a, b) => b.assets_created - a.assets_created);
  }, [events]);

  const formats = useMemo(() => {
    const map = new Map<string, number>();
    events
      .filter((e) => e.event_type === "asset_exported")
      .forEach((e) => {
        const fmt = String(e.metadata?.output_format || "unknown");
        map.set(fmt, (map.get(fmt) || 0) + 1);
      });
    return Array.from(map.entries())
      .map(([format, count]) => ({ format, count }))
      .sort((a, b) => b.count - a.count);
  }, [events]);

  const templates = useMemo(() => {
    const map = new Map<string, number>();
    events
      .filter((e) => e.event_type === "template_used")
      .forEach((e) => {
        const fam = String(e.metadata?.template_family || "unknown");
        map.set(fam, (map.get(fam) || 0) + 1);
      });
    return Array.from(map.entries())
      .map(([template_family, count]) => ({ template_family, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [events]);

  const qualityTrend = useMemo(() => {
    const bucket = new Map<string, { total: number; count: number }>();
    dateRange.forEach((d) => bucket.set(d, { total: 0, count: 0 }));

    events
      .filter((e) => e.event_type === "ai_copy_analyzed" && typeof e.metadata?.score === "number")
      .forEach((e) => {
        const d = new Date(e.created_at);
        d.setHours(0, 0, 0, 0);
        const key = d.toISOString().slice(0, 10);
        const b = bucket.get(key);
        if (!b) return;
        b.total += e.metadata.score as number;
        b.count++;
      });

    return Array.from(bucket.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, { total, count }]) => ({
        date,
        label: dateLabel(date, days),
        avg_score: count > 0 ? Math.round((total / count) * 100) / 100 : null,
        count,
      }));
  }, [events, dateRange, days]);

  const totals = useMemo(() => {
    let assets_created = 0;
    let assets_approved = 0;
    let assets_exported = 0;
    let ai_generations = 0;
    let ai_analyses = 0;
    let campaigns_created = 0;
    let sessions = 0;
    let scoreTotal = 0;
    let scoreCount = 0;

    events.forEach((e) => {
      switch (e.event_type) {
        case "asset_created":
          assets_created++;
          break;
        case "asset_approved":
          assets_approved++;
          break;
        case "asset_exported":
          assets_exported++;
          break;
        case "ai_copy_generated":
          ai_generations++;
          break;
        case "ai_copy_analyzed":
          ai_analyses++;
          if (typeof e.metadata?.score === "number") {
            scoreTotal += e.metadata.score;
            scoreCount++;
          }
          break;
        case "campaign_created":
          campaigns_created++;
          break;
        case "session_start":
          sessions++;
          break;
      }
    });

    return {
      assets_created,
      assets_approved,
      assets_exported,
      ai_generations,
      ai_analyses,
      campaigns_created,
      sessions,
      avg_ai_score: scoreCount > 0 ? Math.round((scoreTotal / scoreCount) * 100) / 100 : null,
    };
  }, [events]);

  return {
    events,
    daily,
    members,
    formats,
    templates,
    qualityTrend,
    totals,
    loading,
    error,
    refresh: () => setRefreshKey((k) => k + 1),
  };
}