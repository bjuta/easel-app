/**
 * Generic Workspace Types for Easel Studio
 * Replaces culture-specific hardcoding with configurable content types,
 * intent-driven generation, and workspace presets.
 */

export type ContentType = "article" | "event" | "report" | "launch" | "brief";

export const CONTENT_TYPES: { key: ContentType; label: string; icon: string; description: string }[] = [
  { key: "article", label: "Article", icon: "file-text", description: "Editorial or informational content — blog posts, guides, thought leadership" },
  { key: "event", label: "Event", icon: "calendar", description: "Time-based happenings — launches, conferences, webinars, pop-ups" },
  { key: "report", label: "Report", icon: "bar-chart-2", description: "Data-driven findings — research summaries, whitepapers, analytics" },
  { key: "launch", label: "Launch", icon: "rocket", description: "Product or service announcements — features, releases, collections" },
  { key: "brief", label: "Brief", icon: "clipboard-list", description: "Concise directional content — creative briefs, project summaries, memos" },
];

export type PrimaryIntent = "Introduce" | "Signal" | "Explain" | "Invite" | "Celebrate" | "Archive";

export const PRIMARY_INTENTS: { key: PrimaryIntent; label: string; toneHint: string; defaultCtaVocab: string[] }[] = [
  { key: "Introduce", label: "Introduce", toneHint: "welcoming, discovery-oriented, accessible", defaultCtaVocab: ["Discover", "Meet", "Explore", "Learn more"] },
  { key: "Signal", label: "Signal", toneHint: "urgent, attention-grabbing, confident", defaultCtaVocab: ["See now", "Read this", "Watch", "Stay tuned"] },
  { key: "Explain", label: "Explain", toneHint: "clear, instructive, trustworthy", defaultCtaVocab: ["How it works", "Learn more", "Understand", "See details"] },
  { key: "Invite", label: "Invite", toneHint: "warm, inclusive, action-oriented", defaultCtaVocab: ["RSVP", "Register", "Join", "Save your spot"] },
  { key: "Celebrate", label: "Celebrate", toneHint: "upbeat, appreciative, communal", defaultCtaVocab: ["Share", "Cheers", "Celebrate", "Spread the word"] },
  { key: "Archive", label: "Archive", toneHint: "reflective, curated, retrospective", defaultCtaVocab: ["Revisit", "Browse", "Remember", "Explore the archive"] },
];

export type OutputFormat = "feed" | "story" | "portrait" | "banner" | "carousel";

export const OUTPUT_FORMATS: { key: OutputFormat; label: string; ratio: string; w: number; h: number }[] = [
  { key: "feed", label: "Feed Post", ratio: "1:1", w: 400, h: 400 },
  { key: "story", label: "Story", ratio: "9:16", w: 360, h: 640 },
  { key: "portrait", label: "Portrait", ratio: "4:5", w: 400, h: 500 },
  { key: "banner", label: "Banner", ratio: "16:9", w: 640, h: 360 },
  { key: "carousel", label: "Carousel", ratio: "1:1", w: 400, h: 400 },
];

export type CompositionType =
  | "numbered_list"
  | "hero_text_bottom"
  | "editorial_split"
  | "editorial_essay"
  | "new_arrivals_grid"
  | "announcement_banner"
  | "playlist_cover"
  | "object_grid"
  | "centered_minimal"
  | "text_overlay"
  | "event_card"
  | "report_summary"
  | "brief_highlight"
  | "product_showcase"
  | "quote_card"
  | "floating_product"
  | "lookbook_spread"
  | "campaign_hero"
  | "product_detail_callouts"
  | "before_after_split"
  | "split_screen_editorial"
  | "layer_cake"
  | "full_width_image_banner";

export interface ContentTypeSchema {
  contentType: ContentType;
  headlinePlaceholder: string;
  sublinePlaceholder: string;
  ctaPlaceholder: string;
  defaultMetadata: string[];
  defaultImageQuery: string;
  metadataLabels: string[];
  supportedCompositions: CompositionType[];
  intentHints: Partial<Record<PrimaryIntent, string>>;
}

