// Art Direction Auto-Generation Engine
// Generates brand-scoped template families and asset packs based on industry + vibe

import { supabase } from "./supabase";
import { apiFetch } from "./easel-api/http";
import type { ApiResult } from "./easel-api/types";

export type Industry =
  | "cultural_platform"
  | "food"
  | "fashion"
  | "wellness"
  | "tech"
  | "travel"
  | "education"
  | "finance"
  | "real_estate"
  | "healthcare"
  | "nonprofit"
  | "agency"
  | "ecommerce"
  | "sports"
  | "automotive"
  | "beauty"
  | "parenting"
  | "gaming"
  | "professional_services"
  | "universal";

export type ArtDirectionVibe =
  | "editorial_classic"
  | "brutalist_digital"
  | "soft_organic"
  | "tech_minimal"
  | "bold_commercial"
  | "retro_warm"
  | "luxury_quiet"
  | "playful_pop"
  | "industrial_raw"
  | "cinematic_dark"
  | "clean_saas"
  | "artisanal_craft";

export type CreativeTone =
  | "authoritative"
  | "warm_conversational"
  | "witty_punchy"
  | "calm_reassuring"
  | "bold_energetic"
  | "intimate_storyteller"
  | "technical_precise"
  | "inspirational";

interface CompositionRules {
  [key: string]: unknown;
}

interface TypographyRules {
  [key: string]: unknown;
}

interface TemplateFamilySeed {
  family_key: string;
  display_name: string;
  entity_type: string;
  format: string;
  composition_type: string;
  description: string;
  composition_rules: CompositionRules;
  typography_rules: TypographyRules;
  color_mode: string;
  typography_mode: string;
  sort_order: number;
}

interface AssetPackSeed {
  name: string;
  slug: string;
  description: string;
  industry: string;
  entity_type: string;
  default_family_key: string;
  default_color_mode: string;
  default_typography_mode: string;
  default_format: string;
  default_intent: string;
  includes_types: string[];
  platforms: string[];
  family_keys: string[];
}

