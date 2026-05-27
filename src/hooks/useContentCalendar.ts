import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export interface CalendarEvent {
  id: number;
  type: "scheduled_job" | "publish_log" | "calendar_event";
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  asset_id: number | null;
  brief_id: number | null;
  channel_key: string | null;
  channel_label: string | null;
  event_type: string | null;
  notes: string | null;
  color: string;
}

export function useContentCalendar(organizationId: number | null) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async (range?: { start: string; end: string }) => {
    if (!organizationId) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const allEvents: CalendarEvent[] = [];

    // 1. Fetch scheduled jobs
    const { data: jobs } = await supabase
      .from("studio_scheduled_jobs")
      .select("id, asset_id, scheduled_at, status, trigger_event, rule_id")
      .eq("organization_id", organizationId)
      .order("scheduled_at", { ascending: true });

    // Fetch rule names and asset titles in parallel
    const ruleIds = new Set<number>();
    const assetIds = new Set<number>();
    for (const j of jobs || []) {
      if (j.rule_id) ruleIds.add(j.rule_id);
      if (j.asset_id) assetIds.add(j.asset_id);
    }

    const [rulesRes, assetsRes] = await Promise.all([
      ruleIds.size > 0
        ? supabase.from("studio_workflow_rules").select("id, name").in("id", Array.from(ruleIds))
        : { data: [] },
      assetIds.size > 0
        ? supabase.from("studio_assets").select("id, title").in("id", Array.from(assetIds))
        : { data: [] },
    ]);

    const ruleMap = new Map((rulesRes.data || []).map((r) => [r.id, r.name]));
    const assetMap = new Map((assetsRes.data || []).map((a) => [a.id, a.title]));

    for (const job of jobs || []) {
      const assetTitle = job.asset_id ? (assetMap.get(job.asset_id) || "Asset") : "";
      const ruleName = job.rule_id ? (ruleMap.get(job.rule_id) || "Workflow") : "";
      allEvents.push({
        id: job.id,
        type: "scheduled_job",
        title: `${ruleName}: ${assetTitle}`,
        scheduled_at: job.scheduled_at,
        duration_minutes: 0,
        status: job.status,
        asset_id: job.asset_id,
        brief_id: null,
        channel_key: null,
        channel_label: ruleName,
        event_type: job.trigger_event,
        notes: `Scheduled workflow execution: ${job.trigger_event}`,
        color: "#8B5CF6",
      });
    }

    // 2. Fetch publish logs (past and upcoming)
    const { data: logs } = await supabase
      .from("studio_publish_logs")
      .select("id, asset_id, connector_id, status, created_at, platform_post_id, post_url")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    const connectorIds = new Set<number>();
    const logAssetIds = new Set<number>();
    for (const l of logs || []) {
      if (l.connector_id) connectorIds.add(l.connector_id);
      if (l.asset_id) logAssetIds.add(l.asset_id);
    }

    const [connectorsRes, logAssetsRes] = await Promise.all([
      connectorIds.size > 0
        ? supabase.from("studio_publish_connectors").select("id, channel_key, display_name").in("id", Array.from(connectorIds))
        : { data: [] },
      logAssetIds.size > 0
        ? supabase.from("studio_assets").select("id, title").in("id", Array.from(logAssetIds))
        : { data: [] },
    ]);

    const connMap = new Map((connectorsRes.data || []).map((c) => [c.id, { key: c.channel_key, label: c.display_name || c.channel_key }]));
    const logAssetMap = new Map((logAssetsRes.data || []).map((a) => [a.id, a.title]));

    for (const log of logs || []) {
      const assetTitle = log.asset_id ? (logAssetMap.get(log.asset_id) || "Asset") : "";
      const conn = log.connector_id ? connMap.get(log.connector_id) : null;
      allEvents.push({
        id: log.id + 100000,
        type: "publish_log",
        title: `Published: ${assetTitle}`,
        scheduled_at: log.created_at,
        duration_minutes: 0,
        status: log.status,
        asset_id: log.asset_id,
        brief_id: null,
        channel_key: conn?.key || null,
        channel_label: conn?.label || "Channel",
        event_type: "publish",
        notes: log.post_url || `Post ID: ${log.platform_post_id || "N/A"}`,
        color: log.status === "published" ? "#10B981" : "#EF4444",
      });
    }

    // 3. Fetch calendar events
    const calQuery = supabase
      .from("studio_content_calendar_events")
      .select("*")
      .eq("organization_id", organizationId)
      .order("scheduled_at", { ascending: true });

    if (range) {
      calQuery.gte("scheduled_at", range.start).lte("scheduled_at", range.end);
    }

    const { data: calEvents } = await calQuery;

    for (const ev of calEvents || []) {
      allEvents.push({
        id: ev.id + 200000,
        type: "calendar_event",
        title: ev.title,
        scheduled_at: ev.scheduled_at,
        duration_minutes: ev.duration_minutes || 0,
        status: ev.status,
        asset_id: ev.asset_id,
        brief_id: ev.brief_id,
        channel_key: ev.channel_key,
        channel_label: ev.channel_key || "Manual",
        event_type: ev.event_type,
        notes: ev.notes,
        color: ev.event_type === "publish" ? "#F59E0B" : "#6366F1",
      });
    }

    // Filter by range if provided
    if (range) {
      const filtered = allEvents.filter(
        (e) => e.scheduled_at >= range.start && e.scheduled_at <= range.end
      );
      setEvents(filtered);
    } else {
      setEvents(allEvents);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  async function createCalendarEvent(event: {
    title: string;
    asset_id?: number;
    brief_id?: number;
    event_type?: string;
    channel_key?: string;
    scheduled_at: string;
    duration_minutes?: number;
    notes?: string;
    assigned_to?: string;
  }) {
    if (!organizationId) throw new Error("No organization");
    const { data, error: err } = await supabase
      .from("studio_content_calendar_events")
      .insert({
        organization_id: organizationId,
        ...event,
        status: "scheduled",
      })
      .select()
      .single();

    if (err) throw err;
    await fetchEvents();
    return data;
  }

  async function updateCalendarEvent(id: number, updates: Partial<{ scheduled_at: string; title: string; notes: string; status: string }>) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await supabase
      .from("studio_content_calendar_events")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("organization_id", organizationId);

    if (err) throw err;
    await fetchEvents();
  }

  async function deleteCalendarEvent(id: number) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await supabase
      .from("studio_content_calendar_events")
      .delete()
      .eq("id", id)
      .eq("organization_id", organizationId);

    if (err) throw err;
    await fetchEvents();
  }

  // Drag-to-reschedule: update scheduled_at on a calendar event or scheduled job
  async function rescheduleEvent(
    eventId: number,
    eventType: "scheduled_job" | "calendar_event",
    newScheduledAt: string
  ) {
    if (eventType === "calendar_event") {
      await updateCalendarEvent(eventId, { scheduled_at: newScheduledAt });
    } else if (eventType === "scheduled_job") {
      const { error: err } = await supabase
        .from("studio_scheduled_jobs")
        .update({ scheduled_at: newScheduledAt, updated_at: new Date().toISOString() })
        .eq("id", eventId)
        .eq("organization_id", organizationId || 0);

      if (err) throw err;
      await fetchEvents();
    }
  }

  return {
    events,
    loading,
    error,
    refresh: fetchEvents,
    createCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    rescheduleEvent,
  };
}