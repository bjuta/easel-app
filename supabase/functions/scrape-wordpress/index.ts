import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WpScrapeRequest {
  url: string;
  organization_id: number;
  connector_id?: number;
  authMethod?: "public_rest" | "app_password" | "plugin_token";
  contentTypes?: string[];
  includeImages?: boolean;
  authToken?: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractFirstSentence(text: string): string {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const first = sentences[0]?.trim() || "";
  return first.length > 15 ? first : text.slice(0, 200);
}

function extractImagesFromHtml(html: string, baseUrl: string): string[] {
  const matches = html.matchAll(/<img[^>]*src=["']([^"']*)["']/gi);
  const results: string[] = [];
  for (const m of matches) {
    const src = m[1];
    if (!src || src.startsWith("data:")) continue;
    try {
      results.push(new URL(src, baseUrl).href);
    } catch {
      // skip bad URLs
    }
  }
  return [...new Set(results)].slice(0, 10);
}

function extractHeadingsFromHtml(html: string): string[] {
  const matches = html.matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi);
  const results: string[] = [];
  for (const m of matches) {
    const text = m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (text) results.push(text);
  }
  return results.slice(0, 8);
}

function qualityToConfidence(quality: string): number {
  switch (quality) {
    case "Strong": return 92;
    case "Good": return 78;
    case "Fair": return 60;
    default: return 75;
  }
}

