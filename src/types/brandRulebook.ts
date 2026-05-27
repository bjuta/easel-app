// Brand Rulebook Type Definitions
// Structured brand DNA for template matching, AI context, and portable export

export interface VisualIdentity {
  photography_style?: string;
  mood_descriptors?: string[];
  layout_preference?: string;
  image_treatment?: string;
  texture_preference?: string;
}

export interface VoiceTone {
  personality_traits?: string[];
  formality_level?: number; // 1 (casual) - 5 (formal)
  humor_level?: number; // 1 (serious) - 5 (playful)
  do_say?: string[];
  dont_say?: string[];
  sample_phrases?: string[];
  language_style?: string;
  sentence_length_preference?: string; // short, medium, long, mixed
}

export interface Persona {
  name: string;
  age_range?: string;
  gender?: string;
  location?: string;
  interests?: string[];
  pain_points?: string[];
  platforms?: string[];
  description?: string;
}

export interface Audience {
  personas?: Persona[];
  demographics?: {
    age_range?: string;
    gender_split?: string;
    locations?: string[];
    income_level?: string;
  };
  psychographics?: {
    values?: string[];
    lifestyle?: string;
    behaviors?: string[];
    media_consumption?: string[];
  };
  primary_platforms?: string[];
}

export interface ContentPillar {
  topic: string;
  formats?: string[];
  posting_frequency?: string;
  description?: string;
  keywords?: string[];
}

export interface CompetitivePositioning {
  market_category?: string;
  differentiators?: string[];
  reference_brands?: string[];
  market_maturity?: string; // new, growing, mature, legacy
  competitive_advantage?: string;
}

export interface DesignPreferences {
  layout_density?: string; // sparse, balanced, dense
  minimal_vs_maximal?: number; // 1 (minimal) - 5 (maximal)
  icon_style?: string;
  illustration_preference?: string;
  animation_style?: string;
  whitespace_usage?: string; // generous, moderate, tight
}

export interface BrandRulebook {
  id?: number;
  organization_id?: number;
  brand_name: string;
  tagline: string;
  mission_statement: string;
  origin_story: string;
  industry_category: string;
  visual_identity: VisualIdentity;
  voice_tone: VoiceTone;
  audience: Audience;
  content_pillars: ContentPillar[];
  competitive_positioning: CompetitivePositioning;
  design_preferences: DesignPreferences;
  ai_context_summary?: string;
  version?: number;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

// Portable export format — combines config + rulebook
export interface BrandRulebookExport {
  easel_brand_rulebook: {
    format_version: string;
    exported_at: string;
    config: Record<string, unknown>; // studio_brand_configs fields (minus id, org_id, timestamps)
    rulebook: Omit<BrandRulebook, "id" | "organization_id" | "created_at" | "updated_at">;
  };
}

// Default empty rulebook for initialization
export const DEFAULT_RULEBOOK: Omit<BrandRulebook, "id" | "organization_id" | "created_at" | "updated_at"> = {
  brand_name: "",
  tagline: "",
  mission_statement: "",
  origin_story: "",
  industry_category: "",
  visual_identity: {
    photography_style: "",
    mood_descriptors: [],
    layout_preference: "",
    image_treatment: "",
    texture_preference: "",
  },
  voice_tone: {
    personality_traits: [],
    formality_level: 3,
    humor_level: 2,
    do_say: [],
    dont_say: [],
    sample_phrases: [],
    language_style: "",
    sentence_length_preference: "mixed",
  },
  audience: {
    personas: [],
    demographics: {
      age_range: "",
      gender_split: "",
      locations: [],
      income_level: "",
    },
    psychographics: {
      values: [],
      lifestyle: "",
      behaviors: [],
      media_consumption: [],
    },
    primary_platforms: [],
  },
  content_pillars: [],
  competitive_positioning: {
    market_category: "",
    differentiators: [],
    reference_brands: [],
    market_maturity: "",
    competitive_advantage: "",
  },
  design_preferences: {
    layout_density: "balanced",
    minimal_vs_maximal: 3,
    icon_style: "",
    illustration_preference: "",
    animation_style: "",
    whitespace_usage: "moderate",
  },
  ai_context_summary: "",
  version: 1,
  status: "active",
};