export const CONTENT_TYPE_SCHEMAS: Record<ContentType, ContentTypeSchema> = {
  article: {
    contentType: "article",
    headlinePlaceholder: "The Future of Remote Collaboration",
    sublinePlaceholder: "How distributed teams are rewriting the rules of creative work.",
    ctaPlaceholder: "Read the full story",
    defaultMetadata: ["Editorial", "2024", "Workplace"],
    defaultImageQuery: "Professional editorial photography of a modern creative workspace with natural light and minimal decor on a warm neutral background",
    metadataLabels: ["Category", "Year", "Topic"],
    supportedCompositions: ["editorial_split", "editorial_essay", "hero_text_bottom", "lookbook_spread", "campaign_hero", "text_overlay", "centered_minimal"],
    intentHints: {
      Introduce: "Welcome the reader to a new idea or perspective.",
      Explain: "Break down a complex topic with clarity and structure.",
      Signal: "Flag something timely or urgent the reader should know.",
      Archive: "Curate a retrospective or best-of collection.",
    },
  },
  event: {
    contentType: "event",
    headlinePlaceholder: "Design Systems Summit",
    sublinePlaceholder: "Two days of talks, workshops, and conversations with the teams shaping design at scale.",
    ctaPlaceholder: "Save your spot",
    defaultMetadata: ["March 15-16", "Berlin", "Design"],
    defaultImageQuery: "Modern conference venue interior with warm stage lighting and audience seating captured in editorial photography style",
    metadataLabels: ["Date", "Location", "Category"],
    supportedCompositions: ["announcement_banner", "event_card", "editorial_split", "hero_text_bottom", "centered_minimal"],
    intentHints: {
      Invite: "Drive registrations with urgency and social proof.",
      Signal: "Announce speaker drops, agenda updates, or last-chance tickets.",
      Celebrate: "Recap highlights and thank attendees after the event.",
      Introduce: "Introduce the event concept to a new audience.",
    },
  },
  report: {
    contentType: "report",
    headlinePlaceholder: "State of Brand Production 2024",
    sublinePlaceholder: "Data from 1,200 marketing teams on speed, quality, and creative output.",
    ctaPlaceholder: "Download the report",
    defaultMetadata: ["Research", "2024", "Industry"],
    defaultImageQuery: "Clean modern data visualization dashboard on a screen with soft ambient lighting and neutral office background",
    metadataLabels: ["Type", "Year", "Industry"],
    supportedCompositions: ["report_summary", "editorial_split", "hero_text_bottom", "editorial_essay", "numbered_list"],
    intentHints: {
      Explain: "Present findings with authority and supporting evidence.",
      Signal: "Highlight a surprising or actionable stat.",
      Archive: "Package the report as a reference asset for the year.",
    },
  },
  launch: {
    contentType: "launch",
    headlinePlaceholder: "Introducing Studio Pro",
    sublinePlaceholder: "The new tier built for teams shipping creative at scale.",
    ctaPlaceholder: "See what changed",
    defaultMetadata: ["Product", "New", "Features"],
    defaultImageQuery: "Clean product photography of a modern software interface displayed on a laptop with soft neutral background and professional lighting",
    metadataLabels: ["Category", "Status", "Topic"],
    supportedCompositions: ["announcement_banner", "product_showcase", "floating_product", "editorial_split", "hero_text_bottom", "new_arrivals_grid", "lookbook_spread", "campaign_hero"],
    intentHints: {
      Introduce: "Present the product with clarity and excitement.",
      Signal: "Create urgency around limited availability or early access.",
      Invite: "Invite early adopters, beta testers, or waitlist members.",
      Celebrate: "Celebrate milestones, user counts, or community feedback.",
    },
  },
  brief: {
    contentType: "brief",
    headlinePlaceholder: "Q3 Campaign Brief: Summer Refresh",
    sublinePlaceholder: "Goals, timeline, and creative direction for the seasonal push.",
    ctaPlaceholder: "Open the brief",
    defaultMetadata: ["Campaign", "Q3", "Creative"],
    defaultImageQuery: "Minimal flat lay of creative planning materials including mood board samples color swatches and a notebook on a clean white desk",
    metadataLabels: ["Type", "Period", "Team"],
    supportedCompositions: ["brief_highlight", "editorial_split", "centered_minimal", "text_overlay"],
    intentHints: {
      Explain: "Clarify goals, constraints, and deliverables.",
      Signal: "Flag deadlines or priority shifts.",
      Invite: "Invite collaborators to contribute or review.",
    },
  },
};

export function getIntentHint(contentType: ContentType, intent: PrimaryIntent): string {
  return CONTENT_TYPE_SCHEMAS[contentType].intentHints[intent] || "Write compelling copy that serves the content.";
}

