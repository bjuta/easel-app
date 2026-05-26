import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  BrandRulebook,
  DEFAULT_RULEBOOK,
  BrandRulebookExport,
} from "@/types/brandRulebook";

interface UseBrandRulebookResult {
  rulebook: BrandRulebook;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  saveRulebook: (data: Partial<BrandRulebook>) => Promise<boolean>;
  exportRulebook: () => Promise<BrandRulebookExport | null>;
  importRulebook: (data: BrandRulebookExport) => Promise<boolean>;
  refresh: () => Promise<void>;
  generateAIContext: () => string;
}

export function useBrandRulebook(
  organizationId: number | null
): UseBrandRulebookResult {
  const [rulebook, setRulebook] = useState<BrandRulebook>({
    ...DEFAULT_RULEBOOK,
    id: undefined,
    organization_id: organizationId ?? undefined,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRulebook = useCallback(async () => {
    if (!organizationId) {
      setRulebook({
        ...DEFAULT_RULEBOOK,
        organization_id: undefined,
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    const { data, error: fetchError } = await supabase
      .from("studio_brand_rulebooks")
      .select("*")
      .eq("organization_id", organizationId)
      .maybeSingle();

    if (fetchError) {
      setError(fetchError.message);
      setIsLoading(false);
      return;
    }

    if (data) {
      setRulebook(data as BrandRulebook);
    } else {
      // No rulebook yet — use defaults
      setRulebook({
        ...DEFAULT_RULEBOOK,
        organization_id: organizationId,
      });
    }

    setIsLoading(false);
  }, [organizationId]);

  useEffect(() => {
    loadRulebook();
  }, [loadRulebook]);

  const saveRulebook = useCallback(
    async (data: Partial<BrandRulebook>): Promise<boolean> => {
      if (!organizationId) {
        setError("No organization selected");
        return false;
      }

      setIsSaving(true);
      setError(null);

      const { data: existing } = await supabase
        .from("studio_brand_rulebooks")
        .select("id")
        .eq("organization_id", organizationId)
        .maybeSingle();

      const payload = {
        organization_id: organizationId,
        brand_name: data.brand_name ?? rulebook.brand_name,
        tagline: data.tagline ?? rulebook.tagline,
        mission_statement: data.mission_statement ?? rulebook.mission_statement,
        origin_story: data.origin_story ?? rulebook.origin_story,
        industry_category:
          data.industry_category ?? rulebook.industry_category,
        visual_identity: data.visual_identity ?? rulebook.visual_identity,
        voice_tone: data.voice_tone ?? rulebook.voice_tone,
        audience: data.audience ?? rulebook.audience,
        content_pillars: data.content_pillars ?? rulebook.content_pillars,
        competitive_positioning:
          data.competitive_positioning ?? rulebook.competitive_positioning,
        design_preferences:
          data.design_preferences ?? rulebook.design_preferences,
        ai_context_summary:
          data.ai_context_summary ?? generateAIContextFromRulebook(data),
        status: data.status ?? rulebook.status ?? "active",
      };

      let result;
      if (existing) {
        result = await supabase
          .from("studio_brand_rulebooks")
          .update(payload)
          .eq("id", existing.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from("studio_brand_rulebooks")
          .insert([payload])
          .select()
          .single();
      }

      setIsSaving(false);

      if (result.error) {
        setError(result.error.message);
        return false;
      }

      if (result.data) {
        setRulebook(result.data as BrandRulebook);
      }
      return true;
    },
    [organizationId, rulebook]
  );

  const exportRulebook = useCallback(async (): Promise<BrandRulebookExport | null> => {
    if (!organizationId) return null;

    // Fetch brand config
    const { data: configData } = await supabase
      .from("studio_brand_configs")
      .select("*")
      .eq("organization_id", organizationId)
      .maybeSingle();

    // Fetch current rulebook state (or reload)
    const { data: rulebookData } = await supabase
      .from("studio_brand_rulebooks")
      .select("*")
      .eq("organization_id", organizationId)
      .maybeSingle();

    // Strip internal IDs and timestamps from config
    const cleanConfig = configData
      ? Object.fromEntries(
          Object.entries(configData).filter(
            ([k]) =>
              !["id", "organization_id", "created_at", "updated_at"].includes(k)
          )
        )
      : {};

    const cleanRulebook = rulebookData
      ? Object.fromEntries(
          Object.entries(rulebookData).filter(
            ([k]) =>
              !["id", "organization_id", "created_at", "updated_at"].includes(k)
          )
        )
      : Object.fromEntries(
          Object.entries(rulebook).filter(
            ([k]) =>
              !["id", "organization_id", "created_at", "updated_at"].includes(k)
          )
        );

    return {
      easel_brand_rulebook: {
        format_version: "1.0.0",
        exported_at: new Date().toISOString(),
        config: cleanConfig,
        rulebook: cleanRulebook as BrandRulebookExport["easel_brand_rulebook"]["rulebook"],
      },
    };
  }, [organizationId, rulebook]);

  const importRulebook = useCallback(
    async (data: BrandRulebookExport): Promise<boolean> => {
      if (!organizationId) {
        setError("No organization selected");
        return false;
      }

      setIsSaving(true);
      setError(null);

      const importData = data.easel_brand_rulebook;
      if (!importData || importData.format_version !== "1.0.0") {
        setError("Invalid import file format");
        setIsSaving(false);
        return false;
      }

      // Save config if present
      if (importData.config && Object.keys(importData.config).length > 0) {
        const configPayload = {
          organization_id: organizationId,
          ...importData.config,
          status: "active",
        };

        const { data: existingConfig } = await supabase
          .from("studio_brand_configs")
          .select("id")
          .eq("organization_id", organizationId)
          .maybeSingle();

        if (existingConfig) {
          await supabase
            .from("studio_brand_configs")
            .update(configPayload)
            .eq("id", existingConfig.id);
        } else {
          await supabase
            .from("studio_brand_configs")
            .insert([configPayload]);
        }
      }

      // Save rulebook
      const rulebookPayload = {
        organization_id: organizationId,
        ...importData.rulebook,
        ai_context_summary: generateAIContextFromRulebook(importData.rulebook),
        status: "active",
      };

      const { data: existingRulebook } = await supabase
        .from("studio_brand_rulebooks")
        .select("id")
        .eq("organization_id", organizationId)
        .maybeSingle();

      let result;
      if (existingRulebook) {
        result = await supabase
          .from("studio_brand_rulebooks")
          .update(rulebookPayload)
          .eq("id", existingRulebook.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from("studio_brand_rulebooks")
          .insert([rulebookPayload])
          .select()
          .single();
      }

      setIsSaving(false);

      if (result.error) {
        setError(result.error.message);
        return false;
      }

      if (result.data) {
        setRulebook(result.data as BrandRulebook);
      }
      return true;
    },
    [organizationId]
  );

  const generateAIContext = useCallback((): string => {
    return generateAIContextFromRulebook(rulebook);
  }, [rulebook]);

  return {
    rulebook,
    isLoading,
    isSaving,
    error,
    saveRulebook,
    exportRulebook,
    importRulebook,
    refresh: loadRulebook,
    generateAIContext,
  };
}

// Generate a concise AI prompt context summary from a rulebook
function generateAIContextFromRulebook(
  rb: Partial<BrandRulebook> | BrandRulebookExport["easel_brand_rulebook"]["rulebook"]
): string {
  const r = rb as Partial<BrandRulebook>;
  const parts: string[] = [];

  if (r.brand_name) parts.push(`Brand: ${r.brand_name}`);
  if (r.tagline) parts.push(`Tagline: "${r.tagline}"`);
  if (r.mission_statement)
    parts.push(`Mission: ${r.mission_statement}`);
  if (r.industry_category)
    parts.push(`Industry: ${r.industry_category}`);

  const vt = r.voice_tone;
  if (vt) {
    const voiceParts: string[] = [];
    if (vt.personality_traits?.length)
      voiceParts.push(`Personality: ${vt.personality_traits.join(", ")}`);
    if (vt.formality_level)
      voiceParts.push(
        `Formality: ${["very casual", "casual", "balanced", "formal", "very formal"][Math.min(vt.formality_level - 1, 4)]}`
      );
    if (vt.humor_level)
      voiceParts.push(
        `Humor: ${["serious", "subtle", "balanced", "playful", "very playful"][Math.min(vt.humor_level - 1, 4)]}`
      );
    if (vt.language_style) voiceParts.push(`Language: ${vt.language_style}`);
    if (voiceParts.length) parts.push(`Voice: ${voiceParts.join("; ")}`);
  }

  const aud = r.audience;
  if (aud) {
    const audParts: string[] = [];
    if (aud.primary_platforms?.length)
      audParts.push(`Platforms: ${aud.primary_platforms.join(", ")}`);
    if (aud.personas?.length)
      audParts.push(
        `Audience: ${aud.personas.map((p) => p.name).join(", ")}`
      );
    if (aud.demographics?.age_range)
      audParts.push(`Age: ${aud.demographics.age_range}`);
    if (audParts.length) parts.push(`Target: ${audParts.join("; ")}`);
  }

  const pillars = r.content_pillars;
  if (pillars?.length) {
    parts.push(
      `Content pillars: ${pillars.map((p) => p.topic).join(", ")}`
    );
  }

  if (vt?.do_say?.length)
    parts.push(`Do say: ${vt.do_say.slice(0, 3).join("; ")}`);
  if (vt?.dont_say?.length)
    parts.push(`Don't say: ${vt.dont_say.slice(0, 3).join("; ")}`);

  return parts.join(". ") + ".";
}