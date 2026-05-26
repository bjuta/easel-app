import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WakilishaRequest {
  url: string;
  organization_id: number;
  connector_id?: number;
  depth?: "shallow" | "medium" | "deep";
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(doc: Document, property: string): string {
  const el = doc.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
  return el?.getAttribute("content")?.trim() || "";
}

function extractSchemaType(html: string): string {
  const match = html.match(/@type["']?\s*:\s*["']([^"']+)["']/i);
  return match ? match[1] : "";
}

function inferMusicEntity(url: string, title: string, headings: string[]): string {
  const urlLower = url.toLowerCase();
  const titleLower = title.toLowerCase();
  const headingText = headings.join(" ").toLowerCase();

  if (urlLower.includes("/artist") || urlLower.includes("/musician") || urlLower.includes("/band") ||
      titleLower.includes("artist profile") || headingText.includes("artist")) return "artist_profile";
  if (urlLower.includes("/release") || urlLower.includes("/album") || urlLower.includes("/track") ||
      urlLower.includes("/single") || urlLower.includes("/ep") || urlLower.includes("/song")) return "music_release";
  if (urlLower.includes("/chart") || urlLower.includes("/ranking") || urlLower.includes("/top") ||
      titleLower.includes("chart") || headingText.includes("chart")) return "chart_listing";
  if (urlLower.includes("/guide") || urlLower.includes("/tutorial") || urlLower.includes("/how-to") ||
      titleLower.includes("guide") || headingText.includes("guide")) return "content_guide";
  if (urlLower.includes("/label") || urlLower.includes("/studio") || urlLower.includes("/company")) return "label_profile";
  if (urlLower.includes("/genre") || urlLower.includes("/style") || titleLower.includes("genre")) return "genre_profile";
  if (urlLower.includes("/event") || urlLower.includes("/concert") || urlLower.includes("/gig") ||
      urlLower.includes("/festival")) return "event_listing";
  if (urlLower.includes("/review") || urlLower.includes("/critique")) return "review_article";

  if (titleLower.includes("album") || titleLower.includes("ep") || titleLower.includes("single")) return "music_release";
  if (titleLower.includes("artist") || titleLower.includes("musician") || titleLower.includes("singer")) return "artist_profile";

  return "music_content";
}

function extractArtistDetails(html: string): Record<string, string> {
  const details: Record<string, string> = {};
  const nameMatch = html.match(/"name"\s*:\s*"([^"]{2,80})"/i);
  if (nameMatch) details.name = nameMatch[1];
  const genreMatch = html.match(/"genre"\s*:\s*"([^"]{2,40})"/i);
  if (genreMatch) details.genre = genreMatch[1];
  const originMatch = html.match(/"origin"\s*:\s*"([^"]{2,60})"/i) ||
                      html.match(/(?:from|based in|origin)[^A-Z]*([A-Z][a-z]+,?\s*(?:Kenya|Nigeria|Ghana|South Africa|Tanzania|Uganda))/i);
  if (originMatch) details.origin = originMatch[1];
  const yearMatch = html.match(/(?:formed|established|started|debut|since)\s+(\d{4})/i);
  if (yearMatch) details.year = yearMatch[1];
  return details;
}

