import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CsvRequest {
  csvText: string;
  fileName: string;
  contentType: string;
  hasHeader: boolean;
  organization_id: number;
  connector_id?: number;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (char === '\n' || char === '\r') {
        if (currentField.length > 0 || currentRow.length > 0) {
          currentRow.push(currentField.trim());
          rows.push(currentRow);
          currentRow = [];
          currentField = "";
        }
        if (char === '\r' && nextChar === '\n') i++;
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.length > 0) rows.push(currentRow);
  }

  return rows.filter((r) => r.some((c) => c.length > 0));
}

function inferEntityType(
  row: Record<string, string>,
  contentTypeHint: string
): string {
  const typeVal = (row.type || row.category || row.entity_type || "").toLowerCase();
  const titleVal = (row.title || row.headline || "").toLowerCase();

  if (typeVal.includes("product")) return "product";
  if (typeVal.includes("service")) return "service";
  if (typeVal.includes("article") || typeVal.includes("blog") || typeVal.includes("post")) return "article";
  if (typeVal.includes("event")) return "event";
  if (typeVal.includes("testimonial") || typeVal.includes("review")) return "testimonial";
  if (typeVal.includes("location") || typeVal.includes("place") || typeVal.includes("address")) return "location";
  if (typeVal.includes("about") || typeVal.includes("team") || typeVal.includes("people")) return "about";
  if (typeVal.includes("career") || typeVal.includes("job")) return "career";

  if (titleVal.includes("product")) return "product";
  if (titleVal.includes("service")) return "service";

  const hint = contentTypeHint.toLowerCase();
  if (hint === "product") return "product";
  if (hint === "service") return "service";
  if (hint === "testimonial") return "testimonial";
  if (hint === "event") return "event";
  if (hint === "location") return "location";
  if (hint === "listing") return "product";

  return "landing_page";
}

function scoreHeaders(headers: string[]) {
  const scores = { title: 0, description: 1, image: 2, type: 3, url: 4 };

  headers.forEach((h, idx) => {
    const lower = h.toLowerCase();
    if (lower.includes("title") || lower.includes("name") || lower.includes("headline") || lower.includes("heading") || lower.includes("product") || lower.includes("service")) {
      if (scores.title === 0 || idx < scores.title) scores.title = idx;
    }
    if (lower.includes("description") || lower.includes("desc") || lower.includes("subline") || lower.includes("subtitle") || lower.includes("body") || lower.includes("content") || lower.includes("excerpt") || lower.includes("summary") || lower.includes("details") || lower.includes("about")) {
      if (scores.description === 1 || idx < scores.description) scores.description = idx;
    }
    if (lower.includes("image") || lower.includes("img") || lower.includes("photo") || lower.includes("picture") || lower.includes("thumbnail") || lower.includes("media") || lower.includes("src")) {
      if (scores.image === 2 || idx < scores.image) scores.image = idx;
    }
    if (lower.includes("type") || lower.includes("category") || lower.includes("kind") || lower.includes("entity") || lower.includes("tag") || lower.includes("class")) {
      if (scores.type === 3 || idx < scores.type) scores.type = idx;
    }
    if (lower.includes("url") || lower.includes("link") || lower.includes("website") || lower.includes("web") || lower.includes("href") || lower.includes("page")) {
      if (scores.url === 4 || idx < scores.url) scores.url = idx;
    }
  });

  return scores;
}

function qualityToConfidence(quality: string): number {
  switch (quality) {
    case "Strong": return 92;
    case "Good": return 78;
    case "Fair": return 60;
    default: return 75;
  }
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
    const body = (await req.json()) as CsvRequest;
    const { csvText, fileName, contentType, hasHeader, organization_id, connector_id } = body;

    if (!csvText || !organization_id) {
      return new Response(
        JSON.stringify({ error: "csvText and organization_id are required" }),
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
    let itemsSeen = 0;
    let itemsCreated = 0;
    let itemsFailed = 0;

    const rows = parseCsv(csvText);
    if (rows.length === 0) {
      return new Response(
        JSON.stringify({ error: "CSV is empty or unreadable" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let dataRows = rows;
    let headers: string[] = [];
    let scores = { title: 0, description: 1, image: 2, type: 3, url: 4 };

    if (hasHeader) {
      headers = rows[0];
      dataRows = rows.slice(1);
      const detected = scoreHeaders(headers);
      if (detected.title !== 0) scores.title = detected.title;
      if (detected.description !== 1) scores.description = detected.description;
      if (detected.image !== 2) scores.image = detected.image;
      if (detected.type !== 3) scores.type = detected.type;
      if (detected.url !== 4) scores.url = detected.url;
    }

    const inserted: Array<{ id: number; title: string }> = [];
    const errors: string[] = [];

    for (const row of dataRows) {
      itemsSeen++;
      if (row.length === 0 || row.every((c) => !c)) continue;

      const title = row[scores.title] || row[0] || "Untitled";
      const description = row[scores.description] || "";
      const imageUrl = row[scores.image] || "";
      const typeVal = row[scores.type] || "";
      const urlVal = row[scores.url] || "";

      const entityType = inferEntityType(
        { title, type: typeVal, category: typeVal, entity_type: typeVal },
        contentType
      );

      const quality = title.length > 5 && description.length > 10 ? "Good" : title.length > 5 ? "Fair" : "Fair";
      const confidence = qualityToConfidence(quality);

      // Legacy insert
      const { data, error } = await supabase.from("studio_assets").insert({
        title,
        entity_type: entityType,
        copy_headline: title,
        copy_subline: description,
        image_url: imageUrl || undefined,
        copy_metadata: {
          source_url: urlVal || undefined,
          csv_file: fileName,
          csv_row: row,
          inferred_type: entityType,
        },
        approval_status: "draft",
        quality_status: quality,
        organization_id,
      }).select("id, title").single();

      if (error) {
        console.error("CSV insert error:", error);
        errors.push(`${title}: ${error.message}`);
        itemsFailed++;
        continue;
      }

      if (data) {
        inserted.push({ id: data.id as number, title: data.title as string });
      }

      // New entity
      const { error: entityErr } = await supabase.from("studio_source_entities").insert({
        organization_id,
        connector_id: connector_id ?? null,
        title,
        entity_type: entityType,
        freshness: "current",
        confidence,
        source: "csv",
        usable: true,
        needs_review: false,
        content_preview: description?.slice(0, 500) || null,
      });
      if (entityErr) console.error("Entity insert error:", entityErr); else itemsCreated++;

      // New asset if image present
      if (imageUrl) {
        const { error: assetErr } = await supabase.from("studio_source_assets").insert({
          organization_id,
          connector_id: connector_id ?? null,
          thumbnail: imageUrl,
          asset_type: "image",
          dimensions: "",
          quality_score: confidence,
          rights_status: "needs_review",
          freshness: "current",
          approval_state: "needs_review",
          source: "csv",
          file_url: imageUrl,
        });
        if (assetErr) console.error("Asset insert error:", assetErr);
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
      itemsFailed,
      errors.length > 0 ? errors.join("; ") : undefined
    );

    return new Response(
      JSON.stringify({
        success: true,
        assets_created: inserted.length,
        headers,
        assets: inserted,
        errors: errors.length > 0 ? errors : undefined,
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