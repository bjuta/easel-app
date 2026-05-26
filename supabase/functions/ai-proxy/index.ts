import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ── Shared AI clients ─────────────────────────────────────────────────────

async function callOpenAI(apiKey: string, prompt: string, system: string, temperature = 0.7, maxTokens = 400) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      temperature,
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI error: ${res.status} — ${err}`);
  }
  const json = await res.json();
  return json.choices?.[0]?.message?.content?.trim() || "";
}

async function callAnthropic(apiKey: string, prompt: string, system: string, temperature = 0.7, maxTokens = 400) {
  const body: Record<string, unknown> = {
    model: "claude-3-haiku-20240307",
    max_tokens: maxTokens,
    temperature,
    messages: [{ role: "user", content: prompt }],
  };
  if (system) body.system = system;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic error: ${res.status} — ${err}`);
  }
  const json = await res.json();
  return json.content?.[0]?.text?.trim() || "";
}

// ── Encryption helpers ───────────────────────────────────────────────────

const ENC_PREFIX = "enc:v1:";

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const hash = await crypto.subtle.digest("SHA-256", keyData);
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function decryptValue(ciphertext: string, secret: string): Promise<string> {
  if (!ciphertext || !ciphertext.startsWith(ENC_PREFIX) || !secret) return ciphertext;
  try {
    const base64 = ciphertext.slice(ENC_PREFIX.length);
    const binary = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const iv = binary.slice(0, 12);
    const data = binary.slice(12);
    const key = await getCryptoKey(secret);
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    return new TextDecoder().decode(decrypted);
  } catch {
    return ciphertext;
  }
}

