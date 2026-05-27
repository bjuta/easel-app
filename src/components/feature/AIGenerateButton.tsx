import { useState, useEffect } from "react";
import { Sparkles, Loader2, X, Check, Wand2, Crown, ArrowRight, Volume2, VolumeX } from "lucide-react";
import { Link } from "react-router-dom";
import { useAIGeneration } from "@/hooks/useAIGeneration";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import { easelClient } from "@/lib/easel-api";

interface AIGenerateButtonProps {
  fieldLabel: string;
  prompt: string;
  system?: string;
  onAccept: (text: string) => void;
  currentValue?: string;
  temperature?: number;
  maxTokens?: number;
  compact?: boolean;
  useBrandVoice?: boolean;
}

export default function AIGenerateButton({
  fieldLabel,
  prompt,
  system,
  onAccept,
  currentValue,
  temperature = 0.7,
  maxTokens = 400,
  compact = false,
  useBrandVoice: initialBrandVoice = true,
}: AIGenerateButtonProps) {
  const { text, error, loading, generate } = useAIGeneration();
  const { organizationId } = useBrandConfig();
  const { canUseAI, effectivePlan } = useSubscription(organizationId);
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<"openai" | "anthropic">("openai");
  const [providerLoading, setProviderLoading] = useState(false);
  const [useBrandVoice, setUseBrandVoice] = useState(initialBrandVoice);

  // Load org's default AI provider from studio_ai_settings
  useEffect(() => {
    async function loadDefaultProvider() {
      if (!organizationId) {
        setProvider("openai");
        return;
      }
      setProviderLoading(true);
      try {
        const { data } = await easelClient.list<{ default_provider: string }>(
          "studio_ai_settings",
          {
            eq: { organization_id: organizationId },
            limit: 1,
          }
        );
        if (data[0]?.default_provider === "anthropic") {
          setProvider("anthropic");
        } else {
          setProvider("openai");
        }
      } catch {
        setProvider("openai");
      } finally {
        setProviderLoading(false);
      }
    }
    loadDefaultProvider();
  }, [organizationId]);

  async function handleGenerate() {
    await generate({
      provider,
      prompt,
      system,
      temperature,
      max_tokens: maxTokens,
      organization_id: organizationId,
      use_brand_voice: useBrandVoice,
    });
  }

  function handleAccept() {
    if (text) {
      onAccept(text);
      setOpen(false);
    }
  }

  if (compact) {
    return (
      <>
        <button
          onClick={() => setOpen(true)}
          className={`inline-flex items-center justify-center w-6 h-6 rounded-md transition-colors ${
            canUseAI
              ? "hover:bg-easel-green/10 text-metadata-grey hover:text-easel-green"
              : "text-metadata-grey/40 hover:text-metadata-grey hover:bg-soft-grey/30 cursor-not-allowed"
          }`}
          title={canUseAI ? `Generate ${fieldLabel} with AI` : "AI generation requires Creator plan"}
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        {open && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30 p-4">
            <div className="bg-white rounded-xl w-full max-w-lg shadow-lg">
              <div className="flex items-center justify-between p-4 border-b border-soft-grey">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-easel-green" />
                  <h3 className="font-inter text-sm font-semibold text-ink-black">Generate {fieldLabel}</h3>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {!canUseAI ? (
                <div className="p-8 text-center">
                  <Crown className="w-8 h-8 text-wk-rust mx-auto mb-3" />
                  <h4 className="font-garamond text-base font-semibold text-ink-black mb-1">Upgrade to Creator</h4>
                  <p className="text-xs text-metadata-grey mb-4 max-w-sm mx-auto">
                    AI copy generation is available on the Creator plan and above. Upgrade to unlock AI-powered headlines, sublines, and metadata.
                  </p>
                  <Link
                    to="/studio/upgrade"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    View Plans
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ) : (
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-inter text-metadata-grey uppercase tracking-wider">Provider</span>
                    <div className="flex rounded-md border border-soft-grey overflow-hidden">
                      <button
                        onClick={() => setProvider("openai")}
                        disabled={providerLoading}
                        className={`px-3 py-1 text-[11px] font-inter font-medium transition-colors ${
                          provider === "openai" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:text-ink-black"
                        } ${providerLoading ? "opacity-60 cursor-wait" : ""}`}
                      >
                        OpenAI
                      </button>
                      <button
                        onClick={() => setProvider("anthropic")}
                        disabled={providerLoading}
                        className={`px-3 py-1 text-[11px] font-inter font-medium transition-colors ${
                          provider === "anthropic" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:text-ink-black"
                        } ${providerLoading ? "opacity-60 cursor-wait" : ""}`}
                      >
                        Claude
                      </button>
                    </div>
                    {providerLoading && (
                      <Loader2 className="w-3 h-3 text-metadata-grey animate-spin" />
                    )}
                  </div>

                  {/* Brand Voice Toggle */}
                  <button
                    onClick={() => setUseBrandVoice(!useBrandVoice)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-inter font-medium transition-colors ${
                      useBrandVoice
                        ? "border-easel-green/30 bg-easel-green/5 text-easel-green"
                        : "border-soft-grey bg-white text-metadata-grey hover:text-ink-black"
                    }`}
                  >
                    {useBrandVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>{useBrandVoice ? "Brand voice ON — copy sounds like your brand" : "Brand voice OFF — generic copy"}</span>
                  </button>

                  <div className="rounded-lg bg-paper border border-soft-grey p-3">
                    <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Prompt</p>
                    <p className="text-xs font-inter text-ink-black leading-relaxed">{prompt}</p>
                  </div>

                  <div>
                    {error && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-inter mb-2">
                        {error}
                      </div>
                    )}

                    {text && !loading && (
                      <div className="rounded-lg bg-paper border border-soft-grey p-3 mb-2">
                        <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Result</p>
                        <p className="text-sm font-inter text-ink-black leading-relaxed">{text}</p>
                      </div>
                    )}

                    {loading && (
                      <div className="flex items-center gap-2 py-4">
                        <Loader2 className="w-4 h-4 text-easel-green animate-spin" />
                        <span className="text-xs text-metadata-grey font-inter">Generating...</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      onClick={() => setOpen(false)}
                      className="px-3 py-2 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                    >
                      Cancel
                    </button>
                    {!text && !loading && (
                      <button
                        onClick={handleGenerate}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        Generate
                      </button>
                    )}
                    {text && !loading && (
                      <button
                        onClick={handleAccept}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-medium bg-easel-green text-white hover:bg-easel-green/90 transition-colors"
                      >
                        <Check className="w-3 h-3" />
                        Use This
                      </button>
                    )}
                    {loading && (
                      <button
                        disabled
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-medium bg-soft-grey text-metadata-grey cursor-not-allowed"
                      >
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Generating...
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-inter font-medium transition-colors ${
          canUseAI
            ? "border-soft-grey bg-white text-metadata-grey hover:text-ink-black hover:border-easel-green"
            : "border-soft-grey bg-soft-grey/30 text-metadata-grey/50 cursor-not-allowed"
        }`}
      >
        <Sparkles className="w-3.5 h-3.5 text-easel-green" />
        Generate with AI
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg shadow-lg">
            <div className="flex items-center justify-between p-5 border-b border-soft-grey">
              <div className="flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-easel-green" />
                <h3 className="font-inter text-sm font-semibold text-ink-black">Generate {fieldLabel}</h3>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!canUseAI ? (
              <div className="p-8 text-center">
                <Crown className="w-8 h-8 text-wk-rust mx-auto mb-3" />
                <h4 className="font-garamond text-base font-semibold text-ink-black mb-1">Upgrade to Creator</h4>
                <p className="text-xs text-metadata-grey mb-4 max-w-sm mx-auto">
                  AI copy generation is available on the Creator plan and above. Upgrade to unlock AI-powered headlines, sublines, and metadata.
                </p>
                <Link
                  to="/studio/upgrade"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                >
                  View Plans
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-inter text-metadata-grey uppercase tracking-wider">Provider</span>
                  <div className="flex rounded-md border border-soft-grey overflow-hidden">
                    <button
                      onClick={() => setProvider("openai")}
                      disabled={providerLoading}
                      className={`px-4 py-1.5 text-xs font-inter font-medium transition-colors ${
                        provider === "openai" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:text-ink-black"
                      } ${providerLoading ? "opacity-60 cursor-wait" : ""}`}
                    >
                      OpenAI
                    </button>
                    <button
                      onClick={() => setProvider("anthropic")}
                      disabled={providerLoading}
                      className={`px-4 py-1.5 text-xs font-inter font-medium transition-colors ${
                        provider === "anthropic" ? "bg-ink-black text-white" : "bg-white text-metadata-grey hover:text-ink-black"
                      } ${providerLoading ? "opacity-60 cursor-wait" : ""}`}
                    >
                      Claude
                    </button>
                  </div>
                  {providerLoading && (
                    <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
                  )}
                </div>

                {/* Brand Voice Toggle */}
                <button
                  onClick={() => setUseBrandVoice(!useBrandVoice)}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm font-inter font-medium transition-colors ${
                    useBrandVoice
                      ? "border-easel-green/30 bg-easel-green/5 text-easel-green"
                      : "border-soft-grey bg-white text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  {useBrandVoice ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span>{useBrandVoice ? "Brand voice ON — copy sounds like your brand" : "Brand voice OFF — generic copy"}</span>
                </button>

                <div className="rounded-lg bg-paper border border-soft-grey p-3">
                  <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Prompt</p>
                  <p className="text-sm font-inter text-ink-black leading-relaxed">{prompt}</p>
                </div>

                <div>
                  {error && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 font-inter mb-3">
                      {error}
                    </div>
                  )}

                  {text && !loading && (
                    <div className="rounded-lg bg-paper border border-soft-grey p-3 mb-3">
                      <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Result</p>
                      <p className="text-sm font-inter text-ink-black leading-relaxed">{text}</p>
                    </div>
                  )}

                  {loading && (
                    <div className="flex items-center gap-2 py-6">
                      <Loader2 className="w-5 h-5 text-easel-green animate-spin" />
                      <span className="text-sm text-metadata-grey font-inter">Generating...</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    onClick={() => setOpen(false)}
                    className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                  >
                    Cancel
                  </button>
                  {!text && !loading && (
                    <button
                      onClick={handleGenerate}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate
                    </button>
                  )}
                  {text && !loading && (
                    <button
                      onClick={handleAccept}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-inter font-medium bg-easel-green text-white hover:bg-easel-green/90 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Use This
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}