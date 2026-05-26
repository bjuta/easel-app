import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ScrapeRequest {
  url: string;
  organization_id: number;
  connector_id?: number;
  depth?: "shallow" | "medium" | "deep";
  includeSitemap?: boolean;
  includeImages?: boolean;
}

function inferEntityType(url: string, title: string, headings: string[]): string {
  const urlLower = url.toLowerCase();
  const titleLower = title.toLowerCase();
  const headingsLower = headings.join(" ").toLowerCase();

  if (urlLower.includes("/product") || urlLower.includes("/shop") || urlLower.includes("/store") || titleLower.includes("product")) return "product";
  if (urlLower.includes("/about") || urlLower.includes("/team") || urlLower.includes("/company")) return "about";
  if (urlLower.includes("/blog") || urlLower.includes("/article") || urlLower.includes("/news") || urlLower.includes("/post")) return "article";
  if (urlLower.includes("/service") || urlLower.includes("/services")) return "service";
  if (urlLower.includes("/contact") || urlLower.includes("/support")) return "contact";
  if (urlLower.includes("/career") || urlLower.includes("/job")) return "career";
  if (titleLower.includes("home") || (urlLower === "/" || urlLower.endsWith("/"))) return "landing_page";
  return "landing_page";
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

/* ------------------------------------------------------------------ */
/*  Sync-run helper                                                    */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  HTML extraction helpers                                            */
/* ------------------------------------------------------------------ */

function fallbackExtract(html: string, _url: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";

  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
  const description = descMatch ? descMatch[1].trim() : "";

  const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:title["']/i);
  const ogTitle = ogTitleMatch ? ogTitleMatch[1].trim() : "";

  const ogDescMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:description["']/i);
  const ogDesc = ogDescMatch ? ogDescMatch[1].trim() : "";

  const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:image["']/i);
  const ogImage = ogImageMatch ? ogImageMatch[1].trim() : "";

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? h1Match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";

  const h2Matches = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/gi) || [];
  const h2s = h2Matches
    .map((m) => m.replace(/<h2[^>]*>|<\/h2>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const pMatches = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
  const paragraphs = pMatches
    .map((m) => m.replace(/<p[^>]*>|<\/p>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 30);
  const firstParagraph = paragraphs[0] || "";

  const imgMatches = html.match(/<img[^>]*src=["']([^"']*)["'][^>]*>/gi) || [];
  const images = imgMatches
    .map((m) => {
      const srcMatch = m.match(/src=["']([^"']*)["']/i);
      return srcMatch ? srcMatch[1] : "";
    })
    .filter((src) => src && !src.startsWith("data:") && src.length > 4)
    .slice(0, 20);

  const linkMatches = html.match(/<a[^>]*href=["']([^"']*)["'][^>]*>/gi) || [];
  const links = linkMatches
    .map((m) => {
      const hrefMatch = m.match(/href=["']([^"']*)["']/i);
      return hrefMatch ? hrefMatch[1] : "";
    })
    .filter(Boolean);

  return {
    title: ogTitle || title || h1,
    description: ogDesc || description || firstParagraph,
    headline: h1 || ogTitle || title,
    subline: firstParagraph || description || ogDesc,
    heroImage: ogImage,
    images,
    headings: h2s,
    links,
  };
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
}

async function scrapePage(url: string, includeImages: boolean): Promise<PageData> {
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

  // Try DOMParser first, fallback to regex
  let parsed: ReturnType<typeof fallbackExtract>;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const title = doc.querySelector("title")?.textContent?.trim() || "";
    const metaDesc = doc.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() || "";
    const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content")?.trim() || "";
    const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute("content")?.trim() || "";
    const ogImage = doc.querySelector('meta[property="og:image"]')?.getAttribute("content")?.trim() || "";

    const h1 = doc.querySelector("h1")?.textContent?.trim() || "";
    const h2s = Array.from(doc.querySelectorAll("h2"))
      .map((el) => (el as any).textContent?.trim() || "")
      .filter(Boolean);

    const paragraphs = Array.from(doc.querySelectorAll("p"))
      .map((el) => (el as any).textContent?.trim() || "")
      .filter((p: string) => p.length > 30);
    const firstParagraph = paragraphs[0] || "";

    let images: string[] = [];
    if (includeImages) {
      const imgEls = Array.from(doc.querySelectorAll("img"));
      images = imgEls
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
    }

    const links = Array.from(doc.querySelectorAll("a[href]"))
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

    parsed = {
      title: ogTitle || title || h1,
      description: ogDesc || metaDesc || firstParagraph,
      headline: h1 || ogTitle || title,
      subline: firstParagraph || metaDesc || ogDesc,
      heroImage: ogImage,
      images,
      headings: h2s,
      links,
    };
  } catch {
    parsed = fallbackExtract(html, url);
  }

  // Resolve relative image URLs
  const resolvedImages = parsed.images.map((src) => {
    try {
      return new URL(src, url).href;
    } catch {
      return src;
    }
  });
  const uniqueImages = [...new Set(resolvedImages)];
  const heroImage = parsed.heroImage ? (() => { try { return new URL(parsed.heroImage, url).href; } catch { return parsed.heroImage; } })() : (uniqueImages[0] || "");

  // Resolve and filter links
  const urlObj = new URL(url);
  const uniqueLinks = [...new Set(parsed.links)]
    .map((href) => {
      try {
        return new URL(href, url).href;
      } catch {
        return null;
      }
    })
    .filter((link): link is string => !!link)
    .filter((link) => {
      try {
        const linkObj = new URL(link);
        return linkObj.hostname === urlObj.hostname && !link.includes("#") && link !== url;
      } catch {
        return false;
      }
    });

  return {
    url,
    title: parsed.title || "Untitled Page",
    description: parsed.description,
    headline: parsed.headline,
    subline: parsed.subline,
    heroImage,
    images: uniqueImages,
    headings: parsed.headings.slice(0, 10),
    links: uniqueLinks,
    wordCount,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as ScrapeRequest;
    const { url, organization_id, connector_id, depth = "medium", includeSitemap = true, includeImages = true } = body;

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

    // Scrape main page
    const mainPage = await scrapePage(normalizedUrl, includeImages);
    itemsSeen++;

    const maxExtraPages = depth === "shallow" ? 0 : depth === "medium" ? 4 : 14;
    const pagesToScrape: PageData[] = [mainPage];

    if (maxExtraPages > 0 && includeSitemap) {
      const linksToFollow = mainPage.links.slice(0, maxExtraPages);
      for (const link of linksToFollow) {
        try {
          const page = await scrapePage(link, includeImages);
          pagesToScrape.push(page);
          itemsSeen++;
        } catch (err) {
          itemsFailed++;
          console.error(`Failed to scrape ${link}:`, (err as Error).message);
        }
      }
    }

    const inserted: Array<{ id: number; title: string; url: string }> = [];

    for (const page of pagesToScrape) {
      const entityType = inferEntityType(page.url, page.title, page.headings);
      const quality = extractQuality(page.headline, page.subline, page.images);
      const confidence = qualityToConfidence(quality);

      // ── Legacy studio_assets insert ──
      const { data: legacyData, error: legacyErr } = await supabase
        .from("studio_assets")
        .insert({
          title: page.title || "Untitled Page",
          entity_type: entityType,
          entity_id: page.url,
          copy_headline: page.headline,
          copy_subline: page.subline,
          image_url: page.heroImage,
          item_images: page.images.map((imgUrl) => ({ url: imgUrl, type: "image" })),
          copy_metadata: {
            source_url: page.url,
            headings: page.headings,
            word_count: page.wordCount,
            scraped_at: new Date().toISOString(),
          },
          approval_status: "draft",
          quality_status: quality,
          organization_id,
        })
        .select("id, title")
        .single();

      if (legacyErr) {
        console.error("Legacy insert error:", legacyErr);
        itemsFailed++;
        continue;
      }

      if (legacyData) {
        inserted.push({ id: legacyData.id as number, title: legacyData.title as string, url: page.url });
      }

      // ── New studio_source_entities insert ──
      const { error: entityErr } = await supabase
        .from("studio_source_entities")
        .insert({
          organization_id,
          connector_id: connector_id ?? null,
          title: page.title || "Untitled Page",
          entity_type: entityType,
          freshness: "current",
          confidence,
          source: "website",
          usable: true,
          needs_review: false,
          content_preview: page.subline?.slice(0, 500) || page.description?.slice(0, 500) || null,
        });

      if (entityErr) {
        console.error("Entity insert error:", entityErr);
      } else {
        itemsCreated++;
      }

      // ── New studio_source_assets insert for hero + images ──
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
          source: "website",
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
            source: "website",
            file_url: imgUrl,
          });
        }
      }
      if (assetsToInsert.length > 0) {
        const { error: assetErr } = await supabase
          .from("studio_source_assets")
          .insert(assetsToInsert);
        if (assetErr) {
          console.error("Asset insert error:", assetErr);
        }
      }

      // ── New studio_source_claims insert from headlines ──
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
            source: "website",
          });
        }
      }
      if (claimsToInsert.length > 0) {
        const { error: claimErr } = await supabase
          .from("studio_source_claims")
          .insert(claimsToInsert);
        if (claimErr) {
          console.error("Claim insert error:", claimErr);
        }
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
        pages_scraped: pagesToScrape.length,
        assets_created: inserted.length,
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