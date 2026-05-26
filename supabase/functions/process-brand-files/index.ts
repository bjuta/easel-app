import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface UploadRequest {
  fileName: string;
  fileType: string;
  fileSize: number;
  base64Content: string;
  category: string;
  organization_id: number;
  connector_id?: number;
  width?: number;
  height?: number;
}

function inferDocEntityType(category: string, fileType: string): string {
  const cat = category.toLowerCase();
  if (cat.includes("brand_assets") || cat.includes("logo")) return "brand_asset";
  if (cat.includes("guideline")) return "guideline";
  if (cat.includes("product")) return "product";
  if (cat.includes("campaign")) return "campaign_material";
  if (cat.includes("testimonial")) return "testimonial";
  if (cat.includes("team") || cat.includes("people")) return "about";
  if (fileType.includes("pdf")) return "document";
  return "document";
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
      run_type: "full",
    });
  } catch (err) {
    console.error("Failed to record sync run:", err);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as UploadRequest;
    const {
      fileName,
      fileType,
      fileSize,
      base64Content,
      category,
      organization_id,
      connector_id,
      width,
      height,
    } = body;

    if (!fileName || !fileType || !organization_id) {
      return new Response(
        JSON.stringify({ error: "fileName, fileType, and organization_id are required" }),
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

    const startedAt = new Date().toISOString();
    let itemsSeen = 1;
    let itemsCreated = 0;
    let itemsFailed = 0;

    const isImage = fileType.startsWith("image/");
    const baseName = fileName.replace(/\.[^/.]+$/, "");
    const inserted: Array<{ id: number; name: string; type: string }> = [];

    if (isImage) {
      // Legacy insert
      const { data, error } = await supabase.from("studio_media_assets").insert({
        name: baseName,
        filename: fileName,
        original_url: base64Content,
        thumbnail_url: base64Content,
        type: "image",
        mime_type: fileType,
        size_bytes: fileSize,
        width: width || 0,
        height: height || 0,
        tags: [category],
        organization_id,
        metadata: {
          source: "upload",
          category,
          uploaded_at: new Date().toISOString(),
        },
      }).select("id, name").single();

      if (error) {
        console.error("Media insert error:", error);
        itemsFailed++;
        return new Response(
          JSON.stringify({ error: `Media insert failed: ${error.message}` }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (data) {
        inserted.push({ id: data.id as number, name: data.name as string, type: "media" });
      }

      // New source asset
      const { error: assetErr } = await supabase.from("studio_source_assets").insert({
        organization_id,
        connector_id: connector_id ?? null,
        thumbnail: base64Content,
        asset_type: "image",
        dimensions: width && height ? `${width}x${height}` : "",
        quality_score: 80,
        rights_status: "needs_review",
        freshness: "current",
        approval_state: "needs_review",
        source: "upload",
        file_url: base64Content,
      });
      if (assetErr) {
        console.error("Source asset insert error:", assetErr);
      } else {
        itemsCreated++;
      }
    } else {
      // Document — legacy insert
      const entityType = inferDocEntityType(category, fileType);
      const { data, error } = await supabase.from("studio_assets").insert({
        title: baseName,
        entity_type: entityType,
        copy_headline: baseName,
        copy_subline: `Uploaded ${category.replace(/_/g, " ")}`,
        copy_metadata: {
          source: "upload",
          category,
          file_name: fileName,
          file_type: fileType,
          file_size: fileSize,
          uploaded_at: new Date().toISOString(),
        },
        approval_status: "draft",
        quality_status: "Good",
        organization_id,
      }).select("id, title").single();

      if (error) {
        console.error("Asset insert error:", error);
        itemsFailed++;
        return new Response(
          JSON.stringify({ error: `Asset insert failed: ${error.message}` }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (data) {
        inserted.push({ id: data.id as number, name: data.title as string, type: "asset" });
      }

      // New source entity
      const { error: entityErr } = await supabase.from("studio_source_entities").insert({
        organization_id,
        connector_id: connector_id ?? null,
        title: baseName,
        entity_type: entityType,
        freshness: "current",
        confidence: 75,
        source: "upload",
        usable: true,
        needs_review: false,
        content_preview: `Uploaded file: ${fileName}`,
      });
      if (entityErr) {
        console.error("Entity insert error:", entityErr);
      } else {
        itemsCreated++;
      }
    }

    // Record sync run
    await recordSyncRun(
      supabase,
      organization_id,
      connector_id,
      "completed",
      startedAt,
      itemsSeen,
      itemsCreated,
      itemsFailed
    );

    return new Response(
      JSON.stringify({
        success: true,
        assets_created: inserted.filter((i) => i.type !== "media").length,
        media_created: inserted.filter((i) => i.type === "media").length,
        total_created: inserted.length,
        assets: inserted,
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