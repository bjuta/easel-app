import { supabase } from "./supabase";

export type AnalyticsEventType =
  | "asset_created"
  | "asset_updated"
  | "asset_exported"
  | "asset_approved"
  | "asset_rejected"
  | "asset_deleted"
  | "ai_copy_generated"
  | "ai_copy_analyzed"
  | "campaign_created"
  | "campaign_updated"
  | "template_used"
  | "plugin_enabled"
  | "plugin_disabled"
  | "plugin_configured"
  | "session_start"
  | "session_end";

interface TrackEventPayload {
  organization_id: number;
  event_type: AnalyticsEventType;
  resource_type?: string;
  resource_id?: number;
  metadata?: Record<string, unknown>;
}

export async function trackEvent(payload: TrackEventPayload): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("studio_analytics_events").insert({
      organization_id: payload.organization_id,
      user_id: user.id,
      event_type: payload.event_type,
      resource_type: payload.resource_type || null,
      resource_id: payload.resource_id || null,
      metadata: payload.metadata || {},
    });
  } catch {
    // Fail silently — analytics should never block user flow
  }
}

export const analytics = {
  asset: {
    created: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "asset_created", resource_type: "asset", resource_id: assetId, metadata: meta }),
    updated: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "asset_updated", resource_type: "asset", resource_id: assetId, metadata: meta }),
    exported: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "asset_exported", resource_type: "asset", resource_id: assetId, metadata: meta }),
    approved: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "asset_approved", resource_type: "asset", resource_id: assetId, metadata: meta }),
    rejected: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "asset_rejected", resource_type: "asset", resource_id: assetId, metadata: meta }),
    deleted: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "asset_deleted", resource_type: "asset", resource_id: assetId, metadata: meta }),
  },
  ai: {
    copyGenerated: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "ai_copy_generated", resource_type: "asset", resource_id: assetId, metadata: meta }),
    copyAnalyzed: (orgId: number, assetId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "ai_copy_analyzed", resource_type: "asset", resource_id: assetId, metadata: meta }),
  },
  campaign: {
    created: (orgId: number, campaignId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "campaign_created", resource_type: "campaign", resource_id: campaignId, metadata: meta }),
    updated: (orgId: number, campaignId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "campaign_updated", resource_type: "campaign", resource_id: campaignId, metadata: meta }),
  },
  template: {
    used: (orgId: number, templateFamily: string, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "template_used", resource_type: "template", metadata: { template_family: templateFamily, ...meta } }),
  },
  plugin: {
    enabled: (orgId: number, pluginKey: string, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "plugin_enabled", resource_type: "plugin", metadata: { plugin_key: pluginKey, ...meta } }),
    disabled: (orgId: number, pluginKey: string, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "plugin_disabled", resource_type: "plugin", metadata: { plugin_key: pluginKey, ...meta } }),
    configured: (orgId: number, pluginKey: string, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "plugin_configured", resource_type: "plugin", metadata: { plugin_key: pluginKey, ...meta } }),
  },
  session: {
    start: (orgId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "session_start", metadata: meta }),
    end: (orgId: number, meta?: Record<string, unknown>) =>
      trackEvent({ organization_id: orgId, event_type: "session_end", metadata: meta }),
  },
};