export function getDefaultCtaForIntent(intent: PrimaryIntent): string {
  const found = PRIMARY_INTENTS.find((i) => i.key === intent);
  return found?.defaultCtaVocab[0] || "Learn more";
}

export function getCompositionLabel(type: CompositionType): string {
  const labels: Record<CompositionType, string> = {
    numbered_list: "Ranked List",
    hero_text_bottom: "Hero Text Bottom",
    editorial_split: "Editorial Split",
    editorial_essay: "Editorial Essay",
    new_arrivals_grid: "Grid Showcase",
    announcement_banner: "Announcement Banner",
    playlist_cover: "Cover Image",
    object_grid: "Object Grid",
    centered_minimal: "Centered Minimal",
    text_overlay: "Text Overlay",
    event_card: "Event Card",
    report_summary: "Report Summary",
    brief_highlight: "Brief Highlight",
    product_showcase: "Product Showcase",
    quote_card: "Quote Card",
    floating_product: "Floating Product",
    lookbook_spread: "Lookbook Spread",
    campaign_hero: "Campaign Hero",
    product_detail_callouts: "Detail Callouts",
    before_after_split: "Before & After Split",
    split_screen_editorial: "Split Screen Editorial",
    layer_cake: "Layer Cake",
    full_width_image_banner: "Full-Width Image Banner",
  };
  return labels[type] || type.replace(/_/g, " ");
}

export function isCompositionType(value: unknown): value is CompositionType {
  return typeof value === "string" && value in {
    numbered_list: true, hero_text_bottom: true, editorial_split: true, editorial_essay: true,
    new_arrivals_grid: true, announcement_banner: true, playlist_cover: true, object_grid: true,
    centered_minimal: true, text_overlay: true, event_card: true, report_summary: true,
    brief_highlight: true, product_showcase: true, quote_card: true, floating_product: true,
    lookbook_spread: true, campaign_hero: true, product_detail_callouts: true,
    before_after_split: true, split_screen_editorial: true, layer_cake: true,
    full_width_image_banner: true,
  };
}

export function normalizeCompositionType(value: unknown, fallback: CompositionType = "editorial_split"): CompositionType {
  return isCompositionType(value) ? value : fallback;
}

export function getSafeCompositionLabel(value: unknown): string {
  return getCompositionLabel(normalizeCompositionType(value));
}

// Intent-aware prompt builder helpers
export function buildIntentPreamble(contentType: ContentType, intent: PrimaryIntent): string {
  const hint = getIntentHint(contentType, intent);
  const tone = PRIMARY_INTENTS.find((i) => i.key === intent)?.toneHint || "";
  return `You are writing copy for a ${contentType} with the intent to ${intent.toLowerCase()}. ${hint} The tone should be ${tone}. `;
}

export function buildHeadlinePromptGeneric(
  contentType: ContentType,
  intent: PrimaryIntent,
  compositionType: CompositionType,
  currentHeadline?: string
): string {
  let prompt = buildIntentPreamble(contentType, intent);
  prompt += `Write a compelling, concise headline for this social media post. `;
  if (compositionType === "numbered_list") {
    prompt += `This is a ranked chart or list. The headline should be punchy and invite engagement. `;
  } else if (compositionType === "new_arrivals_grid" || compositionType === "product_showcase") {
    prompt += `This is showcasing new items or products. Make it exciting and discovery-oriented. `;
  } else if (compositionType === "floating_product") {
    prompt += `This is a floating product showcase. The headline should be bold and minimal like a premium product launch. `;
  } else if (compositionType === "lookbook_spread") {
    prompt += `This is a lookbook spread. The headline should feel editorial and fashion-forward. `;
  } else if (compositionType === "campaign_hero") {
    prompt += `This is a campaign hero image. The headline should be cinematic, emotional, and evocative — one powerful phrase. `;
  } else if (compositionType === "product_detail_callouts") {
    prompt += `This is a product detail with feature callouts. The headline should be technical, precise, and highlight the innovation. `;
  } else if (compositionType === "before_after_split") {
    prompt += `This is a before-and-after comparison. The headline should emphasize transformation and contrast. `;
  } else if (compositionType === "split_screen_editorial") {
    prompt += `This is a split-screen editorial spread. The headline should be a magazine-style feature title — elegant and evocative. `;
  } else if (compositionType === "layer_cake") {
    prompt += `This is a layered editorial composition with overlapping image panels. The headline should be bold, artistic, and break conventions. `;
  } else if (compositionType === "full_width_image_banner") {
    prompt += `This is a full-width image banner. The headline should be cinematic and emotionally resonant — like a movie poster tagline. `;
  } else if (compositionType === "editorial_essay" || compositionType === "report_summary") {
    prompt += `This is an in-depth piece. The headline should be authoritative yet inviting. `;
  } else if (compositionType === "text_overlay" || compositionType === "quote_card") {
    prompt += `This is a quote or testimonial post. The headline is the quote itself — make it memorable. `;
  } else if (compositionType === "announcement_banner") {
    prompt += `This is an announcement. The headline should create excitement and clarity. `;
  } else if (compositionType === "event_card") {
    prompt += `This promotes an event. The headline should spark curiosity and urgency. `;
  }
  if (currentHeadline) {
    prompt += `Current headline: "${currentHeadline}". Either improve it or provide a fresh alternative. `;
  }
  prompt += `Return ONLY the headline text, no quotes or explanations. Max 10 words.`;
  return prompt;
}