function extractQuality(headline: string, subline: string, images: string[]): string {
  const hasHeadline = headline && headline.length > 10;
  const hasSubline = subline && subline.length > 20;
  const hasImages = images.length > 0;
  if (hasHeadline && hasSubline && hasImages) return "Strong";
  if (hasHeadline && hasSubline) return "Good";
  return "Fair";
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

async function wpFetch(
  url: string,
  endpoint: string,
  authMethod: string,
  authToken?: string,
  perPage = 100
) {
  const base = url.replace(/\/$/, "");
  let headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (compatible; EaselBot/1.0; +https://easel.ai)",
  };

  if (authMethod === "app_password" && authToken) {
    headers["Authorization"] = `Basic ${btoa(authToken)}`;
  } else if (authMethod === "plugin_token" && authToken) {
    headers["X-WP-Token"] = authToken;
  }

  const res = await fetch(`${base}${endpoint}?per_page=${perPage}&_embed=true`, {
    headers,
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`WP API ${endpoint} → ${res.status}: ${body.slice(0, 200)}`);
  }

  return await res.json();
}

function wpDateToIso(wpDate: string): string {
  try {
    return new Date(wpDate).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as WpScrapeRequest;
    const {
      url,
      organization_id,
      connector_id,
      authMethod = "public_rest",
      contentTypes = ["posts", "pages"],
      includeImages = true,
      authToken,
    } = body;

    if (!url || !organization_id) {
      return new Response(
        JSON.stringify({ error: "url and organization_id are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let normalizedUrl = url;
    if (!normalizedUrl.startsWith("http")) {
      normalizedUrl = "https://" + normalizedUrl;
    }
    normalizedUrl = normalizedUrl.replace(/\/$/, "");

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

    const inserted: Array<{ id: number; title: string; type: string }> = [];
    const errors: string[] = [];

    // ── POSTS ──
    if (contentTypes.includes("posts")) {
      try {
        const posts = await wpFetch(normalizedUrl, "/wp-json/wp/v2/posts", authMethod, authToken);
        for (const post of posts) {
          itemsSeen++;
          const title = post.title?.rendered || post.title || "Untitled Post";
          const rawContent = post.content?.rendered || "";
          const rawExcerpt = post.excerpt?.rendered || "";
          const stripped = stripHtml(rawContent);
          const subline = rawExcerpt ? stripHtml(rawExcerpt) : extractFirstSentence(stripped);
          const images = includeImages ? extractImagesFromHtml(rawContent, normalizedUrl) : [];
          const headings = extractHeadingsFromHtml(rawContent);
          const featuredImage = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
          const heroImage = featuredImage || (images[0] || "");

          const allImages = [...(featuredImage ? [featuredImage] : []), ...images];
          const uniqueImages = [...new Set(allImages)].slice(0, 10).map((imgUrl: string) => ({
            url: imgUrl,
            type: "image",
          }));

          const quality = extractQuality(title, subline, allImages);
          const confidence = qualityToConfidence(quality);

          // Legacy insert
          const { data, error } = await supabase.from("studio_assets").insert({
            title,
            entity_type: "article",
            entity_id: String(post.id),
            copy_headline: title,
            copy_subline: subline,
            image_url: heroImage,
            item_images: uniqueImages,
            copy_metadata: {
              source_url: post.link,
              headings,
              word_count: stripped.split(/\s+/).filter((w: string) => w.length > 0).length,
              scraped_at: new Date().toISOString(),
              wp_type: "post",
              wp_date: wpDateToIso(post.date),
              wp_status: post.status,
              wp_author: post._embedded?.["author"]?.[0]?.name,
            },
            approval_status: "draft",
            quality_status: quality,
            organization_id,
          }).select("id, title").single();

          if (error) {
            console.error("Insert post error:", error);
            errors.push(`Post "${title}": ${error.message}`);
            itemsFailed++;
            continue;
          }
          if (data) {
            inserted.push({ id: data.id as number, title: data.title as string, type: "post" });
          }

          // New entity
          const { error: entityErr } = await supabase.from("studio_source_entities").insert({
            organization_id,
            connector_id: connector_id ?? null,
            title,
            entity_type: "article",
            freshness: "current",
            confidence,
            source: "wordpress",
            usable: true,
            needs_review: false,
            content_preview: subline?.slice(0, 500) || null,
          });
          if (entityErr) console.error("Entity insert error:", entityErr); else itemsCreated++;

          // New assets
          const assetsToInsert = [];
          if (heroImage) {
            assetsToInsert.push({
              organization_id,
              connector_id: connector_id ?? null,
              thumbnail: heroImage,
              asset_type: "hero",
              dimensions: "",
              quality_score: confidence,
              rights_status: "needs_review",
              freshness: "current",
              approval_state: "needs_review",
              source: "wordpress",
              file_url: heroImage,
            });
          }
          for (const imgUrl of images.slice(0, 5)) {
            if (imgUrl !== heroImage) {
              assetsToInsert.push({
                organization_id,
                connector_id: connector_id ?? null,
                thumbnail: imgUrl,
                asset_type: "image",
                dimensions: "",
                quality_score: Math.max(confidence - 10, 50),
                rights_status: "needs_review",
                freshness: "current",
                approval_state: "needs_review",
                source: "wordpress",
                file_url: imgUrl,
              });
            }
          }
          if (assetsToInsert.length > 0) {
            const { error: assetErr } = await supabase.from("studio_source_assets").insert(assetsToInsert);
            if (assetErr) console.error("Asset insert error:", assetErr);
          }

          // New claims from headings
          const claimsToInsert = [];
          for (const heading of headings.slice(0, 3)) {
            if (heading.length > 10) {
              claimsToInsert.push({
                organization_id,
                connector_id: connector_id ?? null,
                claim_text: heading,
                evidence: post.link,
                confidence: Math.max(confidence - 5, 50),
                freshness: "current",
                status: "pending",
                source: "wordpress",
              });
            }
          }
          if (claimsToInsert.length > 0) {
            const { error: claimErr } = await supabase.from("studio_source_claims").insert(claimsToInsert);
            if (claimErr) console.error("Claim insert error:", claimErr);
          }
        }
      } catch (err) {
        const msg = (err as Error).message;
        console.error("Posts fetch error:", msg);
        errors.push(`Posts: ${msg}`);
      }
    }

    // ── PAGES ──
    if (contentTypes.includes("pages")) {
      try {
        const pages = await wpFetch(normalizedUrl, "/wp-json/wp/v2/pages", authMethod, authToken);
        for (const page of pages) {
          itemsSeen++;
          const title = page.title?.rendered || page.title || "Untitled Page";
          const rawContent = page.content?.rendered || "";
          const rawExcerpt = page.excerpt?.rendered || "";
          const stripped = stripHtml(rawContent);
          const subline = rawExcerpt ? stripHtml(rawExcerpt) : extractFirstSentence(stripped);
          const images = includeImages ? extractImagesFromHtml(rawContent, normalizedUrl) : [];
          const headings = extractHeadingsFromHtml(rawContent);
          const featuredImage = page._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
          const heroImage = featuredImage || (images[0] || "");

          const allImages = [...(featuredImage ? [featuredImage] : []), ...images];
          const uniqueImages = [...new Set(allImages)].slice(0, 10).map((imgUrl: string) => ({
            url: imgUrl,
            type: "image",
          }));

          let entityType = "landing_page";
          const slug = page.slug || "";
          const titleLower = title.toLowerCase();
          if (slug.includes("product") || titleLower.includes("product")) entityType = "product";
          else if (slug.includes("about") || titleLower.includes("about") || slug.includes("team")) entityType = "about";
          else if (slug.includes("service") || titleLower.includes("service")) entityType = "service";
          else if (slug.includes("contact") || titleLower.includes("contact")) entityType = "contact";
          else if (slug.includes("blog") || titleLower.includes("blog")) entityType = "article";

          const quality = extractQuality(title, subline, allImages);
          const confidence = qualityToConfidence(quality);

          // Legacy insert
          const { data, error } = await supabase.from("studio_assets").insert({
            title,
            entity_type: entityType,
            entity_id: String(page.id),
            copy_headline: title,
            copy_subline: subline,
            image_url: heroImage,
            item_images: uniqueImages,
            copy_metadata: {
              source_url: page.link,
              headings,
              word_count: stripped.split(/\s+/).filter((w: string) => w.length > 0).length,
              scraped_at: new Date().toISOString(),
              wp_type: "page",
              wp_date: wpDateToIso(page.date),
              wp_status: page.status,
              wp_slug: page.slug,
            },
            approval_status: "draft",
            quality_status: quality,
            organization_id,
          }).select("id, title").single();

          if (error) {
            console.error("Insert page error:", error);
            errors.push(`Page "${title}": ${error.message}`);
            itemsFailed++;
            continue;
          }
          if (data) {
            inserted.push({ id: data.id as number, title: data.title as string, type: "page" });
          }

          // New entity
          const { error: entityErr } = await supabase.from("studio_source_entities").insert({
            organization_id,
            connector_id: connector_id ?? null,
            title,
            entity_type,
            freshness: "current",
            confidence,
            source: "wordpress",
            usable: true,
            needs_review: false,
            content_preview: subline?.slice(0, 500) || null,
          });
          if (entityErr) console.error("Entity insert error:", entityErr); else itemsCreated++;

          // New assets
          const assetsToInsert = [];
          if (heroImage) {
            assetsToInsert.push({
              organization_id,
              connector_id: connector_id ?? null,
              thumbnail: heroImage,
              asset_type: "hero",
              dimensions: "",
              quality_score: confidence,
              rights_status: "needs_review",
              freshness: "current",
              approval_state: "needs_review",
              source: "wordpress",
              file_url: heroImage,
            });
          }
          for (const imgUrl of images.slice(0, 5)) {
            if (imgUrl !== heroImage) {
              assetsToInsert.push({
                organization_id,
                connector_id: connector_id ?? null,
                thumbnail: imgUrl,
                asset_type: "image",
                dimensions: "",
                quality_score: Math.max(confidence - 10, 50),
                rights_status: "needs_review",
                freshness: "current",
                approval_state: "needs_review",
                source: "wordpress",
                file_url: imgUrl,
              });
            }
          }
          if (assetsToInsert.length > 0) {
            const { error: assetErr } = await supabase.from("studio_source_assets").insert(assetsToInsert);
            if (assetErr) console.error("Asset insert error:", assetErr);
          }

          // New claims
          const claimsToInsert = [];
          for (const heading of headings.slice(0, 3)) {
            if (heading.length > 10) {
              claimsToInsert.push({
                organization_id,
                connector_id: connector_id ?? null,
                claim_text: heading,
                evidence: page.link,
                confidence: Math.max(confidence - 5, 50),
                freshness: "current",
                status: "pending",
                source: "wordpress",
              });
            }
          }
          if (claimsToInsert.length > 0) {
            const { error: claimErr } = await supabase.from("studio_source_claims").insert(claimsToInsert);
            if (claimErr) console.error("Claim insert error:", claimErr);
          }
        }
      } catch (err) {
        const msg = (err as Error).message;
        console.error("Pages fetch error:", msg);
        errors.push(`Pages: ${msg}`);
      }
    }

    // ── MEDIA ──
    if (contentTypes.includes("media") && includeImages) {
      try {
        const media = await wpFetch(normalizedUrl, "/wp-json/wp/v2/media", authMethod, authToken, 50);
        for (const item of media) {
          itemsSeen++;
          if (!item.source_url) continue;
          const title = item.title?.rendered || item.title || "Media";
          const caption = stripHtml(item.caption?.rendered || "");
          const altText = item.alt_text || "";
          const mimeType = item.mime_type || "";
          const width = item.media_details?.width || 0;
          const height = item.media_details?.height || 0;

          if (!mimeType.startsWith("image/")) continue;

          // Legacy insert
          const { data, error } = await supabase.from("studio_media_assets").insert({
            name: title,
            original_url: item.source_url,
            thumbnail_url: item.media_details?.sizes?.thumbnail?.source_url || item.source_url,
            type: "image",
            width,
            height,
            size_bytes: item.media_details?.filesize || 0,
            tags: [altText, caption].filter(Boolean),
            organization_id,
            metadata: {
              wp_id: item.id,
              wp_date: wpDateToIso(item.date),
              caption,
              alt_text: altText,
              mime_type: mimeType,
            },
          }).select("id, name").single();

          if (error) {
            console.error("Insert media error:", error);
            errors.push(`Media "${title}": ${error.message}`);
            itemsFailed++;
            continue;
          }
          if (data) {
            inserted.push({ id: data.id as number, title: data.name as string, type: "media" });
          }

          // New source asset
          const { error: assetErr } = await supabase.from("studio_source_assets").insert({
            organization_id,
            connector_id: connector_id ?? null,
            thumbnail: item.media_details?.sizes?.thumbnail?.source_url || item.source_url,
            asset_type: "image",
            dimensions: width && height ? `${width}x${height}` : "",
            quality_score: 80,
            rights_status: "needs_review",
            freshness: "current",
            approval_state: "needs_review",
            source: "wordpress",
            file_url: item.source_url,
          });
          if (assetErr) console.error("Asset insert error:", assetErr); else itemsCreated++;
        }
      } catch (err) {
        const msg = (err as Error).message;
        console.error("Media fetch error:", msg);
        errors.push(`Media: ${msg}`);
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
        assets_created: inserted.filter((i) => i.type !== "media").length,
        media_created: inserted.filter((i) => i.type === "media").length,
        total_created: inserted.length,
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