export function getPreviewStyleConfig(
  industry: Industry,
  visualStyle: ArtDirectionVibe,
  tone: CreativeTone
): {
  bgGradient: string;
  accentColor: string;
  titleFont: string;
  bodyFont: string;
  cardShape: string;
  layoutHint: string;
  sampleHeadline: string;
  sampleBody: string;
} {
  // Visual style → design tokens
  const styleTokens: Record<
    ArtDirectionVibe,
    {
      bgGradient: string;
      accentColor: string;
      titleFont: string;
      bodyFont: string;
      cardShape: string;
    }
  > = {
    editorial_classic: {
      bgGradient: "linear-gradient(135deg, #faf9f7 0%, #f0ece3 100%)",
      accentColor: "#1a1a1a",
      titleFont: "'EB Garamond', Georgia, serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-lg",
    },
    brutalist_digital: {
      bgGradient: "linear-gradient(135deg, #ffffff 0%, #f2f2f2 100%)",
      accentColor: "#ff3333",
      titleFont: "'Inter', system-ui, sans-serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-none",
    },
    soft_organic: {
      bgGradient: "linear-gradient(135deg, #fdfbf7 0%, #f5efe6 100%)",
      accentColor: "#8b7355",
      titleFont: "'EB Garamond', Georgia, serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-2xl",
    },
    tech_minimal: {
      bgGradient: "linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)",
      accentColor: "#2563eb",
      titleFont: "'Inter', system-ui, sans-serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-md",
    },
    bold_commercial: {
      bgGradient: "linear-gradient(135deg, #fff8f0 0%, #ffe4cc 100%)",
      accentColor: "#ea580c",
      titleFont: "'Inter', system-ui, sans-serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-xl",
    },
    retro_warm: {
      bgGradient: "linear-gradient(135deg, #fef9f3 0%, #f5e6d3 100%)",
      accentColor: "#b45309",
      titleFont: "'EB Garamond', Georgia, serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-lg",
    },
    luxury_quiet: {
      bgGradient: "linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%)",
      accentColor: "#525252",
      titleFont: "'EB Garamond', Georgia, serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-sm",
    },
    playful_pop: {
      bgGradient: "linear-gradient(135deg, #fff9fb 0%, #fce7f3 100%)",
      accentColor: "#db2777",
      titleFont: "'Inter', system-ui, sans-serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-2xl",
    },
    industrial_raw: {
      bgGradient: "linear-gradient(135deg, #f5f5f4 0%, #e7e5e4 100%)",
      accentColor: "#44403c",
      titleFont: "'Inter', system-ui, sans-serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-none",
    },
    cinematic_dark: {
      bgGradient: "linear-gradient(135deg, #1c1917 0%, #292524 100%)",
      accentColor: "#d6d3d1",
      titleFont: "'EB Garamond', Georgia, serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-lg",
    },
    clean_saas: {
      bgGradient: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
      accentColor: "#0ea5e9",
      titleFont: "'Inter', system-ui, sans-serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-xl",
    },
    artisanal_craft: {
      bgGradient: "linear-gradient(135deg, #fdfbf7 0%, #f0eadd 100%)",
      accentColor: "#78716c",
      titleFont: "'EB Garamond', Georgia, serif",
      bodyFont: "'Inter', system-ui, sans-serif",
      cardShape: "rounded-lg",
    },
  };

  // Industry → sample copy + layout hint
  const industrySamples: Record<
    string,
    { headline: string; body: string; layout: string }
  > = {
    cultural_platform: {
      headline: "The Year's Best Albums",
      body: "A curated ranking with editorial depth and visual storytelling.",
      layout: "numbered-list",
    },
    food: {
      headline: "Sourdough Starter Guide",
      body: "Step-by-step process from flour to final loaf.",
      layout: "editorial-split",
    },
    fashion: {
      headline: "Autumn Collection '26",
      body: "Lookbook spreads, detail shots, and seasonal highlights.",
      layout: "hero-bottom",
    },
    wellness: {
      headline: "Morning Meditation",
      body: "A five-minute practice to reset your focus.",
      layout: "centered-minimal",
    },
    tech: {
      headline: "Product Update v3.2",
      body: "New features, performance gains, and what's next.",
      layout: "announcement",
    },
    travel: {
      headline: "Kyoto in Three Days",
      body: "Itinerary, venues, and hidden neighborhood gems.",
      layout: "editorial-essay",
    },
    education: {
      headline: "Intro to Typography",
      body: "Learn hierarchy, spacing, and type pairing.",
      layout: "editorial-split",
    },
    finance: {
      headline: "Q2 Market Outlook",
      body: "Analysis, trends, and portfolio considerations.",
      layout: "numbered-list",
    },
    real_estate: {
      headline: "Modern Loft Tour",
      body: "Architectural details, neighborhood context, and pricing.",
      layout: "hero-bottom",
    },
    healthcare: {
      headline: "Healthy Habits Checklist",
      body: "Daily practices backed by clinical research.",
      layout: "centered-minimal",
    },
    nonprofit: {
      headline: "Our Impact Report",
      body: "Stories from the field and measurable outcomes.",
      layout: "editorial-essay",
    },
    agency: {
      headline: "Brand Strategy Deck",
      body: "Positioning, visual identity, and rollout plan.",
      layout: "announcement",
    },
    ecommerce: {
      headline: "New Arrivals Drop",
      body: "Curated product grid with pricing and quick add.",
      layout: "grid",
    },
    sports: {
      headline: "Match Day Preview",
      body: "Lineups, stats, and key matchups to watch.",
      layout: "announcement",
    },
    automotive: {
      headline: "Model X Review",
      body: "Performance, interior, and tech breakdown.",
      layout: "editorial-split",
    },
    beauty: {
      headline: "Summer Skincare Edit",
      body: "Products, routines, and dermatologist tips.",
      layout: "hero-bottom",
    },
    parenting: {
      headline: "Toddler Sleep Guide",
      body: "Evidence-based routines that actually work.",
      layout: "centered-minimal",
    },
    gaming: {
      headline: "Patch Notes 4.7",
      body: "Balance changes, new maps, and ranked updates.",
      layout: "numbered-list",
    },
    professional_services: {
      headline: "Client Case Study",
      body: "Results, process, and lessons learned.",
      layout: "editorial-essay",
    },
    universal: {
      headline: "Your Brand Story",
      body: "A flexible template that adapts to any content.",
      layout: "editorial-split",
    },
  };

  const key = industryToTemplateKey(industry);
  const sample = industrySamples[key] || industrySamples.universal;
  const tokens = styleTokens[visualStyle];

  // Tone subtly tweaks the headline
  const tonePrefixes: Record<CreativeTone, string> = {
    authoritative: "",
    warm_conversational: "",
    witty_punchy: "",
    calm_reassuring: "",
    bold_energetic: "",
    intimate_storyteller: "",
    technical_precise: "",
    inspirational: "",
  };

  return {
    ...tokens,
    cardShape: tokens.cardShape,
    layoutHint: sample.layout,
    sampleHeadline: tonePrefixes[tone] + sample.headline,
    sampleBody: sample.body,
  };
}

/** Returns a short list of family names for the preview footer */
export function getPreviewFamilyNames(industry: Industry): string[] {
  const key = industryToTemplateKey(industry);
  const templates = INDUSTRY_TEMPLATES[key] || INDUSTRY_TEMPLATES.universal || [];
  return templates.slice(0, 3).map((t) => t.display_name);
}

// ─── Industry Art Direction Definitions ───────────────────────────

