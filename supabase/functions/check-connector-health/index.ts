import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ConnectorCheck {
  id: string | number;
  connector_type: string;
  display_name: string;
  settings: Record<string, unknown>;
  organization_id: number;
}

interface HealthResult {
  id: string | number;
  status: "healthy" | "needs_review" | "failed" | "expired" | "disconnected";
  latency_ms: number;
  status_code?: number;
  reachable: boolean;
  asset_count: number;
  last_checked_at: string;
  message: string;
  details?: Record<string, unknown>;
}

async function recordSyncRun(
  supabase: ReturnType<typeof createClient>,
  organization_id: number,
  connector_id: number | undefined,
  status: string,
  started_at: string,
  items_seen: number,
  items_created: number,
  items_failed: number,
  error_message?: string
) {
  try {
    await supabase.from("studio_sync_runs").insert({
      organization_id,
      connector_id: connector_id ?? null,
      status,
      started_at,
      finished_at: new Date().toISOString(),
      items_seen,
      items_created,
      items_updated: 0,
      items_failed,
      error_message: error_message || null,
      run_type: "health_check",
    });
  } catch (err) {
    console.error("Failed to record sync run:", err);
  }
}

async function checkUrlReachable(
  url: string,
  connectorType: string
): Promise<{
  reachable: boolean;
  latency_ms: number;
  status_code?: number;
  error?: string;
  ssl_valid?: boolean;
  robots_blocked?: boolean;
}> {
  const start = Date.now();

  try {
    let normalized = url;
    if (!normalized.startsWith("http")) {
      normalized = "https://" + normalized;
    }
    normalized = normalized.replace(/\/$/, "");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(normalized, {
      method: "HEAD",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; EaselBot/1.0; +https://easel.ai)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: controller.signal,
      redirect: "follow",
    });

    clearTimeout(timeout);

    const latency_ms = Date.now() - start;

    let robots_blocked = false;
    if (connectorType !== "wakilisha") {
      try {
        const robotsUrl = new URL("/robots.txt", normalized).href;
        const robotsRes = await fetch(robotsUrl, {
          method: "GET",
          signal: AbortSignal.timeout(5000),
        });
        if (robotsRes.ok) {
          const robotsText = await robotsRes.text();
          robots_blocked = robotsText.toLowerCase().includes("disallow") &&
            new RegExp(`User-agent:\\s*\\*`, "i").test(robotsText);
        }
      } catch {
        // robots.txt check is non-critical
      }
    }

    let ssl_valid = true;
    if (normalized.startsWith("https://")) {
      try {
        const urlObj = new URL(normalized);
        const tlsRes = await fetch(`https://${urlObj.hostname}`, {
          method: "HEAD",
          signal: AbortSignal.timeout(5000),
        });
        ssl_valid = tlsRes.ok;
      } catch {
        ssl_valid = false;
      }
    }

    return {
      reachable: true,
      latency_ms,
      status_code: res.status,
      ssl_valid,
      robots_blocked,
    };
  } catch (err) {
    const latency_ms = Date.now() - start;
    const errorMsg = (err as Error).message;

    if (errorMsg.includes("abort") || errorMsg.includes("Abort")) {
      return { reachable: false, latency_ms, error: "Connection timed out (15s)" };
    }
    if (errorMsg.includes("CERT") || errorMsg.includes("SSL") || errorMsg.includes("TLS")) {
      return { reachable: false, latency_ms, error: "SSL certificate error", ssl_valid: false };
    }
    if (errorMsg.includes("ENOTFOUND") || errorMsg.includes("getaddrinfo") || errorMsg.includes("DNS")) {
      return { reachable: false, latency_ms, error: "Domain not found or DNS failed" };
    }
    if (errorMsg.includes("ECONNREFUSED")) {
      return { reachable: false, latency_ms, error: "Connection refused — server may be down" };
    }

    return { reachable: false, latency_ms, error: errorMsg };
  }
}