function extractReleases(html: string): Array<{ title: string; type: string; year?: string }> {
  const releases: Array<{ title: string; type: string; year?: string }> = [];
  const cardMatches = html.matchAll(/(?:album|release|track|single)["']?[^>]*>([^<]{3,80})<\/[^>]*>/gi);
  for (const match of cardMatches) {
    const title = stripHtml(match[1]).trim();
    if (title.length > 3 && !releases.find(r => r.title === title)) {
      const yearMatch = html.slice(Math.max(0, (match.index ?? 0) - 200), match.index).match(/\b(20\d{2}|19\d{2})\b/);
      releases.push({ title, type: "album", year: yearMatch ? yearMatch[1] : undefined });
    }
  }
  return releases.slice(0, 10);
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
  const hasHeadline = headline && headline.length > 5;
  const hasSubline = subline && subline.length > 15;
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

interface PageData {
  url: string;
  title: string;
  description: string;
  headline: string;
  subline: string;
  heroImage: string;
  images: string[];
  headings: string[];
  links: string[];
  wordCount: number;
  entityType: string;
  artistDetails: Record<string, string>;
  releases: Array<{ title: string; type: string; year?: string }>;
}

async function scrapePage(url: string): Promise<PageData> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; EaselBot/1.0; +https://easel.ai)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: controller.signal,
  });

  clearTimeout(timeout);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }

  const html = await res.text();
  const wordCount = html.split(/\s+/).filter((w) => w.length > 0).length;

  let title = "";
  let description = "";
  let headline = "";
  let subline = "";
  let heroImage = "";
  let images: string[] = [];
  let headings: string[] = [];
  let links: string[] = [];

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    title = doc.querySelector("title")?.textContent?.trim() || "";
    description = extractMeta(doc, "description") || extractMeta(doc, "og:description");
    headline = doc.querySelector("h1")?.textContent?.trim() || "";

    const firstP = Array.from(doc.querySelectorAll("p"))
      .map((el) => (el as any).textContent?.trim() || "")
      .filter((p) => p.length > 30)[0] || "";
    subline = firstP || description;

    heroImage = extractMeta(doc, "og:image") || "";

    images = Array.from(doc.querySelectorAll("img"))
      .map((img) => {
        const src = (img as any).getAttribute("src");
        if (!src) return null;
        try {
          return new URL(src, url).href;
        } catch {
          return null;
        }
      })
      .filter((src): src is string => !!src && !src.includes("data:image") && src.length > 10)
      .slice(0, 20);

    headings = Array.from(doc.querySelectorAll("h2, h3"))
      .map((el) => (el as any).textContent?.trim() || "")
      .filter(Boolean)
      .slice(0, 10);

    links = Array.from(doc.querySelectorAll("a[href]"))
      .map((a) => {
        const href = (a as any).getAttribute("href");
        if (!href) return null;
        try {
          const resolved = new URL(href, url).href;
          const urlObj = new URL(url);
          const resolvedObj = new URL(resolved);
          if (resolvedObj.hostname === urlObj.hostname && !resolved.includes("#")) {
            return resolved;
          }
          return null;
        } catch {
          return null;
        }
      })
      .filter((link): link is string => !!link);
  } catch {
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    title = titleMatch ? stripHtml(titleMatch[1]) : "";
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
    description = descMatch ? descMatch[1].trim() : "";
    const ogDescMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i);
    if (!description && ogDescMatch) description = ogDescMatch[1].trim();
    const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i);
    heroImage = ogImageMatch ? ogImageMatch[1].trim() : "";
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    headline = h1Match ? stripHtml(h1Match[1]) : "";
    const pMatches = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
    const firstP = pMatches.map((m) => stripHtml(m).trim()).filter((p) => p.length > 30)[0] || "";
    subline = firstP || description;
    const h2Matches = html.match(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi) || [];
    headings = h2Matches.map((m) => stripHtml(m)).filter(Boolean);
    const imgMatches = html.match(/<img[^>]*src=["']([^"']*)["'][^>]*>/gi) || [];
    images = imgMatches.map((m) => {
      const srcMatch = m.match(/src=["']([^"']*)["']/i);
      return srcMatch ? srcMatch[1] : "";
    }).filter((src) => src && !src.startsWith("data:") && src.length > 10).map((src) => {
      try { return new URL(src, url).href; } catch { return src; }
    }).slice(0, 20);
    const linkMatches = html.match(/<a[^>]*href=["']([^"']*)["'][^>]*>/gi) || [];
    links = linkMatches.map((m) => {
      const hrefMatch = m.match(/href=["']([^"']*)["']/i);
      return hrefMatch ? hrefMatch[1] : "";
    }).filter((href) => href && !href.startsWith("#") && !href.startsWith("mailto:")).map((href) => {
      try { return new URL(href, url).href; } catch { return null; }
    }).filter((href): href is string => !!href);
  }

  const urlObj = new URL(url);
  const uniqueLinks = [...new Set(links)].filter((link) => {
    try {
      const linkObj = new URL(link);
      return linkObj.hostname === urlObj.hostname && !link.includes("#") && link !== url;
    } catch { return false; }
  });

  const entityType = inferMusicEntity(url, title, headings);
  const artistDetails = extractArtistDetails(html);
  const releases = extractReleases(html);

  return {
    url,
    title: title || headline || "Untitled",
    description,
    headline: headline || title,
    subline: subline || description,
    heroImage,
    images: [...new Set(images)],
    headings,
    links: uniqueLinks,
    wordCount,
    entityType,
    artistDetails,
    releases,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as WakilishaRequest;
    const { url, organization_id, connector_id, depth = "medium" } = body;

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

    const mainPage = await scrapePage(normalizedUrl);
    itemsSeen++;

    const maxExtraPages = depth === "shallow" ? 0 : depth === "medium" ? 3 : 8;
    const pagesToScrape: PageData[] = [mainPage];

    if (maxExtraPages > 0) {
      const linksToFollow = mainPage.links.slice(0, maxExtraPages);
      for (const link of linksToFollow) {
        try {
          const page = await scrapePage(link);
          pagesToScrape.push(page);
          itemsSeen++;
        } catch (err) {
          itemsFailed++;
          console.error(`Failed to scrape ${link}:`, (err as Error).message);
        }
      }
    }

    const inserted: Array<{ id: number; title: string; type: string }> = [];

    for (const page of pagesToScrape) {
      const quality = extractQuality(page.headline, page.subline, page.images);
      const confidence = qualityToConfidence(quality);

      const copyMetadata: Record<string, unknown> = {
        source_url: page.url,
        headings: page.headings,
        word_count: page.wordCount,
        scraped_at: new Date().toISOString(),
        wakilisha_entity_type: page.entityType,
      };
      if (page.artistDetails.name) copyMetadata.artist_name = page.artistDetails.name;
      if (page.artistDetails.genre) copyMetadata.genre = page.artistDetails.genre;
      if (page.artistDetails.origin) copyMetadata.origin = page.artistDetails.origin;
      if (page.artistDetails.year) copyMetadata.year_established = page.artistDetails.year;
      if (page.releases.length > 0) copyMetadata.releases = page.releases;

      // Legacy insert
      const { data, error } = await supabase.from("studio_assets").insert({
        title: page.title || "Untitled",
        entity_type: page.entityType,
        entity_id: page.url,
        copy_headline: page.headline,
        copy_subline: page.subline,
        image_url: page.heroImage,
        item_images: page.images.map((imgUrl) => ({ url: imgUrl, type: "image" })),
        copy_metadata: copyMetadata,
        approval_status: "draft",
        quality_status: quality,
        organization_id,
      }).select("id, title").single();

      if (error) {
        console.error("Insert error:", error);
        itemsFailed++;
        continue;
      }
      if (data) {
        inserted.push({ id: data.id as number, title: data.title as string, type: page.entityType });
      }

      // New entity
      const { error: entityErr } = await supabase.from("studio_source_entities").insert({
        organization_id,
        connector_id: connector_id ?? null,
        title: page.title || "Untitled",
        entity_type: page.entityType,
        freshness: "current",
        confidence,
        source: "wakilisha",
        usable: true,
        needs_review: false,
        content_preview: page.subline?.slice(0, 500) || page.description?.slice(0, 500) || null,
      });
      if (entityErr) console.error("Entity insert error:", entityErr); else itemsCreated++;

      // New assets
      const assetsToInsert = [];
      if (page.heroImage) {
        assetsToInsert.push({
          organization_id,
          connector_id: connector_id ?? null,
          thumbnail: page.heroImage,
          asset_type: "hero",
          dimensions: "",
          quality_score: confidence,
          rights_status: "needs_review",
          freshness: "current",
          approval_state: "needs_review",
          source: "wakilisha",
          file_url: page.heroImage,
        });
      }
      for (const imgUrl of page.images.slice(0, 5)) {
        if (imgUrl !== page.heroImage) {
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
            source: "wakilisha",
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
      for (const heading of page.headings.slice(0, 3)) {
        if (heading.length > 10) {
          claimsToInsert.push({
            organization_id,
            connector_id: connector_id ?? null,
            claim_text: heading,
            evidence: page.url,
            confidence: Math.max(confidence - 5, 50),
            freshness: "current",
            status: "pending",
            source: "wakilisha",
          });
        }
      }
      if (claimsToInsert.length > 0) {
        const { error: claimErr } = await supabase.from("studio_source_claims").insert(claimsToInsert);
        if (claimErr) console.error("Claim insert error:", claimErr);
      }

      // Child release entities
      if (page.releases.length > 0) {
        for (const release of page.releases) {
          const releaseQuality = release.title.length > 3 ? "Good" : "Fair";
          const releaseConfidence = qualityToConfidence(releaseQuality);

          // Legacy child insert
          const { data: releaseData, error: releaseError } = await supabase.from("studio_assets").insert({
            title: release.title,
            entity_type: "music_release",
            entity_id: `${page.url}#${release.title.replace(/\s+/g, "-").toLowerCase()}`,
            copy_headline: release.title,
            copy_subline: `${release.type}${release.year ? ` — ${release.year}` : ""}`,
            copy_metadata: {
              source_url: page.url,
              parent_page: page.title,
              release_type: release.type,
              release_year: release.year,
              scraped_at: new Date().toISOString(),
              wakilisha_entity_type: "music_release",
            },
            approval_status: "draft",
            quality_status: releaseQuality,
            organization_id,
          }).select("id, title").single();

          if (releaseError) {
            console.error("Release insert error:", releaseError);
            itemsFailed++;
          } else if (releaseData) {
            inserted.push({ id: releaseData.id as number, title: releaseData.title as string, type: "music_release" });

            // New release entity
            const { error: relEntityErr } = await supabase.from("studio_source_entities").insert({
              organization_id,
              connector_id: connector_id ?? null,
              title: release.title,
              entity_type: "music_release",
              freshness: "current",
              confidence: releaseConfidence,
              source: "wakilisha",
              usable: true,
              needs_review: false,
            });
            if (relEntityErr) console.error("Release entity insert error:", relEntityErr); else itemsCreated++;
          }
        }
      }
    }

    const typeCounts: Record<string, number> = {};
    for (const item of inserted) {
      typeCounts[item.type] = (typeCounts[item.type] || 0) + 1;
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
        pages_scraped: pagesToScrape.length,
        assets_created: inserted.length,
        type_breakdown: typeCounts,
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