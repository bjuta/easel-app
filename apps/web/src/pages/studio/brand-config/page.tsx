import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Palette,
  Type,
  Save,
  Loader2,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Wand2,
  Eye,
  EyeOff,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  BrandConfigProvider,
  useBrandConfig,
} from "@/contexts/BrandConfigContext";
import { useBrandRulebook } from "@/hooks/useBrandRulebook";
import { useBrandAutopilot } from "@/hooks/useBrandAutopilot";
import RulebookEditor from "./components/RulebookEditor";
import ExportImportPanel from "./components/ExportImportPanel";
import BrandDNAWizard from "./components/BrandDNAWizard";
import DNAMatchPreview from "./components/DNAMatchPreview";
import BrandAutopilotPanel from "./components/BrandAutopilotPanel";

const DEFAULT_HEX = {
  primary_color: "#c45d3a",
  secondary_color: "#2a1810",
  text_dark: "#2a1810",
  text_light: "#ffffff",
  bg_paper: "#faf9f7",
  bg_dark: "#1e1814",
  text_muted: "#7a7068",
  border_light: "#eceae6",
  bg_accent: "#2a1810",
};

interface BrandConfigErrorBoundaryState {
  hasError: boolean;
}

class BrandConfigErrorBoundary extends React.Component<
  React.PropsWithChildren,
  BrandConfigErrorBoundaryState
