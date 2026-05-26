import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export interface PublishConnector {
  id: number;
  organization_id: number;
  channel_key: string;
  display_name: string | null;
  status: string;
  settings: Record<string, unknown>;
  last_published_at: string | null;
  created_at: string;
}

export interface PublishLog {
  id: number;
  connector_id: number;
  asset_id: number;
  status: string;
  platform_post_id: string | null;
  post_url: string | null;
  error_message: string | null;
  published_format: string | null;
  created_at: string;
}

const CHANNEL_META: Record<string, { label: string; icon: string; color: string; desc: string }> = {
  shopify: {
    label: "Shopify",
    icon: "ri-store-2-line",
    color: "text-emerald-600",
    desc: "Push products and content to your Shopify store",
  },
  wordpress: {
    label: "WordPress",
    icon: "ri-wordpress-line",
    color: "text-sky-600",
    desc: "Publish as posts or pages on your WordPress site",
  },
  instagram: {
    label: "Instagram",
    icon: "ri-instagram-line",
    color: "text-rose-600",
    desc: "Share image posts to your Instagram Business account",
  },
  tiktok: {
    label: "TikTok",
    icon: "ri-tiktok-line",
    color: "text-violet-600",
    desc: "Upload content to TikTok via web upload endpoint",
  },
  facebook: {
    label: "Facebook",
    icon: "ri-facebook-circle-line",
    color: "text-blue-600",
    desc: "Post to Facebook Pages",
  },
  linkedin: {
    label: "LinkedIn",
    icon: "ri-linkedin-box-line",
    color: "text-slate-600",
    desc: "Share as posts on LinkedIn Company Pages",
  },
  webhook: {
    label: "Custom Webhook",
    icon: "ri-webhook-line",
    color: "text-amber-600",
    desc: "POST asset data to any custom endpoint",
  },
};

export function getChannelMeta(key: string) {
  return CHANNEL_META[key] || { label: key, icon: "ri-share-line", color: "text-metadata-grey", desc: "" };
}

export function usePublishConnectors(organizationId: number | null) {
  const [connectors, setConnectors] = useState<PublishConnector[]>([]);
  const [logs, setLogs] = useState<PublishLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConnectors = useCallback(async () => {
    if (!organizationId) {
      setConnectors([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from("studio_publish_connectors")
      .select("id, organization_id, channel_key, display_name, status, settings, last_published_at, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (err) {
      setError(err.message);
    } else {
      setConnectors(
        (data || []).map((c) => ({
          ...c,
          settings: (c.settings as Record<string, unknown>) || {},
        }))
      );
    }
    setLoading(false);
  }, [organizationId]);

  const fetchLogs = useCallback(async (limit = 50) => {
    if (!organizationId) return;
    setLogsLoading(true);
    const { data, error: err } = await supabase
      .from("studio_publish_logs")
      .select("id, connector_id, asset_id, status, platform_post_id, post_url, error_message, published_format, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (!err && data) {
      setLogs(data as PublishLog[]);
    }
    setLogsLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchConnectors();
    fetchLogs();
  }, [fetchConnectors, fetchLogs]);

  async function createConnector(
    channelKey: string,
    displayName: string,
    settings: Record<string, unknown>
  ) {
    if (!organizationId) return null;
    const { data, error: err } = await supabase
      .from("studio_publish_connectors")
      .insert({
        organization_id: organizationId,
        channel_key: channelKey,
        display_name: displayName,
        status: "connected",
        settings,
      })
      .select("id")
      .single();

    if (err) {
      setError(err.message);
      return null;
    }
    await fetchConnectors();
    return data?.id;
  }

  async function updateConnector(id: number, updates: Partial<PublishConnector>) {
    const { error: err } = await supabase
      .from("studio_publish_connectors")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("organization_id", organizationId || 0);

    if (!err) await fetchConnectors();
  }

  async function deleteConnector(id: number) {
    const { error: err } = await supabase
      .from("studio_publish_connectors")
      .delete()
      .eq("id", id)
      .eq("organization_id", organizationId || 0);

    if (!err) await fetchConnectors();
  }

  async function publishAsset(
    connectorId: number,
    assetId: number,
    options?: Record<string, unknown>
  ): Promise<{ success: boolean; postId?: string; url?: string; error?: string }> {
    if (!organizationId) return { success: false, error: "No organization selected" };

    const { data, error: err } = await supabase.functions.invoke("publish-asset", {
      body: {
        asset_id: assetId,
        connector_id: connectorId,
        organization_id: organizationId,
        options,
      },
    });

    if (err) {
      return { success: false, error: err.message };
    }

    // Refresh logs after publish
    await fetchLogs();
    return data || { success: false, error: "Unknown error" };
  }

  return {
    connectors,
    logs,
    loading,
    logsLoading,
    error,
    refresh: fetchConnectors,
    refreshLogs: fetchLogs,
    createConnector,
    updateConnector,
    deleteConnector,
    publishAsset,
  };
}