const INDUSTRY_TEMPLATES: Record<string, TemplateFamilySeed[]> = {
  cultural_platform: [
    {
      family_key: "ranked-top-10",
      display_name: "Ranked Top 10",
      entity_type: "product",
      format: "feed",
      composition_type: "numbered_list",
      description: "Editorial ranking with large numbered positions and artwork thumbnails",
      composition_rules: {
        rank_count: 10,
        number_scale: "oversized",
        number_opacity: 0.15,
        artwork_size: "medium",
        list_spacing: "airy",
        metadata_position: "inline",
        accent_bar: true,
        image_position: "left",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "medium",
        subline_font: "primary",
        number_size_ratio: 2.5,
        line_height: 1.2,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Mixed",
      sort_order: 1,
    },
    {
      family_key: "ranked-top-5",
      display_name: "Ranked Top 5",
      entity_type: "product",
      format: "feed",
      composition_type: "numbered_list",
      description: "Premium ranking with breathing room and featured #1 treatment",
      composition_rules: {
        rank_count: 5,
        number_scale: "oversized",
        number_opacity: 0.12,
        artwork_size: "large",
        list_spacing: "very_airy",
        metadata_position: "below",
        accent_bar: true,
        featured_first: true,
        image_position: "left",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        number_size_ratio: 3.0,
        line_height: 1.15,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Mixed",
      sort_order: 2,
    },
    {
      family_key: "feature-of-the-day",
      display_name: "Feature of the Day",
      entity_type: "brand",
      format: "feed",
      composition_type: "hero_text_bottom",
      description: "Single feature spotlight with artwork as hero and gradient fade",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "bottom",
        gradient_overlay: true,
        gradient_height: "40%",
        metadata_style: "minimal_pill",
        show_date: true,
        image_position: "full",
        text_alignment: "left",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        metadata_font: "primary",
        line_height: 1.1,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Garamond + Inter",
      sort_order: 3,
    },
    {
      family_key: "feature-of-the-week",
      display_name: "Feature of the Week",
      entity_type: "brand",
      format: "feed",
      composition_type: "editorial_essay",
      description: "Curator pick with editorial essay format and contained artwork",
      composition_rules: {
        image_treatment: "contained",
        image_position: "right",
        image_width: "40%",
        text_alignment: "left",
        show_curator_credit: true,
        pull_quote: true,
        body_columns: 1,
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "very_large",
        subline_font: "secondary",
        body_font: "primary",
        line_height: 1.35,
        pull_quote_font: "secondary",
      },
      color_mode: "Clean Editorial White",
      typography_mode: "EB Garamond-led",
      sort_order: 4,
    },
    {
      family_key: "new-arrivals-grid",
      display_name: "New Arrivals",
      entity_type: "campaign",
      format: "feed",
      composition_type: "new_arrivals_grid",
      description: "Grid of new arrival covers with titles below. Discoverability-focused",
      composition_rules: {
        grid_columns: 2,
        grid_rows: 2,
        artwork_ratio: "square",
        show_artist_below: true,
        show_badge_new: true,
        spacing: "standard",
        text_alignment: "left",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "small",
        subline_font: "primary",
        line_height: 1.2,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 5,
    },
    {
      family_key: "profile-spotlight",
      display_name: "Profile Spotlight",
      entity_type: "brand",
      format: "feed",
      composition_type: "editorial_split",
      description: "Asymmetric portrait layout with image left, text right. Magazine editorial",
      composition_rules: {
        image_position: "left",
        image_width: "50%",
        text_alignment: "left",
        show_metadata_strip: true,
        metadata_style: "tags",
        image_treatment: "cover",
        spacing: "airy",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        body_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Mixed",
      sort_order: 6,
    },
    {
      family_key: "category-deep-dive",
      display_name: "Category Deep Dive",
      entity_type: "category",
      format: "feed",
      composition_type: "editorial_essay",
      description: "Category analysis with tags, origin date, and large opening paragraph",
      composition_rules: {
        image_treatment: "optional_contained",
        image_position: "bottom",
        image_width: "60%",
        text_alignment: "left",
        show_category_tags: true,
        show_origin_date: true,
        body_columns: 1,
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "very_large",
        subline_font: "secondary",
        body_font: "primary",
        line_height: 1.4,
      },
      color_mode: "Editorial Black",
      typography_mode: "EB Garamond-led",
      sort_order: 7,
    },
    {
      family_key: "launch-announcement",
      display_name: "Launch Announcement",
      entity_type: "campaign",
      format: "feed",
      composition_type: "announcement_banner",
      description: "Bold launch announcement with hero cover and release date",
      composition_rules: {
        image_treatment: "contained",
        image_position: "center",
        image_width: "55%",
        text_alignment: "center",
        show_release_date: true,
        show_format_badges: true,
        spacing: "balanced",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.15,
      },
      color_mode: "Editorial Black",
      typography_mode: "Mixed",
      sort_order: 8,
    },
    {
      family_key: "collection-cover",
      display_name: "Collection Cover",
      entity_type: "product",
      format: "feed",
      composition_type: "playlist_cover",
      description: "Mood-driven cover with text overlay on atmospheric image",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "center",
        gradient_overlay: true,
        gradient_height: "100%",
        show_track_count: true,
        text_alignment: "center",
        image_position: "full",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "very_large",
        subline_font: "primary",
        line_height: 1.1,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Garamond Italic",
      sort_order: 9,
    },
    {
      family_key: "editorial-essay",
      display_name: "Editorial Essay",
      entity_type: "editorial",
      format: "feed",
      composition_type: "editorial_essay",
      description: "Text-first editorial with optional inset image and pull quote treatment",
      composition_rules: {
        image_treatment: "optional_inset",
        image_position: "right",
        image_width: "35%",
        text_alignment: "left",
        show_pull_quote: true,
        body_columns: 1,
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "very_large",
        body_font: "secondary",
        line_height: 1.45,
        pull_quote_font: "secondary",
      },
      color_mode: "Clean Editorial White",
      typography_mode: "EB Garamond-led",
      sort_order: 10,
    },
  ],

  food: [
    {
      family_key: "recipe-card",
      display_name: "Recipe Card",
      entity_type: "recipe",
      format: "feed",
      composition_type: "editorial_split",
      description: "Recipe title with hero food photo and ingredient list sidebar",
      composition_rules: {
        image_position: "top",
        image_height: "55%",
        text_alignment: "left",
        show_ingredient_list: true,
        show_prep_time: true,
        image_treatment: "cover",
        spacing: "standard",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        body_font: "primary",
        line_height: 1.25,
      },
      color_mode: "Object Gallery",
      typography_mode: "Inter + Garamond",
      sort_order: 1,
    },
    {
      family_key: "ingredient-grid",
      display_name: "Ingredient Grid",
      entity_type: "recipe",
      format: "feed",
      composition_type: "object_grid",
      description: "Top-down ingredient photography in a clean grid with labels",
      composition_rules: {
        grid_columns: 3,
        grid_rows: 2,
        show_labels: true,
        image_treatment: "contained",
        spacing: "tight",
        text_alignment: "center",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.2,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 2,
    },
    {
      family_key: "process-step",
      display_name: "Process Step",
      entity_type: "recipe",
      format: "feed",
      composition_type: "editorial_split",
      description: "Step-by-step cooking process with numbered instruction and process photo",
      composition_rules: {
        image_position: "left",
        image_width: "45%",
        text_alignment: "left",
        show_step_number: true,
        step_number_style: "circle",
        image_treatment: "cover",
        spacing: "standard",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        body_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 3,
    },
    {
      family_key: "final-plate",
      display_name: "Final Plate",
      entity_type: "recipe",
      format: "feed",
      composition_type: "hero_text_bottom",
      description: "Hero shot of finished dish with title overlay and gradient",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "bottom",
        gradient_overlay: true,
        gradient_height: "35%",
        show_difficulty: true,
        image_position: "full",
        text_alignment: "left",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.1,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Garamond + Inter",
      sort_order: 4,
    },
    {
      family_key: "chef-quote",
      display_name: "Chef Quote",
      entity_type: "food",
      format: "feed",
      composition_type: "text_overlay",
      description: "Pull quote from chef or food writer over atmospheric kitchen image",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "center",
        gradient_overlay: true,
        gradient_height: "100%",
        show_attribution: true,
        text_alignment: "center",
        image_position: "full",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "very_large",
        subline_font: "primary",
        line_height: 1.15,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Garamond Italic",
      sort_order: 5,
    },
  ],

  fashion: [
    {
      family_key: "lookbook-spread",
      display_name: "Lookbook Spread",
      entity_type: "fashion",
      format: "feed",
      composition_type: "editorial_split",
      description: "Model photograph with collection name and season details. Minimal text",
      composition_rules: {
        image_position: "full",
        image_treatment: "full_bleed",
        text_anchor: "bottom",
        gradient_overlay: true,
        gradient_height: "25%",
        text_alignment: "left",
        show_season: true,
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.1,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Inter + Garamond",
      sort_order: 1,
    },
    {
      family_key: "detail-shot",
      display_name: "Detail Shot",
      entity_type: "fashion",
      format: "feed",
      composition_type: "hero_text_bottom",
      description: "Close-up fabric, accessory, or texture detail with minimal caption",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "bottom",
        gradient_overlay: true,
        gradient_height: "20%",
        show_material_tag: true,
        text_alignment: "left",
        image_position: "full",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "small",
        subline_font: "primary",
        line_height: 1.2,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Inter Bold",
      sort_order: 2,
    },
    {
      family_key: "collection-title",
      display_name: "Collection Title",
      entity_type: "fashion",
      format: "feed",
      composition_type: "announcement_banner",
      description: "Bold collection announcement with season and designer name",
      composition_rules: {
        image_treatment: "optional_contained",
        image_position: "center",
        image_width: "40%",
        text_alignment: "center",
        show_season: true,
        show_designer: true,
        spacing: "airy",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "very_large",
        subline_font: "primary",
        line_height: 1.05,
      },
      color_mode: "Editorial Black",
      typography_mode: "EB Garamond-led",
      sort_order: 3,
    },
    {
      family_key: "model-portrait",
      display_name: "Model Portrait",
      entity_type: "fashion",
      format: "feed",
      composition_type: "editorial_split",
      description: "Portrait orientation model card with name and measurements sidebar",
      composition_rules: {
        image_position: "left",
        image_width: "55%",
        text_alignment: "left",
        show_model_name: true,
        show_agency: true,
        image_treatment: "cover",
        spacing: "airy",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.2,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 4,
    },
  ],

  wellness: [
    {
      family_key: "daily-tip",
      display_name: "Daily Tip",
      entity_type: "wellness",
      format: "feed",
      composition_type: "centered_minimal",
      description: "Centered tip or affirmation with soft background and minimal icon",
      composition_rules: {
        text_alignment: "center",
        show_icon: true,
        icon_style: "soft_circle",
        spacing: "very_airy",
        image_treatment: "none",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Object Gallery",
      typography_mode: "Inter + Garamond",
      sort_order: 1,
    },
    {
      family_key: "breathing-guide",
      display_name: "Breathing Guide",
      entity_type: "wellness",
      format: "feed",
      composition_type: "centered_minimal",
      description: "Breathing exercise with animated-style circle indicator and instructions",
      composition_rules: {
        text_alignment: "center",
        show_breathing_indicator: true,
        indicator_style: "concentric",
        spacing: "airy",
        image_treatment: "none",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.35,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 2,
    },
    {
      family_key: "testimonial",
      display_name: "Testimonial",
      entity_type: "wellness",
      format: "feed",
      composition_type: "text_overlay",
      description: "Client testimonial over soft, warm-toned background image",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "center",
        gradient_overlay: true,
        gradient_height: "100%",
        show_attribution: true,
        text_alignment: "center",
        image_position: "full",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Garamond Italic",
      sort_order: 3,
    },
    {
      family_key: "class-schedule",
      display_name: "Class Schedule",
      entity_type: "wellness",
      format: "feed",
      composition_type: "numbered_list",
      description: "Weekly class schedule with time slots and instructor names",
      composition_rules: {
        rank_count: 5,
        number_scale: "small",
        number_opacity: 0.3,
        list_spacing: "airy",
        metadata_position: "inline",
        accent_bar: false,
        image_position: "none",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.25,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 4,
    },
  ],

  tech: [
    {
      family_key: "product-announcement",
      display_name: "Product Announcement",
      entity_type: "tech",
      format: "feed",
      composition_type: "announcement_banner",
      description: "Product reveal with device render, feature badges, and CTA",
      composition_rules: {
        image_treatment: "contained",
        image_position: "center",
        image_width: "50%",
        text_alignment: "center",
        show_feature_badges: true,
        show_price: true,
        spacing: "balanced",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.15,
      },
      color_mode: "Editorial Black",
      typography_mode: "Inter Bold",
      sort_order: 1,
    },
    {
      family_key: "feature-highlight",
      display_name: "Feature Highlight",
      entity_type: "tech",
      format: "feed",
      composition_type: "editorial_split",
      description: "Single feature spotlight with screenshot and benefit text",
      composition_rules: {
        image_position: "right",
        image_width: "45%",
        text_alignment: "left",
        show_feature_icon: true,
        image_treatment: "contained",
        spacing: "standard",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 2,
    },
    {
      family_key: "comparison-grid",
      display_name: "Comparison Grid",
      entity_type: "tech",
      format: "feed",
      composition_type: "object_grid",
      description: "Side-by-side product comparison with spec checkmarks",
      composition_rules: {
        grid_columns: 2,
        grid_rows: 1,
        show_spec_checkmarks: true,
        image_treatment: "contained",
        spacing: "standard",
        text_alignment: "left",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "small",
        subline_font: "primary",
        line_height: 1.2,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 3,
    },
    {
      family_key: "update-notes",
      display_name: "Update Notes",
      entity_type: "tech",
      format: "feed",
      composition_type: "numbered_list",
      description: "Version update with numbered feature list and version badge",
      composition_rules: {
        rank_count: 4,
        number_scale: "small",
        number_opacity: 0.25,
        list_spacing: "airy",
        metadata_position: "inline",
        accent_bar: true,
        show_version_badge: true,
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.25,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter Bold",
      sort_order: 4,
    },
  ],

  travel: [
    {
      family_key: "city-guide",
      display_name: "City Guide",
      entity_type: "travel",
      format: "feed",
      composition_type: "hero_text_bottom",
      description: "City landmark hero with travel tips and neighborhood tags",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "bottom",
        gradient_overlay: true,
        gradient_height: "40%",
        show_neighborhood_tags: true,
        show_weather: true,
        image_position: "full",
        text_alignment: "left",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.15,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Garamond + Inter",
      sort_order: 1,
    },
    {
      family_key: "route-map",
      display_name: "Route Map",
      entity_type: "travel",
      format: "feed",
      composition_type: "editorial_essay",
      description: "Itinerary with day numbers, route stops, and travel time estimates",
      composition_rules: {
        image_treatment: "optional_contained",
        image_position: "top",
        image_height: "40%",
        text_alignment: "left",
        show_day_numbers: true,
        show_travel_times: true,
        body_columns: 1,
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter + Garamond",
      sort_order: 2,
    },
    {
      family_key: "venue-spotlight",
      display_name: "Venue Spotlight",
      entity_type: "travel",
      format: "feed",
      composition_type: "editorial_split",
      description: "Hotel, restaurant, or venue feature with photo and details sidebar",
      composition_rules: {
        image_position: "left",
        image_width: "50%",
        text_alignment: "left",
        show_rating: true,
        show_price_indicator: true,
        image_treatment: "cover",
        spacing: "airy",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.25,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Mixed",
      sort_order: 3,
    },
  ],

  education: [
    {
      family_key: "course-card",
      display_name: "Course Card",
      entity_type: "education",
      format: "feed",
      composition_type: "editorial_split",
      description: "Course thumbnail with title, instructor, and duration badge",
      composition_rules: {
        image_position: "top",
        image_height: "50%",
        text_alignment: "left",
        show_instructor: true,
        show_duration: true,
        show_level_badge: true,
        image_treatment: "cover",
        spacing: "standard",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.25,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Inter + Garamond",
      sort_order: 1,
    },
    {
      family_key: "lesson-preview",
      display_name: "Lesson Preview",
      entity_type: "education",
      format: "feed",
      composition_type: "hero_text_bottom",
      description: "Video lesson thumbnail with play indicator and lesson number",
      composition_rules: {
        image_treatment: "full_bleed",
        text_anchor: "bottom",
        gradient_overlay: true,
        gradient_height: "30%",
        show_lesson_number: true,
        show_duration: true,
        image_position: "full",
        text_alignment: "left",
      },
      typography_rules: {
        headline_font: "primary",
        headline_scale: "medium",
        subline_font: "primary",
        line_height: 1.2,
      },
      color_mode: "Image Full-Bleed",
      typography_mode: "Inter Bold",
      sort_order: 2,
    },
    {
      family_key: "instructor-spotlight",
      display_name: "Instructor Spotlight",
      entity_type: "education",
      format: "feed",
      composition_type: "editorial_split",
      description: "Instructor portrait with bio, credentials, and course count",
      composition_rules: {
        image_position: "left",
        image_width: "40%",
        text_alignment: "left",
        show_credentials: true,
        show_course_count: true,
        image_treatment: "cover",
        spacing: "airy",
      },
      typography_rules: {
        headline_font: "secondary",
        headline_scale: "large",
        subline_font: "primary",
        line_height: 1.3,
      },
      color_mode: "Clean Editorial White",
      typography_mode: "Mixed",
      sort_order: 3,
    },
  ],
};

const INDUSTRY_PACKS: Record<string, AssetPackSeed[]> = {
  cultural_platform: [
    {
      name: "Weekly Ranked Drop",
      slug: "weekly-ranked-drop",
      description: "Complete weekly ranked content: Top 10 ranking, premium Top 5 spotlight, and Feature of the Week editorial",
      industry: "cultural_platform",
      entity_type: "product",
      default_family_key: "ranked-top-10",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Mixed",
      default_format: "feed",
      default_intent: "inform",
      includes_types: ["top-10", "top-5", "feature-spotlight"],
      platforms: ["instagram", "twitter"],
      family_keys: ["ranked-top-10", "ranked-top-5", "feature-of-the-week"],
    },
    {
      name: "Brand Launch Pack",
      slug: "brand-launch",
      description: "Full brand rollout: profile spotlight, launch announcement, and new arrivals grid",
      industry: "cultural_platform",
      entity_type: "brand",
      default_family_key: "profile-spotlight",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Mixed",
      default_format: "feed",
      default_intent: "promote",
      includes_types: ["spotlight", "announcement", "grid"],
      platforms: ["instagram", "tiktok", "twitter"],
      family_keys: ["profile-spotlight", "launch-announcement", "new-arrivals-grid"],
    },
    {
      name: "Daily Content Stack",
      slug: "daily-content",
      description: "Daily publishing rhythm: Feature of the Day, editorial essay, and collection cover",
      industry: "cultural_platform",
      entity_type: "brand",
      default_family_key: "feature-of-the-day",
      default_color_mode: "Image Full-Bleed",
      default_typography_mode: "Garamond + Inter",
      default_format: "feed",
      default_intent: "inform",
      includes_types: ["feature-spotlight", "essay", "collection"],
      platforms: ["instagram", "story"],
      family_keys: ["feature-of-the-day", "editorial-essay", "collection-cover"],
    },
    {
      name: "Category Deep Dive",
      slug: "category-campaign",
      description: "Category authority campaign: history, ranked context, and editorial essay",
      industry: "cultural_platform",
      entity_type: "category",
      default_family_key: "category-deep-dive",
      default_color_mode: "Editorial Black",
      default_typography_mode: "EB Garamond-led",
      default_format: "feed",
      default_intent: "educate",
      includes_types: ["essay", "ranked", "history"],
      platforms: ["instagram", "twitter"],
      family_keys: ["category-deep-dive", "ranked-top-10", "editorial-essay"],
    },
    {
      name: "Full Coverage Suite",
      slug: "full-coverage",
      description: "Every template family in the cultural platform system for multi-channel campaigns",
      industry: "cultural_platform",
      entity_type: "universal",
      default_family_key: "ranked-top-10",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Mixed",
      default_format: "feed",
      default_intent: "promote",
      includes_types: ["ranked", "feature", "brand", "campaign", "category", "collection", "editorial"],
      platforms: ["instagram", "twitter", "tiktok", "story"],
      family_keys: [
        "ranked-top-10",
        "ranked-top-5",
        "feature-of-the-day",
        "feature-of-the-week",
        "new-arrivals-grid",
        "profile-spotlight",
        "category-deep-dive",
        "launch-announcement",
        "collection-cover",
        "editorial-essay",
      ],
    },
  ],

  food: [
    {
      name: "Recipe Collection",
      slug: "recipe-collection",
      description: "Complete recipe workflow: ingredient grid, process steps, final plate, and recipe card",
      industry: "food",
      entity_type: "recipe",
      default_family_key: "recipe-card",
      default_color_mode: "Object Gallery",
      default_typography_mode: "Inter + Garamond",
      default_format: "feed",
      default_intent: "educate",
      includes_types: ["recipe", "ingredients", "process", "final"],
      platforms: ["instagram", "pinterest"],
      family_keys: ["recipe-card", "ingredient-grid", "process-step", "final-plate"],
    },
    {
      name: "Chef Stories",
      slug: "chef-stories",
      description: "Chef quotes, restaurant features, and food culture editorial",
      industry: "food",
      entity_type: "food",
      default_family_key: "chef-quote",
      default_color_mode: "Image Full-Bleed",
      default_typography_mode: "Garamond Italic",
      default_format: "feed",
      default_intent: "educate",
      includes_types: ["quote", "feature", "story"],
      platforms: ["instagram", "twitter"],
      family_keys: ["chef-quote", "recipe-card", "final-plate"],
    },
  ],

  fashion: [
    {
      name: "Lookbook Drop",
      slug: "lookbook-drop",
      description: "Collection launch: lookbook spreads, detail shots, and collection title card",
      industry: "fashion",
      entity_type: "fashion",
      default_family_key: "lookbook-spread",
      default_color_mode: "Image Full-Bleed",
      default_typography_mode: "Inter + Garamond",
      default_format: "feed",
      default_intent: "promote",
      includes_types: ["lookbook", "detail", "collection"],
      platforms: ["instagram", "tiktok"],
      family_keys: ["lookbook-spread", "detail-shot", "collection-title"],
    },
    {
      name: "Model Cards",
      slug: "model-cards",
      description: "Agency model cards with portrait and measurements sidebar",
      industry: "fashion",
      entity_type: "fashion",
      default_family_key: "model-portrait",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Inter Bold",
      default_format: "feed",
      default_intent: "inform",
      includes_types: ["portrait", "card"],
      platforms: ["instagram"],
      family_keys: ["model-portrait", "lookbook-spread"],
    },
  ],

  wellness: [
    {
      name: "Daily Wellness",
      slug: "daily-wellness",
      description: "Daily tips, breathing exercises, and affirmations for consistent social presence",
      industry: "wellness",
      entity_type: "wellness",
      default_family_key: "daily-tip",
      default_color_mode: "Object Gallery",
      default_typography_mode: "Inter + Garamond",
      default_format: "feed",
      default_intent: "educate",
      includes_types: ["tip", "exercise", "affirmation"],
      platforms: ["instagram", "story"],
      family_keys: ["daily-tip", "breathing-guide"],
    },
    {
      name: "Class Schedule",
      slug: "class-schedule",
      description: "Weekly schedule and testimonial social proof for studios",
      industry: "wellness",
      entity_type: "wellness",
      default_family_key: "class-schedule",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Inter Bold",
      default_format: "feed",
      default_intent: "inform",
      includes_types: ["schedule", "testimonial"],
      platforms: ["instagram", "twitter"],
      family_keys: ["class-schedule", "testimonial"],
    },
  ],

  tech: [
    {
      name: "Product Launch",
      slug: "product-launch",
      description: "Product announcements, feature highlights, and comparison grids for launches",
      industry: "tech",
      entity_type: "tech",
      default_family_key: "product-announcement",
      default_color_mode: "Editorial Black",
      default_typography_mode: "Inter Bold",
      default_format: "feed",
      default_intent: "promote",
      includes_types: ["announcement", "feature", "comparison"],
      platforms: ["twitter", "instagram"],
      family_keys: ["product-announcement", "feature-highlight", "comparison-grid"],
    },
    {
      name: "Update Notes",
      slug: "update-notes",
      description: "Version updates and changelog summaries for existing users",
      industry: "tech",
      entity_type: "tech",
      default_family_key: "update-notes",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Inter Bold",
      default_format: "feed",
      default_intent: "inform",
      includes_types: ["changelog", "feature-list"],
      platforms: ["twitter", "instagram"],
      family_keys: ["update-notes", "feature-highlight"],
    },
  ],

  travel: [
    {
      name: "City Guides",
      slug: "city-guides",
      description: "Destination spotlights, route maps, and venue recommendations",
      industry: "travel",
      entity_type: "travel",
      default_family_key: "city-guide",
      default_color_mode: "Image Full-Bleed",
      default_typography_mode: "Garamond + Inter",
      default_format: "feed",
      default_intent: "inform",
      includes_types: ["guide", "route", "venue"],
      platforms: ["instagram", "tiktok"],
      family_keys: ["city-guide", "route-map", "venue-spotlight"],
    },
  ],

  education: [
    {
      name: "Course Marketing",
      slug: "course-marketing",
      description: "Course cards, lesson previews, and instructor spotlights for enrollment",
      industry: "education",
      entity_type: "education",
      default_family_key: "course-card",
      default_color_mode: "Clean Editorial White",
      default_typography_mode: "Inter + Garamond",
      default_format: "feed",
      default_intent: "promote",
      includes_types: ["course", "lesson", "instructor"],
      platforms: ["instagram", "twitter", "linkedin"],
      family_keys: ["course-card", "lesson-preview", "instructor-spotlight"],
    },
  ],
};

export async function generateBrandArtDirection(
  organizationId: number,
  industry: Industry,
  _vibe?: ArtDirectionVibe
): Promise<{ templateFamilies: Array<string | number>; assetPacks: number[] }> {
  const templateKey = industryToTemplateKey(industry);
  const templates = INDUSTRY_TEMPLATES[templateKey] || INDUSTRY_TEMPLATES.universal || [];
  const packs = INDUSTRY_PACKS[templateKey] || [];

  const createdFamilyIds: Array<string | number> = [];
  const familyKeyToId: Record<string, string | number> = {};

  // 1. Insert template families
  for (const t of templates) {
    const result = await apiFetch<ApiResult<{ id: string | number }>>("/v1/templates/families", {
      method: "POST",
      body: {
        organizationId: String(organizationId),
        key: t.family_key,
        name: t.display_name,
        description: t.description,
        status: "active",
        metadata: {
          family_key: t.family_key,
          display_name: t.display_name,
          entity_type: t.entity_type,
          format: t.format,
          composition_type: t.composition_type,
          composition_rules: t.composition_rules,
          typography_rules: t.typography_rules,
          color_mode: t.color_mode,
          typography_mode: t.typography_mode,
          sort_order: t.sort_order,
        },
      },
    }).catch((error) => ({ data: null, error: error instanceof Error ? error.message : String(error) }));

    if (result.error || !result.data) {
      console.error(`Failed to create template family ${t.family_key}:`, result.error);
      continue;
    }

    createdFamilyIds.push(result.data.id);
    familyKeyToId[t.family_key] = result.data.id;
  }

  // 2. Insert asset packs referencing template families
  const createdPackIds: number[] = [];
  for (const p of packs) {
    const defaultFamilyId = familyKeyToId[p.default_family_key] || null;
    const familyIds = p.family_keys
      .map((k) => familyKeyToId[k])
      .filter((id): id is string | number => !!id);

    const { data, error } = await supabase
      .from("studio_brand_asset_packs")
      .insert({
        organization_id: organizationId,
        name: p.name,
        slug: p.slug,
        description: p.description,
        industry: p.industry,
        entity_type: p.entity_type,
        default_template_family_id: defaultFamilyId,
        default_color_mode: p.default_color_mode,
        default_typography_mode: p.default_typography_mode,
        default_format: p.default_format,
        default_intent: p.default_intent,
        includes_types: p.includes_types,
        platforms: p.platforms,
        template_family_ids: familyIds,
        status: "active",
      })
      .select("id")
      .single();

    if (error) {
      console.error(`Failed to insert asset pack ${p.slug}:`, error);
      continue;
    }

    if (data) {
      createdPackIds.push(data.id);
    }
  }

  return { templateFamilies: createdFamilyIds, assetPacks: createdPackIds };
}

export function getIndustryOptions(): { value: Industry; label: string }[] {
  return [
    { value: "cultural_platform", label: "Music, Media & Arts" },
    { value: "food", label: "Food & Culinary" },
    { value: "fashion", label: "Fashion & Apparel" },
    { value: "wellness", label: "Wellness & Fitness" },
    { value: "tech", label: "Technology & SaaS" },
    { value: "travel", label: "Travel & Hospitality" },
    { value: "education", label: "Education & Learning" },
    { value: "finance", label: "Finance & Fintech" },
    { value: "real_estate", label: "Real Estate & Property" },
    { value: "healthcare", label: "Healthcare & Medical" },
    { value: "nonprofit", label: "Nonprofit & Social Impact" },
    { value: "agency", label: "Agency & Creative Services" },
    { value: "ecommerce", label: "E-commerce & Retail" },
    { value: "sports", label: "Sports & Entertainment" },
    { value: "automotive", label: "Automotive & Mobility" },
    { value: "beauty", label: "Beauty & Cosmetics" },
    { value: "parenting", label: "Parenting & Family" },
    { value: "gaming", label: "Gaming & Esports" },
    { value: "professional_services", label: "Professional Services" },
    { value: "universal", label: "Universal / General" },
  ];
}

export function getVibeOptions(): { value: ArtDirectionVibe; label: string; description: string }[] {
  return [
    { value: "editorial_classic", label: "Editorial Classic", description: "High-fashion magazine sensibility. Serif-led typography, generous whitespace, authoritative hierarchy." },
    { value: "brutalist_digital", label: "Brutalist Digital", description: "Raw, unpolished energy. Oversized type, high contrast, exposed structure, anti-pretty." },
    { value: "soft_organic", label: "Soft Organic", description: "Rounded forms, warm earth tones, human-centered layouts. Friendly and approachable." },
    { value: "tech_minimal", label: "Tech Minimal", description: "Precision grids, monochrome palettes, functional hierarchy. Every element earns its place." },
    { value: "bold_commercial", label: "Bold Commercial", description: "Saturated color, big statement type, conversion-focused layouts. Loud and proud." },
    { value: "retro_warm", label: "Retro Warm", description: "Analog textures, vintage palettes, nostalgic type treatments. Comfortably familiar." },
    { value: "luxury_quiet", label: "Luxury Quiet", description: "Restrained elegance, subtle textures, premium negative space. Speaks softly, costs loudly." },
    { value: "playful_pop", label: "Playful Pop", description: "Bright colors, irregular layouts, energetic composition. Rules are suggestions." },
    { value: "industrial_raw", label: "Industrial Raw", description: "Exposed structure, utilitarian type, honest materials. No filter, no fluff." },
    { value: "cinematic_dark", label: "Cinematic Dark", description: "Dramatic lighting, moody gradients, narrative-led composition. Story first." },
    { value: "clean_saas", label: "Clean SaaS", description: "Friendly gradients, clear hierarchy, approachable patterns. Converts without shouting." },
    { value: "artisanal_craft", label: "Artisanal Craft", description: "Hand-made feel, natural materials, story-led imagery. Process is the product." },
  ];
}

export function getCreativeToneOptions(): { value: CreativeTone; label: string; description: string }[] {
  return [
    { value: "authoritative", label: "Authoritative", description: "Confident, expert-led, no fluff. Think WSJ or McKinsey." },
    { value: "warm_conversational", label: "Warm Conversational", description: "Friendly, accessible, like talking to a smart friend over coffee." },
    { value: "witty_punchy", label: "Witty & Punchy", description: "Sharp, surprising, meme-literate. Social-native energy." },
    { value: "calm_reassuring", label: "Calm Reassuring", description: "Steady, trustworthy, anti-hype. Wellness and finance love this." },
    { value: "bold_energetic", label: "Bold Energetic", description: "Exclamation marks optional but encouraged. Sports and DTC brands." },
    { value: "intimate_storyteller", label: "Intimate Storyteller", description: "First-person, emotional, narrative-driven. Nonprofits and lifestyle brands." },
    { value: "technical_precise", label: "Technical Precise", description: "Data-backed, jargon-ok, detail-rich. Developer docs and B2B SaaS." },
    { value: "inspirational", label: "Inspirational", description: "Aspirational, vision-led, community-minded. Coaches and mission brands." },
  ];
}

/** Maps any industry to the closest template set we have defined */
export function industryToTemplateKey(industry: Industry): string {
  const map: Record<string, string> = {
    cultural_platform: "cultural_platform",
    food: "food",
    fashion: "fashion",
    wellness: "wellness",
    tech: "tech",
    travel: "travel",
    education: "education",
    finance: "tech",
    real_estate: "travel",
    healthcare: "wellness",
    nonprofit: "education",
    agency: "cultural_platform",
    ecommerce: "fashion",
    sports: "wellness",
    automotive: "tech",
    beauty: "fashion",
    parenting: "education",
    gaming: "tech",
    professional_services: "tech",
    universal: "cultural_platform",
  };
  return map[industry] || "cultural_platform";
}

export function getIndustryPreviewCounts(industry: Industry): { templates: number; packs: number } {
  const key = industryToTemplateKey(industry);
  return {
    templates: INDUSTRY_TEMPLATES[key]?.length || 0,
    packs: INDUSTRY_PACKS[key]?.length || 0,
  };
}