export function buildSublinePromptGeneric(
  contentType: ContentType,
  intent: PrimaryIntent,
  compositionType: CompositionType,
  headline?: string,
  currentSubline?: string
): string {
  let prompt = buildIntentPreamble(contentType, intent);
  prompt += `Write a short, compelling subline (1-2 sentences). `;
  if (headline) {
    prompt += `The headline is: "${headline}". `;
  }
  if (compositionType === "editorial_essay" || compositionType === "report_summary") {
    prompt += `This is body copy for an in-depth piece. Write 2-3 sentences of rich, informative prose. `;
  } else if (compositionType === "floating_product") {
    prompt += `This is a floating product showcase. Write a single compelling tagline or benefit statement. `;
  } else if (compositionType === "lookbook_spread") {
    prompt += `This is a lookbook spread. Write a short editorial subline about the collection or season. `;
  } else if (compositionType === "campaign_hero") {
    prompt += `This is a campaign hero. Write a short evocative subline that supports the headline — mood over information. `;
  } else if (compositionType === "product_detail_callouts") {
    prompt += `This is a product detail callout. Write a short, technical description of a key feature. `;
  } else if (compositionType === "before_after_split") {
    prompt += `This is a before-and-after comparison. Write a subline that describes the transformation or result. `;
  } else if (compositionType === "split_screen_editorial") {
    prompt += `This is a split-screen editorial. Write 2-3 sentences of rich editorial prose that draws the reader in. `;
  } else if (compositionType === "layer_cake") {
    prompt += `This is a layered editorial composition. Write a short, evocative pull-quote or poetic fragment to weave between the image panels. `;
  } else if (compositionType === "full_width_image_banner") {
    prompt += `This is a full-width image banner. Write a single compelling sentence that supports the headline — cinematic and concise. `;
  } else if (compositionType === "numbered_list") {
    prompt += `This introduces a ranked list. Tease what the reader will discover. `;
  } else if (compositionType === "announcement_banner" || compositionType === "event_card") {
    prompt += `This is supporting copy for an announcement. Build anticipation. `;
  }
  if (currentSubline) {
    prompt += `Current subline: "${currentSubline}". Improve or replace it. `;
  }
  prompt += `Return ONLY the subline text, no quotes or explanations.`;
  return prompt;
}

export function buildCtaPromptGeneric(
  contentType: ContentType,
  intent: PrimaryIntent,
  compositionType: CompositionType,
  currentCta?: string
): string {
  let prompt = buildIntentPreamble(contentType, intent);
  prompt += `Write a short, action-oriented CTA phrase. `;
  const vocab = PRIMARY_INTENTS.find((i) => i.key === intent)?.defaultCtaVocab || ["Learn more"];
  prompt += `Consider these verbs: ${vocab.join(", ")}. `;
  if (compositionType === "numbered_list") {
    prompt += `Encourage people to check the full list. `;
  } else if (compositionType === "new_arrivals_grid" || compositionType === "product_showcase") {
    prompt += `Encourage exploration or purchase. `;
  } else if (compositionType === "floating_product") {
    prompt += `Drive product discovery or purchase with confidence. `;
  } else if (compositionType === "lookbook_spread") {
    prompt += `Invite browsing the full collection. `;
  } else if (compositionType === "campaign_hero") {
    prompt += `Invite immersion into the campaign world. `;
  } else if (compositionType === "product_detail_callouts") {
    prompt += `Drive technical interest or pre-order intent. `;
  } else if (compositionType === "before_after_split") {
    prompt += `Invite seeing the transformation yourself. `;
  } else if (compositionType === "split_screen_editorial") {
    prompt += `Invite deeper reading or exploration of the story. `;
  } else if (compositionType === "layer_cake") {
    prompt += `Invite immersion into the creative world. `;
  } else if (compositionType === "full_width_image_banner") {
    prompt += `Drive action with cinematic urgency. `;
  } else if (compositionType === "editorial_essay" || compositionType === "report_summary") {
    prompt += `Invite deeper reading or download. `;
  } else if (compositionType === "event_card") {
    prompt += `Drive registration or calendar save. `;
  }
  if (currentCta) {
    prompt += `Current CTA: "${currentCta}". Improve it. `;
  }
  prompt += `Return ONLY the CTA text, no quotes or explanations. Max 5 words.`;
  return prompt;
}