async function checkFileConnector(
  supabase: ReturnType<typeof createClient>,
  organization_id: number,
  connectorType: string,
  settings: Record<string, unknown>
): Promise<{
  asset_count: number;
  healthy: boolean;
  message: string;
}> {
  const { data: assetCount, error } = await supabase
    .from("studio_source_entities")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organization_id)
    .eq("source", connectorType);

  if (error) {
    console.error("Count error:", error);
    return { asset_count: 0, healthy: false, message: "Failed to query source entity count" };
  }

  // Also count source_assets
  const { count: assetCount2, error: assetErr } = await supabase
    .from("studio_source_assets")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organization_id)
    .eq("source", connectorType);

  const count = (assetCount || 0) + (assetCount2 || 0);

  if (count === 0) {
    return {
      asset_count: 0,
      healthy: false,
      message: "No source data remains from this upload — may have been deleted",
    };
  }

  return {
    asset_count: count,
    healthy: true,
    message: `${count} source items from this connector`,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as {
      connectors: ConnectorCheck[];
      organization_id: number;
    };

    const { connectors, organization_id } = body;

    if (!Array.isArray(connectors) || connectors.length === 0) {
      return new Response(
        JSON.stringify({ error: "connectors array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({ error: "Supabase not configured on edge function" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const results: HealthResult[] = [];

    for (const connector of connectors) {
      const startedAt = new Date().toISOString();
      const urlBasedTypes = ["website", "wordpress", "wakilisha"];
      const isUrlBased = urlBasedTypes.includes(connector.connector_type);
      const start = Date.now();

      let result: HealthResult;

      if (isUrlBased) {
        const url = connector.settings?.url as string;
        if (!url) {
          result = {
            id: connector.id,
            status: "failed",
            latency_ms: 0,
            reachable: false,
            asset_count: 0,
            last_checked_at: new Date().toISOString(),
            message: "No URL configured for this connector",
          };
        } else {
          const urlCheck = await checkUrlReachable(url, connector.connector_type);

          // Count source entities + assets from this source type
          const { count: entCount, error: entErr } = await supabase
            .from("studio_source_entities")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organization_id)
            .eq("source", connector.connector_type);

          const { count: assetCount, error: assetErr } = await supabase
            .from("studio_source_assets")
            .select("id", { count: "exact", head: true })
            .eq("organization_id", organization_id)
            .eq("source", connector.connector_type);

          const assetsFromSource = (entErr ? 0 : (entCount || 0)) + (assetErr ? 0 : (assetCount || 0));

          let status: HealthResult["status"];
          let message: string;

          if (!urlCheck.reachable) {
            status = "failed";
            message = urlCheck.error || "Unreachable";
          } else if (urlCheck.robots_blocked) {
            status = "needs_review";
            message = `Reachable (${urlCheck.latency_ms}ms) — robots.txt may block scraping`;
          } else if (urlCheck.latency_ms > 5000) {
            status = "needs_review";
            message = `Slow response (${urlCheck.latency_ms}ms)`;
          } else if (urlCheck.ssl_valid === false) {
            status = "needs_review";
            message = `SSL certificate invalid or expired`;
          } else {
            status = "healthy";
            message = `Reachable in ${urlCheck.latency_ms}ms · ${assetsFromSource} source items cached`;
          }

          result = {
            id: connector.id,
            status,
            latency_ms: urlCheck.latency_ms,
            status_code: urlCheck.status_code,
            reachable: urlCheck.reachable,
            asset_count: assetsFromSource,
            last_checked_at: new Date().toISOString(),
            message,
            details: {
              ssl_valid: urlCheck.ssl_valid,
              robots_blocked: urlCheck.robots_blocked,
              error: urlCheck.error,
            },
          };
        }
      } else {
        const fileCheck = await checkFileConnector(
          supabase,
          organization_id,
          connector.connector_type,
          connector.settings || {}
        );

        result = {
          id: connector.id,
          status: fileCheck.healthy ? "healthy" : "needs_review",
          latency_ms: Date.now() - start,
          reachable: fileCheck.healthy,
          asset_count: fileCheck.asset_count,
          last_checked_at: new Date().toISOString(),
          message: fileCheck.message,
        };
      }

      // Persist health results to studio_connectors
      try {
        await supabase.from("studio_connectors").update({
          status: result.status,
          last_health_checked_at: result.last_checked_at,
          items_found: result.asset_count,
          health_results: result,
          updated_at: new Date().toISOString(),
        }).eq("id", connector.id).eq("organization_id", organization_id);
      } catch (persistErr) {
        console.error("Failed to persist health result for connector", connector.id, persistErr);
      }

      // Record sync run for health check
      await recordSyncRun(
        supabase,
        organization_id,
        typeof connector.id === "number" ? connector.id : undefined,
        result.status === "healthy" ? "completed" : result.status,
        startedAt,
        result.asset_count,
        0,
        result.status === "failed" ? 1 : 0,
        result.status === "failed" ? result.message : undefined
      );

      results.push(result);
    }

    const healthy = results.filter((r) => r.status === "healthy").length;
    const needsReview = results.filter((r) => r.status === "needs_review").length;
    const failed = results.filter((r) => r.status === "failed").length;

    return new Response(
      JSON.stringify({
        success: true,
        checked_at: new Date().toISOString(),
        summary: {
          total: results.length,
          healthy,
          needs_review: needsReview,
          failed,
        },
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});