function getEncryptionSecret(): string {
  return Deno.env.get("AI_KEY_ENCRYPTION_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

// ── Settings resolver ────────────────────────────────────────────────────

async function resolveAISettings(
  organization_id: number | undefined,
  requestedProvider: "openai" | "anthropic" | undefined,
  dna_suggestions?: Array<{ category: string; signal: string; confidence: number }>
) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const secret = getEncryptionSecret();

  let apiKey = "";
  let provider = requestedProvider || "openai";
  let rulebookContext: string | null = null;

  if (supabaseUrl && serviceKey && organization_id) {
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const [{ data: settingsData, error: settingsError }, { data: rulebookData }] = await Promise.all([
      supabase
        .from("studio_ai_settings")
        .select("openai_api_key, anthropic_api_key, default_provider")
        .eq("organization_id", organization_id)
        .maybeSingle(),
      supabase
        .from("studio_brand_rulebooks")
        .select("ai_context_summary")
        .eq("organization_id", organization_id)
        .maybeSingle(),
    ]);

    if (settingsError) {
      console.error("[ai-proxy] settings lookup error:", settingsError.message);
    }

    if (settingsData) {
      if (provider === "anthropic" && settingsData.anthropic_api_key) {
        apiKey = await decryptValue(settingsData.anthropic_api_key, secret);
      } else if (settingsData.openai_api_key) {
        apiKey = await decryptValue(settingsData.openai_api_key, secret);
        provider = "openai";
      } else if (settingsData.anthropic_api_key) {
        apiKey = await decryptValue(settingsData.anthropic_api_key, secret);
        provider = "anthropic";
      }
      if (!requestedProvider && settingsData.default_provider) {
        provider = settingsData.default_provider as "openai" | "anthropic";
      }
    }

    if (rulebookData?.ai_context_summary && rulebookData.ai_context_summary.trim().length > 0) {
      rulebookContext = rulebookData.ai_context_summary;
    }
  }

  if (!apiKey) {
    apiKey = Deno.env.get("OPENAI_API_KEY") || Deno.env.get("ANTHROPIC_API_KEY") || "";
  }

  return { apiKey, provider, rulebookContext, dnaSuggestions: dna_suggestions };
}

// ── Brand voice builder ──────────────────────────────────────────────────

function buildVoiceSystem(
  dnaSuggestions: Array<{ category: string; signal: string; confidence: number }> | undefined,
  useBrandVoice: boolean,
  rulebookContext: string | null
): string {
  if (!useBrandVoice) return "";

  const parts: string[] = [];

  if (dnaSuggestions && dnaSuggestions.length > 0) {
    const voices = dnaSuggestions.filter((s) => s.category.toLowerCase() === "voice");
    const values = dnaSuggestions.filter((s) => s.category.toLowerCase() === "core values");
    const diffs = dnaSuggestions.filter((s) => s.category.toLowerCase() === "differentiation");

    if (voices.length > 0 || values.length > 0 || diffs.length > 0) {
      parts.push("Brand voice characteristics (derived from source analysis):");
      if (voices.length > 0) {
        parts.push("\nVoice & Tone:");
        for (const v of voices) parts.push(`- ${v.signal} (confidence: ${v.confidence}%)`);
      }
      if (values.length > 0) {
        parts.push("\nCore Values to reflect:");
        for (const v of values) parts.push(`- ${v.signal} (confidence: ${v.confidence}%)`);
      }
      if (diffs.length > 0) {
        parts.push("\nDifferentiation to emphasize:");
        for (const d of diffs) parts.push(`- ${d.signal} (confidence: ${d.confidence}%)`);
      }
    }
  }

  if (rulebookContext && rulebookContext.trim().length > 0) {
    if (parts.length > 0) parts.push("\n---\n");
    parts.push("Additional brand context from rulebook:");
    parts.push(rulebookContext);
  }

  if (parts.length === 0) {
    return "You are writing as this brand. Follow these voice characteristics:\n- Editorial, warm, confident but not arrogant\n- Culturally rooted and specific (avoids generic hype)\n- Concise — every word earns its place\n- Uses precise imagery over abstraction\n- CTAs are inviting, not demanding";
  }

  return `You are writing as this brand. Follow this brand identity context strictly:\n${parts.join("\n")}`;
}

// ── Task: generate-copy ──────────────────────────────────────────────────

interface GenerateCopyPayload {
  prompt: string;
  system?: string;
  temperature?: number;
  max_tokens?: number;
  organization_id?: number;
  api_key?: string;
  use_brand_voice?: boolean;
  dna_suggestions?: Array<{ category: string; signal: string; confidence: number }>;
  provider?: "openai" | "anthropic";
}

async function handleGenerateCopy(body: GenerateCopyPayload) {
  const { prompt, system: userSystem, temperature = 0.7, max_tokens = 400, organization_id, api_key, use_brand_voice = true, dna_suggestions, provider: reqProvider } = body;

  if (!prompt) {
    return new Response(JSON.stringify({ error: "prompt is required" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let key = api_key;
  let resolvedProvider = reqProvider || "openai";
  let rulebookContext: string | null = null;
  let dna: typeof dna_suggestions = dna_suggestions;

  if (!key && organization_id) {
    const settings = await resolveAISettings(organization_id, resolvedProvider, dna_suggestions);
    key = settings.apiKey;
    resolvedProvider = settings.provider;
    rulebookContext = settings.rulebookContext;
    dna = settings.dnaSuggestions;
  }

  if (!key) {
    return new Response(JSON.stringify({ error: `No ${resolvedProvider} API key configured.` }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const voiceSystem = buildVoiceSystem(dna, use_brand_voice, rulebookContext);
  const system = userSystem ? `${voiceSystem}\n\n${userSystem}` : voiceSystem;

  let result: string;
  if (resolvedProvider === "anthropic") {
    result = await callAnthropic(key, prompt, system, temperature, max_tokens);
  } else {
    result = await callOpenAI(key, prompt, system, temperature, max_tokens);
  }

  return new Response(JSON.stringify({ text: result }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Task: analyze-copy ───────────────────────────────────────────────────

interface AnalyzeCopyPayload {
  headline?: string;
  subline?: string;
  cta?: string;
  entityType?: string;
  primaryIntent?: string;
  compositionType?: string;
  brandName?: string;
  metadata?: string[];
  provider?: "openai" | "anthropic";
  organization_id?: number;
  use_brand_voice?: boolean;
  dna_suggestions?: Array<{ category: string; signal: string; confidence: number }>;
}

async function handleAnalyzeCopy(body: AnalyzeCopyPayload) {
  const { headline, subline, cta, entityType, primaryIntent, compositionType, brandName, metadata, provider: reqProvider, organization_id, use_brand_voice = true, dna_suggestions } = body;

  if (!headline && !subline && !cta) {
    return new Response(JSON.stringify({ error: "No copy provided to analyze." }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const settings = await resolveAISettings(organization_id, reqProvider, dna_suggestions);

  if (!settings.apiKey) {
    return new Response(
      JSON.stringify({ error: "No AI provider API key configured." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const brandVoiceSection = buildVoiceSystem(settings.dnaSuggestions, use_brand_voice, settings.rulebookContext);

  const system = `You are a senior creative strategist and copy director for ${brandName || "a media brand"}. Analyze marketing copy against brand voice guidelines and provide structured, actionable feedback.

${brandVoiceSection}

Return ONLY valid JSON in this exact structure (no markdown, no code fences):
{
  "overallScore": number 0-100,
  "tone": { "score": number 0-100, "feedback": "string", "suggestion": "string" },
  "length": { "score": number 0-100, "feedback": "string", "suggestion": "string" },
  "engagement": { "score": number 0-100, "feedback": "string", "suggestion": "string" },
  "headline": { "current": "string", "issues": ["string"], "suggestion": "string", "explanation": "string" },
  "subline": { "current": "string", "issues": ["string"], "suggestion": "string", "explanation": "string" },
  "cta": { "current": "string", "issues": ["string"], "suggestion": "string", "explanation": "string" }
}`;

  const prompt = `Analyze the following copy for a ${entityType || "content"} asset.

CONTEXT:
- Brand: ${brandName || "Easel"}
- Entity Type: ${entityType || "general"}
- Primary Intent: ${primaryIntent || "Introduce"}
- Composition Type: ${compositionType || "editorial_split"}
- Metadata Tags: ${(metadata || []).join(", ") || "none"}

COPY TO ANALYZE:
Headline: "${headline || ""}"
Subline: "${subline || ""}"
CTA: "${cta || ""}"

Evaluate tone, length, engagement, and per-field issues. Return the JSON object only.`;

  let raw = "";
  if (settings.provider === "anthropic") {
    raw = await callAnthropic(settings.apiKey, prompt, system, 0.4, 2000);
  } else {
    raw = await callOpenAI(settings.apiKey, prompt, system, 0.4, 2000);
  }

  raw = raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();

  let analysis;
  try {
    analysis = JSON.parse(raw);
  } catch {
    analysis = {
      overallScore: 50,
      tone: { score: 50, feedback: "Could not parse structured analysis.", suggestion: raw.slice(0, 300) },
      length: { score: 50, feedback: "Could not parse.", suggestion: "" },
      engagement: { score: 50, feedback: "Could not parse.", suggestion: "" },
      headline: { current: headline || "", issues: ["Parse error — see tone feedback"], suggestion: "", explanation: raw.slice(0, 200) },
      subline: { current: subline || "", issues: [], suggestion: "", explanation: "" },
      cta: { current: cta || "", issues: [], suggestion: "", explanation: "" },
    };
  }

  return new Response(JSON.stringify({ analysis }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Task: auto-layout ───────────────────────────────────────────────────

interface LayoutSuggestion {
  compositionType: string;
  colorMode: string;
  focalX: number;
  focalY: number;
  reasoning: string;
}

function heuristicSuggest(
  headline: string,
  subline: string,
  entityType: string,
  hasImage: boolean,
  metadata: string[]
): LayoutSuggestion {
  const hLen = headline.length;
  const sLen = subline.length;
  const listItems = metadata.filter((m) => m.trim()).length;

  if (listItems >= 3) {
    if (listItems >= 6) {
      return {
        compositionType: "object_grid",
        colorMode: "Clean Editorial White",
        focalX: 50,
        focalY: 50,
        reasoning: `You have ${listItems} metadata items. A grid layout showcases collections and multiple objects beautifully.`,
      };
    }
    return {
      compositionType: "numbered_list",
      colorMode: "Clean Editorial White",
      focalX: 50,
      focalY: 50,
      reasoning: `You have ${listItems} ranked items. A numbered list draws attention to hierarchy and order.`,
    };
  }

  if (entityType === "event") {
    return {
      compositionType: "announcement_banner",
      colorMode: "Editorial Black",
      focalX: 50,
      focalY: 35,
      reasoning: "Event content shines in an announcement layout with strong visual hierarchy and date prominence.",
    };
  }

  if (entityType === "report") {
    return {
      compositionType: "editorial_essay",
      colorMode: "Clean Editorial White",
      focalX: 50,
      focalY: 50,
      reasoning: "Reports and data-driven content work best in an editorial essay layout with space for findings and analysis.",
    };
  }

  if (entityType === "launch") {
    if (hasImage) {
      return {
        compositionType: "product_showcase",
        colorMode: "Clean Editorial White",
        focalX: 50,
        focalY: 40,
        reasoning: "Product launches benefit from a split showcase that puts imagery front-and-center with supporting details.",
      };
    }
    return {
      compositionType: "announcement_banner",
      colorMode: "Editorial Black",
      focalX: 50,
      focalY: 50,
      reasoning: "Without imagery, a bold announcement banner with centered typography creates maximum impact.",
    };
  }

  if (headline.startsWith('"') || headline.includes("\u201C") || sLen < hLen * 0.5) {
    return {
      compositionType: "text_overlay",
      colorMode: "Image Full-Bleed",
      focalX: 50,
      focalY: 50,
      reasoning: "Short, punchy text that reads like a quote or testimonial works beautifully over a full-bleed image.",
    };
  }

  if (hLen > 60 || sLen > 120) {
    if (hasImage) {
      return {
        compositionType: "editorial_split",
        colorMode: "Clean Editorial White",
        focalX: 50,
        focalY: 35,
        reasoning: "Longer copy benefits from an asymmetric split layout that gives text room to breathe alongside imagery.",
      };
    }
    return {
      compositionType: "editorial_essay",
      colorMode: "Paper",
      focalX: 50,
      focalY: 50,
      reasoning: "Lengthy content reads best in an editorial essay format with generous whitespace and serif typography.",
    };
  }

  if (hasImage && hLen < 40) {
    return {
      compositionType: "hero_text_bottom",
      colorMode: "Image Full-Bleed",
      focalX: 50,
      focalY: 35,
      reasoning: "A short headline over a hero image with bottom text anchoring creates cinematic impact. Focal point shifted up for rule of thirds.",
    };
  }

  if (hasImage) {
    return {
      compositionType: "editorial_split",
      colorMode: "Clean Editorial White",
      focalX: 50,
      focalY: 50,
      reasoning: "A clean editorial split is the most versatile layout for mixed image-and-text content.",
    };
  }

  return {
    compositionType: "centered_minimal",
    colorMode: "Clean Editorial White",
    focalX: 50,
    focalY: 50,
    reasoning: "Without imagery, a centered minimal card puts typography center stage for maximum clarity.",
  };
}

async function openaiSuggest(apiKey: string, payload: {
  headline: string;
  subline: string;
  entityType: string;
  hasImage: boolean;
  metadata: string[];
}): Promise<LayoutSuggestion> {
  const prompt = `You are a senior art director. Given this social media content, suggest the best visual composition, color mode, and image focal point.

Headline: "${payload.headline}"
Subline: "${payload.subline}"
Content type: ${payload.entityType}
Has hero image: ${payload.hasImage}
Metadata items: ${payload.metadata.join(", ")}

Respond with ONLY a JSON object in this exact shape:
{
  "compositionType": "one of: editorial_split, hero_text_bottom, editorial_essay, announcement_banner, centered_minimal, text_overlay, numbered_list, playlist_cover, product_showcase, quote_card, event_card, report_summary, brief_highlight, new_arrivals_grid, object_grid",
  "colorMode": "one of: Clean Editorial White, Editorial Black, Vibrant Portrait Field, Image Full-Bleed, Object Gallery, Paper",
  "focalX": number 0-100,
  "focalY": number 0-100,
  "reasoning": "one sentence explaining the choice"
}

Consider: headline length, whether there is imagery, content type, and how many metadata items exist.`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 400,
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI error: ${err}`);
  }

  const json = await res.json();
  const raw = json.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Empty OpenAI response");

  const parsed = JSON.parse(raw);
  return {
    compositionType: String(parsed.compositionType || "editorial_split"),
    colorMode: String(parsed.colorMode || "Clean Editorial White"),
    focalX: Number(parsed.focalX ?? 50),
    focalY: Number(parsed.focalY ?? 50),
    reasoning: String(parsed.reasoning || ""),
  };
}

async function handleAutoLayout(body: {
  headline?: string;
  subline?: string;
  entityType?: string;
  hasImage?: boolean;
  metadata?: string[];
  provider?: string;
}) {
  const { headline = "", subline = "", entityType = "article", hasImage = false, metadata = [], provider = "openai" } = body;
  const openaiKey = Deno.env.get("OPENAI_API_KEY");

  let suggestion: LayoutSuggestion;

  if (openaiKey && provider === "openai") {
    try {
      suggestion = await openaiSuggest(openaiKey, { headline, subline, entityType, hasImage, metadata });
    } catch {
      suggestion = heuristicSuggest(headline, subline, entityType, hasImage, metadata);
    }
  } else {
    suggestion = heuristicSuggest(headline, subline, entityType, hasImage, metadata);
  }

  return new Response(JSON.stringify(suggestion), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Task: suggest-templates ───────────────────────────────────────────────

interface SuggestRequest {
  entityType: string;
  primaryIntent: string;
  outputFormat: string;
  currentTemplateFamily: string;
  colorMode: string;
  typographyMode: string;
  headline: string;
  subline: string;
  cta: string;
  imageRole: string;
  density: string;
  logoPosition: string;
  organizationId: string | number;
}

function scoreTemplate(tpl: Record<string, unknown>, req: SuggestRequest): { score: number; reason: string } {
  let score = 0.5;
  const reasons: string[] = [];

  if (String(tpl.entity_type).toLowerCase() === req.entityType.toLowerCase()) {
    score += 0.25;
    reasons.push("Content type match");
  } else if (String(tpl.entity_type).toLowerCase() === "editorial" && req.entityType === "article") {
    score += 0.18;
    reasons.push("Editorial format for articles");
  }

  if (String(tpl.color_mode) === req.colorMode) {
    score += 0.12;
    reasons.push("Color mode aligned");
  }

  if (String(tpl.typography_mode) === req.typographyMode) {
    score += 0.08;
    reasons.push("Typography pairing match");
  }

  const composition = String(tpl.composition_type || "").toLowerCase();
  if (req.imageRole === "Hero" && composition.includes("hero")) {
    score += 0.1;
    reasons.push("Hero image layout");
  }
  if (req.imageRole === "Background" && composition.includes("full_bleed")) {
    score += 0.1;
    reasons.push("Full-bleed image treatment");
  }

  const intent = req.primaryIntent.toLowerCase();
  if (intent === "celebrate" && composition.includes("announcement")) {
    score += 0.08;
    reasons.push("Announcement energy for celebrations");
  }
  if (intent === "explain" && composition.includes("essay")) {
    score += 0.08;
    reasons.push("Essay layout for explanations");
  }
  if (intent === "introduce" && composition.includes("spotlight")) {
    score += 0.08;
    reasons.push("Spotlight layout for introductions");
  }

  if (String(tpl.format) === req.outputFormat) {
    score += 0.07;
    reasons.push("Output format match");
  }

  const description = String(tpl.description || "").toLowerCase();
  if (req.density.toLowerCase().includes("airy") && description.includes("breathing")) {
    score += 0.03;
    reasons.push("Breathing room matches airy density");
  }

  score = Math.min(score, 1.0);
  if (reasons.length === 0) reasons.push("Versatile layout for your content");

  return { score, reason: reasons.slice(0, 3).join(", ") };
}

async function handleSuggestTemplates(body: SuggestRequest) {
  const { entityType, organizationId } = body;
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") || "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
  );

  const [{ data: orgTemplates }, { data: globalTemplates }] = await Promise.all([
    supabase.from("studio_template_families").select("*").eq("organization_id", organizationId).eq("status", "active").order("sort_order", { ascending: true }),
    supabase.from("studio_template_families").select("*").is("organization_id", null).eq("status", "active").order("sort_order", { ascending: true }),
  ]);

  const allTemplates = [...(orgTemplates || []), ...(globalTemplates || [])];

  const scored = allTemplates.map((tpl) => {
    const { score, reason } = scoreTemplate(tpl, body);
    return {
      family_key: String(tpl.family_key),
      display_name: String(tpl.display_name || tpl.family_key),
      description: String(tpl.description || ""),
      score,
      reason,
      entity_type: String(tpl.entity_type),
      composition_type: String(tpl.composition_type),
      color_mode: String(tpl.color_mode),
      typography_mode: String(tpl.typography_mode),
    };
  });

  const seen = new Set<string>();
  const unique = scored
    .sort((a, b) => b.score - a.score)
    .filter((s) => {
      if (seen.has(s.family_key)) return false;
      seen.add(s.family_key);
      return true;
    })
    .slice(0, 5);

  return new Response(JSON.stringify({ suggestions: unique }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 200,
  });
}

// ── Router ───────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const task = body.task as string;

    switch (task) {
      case "generate-copy":
        return await handleGenerateCopy(body as GenerateCopyPayload);
      case "analyze-copy":
        return await handleAnalyzeCopy(body as AnalyzeCopyPayload);
      case "auto-layout":
        return await handleAutoLayout(body);
      case "suggest-templates":
        return await handleSuggestTemplates(body as SuggestRequest);
      default:
        return new Response(
          JSON.stringify({ error: `Unknown task: ${task}. Use generate-copy, analyze-copy, auto-layout, or suggest-templates.` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});