export function buildRankedItemsPromptGeneric(
  contentType: ContentType,
  intent: PrimaryIntent,
  headline?: string,
  subline?: string,
  count: number = 5
): string {
  let prompt = buildIntentPreamble(contentType, intent);
  prompt += `Generate ${count} ranked items for a "${headline || "Top List"}" list. `;
  if (subline) {
    prompt += `Context: ${subline}. `;
  }
  prompt += `Each item should be in the format "Title — Subtitle" (use an em dash). `;
  prompt += `Make them realistic, relevant to the ${contentType} type, and varied. `;
  prompt += `Return ONLY the list, one item per line, no numbers or bullets.`;
  return prompt;
}

// Workspace presets (verticals like WAKILISHA are loaded as presets, not hardcoded)
// WAKILISHA is one example demo preset among many possible verticals
export interface WorkspacePreset {
  id: string;
  name: string;
  description: string;
  industry: string;
  contentTypeMap?: Partial<Record<ContentType, { label: string; defaultMetadata: string[]; imageQuery: string }>>;
  defaultAssetPackNames?: string[];
  templateFilters?: {
    intents?: PrimaryIntent[];
    compositions?: CompositionType[];
    colorModes?: string[];
  };
}

export const DEMO_WORKSPACE_PRESETS: WorkspacePreset[] = [
  {
    id: "generic",
    name: "Generic Brand Studio",
    description: "Default horizontal workspace for any brand or agency.",
    industry: "General",
  },
  {
    id: "tech-saas",
    name: "Tech & SaaS",
    description: "Product launches, feature announcements, and technical reports.",
    industry: "Technology",
    contentTypeMap: {
      launch: { label: "Feature Launch", defaultMetadata: ["Product", "SaaS", "New"], imageQuery: "Clean software product screenshot on modern laptop with minimal background professional photography" },
      report: { label: "Industry Report", defaultMetadata: ["Research", "Tech", "2024"], imageQuery: "Modern data dashboard on large monitor in bright office with clean lines" },
    },
  },
  {
    id: "fashion-retail",
    name: "Fashion & Retail",
    description: "Collections, lookbooks, seasonal campaigns, and brand storytelling.",
    industry: "Fashion",
    contentTypeMap: {
      launch: { label: "Collection Drop", defaultMetadata: ["Collection", "Season", "New"], imageQuery: "Elegant fashion editorial flat lay with clothing accessories on clean background" },
      article: { label: "Style Editorial", defaultMetadata: ["Fashion", "Editorial", "Trends"], imageQuery: "High fashion editorial photography with dramatic lighting and minimal set" },
    },
  },
  {
    id: "wakilisha",
    name: "WAKILISHA",
    description: "Demo preset — music platform with brands, campaigns, ranked lists, and guides. One of many possible vertical presets.",
    industry: "Music & Culture",
    contentTypeMap: {
      article: { label: "Profile Spotlight", defaultMetadata: ["Global", "Editorial", "Profile"], imageQuery: "Professional editorial portrait of a creative professional in studio setting with soft lighting" },
      report: { label: "Top Ranked", defaultMetadata: ["Ranked", "2024"], imageQuery: "Abstract geometric composition with editorial elements arranged in minimal layout" },
      event: { label: "Guide", defaultMetadata: ["Guides", "City Guide"], imageQuery: "Editorial photography of a quiet room with soft light and old books on wooden desk" },
    },
  },
];