> {
  constructor(props: React.PropsWithChildren) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): BrandConfigErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("Brand Config route crashed:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper font-inter flex items-center justify-center px-4">
          <div className="max-w-md w-full rounded-xl border border-soft-grey bg-white p-6 text-center">
            <h2 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
              Brand Config hit an error
            </h2>
            <p className="text-sm text-metadata-grey mb-4">
              Something went wrong while rendering this page. Please refresh and try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function BrandConfigForm() {
  const {
    config,
    organizationId,
    refresh,
    isLoading: configLoading,
  } = useBrandConfig();

  const {
    rulebook,
    isLoading: rulebookLoading,
    isSaving: rulebookSaving,
    saveRulebook,
    exportRulebook,
    importRulebook,
    refresh: refreshRulebook,
  } = useBrandRulebook(organizationId);

  const {
    insights: autopilotInsights,
    summary: autopilotSummary,
    loading: autopilotLoading,
    error: autopilotError,
    analyze: autopilotAnalyze,
    acceptInsight: autopilotAccept,
    declineInsight: autopilotDecline,
  } = useBrandAutopilot(organizationId, rulebook);

  const [saving, setSaving] = useState(false);

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);

  const [form, setForm] = useState<{
    brand_name: string;
    tagline: string;
    mission_statement: string;
    origin_story: string;
    industry_category: string;
    primary_color: string;
    secondary_color: string;
    text_dark: string;
    text_light: string;
    bg_paper: string;
    bg_dark: string;
    text_muted: string;
    border_light: string;
    bg_accent: string;
    font_primary: string;
    font_secondary: string;
    font_url_primary: string;
    font_url_secondary: string;
    logo_url_light: string;
    logo_url_dark: string;
  }>({
    brand_name: config.brand_name,
    tagline: "",
    mission_statement: "",
    origin_story: "",
    industry_category: "",
    primary_color: config.primary_color,
    secondary_color: config.secondary_color,
    text_dark: config.text_dark,
    text_light: config.text_light,
    bg_paper: config.bg_paper,
    bg_dark: config.bg_dark,
    text_muted: config.text_muted,
    border_light: config.border_light,
    bg_accent: config.bg_accent,
    font_primary: config.font_primary,
    font_secondary: config.font_secondary,
    font_url_primary: config.font_url_primary || "",
    font_url_secondary: config.font_url_secondary || "",
    logo_url_light: config.logo_url_light || "",
    logo_url_dark: config.logo_url_dark || "",
  });

  // AI Settings state
  const [aiSettings, setAiSettings] = useState({
    openai_api_key: "",
    anthropic_api_key: "",
    default_provider: "openai" as "openai" | "anthropic",
  });
  const [aiSettingsLoading, setAiSettingsLoading] = useState(false);
  const [aiSettingsSaved, setAiSettingsSaved] = useState(false);
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  const [showAnthropicKey, setShowAnthropicKey] = useState(false);
  const [aiSettingsId, setAiSettingsId] = useState<number | null>(null);

  // Build live brand DNA object from form state for the preview
  const liveBrandDNA = useMemo<Record<string, unknown> | null>(() => {
    if (!organizationId) return null;
    return {
      brand_name: form.brand_name,
      industry_category: form.industry_category,
      design_preferences: {
        layout_density: rulebook?.design_preferences?.layout_density || "balanced",
        minimal_vs_maximal: rulebook?.design_preferences?.minimal_vs_maximal || 3,
        icon_style: rulebook?.design_preferences?.icon_style || "",
        illustration_preference: rulebook?.design_preferences?.illustration_preference || "",
        animation_style: rulebook?.design_preferences?.animation_style || "",
        whitespace_usage: rulebook?.design_preferences?.whitespace_usage || "moderate",
      },
      visual_identity: {
        photography_style: rulebook?.visual_identity?.photography_style || "",
        mood_descriptors: rulebook?.visual_identity?.mood_descriptors || [],
      },
    };
  }, [organizationId, form.brand_name, form.industry_category, rulebook]);

  // Sync form when config loads
  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      brand_name: config.brand_name,
      primary_color: config.primary_color,
      secondary_color: config.secondary_color,
      text_dark: config.text_dark,
      text_light: config.text_light,
      bg_paper: config.bg_paper,
      bg_dark: config.bg_dark,
      text_muted: config.text_muted,
      border_light: config.border_light,
      bg_accent: config.bg_accent,
      font_primary: config.font_primary,
      font_secondary: config.font_secondary,
      font_url_primary: config.font_url_primary || "",
      font_url_secondary: config.font_url_secondary || "",
      logo_url_light: config.logo_url_light || "",
      logo_url_dark: config.logo_url_dark || "",
    }));
  }, [config]);

  // Sync rulebook basics into form when rulebook loads
  useEffect(() => {
    if (rulebook && rulebook.id) {
      setForm((prev) => ({
        ...prev,
        tagline: rulebook.tagline || prev.tagline,
        mission_statement: rulebook.mission_statement || prev.mission_statement,
        origin_story: rulebook.origin_story || prev.origin_story,
        industry_category: rulebook.industry_category || prev.industry_category,
      }));
    }
  }, [rulebook]);

  // Load AI settings when org changes
  useEffect(() => {
    async function loadAISettings() {
      if (!organizationId) {
        setAiSettings({ openai_api_key: "", anthropic_api_key: "", default_provider: "openai" });
        setAiSettingsId(null);
        return;
      }
      setAiSettingsLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("manage-ai-settings", {
          body: {
            action: "load",
            organization_id: organizationId,
          },
        });

        if (error) {
          console.error("Error loading AI settings:", error.message);
          setAiSettings({ openai_api_key: "", anthropic_api_key: "", default_provider: "openai" });
          setAiSettingsId(null);
          return;
        }

        if (data?.data) {
          setAiSettings({
            openai_api_key: data.data.openai_api_key || "",
            anthropic_api_key: data.data.anthropic_api_key || "",
            default_provider: data.data.default_provider || "openai",
          });
          setAiSettingsId(data.data.id || null);
        } else {
          setAiSettings({ openai_api_key: "", anthropic_api_key: "", default_provider: "openai" });
          setAiSettingsId(null);
        }
      } catch (e) {
        console.error("Error loading AI settings:", e);
        setAiSettings({ openai_api_key: "", anthropic_api_key: "", default_provider: "openai" });
        setAiSettingsId(null);
      } finally {
        setAiSettingsLoading(false);
      }
    }
    loadAISettings();
  }, [organizationId]);

  function updateField<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function handleSave() {
    if (!organizationId) {
      setError("No organization selected. Join or create an organization first.");
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      organization_id: organizationId,
      brand_name: form.brand_name,
      primary_color: form.primary_color,
      secondary_color: form.secondary_color,
      text_dark: form.text_dark,
      text_light: form.text_light,
      bg_paper: form.bg_paper,
      bg_dark: form.bg_dark,
      text_muted: form.text_muted,
      border_light: form.border_light,
      bg_accent: form.bg_accent,
      font_primary: form.font_primary,
      font_secondary: form.font_secondary,
      font_url_primary: form.font_url_primary || null,
      font_url_secondary: form.font_url_secondary || null,
      logo_url_light: form.logo_url_light || null,
      logo_url_dark: form.logo_url_dark || null,
      status: "active",
    };

    const { data: existing } = await supabase
      .from("studio_brand_configs")
      .select("id")
      .eq("organization_id", organizationId)
      .maybeSingle();

    let result;
    if (existing) {
      result = await supabase
        .from("studio_brand_configs")
        .update(payload)
        .eq("id", existing.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("studio_brand_configs")
        .insert([payload])
        .select()
        .single();
    }

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    // Also save rulebook basics
    await saveRulebook({
      brand_name: form.brand_name,
      tagline: form.tagline,
      mission_statement: form.mission_statement,
      origin_story: form.origin_story,
      industry_category: form.industry_category,
    });

    setSaving(false);
    setSaved(true);
    refresh();
    refreshRulebook();
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleSaveAISettings() {
    if (!organizationId) {
      setError("No organization selected.");
      return;
    }
    setAiSettingsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("manage-ai-settings", {
        body: {
          action: "save",
          organization_id: organizationId,
          openai_api_key: aiSettings.openai_api_key || null,
          anthropic_api_key: aiSettings.anthropic_api_key || null,
          default_provider: aiSettings.default_provider,
        },
      });

      if (fnError) {
        setError(fnError.message);
        setAiSettingsLoading(false);
        return;
      }

      if (data?.error) {
        setError(data.error);
        setAiSettingsLoading(false);
        return;
      }

      if (data?.id) {
        setAiSettingsId(data.id);
      }

      setAiSettingsLoading(false);
      setAiSettingsSaved(true);
      setTimeout(() => setAiSettingsSaved(false), 2000);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save AI settings";
      setError(msg);
      setAiSettingsLoading(false);
    }
  }

  function handleReset() {
    setForm({
      brand_name: "EASEL",
      tagline: "",
      mission_statement: "",
      origin_story: "",
      industry_category: "",
      ...DEFAULT_HEX,
      font_primary: "Inter",
      font_secondary: "EB Garamond",
      font_url_primary: "",
      font_url_secondary: "",
      logo_url_light: "",
      logo_url_dark: "",
    });
    setSaved(false);
  }

  const colorFields: {
    key: keyof typeof form;
    label: string;
    description: string;
  }[] = [
    {
      key: "primary_color",
      label: "Primary / Accent",
      description: "CTA buttons, highlights, active states",
    },
    {
      key: "secondary_color",
      label: "Secondary",
      description: "Headings, strong emphasis",
    },
    {
      key: "text_dark",
      label: "Text Dark",
      description: "Primary text on light backgrounds",
    },
    {
      key: "text_light",
      label: "Text Light",
      description: "Primary text on dark backgrounds",
    },
    {
      key: "bg_paper",
      label: "Background Paper",
      description: "Page and card backgrounds",
    },
    {
      key: "bg_dark",
      label: "Background Dark",
      description: "Dark mode canvas backgrounds",
    },
    {
      key: "text_muted",
      label: "Text Muted",
      description: "Secondary labels, metadata, timestamps",
    },
    {
      key: "border_light",
      label: "Border Light",
      description: "Subtle dividers and card borders",
    },
    {
      key: "bg_accent",
      label: "Accent Background",
      description: "Vibrant portrait fields, special sections",
    },
  ];

  const isLoading = configLoading || rulebookLoading;

  // Auto-open wizard for new orgs with no rulebook
  useEffect(() => {
    if (!isLoading && organizationId && !rulebook.id) {
      setShowWizard(true);
    }
  }, [isLoading, organizationId, rulebook.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-wk-green animate-spin mx-auto mb-3" />
          <p className="text-sm text-metadata-grey">Loading brand config...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">
      <BrandDNAWizard
        isOpen={showWizard}
        onClose={() => setShowWizard(false)}
        initialRulebook={rulebook}
        onSave={async (data) => {
          const success = await saveRulebook(data);
          if (success) {
            refreshRulebook();
          }
          return success;
        }}
        isSaving={rulebookSaving}
        brandName={form.brand_name}
      />

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Studio
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-garamond text-3xl font-semibold text-ink-black mb-1">
                Brand Configuration
              </h1>
              <p className="text-sm text-metadata-grey">
                Customize colors, typography, logos, brand DNA, and AI providers for{" "}
                {organizationId ? "your organization" : "the default brand"}.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset to Default
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : saved ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saved ? "Saved" : saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {!organizationId && (
          <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-inter font-medium">
                No organization connected
              </p>
              <p className="text-xs text-amber-700 font-inter mt-1">
                You are editing the default EASEL brand. To create a custom
                brand for your organization, join or create an organization first.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Identity */}
            <section className="bg-white rounded-lg border border-soft-grey p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center">
                  <Palette className="w-4 h-4 text-ink-black" />
                </div>
                <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
                  Brand Identity
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    value={form.brand_name}
                    onChange={(e) => updateField("brand_name", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    placeholder="Your brand name"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Displayed on exported assets and preview cards.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={form.tagline}
                      onChange={(e) => updateField("tagline", e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="e.g. The sound of now"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                      Industry / Category
                    </label>
                    <input
                      type="text"
                      value={form.industry_category}
                      onChange={(e) =>
                        updateField("industry_category", e.target.value)
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="e.g. independent media company"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Mission Statement
                  </label>
                  <textarea
                    value={form.mission_statement}
                    onChange={(e) =>
                      updateField("mission_statement", e.target.value)
                    }
                    rows={2}
                    placeholder="Why does this brand exist?"
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Origin Story
                  </label>
                  <textarea
                    value={form.origin_story}
                    onChange={(e) =>
                      updateField("origin_story", e.target.value)
                    }
                    rows={3}
                    placeholder="How did this brand start? What drives it?"
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                      Logo (Light Backgrounds)
                    </label>
                    <input
                      type="text"
                      value={form.logo_url_light}
                      onChange={(e) =>
                        updateField("logo_url_light", e.target.value)
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="https://..."
                    />
                    <p className="text-[11px] text-metadata-grey mt-1">
                      SVG or PNG with dark ink.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                      Logo (Dark Backgrounds)
                    </label>
                    <input
                      type="text"
                      value={form.logo_url_dark}
                      onChange={(e) =>
                        updateField("logo_url_dark", e.target.value)
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="https://..."
                    />
                    <p className="text-[11px] text-metadata-grey mt-1">
                      SVG or PNG with light fill.
                    </p>
                  </div>
                </div>

                {/* Logo previews */}
                <div className="flex gap-4">
                  <div className="flex-1 rounded-lg border border-soft-grey p-4 flex items-center justify-center bg-white min-h-[80px]">
                    {form.logo_url_light ? (
                      <img
                        src={form.logo_url_light}
                        alt="Light logo"
                        className="max-h-8 w-auto"
                      />
                    ) : (
                      <span className="text-xs text-metadata-grey font-inter">
                        No light logo set
                      </span>
                    )}
                  </div>
                  <div className="flex-1 rounded-lg border border-soft-grey p-4 flex items-center justify-center bg-ink-black min-h-[80px]">
                    {form.logo_url_dark ? (
                      <img
                        src={form.logo_url_dark}
                        alt="Dark logo"
                        className="max-h-8 w-auto"
                      />
                    ) : (
                      <span className="text-xs text-metadata-grey font-inter">
                        No dark logo set
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Colors */}
            <section className="bg-white rounded-lg border border-soft-grey p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center">
                  <Palette className="w-4 h-4 text-ink-black" />
                </div>
                <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
                  Color System
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {colorFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                      {field.label}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form[field.key]}
                        onChange={(e) =>
                          updateField(field.key, e.target.value)
                        }
                        className="w-10 h-10 rounded-lg border border-soft-grey cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={form[field.key]}
                        onChange={(e) =>
                          updateField(field.key, e.target.value)
                        }
                        className="flex-1 px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green uppercase"
                      />
                    </div>
                    <p className="text-[11px] text-metadata-grey mt-1">
                      {field.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Typography */}
            <section className="bg-white rounded-lg border border-soft-grey p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center">
                  <Type className="w-4 h-4 text-ink-black" />
                </div>
                <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
                  Typography
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Primary Font Family
                  </label>
                  <input
                    type="text"
                    value={form.font_primary}
                    onChange={(e) =>
                      updateField("font_primary", e.target.value)
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    placeholder="e.g. Inter, Montserrat"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Used for UI, labels, and CTA text.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Secondary Font Family
                  </label>
                  <input
                    type="text"
                    value={form.font_secondary}
                    onChange={(e) =>
                      updateField("font_secondary", e.target.value)
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    placeholder="e.g. EB Garamond, Playfair Display"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Used for headlines and editorial body copy.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Primary Font URL (optional)
                  </label>
                  <input
                    type="text"
                    value={form.font_url_primary}
                    onChange={(e) =>
                      updateField("font_url_primary", e.target.value)
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    placeholder="https://cdn.example.com/font.woff2"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Direct .woff2 file URL for custom font loading.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Secondary Font URL (optional)
                  </label>
                  <input
                    type="text"
                    value={form.font_url_secondary}
                    onChange={(e) =>
                      updateField("font_url_secondary", e.target.value)
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    placeholder="https://cdn.example.com/font.woff2"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Direct .woff2 file URL for custom font loading.
                  </p>
                </div>
              </div>
            </section>

            {/* AI Providers */}
            <section className="bg-white rounded-lg border border-soft-grey p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-easel-green" />
                </div>
                <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
                  AI Providers
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Default Provider
                  </label>
                  <div className="flex rounded-md border border-soft-grey overflow-hidden w-fit">
                    <button
                      onClick={() =>
                        setAiSettings((prev) => ({ ...prev, default_provider: "openai" }))
                      }
                      className={`px-4 py-2 text-xs font-inter font-medium transition-colors ${
                        aiSettings.default_provider === "openai"
                          ? "bg-ink-black text-white"
                          : "bg-white text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      OpenAI
                    </button>
                    <button
                      onClick={() =>
                        setAiSettings((prev) => ({ ...prev, default_provider: "anthropic" }))
                      }
                      className={`px-4 py-2 text-xs font-inter font-medium transition-colors ${
                        aiSettings.default_provider === "anthropic"
                          ? "bg-ink-black text-white"
                          : "bg-white text-metadata-grey hover:text-ink-black"
                      }`}
                    >
                      Claude
                    </button>
                  </div>
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Which AI provider to use when generating copy in the editor.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    OpenAI API Key
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type={showOpenAIKey ? "text" : "password"}
                      value={aiSettings.openai_api_key}
                      onChange={(e) =>
                        setAiSettings((prev) => ({ ...prev, openai_api_key: e.target.value }))
                      }
                      className="flex-1 px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="sk-..."
                    />
                    <button
                      onClick={() => setShowOpenAIKey((v) => !v)}
                      className="w-9 h-9 rounded-lg border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors shrink-0"
                    >
                      {showOpenAIKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Stored securely and used only for copy generation requests.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Anthropic API Key
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type={showAnthropicKey ? "text" : "password"}
                      value={aiSettings.anthropic_api_key}
                      onChange={(e) =>
                        setAiSettings((prev) => ({ ...prev, anthropic_api_key: e.target.value }))
                      }
                      className="flex-1 px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="sk-ant-..."
                    />
                    <button
                      onClick={() => setShowAnthropicKey((v) => !v)}
                      className="w-9 h-9 rounded-lg border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors shrink-0"
                    >
                      {showAnthropicKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Stored securely and used only for copy generation requests.
                  </p>
                </div>

                <div className="flex items-center justify-end pt-2">
                  <button
                    onClick={handleSaveAISettings}
                    disabled={aiSettingsLoading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {aiSettingsLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : aiSettingsSaved ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                    {aiSettingsSaved ? "Saved" : aiSettingsLoading ? "Saving..." : "Save AI Settings"}
                  </button>
                </div>
              </div>
            </section>

            {/* Brand DNA Wizard CTA */}
            {rulebook.id && (
              <section className="bg-easel-green/5 rounded-lg border border-easel-green/20 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-easel-green/10 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-easel-green" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink-black font-inter">
                      Brand DNA already set up
                    </p>
                    <p className="text-[11px] text-metadata-grey font-inter">
                      {rulebook.voice_tone?.personality_traits?.length || 0} traits,{" "}
                      {(rulebook.content_pillars || []).length} pillars,{" "}
                      {(rulebook.audience?.personas || []).length} personas defined
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowWizard(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-easel-green text-white text-xs font-inter font-medium hover:bg-easel-green/90 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Re-run Wizard
                </button>
              </section>
            )}

            {/* Brand DNA / Rulebook Editor */}
            <RulebookEditor
              rulebook={rulebook}
              onSave={saveRulebook}
              isSaving={rulebookSaving}
            />

            {/* Brand Autopilot */}
            <BrandAutopilotPanel
              insights={autopilotInsights}
              summary={autopilotSummary}
              loading={autopilotLoading}
              error={autopilotError}
              onAnalyze={autopilotAnalyze}
              onAccept={autopilotAccept}
              onDecline={autopilotDecline}
              rulebook={rulebook}
            />

            {/* Export / Import */}
            <ExportImportPanel
              onExport={exportRulebook}
              onImport={async (data) => {
                const success = await importRulebook(data);
                if (success) {
                  // Refresh both config and rulebook after import
                  refresh();
                  refreshRulebook();
                }
                return success;
              }}
            />
          </div>

          {/* Right column: Live Preview + DNA Match */}
          <div className="space-y-6">
            <DNAMatchPreview
              brandDNA={liveBrandDNA}
              organizationId={organizationId}
            />

            <section className="bg-white rounded-lg border border-soft-grey p-6 sticky top-20">
              <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider mb-4">
                Live Preview
              </h2>

              {/* Mini canvas preview */}
              <div
                className="rounded-lg border border-soft-grey overflow-hidden mb-4"
                style={{
                  backgroundColor: form.bg_paper,
                  color: form.text_dark,
                }}
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="text-[10px] font-semibold tracking-widest uppercase"
                      style={{ color: form.text_muted }}
                    >
                      {form.brand_name}
                    </span>
                    <span
                      className="text-[10px] uppercase"
                      style={{ color: form.text_muted }}
                    >
                      Artist
                    </span>
                  </div>
                  <h3
                    className="text-lg font-semibold leading-tight mb-2"
                    style={{
                      color: form.text_dark,
                      fontFamily: form.font_secondary,
                    }}
                  >
                    Nova Studio
                  </h3>
                  <p
                    className="text-xs leading-relaxed mb-3"
                    style={{ color: form.text_muted }}
                  >
                    Redefining modern brand storytelling at scale.
                  </p>
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium"
                    style={{
                      backgroundColor: form.primary_color,
                      color: form.text_dark,
                      fontFamily: form.font_primary,
                    }}
                  >
                    Explore the profile
                  </span>
                </div>
              </div>

              {/* Color palette swatches */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-medium text-metadata-grey uppercase tracking-wider">
                  Palette
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {colorFields.map((field) => (
                    <div key={field.key} className="text-center">
                      <div
                        className="w-full aspect-square rounded-md border border-soft-grey mb-1"
                        style={{ backgroundColor: form[field.key] }}
                      />
                      <span className="text-[10px] text-metadata-grey font-inter">
                        {field.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Typography preview */}
              <div className="mt-5 space-y-3">
                <h3 className="text-[11px] font-medium text-metadata-grey uppercase tracking-wider">
                  Typography
                </h3>
                <div
                  className="p-3 rounded-md border border-soft-grey"
                  style={{ backgroundColor: form.bg_paper }}
                >
                  <p
                    className="text-sm font-semibold mb-1"
                    style={{
                      fontFamily: form.font_secondary,
                      color: form.text_dark,
                    }}
                  >
                    {form.font_secondary}
                  </p>
                  <p
                    className="text-[10px]"
                    style={{ color: form.text_muted }}
                  >
                    Secondary / Editorial
                  </p>
                </div>
                <div
                  className="p-3 rounded-md border border-soft-grey"
                  style={{ backgroundColor: form.bg_paper }}
                >
                  <p
                    className="text-sm font-medium mb-1"
                    style={{
                      fontFamily: form.font_primary,
                      color: form.text_dark,
                    }}
                  >
                    {form.font_primary}
                  </p>
                  <p
                    className="text-[10px]"
                    style={{ color: form.text_muted }}
                  >
                    Primary / UI & CTA
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function BrandConfigPage() {
  return (
    <BrandConfigErrorBoundary>
      <BrandConfigProvider>
        <BrandConfigForm />
      </BrandConfigProvider>
    </BrandConfigErrorBoundary>
  );
}
