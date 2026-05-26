import { useState, useCallback } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Save,
  Loader2,
  CheckCircle2,
  X,
  Plus,
  Mic,
  Users,
  Target,
  Compass,
  Paintbrush,
  Fingerprint,
} from "lucide-react";
import { BrandRulebook, DEFAULT_RULEBOOK } from "@/types/brandRulebook";

type WizardStep = 1 | 2 | 3 | 4 | 5;

interface BrandDNAWizardProps {
  isOpen: boolean;
  onClose: () => void;
  initialRulebook: BrandRulebook;
  onSave: (data: Partial<BrandRulebook>) => Promise<boolean>;
  isSaving: boolean;
  brandName: string;
}

export default function BrandDNAWizard({
  isOpen,
  onClose,
  initialRulebook,
  onSave,
  isSaving,
  brandName,
}: BrandDNAWizardProps) {
  const [step, setStep] = useState<WizardStep>(1);
  const [draft, setDraft] = useState<BrandRulebook>(initialRulebook);
  const [saved, setSaved] = useState(false);

  // Reset when opened
  useState(() => {
    if (isOpen) {
      setStep(1);
      setDraft(initialRulebook);
      setSaved(false);
    }
  });

  const update = useCallback(
    <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => {
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  async function handleFinish() {
    const success = await onSave(draft);
    if (success) {
      setSaved(true);
      setTimeout(() => {
        onClose();
        setSaved(false);
        setStep(1);
      }, 1200);
    }
  }

  function goNext() {
    if (step < 5) setStep((s) => (s + 1) as WizardStep);
  }

  function goBack() {
    if (step > 1) setStep((s) => (s - 1) as WizardStep);
  }

  if (!isOpen) return null;

  const stepsMeta = [
    { num: 1, label: "Identity", icon: <Fingerprint className="w-4 h-4" /> },
    { num: 2, label: "Voice", icon: <Mic className="w-4 h-4" /> },
    { num: 3, label: "Audience", icon: <Users className="w-4 h-4" /> },
    { num: 4, label: "Content", icon: <Target className="w-4 h-4" /> },
    { num: 5, label: "Design", icon: <Paintbrush className="w-4 h-4" /> },
  ];

  const progress = ((step - 1) / 4) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col bg-white rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-6 py-4 border-b border-soft-grey bg-paper/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-ink-black flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="font-garamond text-lg font-semibold text-ink-black">
                  Brand DNA Setup
                </h2>
                <p className="text-[11px] text-metadata-grey font-inter">
                  {brandName || "Your brand"} — Step {step} of 5
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step indicators */}
          <div className="flex items-center gap-1 mb-2">
            {stepsMeta.map((s, idx) => (
              <div key={s.num} className="flex items-center flex-1">
                <button
                  onClick={() => setStep(s.num as WizardStep)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                    step === s.num
                      ? "bg-ink-black text-white"
                      : step > s.num
                      ? "bg-easel-green/10 text-easel-green"
                      : "bg-soft-grey/30 text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  {step > s.num ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    s.icon
                  )}
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
                {idx < 4 && (
                  <ChevronRight className="w-3.5 h-3.5 text-metadata-grey mx-1 shrink-0" />
                )}
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div className="w-full h-1 bg-soft-grey rounded-full overflow-hidden">
            <div
              className="h-full bg-easel-green rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 1 && <StepIdentity draft={draft} update={update} />}
          {step === 2 && <StepVoice draft={draft} update={update} />}
          {step === 3 && <StepAudience draft={draft} update={update} />}
          {step === 4 && <StepContent draft={draft} update={update} />}
          {step === 5 && <StepDesign draft={draft} update={update} />}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-4 border-t border-soft-grey bg-paper/50 flex items-center justify-between">
          <button
            onClick={goBack}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-soft-grey text-sm font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex items-center gap-2">
            {step < 5 ? (
              <button
                onClick={goNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                disabled={isSaving || saved}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-easel-green text-white rounded-lg text-sm font-inter font-medium hover:bg-easel-green/90 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : saved ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saved ? "Saved!" : isSaving ? "Saving..." : "Finish & Save DNA"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tag List Helper ───
function TagList({
  items,
  onChange,
  placeholder,
  maxItems = 10,
  label,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  maxItems?: number;
  label?: string;
}) {
  const [input, setInput] = useState("");

  function add() {
    const val = input.trim();
    if (!val || items.includes(val) || items.length >= maxItems) return;
    onChange([...items, val]);
    setInput("");
  }

  return (
    <div>
      {label && (
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          {label}
        </label>
      )}
      <div className="flex flex-wrap gap-1.5 mb-2">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-paper border border-soft-grey text-xs font-inter text-ink-black"
          >
            {item}
            <button
              onClick={() => onChange(items.filter((i) => i !== item))}
              className="w-3.5 h-3.5 flex items-center justify-center rounded-sm hover:bg-soft-grey/50 transition-colors"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        ))}
      </div>
      {items.length < maxItems && (
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
          <button
            onClick={add}
            disabled={!input.trim()}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-soft-grey hover:bg-paper transition-colors disabled:opacity-30"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Slider Helper ───
function Slider({
  label,
  value,
  onChange,
  min = 1,
  max = 5,
  labels,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  labels?: string[];
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-ink-black font-inter">
          {label}
        </label>
        <span className="text-xs font-medium text-easel-green font-inter">
          {labels ? labels[value - 1] || value : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="w-full h-1.5 rounded-full appearance-none bg-soft-grey accent-ink-black cursor-pointer"
      />
      {labels && (
        <div className="flex justify-between mt-1">
          {labels.map((l, i) => (
            <span
              key={i}
              className={`text-[10px] font-inter ${
                i + 1 === value
                  ? "text-ink-black font-medium"
                  : "text-metadata-grey"
              }`}
            >
              {l}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// STEP 1: Identity
// ═══════════════════════════════════════════════════════════════
function StepIdentity({
  draft,
  update,
}: {
  draft: BrandRulebook;
  update: <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => void;
}) {
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mx-auto mb-3">
          <Fingerprint className="w-6 h-6 text-ink-black" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
          Who is this brand?
        </h3>
        <p className="text-sm text-metadata-grey font-inter max-w-md mx-auto">
          Start with the basics. These fields power AI context and template matching.
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Brand Name
        </label>
        <input
          type="text"
          value={draft.brand_name}
          onChange={(e) => update("brand_name", e.target.value)}
          placeholder="e.g. EASEL"
          className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Tagline
        </label>
        <input
          type="text"
          value={draft.tagline}
          onChange={(e) => update("tagline", e.target.value)}
          placeholder="e.g. The sound of now"
          className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        />
        <p className="text-[11px] text-metadata-grey mt-1 font-inter">
          A short phrase that captures the brand essence. Used in AI prompts.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Industry / Category
          </label>
          <input
            type="text"
            value={draft.industry_category}
            onChange={(e) => update("industry_category", e.target.value)}
            placeholder="e.g. independent media company"
            className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Market Maturity
          </label>
          <select
            value={draft.competitive_positioning?.market_maturity || ""}
            onChange={(e) =>
              update("competitive_positioning", {
                ...draft.competitive_positioning,
                market_maturity: e.target.value,
              })
            }
            className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          >
            <option value="">Select maturity...</option>
            <option value="new">New — just launching</option>
            <option value="growing">Growing — building awareness</option>
            <option value="mature">Mature — established player</option>
            <option value="legacy">Legacy — long-standing brand</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Mission Statement
        </label>
        <textarea
          value={draft.mission_statement}
          onChange={(e) => update("mission_statement", e.target.value)}
          rows={3}
          placeholder="Why does this brand exist? What change is it trying to make?"
          className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Origin Story
        </label>
        <textarea
          value={draft.origin_story}
          onChange={(e) => update("origin_story", e.target.value)}
          rows={3}
          placeholder="How did this brand start? What drives it forward?"
          className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
        />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// STEP 2: Voice & Tone
// ═══════════════════════════════════════════════════════════════
function StepVoice({
  draft,
  update,
}: {
  draft: BrandRulebook;
  update: <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => void;
}) {
  const vt = draft.voice_tone || {};

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mx-auto mb-3">
          <Mic className="w-6 h-6 text-ink-black" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
          How does this brand speak?
        </h3>
        <p className="text-sm text-metadata-grey font-inter max-w-md mx-auto">
          Define personality, formality, and language rules. The AI uses these to write in your voice.
        </p>
      </div>

      <TagList
        label="Personality Traits"
        items={vt.personality_traits || []}
        onChange={(items) =>
          update("voice_tone", { ...vt, personality_traits: items })
        }
        placeholder="e.g. bold, witty, warm, rebellious, poetic..."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Slider
          label="Formality Level"
          value={vt.formality_level || 3}
          onChange={(v) => update("voice_tone", { ...vt, formality_level: v })}
          labels={["Very casual", "Casual", "Balanced", "Formal", "Very formal"]}
        />
        <Slider
          label="Humor Level"
          value={vt.humor_level || 2}
          onChange={(v) => update("voice_tone", { ...vt, humor_level: v })}
          labels={["Serious", "Subtle", "Balanced", "Playful", "Very playful"]}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Language Style
        </label>
        <input
          type="text"
          value={vt.language_style || ""}
          onChange={(e) =>
            update("voice_tone", { ...vt, language_style: e.target.value })
          }
          placeholder="e.g. conversational Swahili-English blend, corporate English..."
          className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Sentence Length Preference
        </label>
        <select
          value={vt.sentence_length_preference || "mixed"}
          onChange={(e) =>
            update("voice_tone", {
              ...vt,
              sentence_length_preference: e.target.value,
            })
          }
          className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        >
          <option value="short">Short and punchy</option>
          <option value="medium">Medium length</option>
          <option value="long">Long and flowing</option>
          <option value="mixed">Mixed (varies by context)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TagList
          label="Do Say"
          items={vt.do_say || []}
          onChange={(items) => update("voice_tone", { ...vt, do_say: items })}
          placeholder="Words and phrases the brand uses..."
        />
        <TagList
          label="Don't Say"
          items={vt.dont_say || []}
          onChange={(items) => update("voice_tone", { ...vt, dont_say: items })}
          placeholder="Words and phrases the brand avoids..."
        />
      </div>

      <TagList
        label="Sample Phrases"
        items={vt.sample_phrases || []}
        onChange={(items) =>
          update("voice_tone", { ...vt, sample_phrases: items })
        }
        placeholder="Real phrases that sound like your brand..."
        maxItems={8}
      />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// STEP 3: Audience
// ═══════════════════════════════════════════════════════════════
function StepAudience({
  draft,
  update,
}: {
  draft: BrandRulebook;
  update: <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => void;
}) {
  const aud = draft.audience || {};
  const demo = aud.demographics || {};
  const psycho = aud.psychographics || {};
  const personas = aud.personas || [];

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mx-auto mb-3">
          <Users className="w-6 h-6 text-ink-black" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
          Who are you speaking to?
        </h3>
        <p className="text-sm text-metadata-grey font-inter max-w-md mx-auto">
          Define your audience so AI copy resonates with the right people on the right platforms.
        </p>
      </div>

      <TagList
        label="Primary Platforms"
        items={aud.primary_platforms || []}
        onChange={(items) => update("audience", { ...aud, primary_platforms: items })}
        placeholder="e.g. Instagram, TikTok, LinkedIn, Twitter/X..."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Age Range
          </label>
          <input
            type="text"
            value={demo.age_range || ""}
            onChange={(e) =>
              update("audience", {
                ...aud,
                demographics: { ...demo, age_range: e.target.value },
              })
            }
            placeholder="e.g. 18-34"
            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Gender Split
          </label>
          <input
            type="text"
            value={demo.gender_split || ""}
            onChange={(e) =>
              update("audience", {
                ...aud,
                demographics: { ...demo, gender_split: e.target.value },
              })
            }
            placeholder="e.g. 60% female, 40% male"
            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Income Level
        </label>
        <input
          type="text"
          value={demo.income_level || ""}
          onChange={(e) =>
            update("audience", {
              ...aud,
              demographics: { ...demo, income_level: e.target.value },
            })
          }
          placeholder="e.g. middle income, premium, mass market..."
          className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        />
      </div>

      <TagList
        label="Key Locations"
        items={demo.locations || []}
        onChange={(items) =>
          update("audience", {
            ...aud,
            demographics: { ...demo, locations: items },
          })
        }
        placeholder="e.g. New York, London, Berlin, Lagos..."
      />

      <TagList
        label="Audience Values"
        items={psycho.values || []}
        onChange={(items) =>
          update("audience", {
            ...aud,
            psychographics: { ...psycho, values: items },
          })
        }
        placeholder="e.g. authenticity, sustainability, community, exclusivity..."
      />

      <TagList
        label="Media Consumption Habits"
        items={psycho.media_consumption || []}
        onChange={(items) =>
          update("audience", {
            ...aud,
            psychographics: { ...psycho, media_consumption: items },
          })
        }
        placeholder="e.g. podcasts, newsletters, short-form video..."
      />

      {/* Personas */}
      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Audience Personas
        </label>
        <div className="space-y-3">
          {personas.map((persona, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg border border-soft-grey bg-paper/30"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-ink-black font-inter">
                  Persona {idx + 1}
                </span>
                <button
                  onClick={() => {
                    const next = [...personas];
                    next.splice(idx, 1);
                    update("audience", { ...aud, personas: next });
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-50 text-metadata-grey hover:text-red-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={persona.name}
                  onChange={(e) => {
                    const next = [...personas];
                    next[idx] = { ...persona, name: e.target.value };
                    update("audience", { ...aud, personas: next });
                  }}
                  placeholder="Persona name"
                  className="px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
                <input
                  type="text"
                  value={persona.age_range || ""}
                  onChange={(e) => {
                    const next = [...personas];
                    next[idx] = { ...persona, age_range: e.target.value };
                    update("audience", { ...aud, personas: next });
                  }}
                  placeholder="Age range"
                  className="px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
                <input
                  type="text"
                  value={persona.location || ""}
                  onChange={(e) => {
                    const next = [...personas];
                    next[idx] = { ...persona, location: e.target.value };
                    update("audience", { ...aud, personas: next });
                  }}
                  placeholder="Location"
                  className="px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
                <input
                  type="text"
                  value={persona.description || ""}
                  onChange={(e) => {
                    const next = [...personas];
                    next[idx] = { ...persona, description: e.target.value };
                    update("audience", { ...aud, personas: next });
                  }}
                  placeholder="Brief description"
                  className="px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
              </div>
            </div>
          ))}
          <button
            onClick={() =>
              update("audience", {
                ...aud,
                personas: [
                  ...personas,
                  { name: "", age_range: "", location: "", description: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Persona
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// STEP 4: Content & Positioning
// ═══════════════════════════════════════════════════════════════
function StepContent({
  draft,
  update,
}: {
  draft: BrandRulebook;
  update: <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => void;
}) {
  const cp = draft.competitive_positioning || {};
  const pillars = draft.content_pillars || [];

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mx-auto mb-3">
          <Compass className="w-6 h-6 text-ink-black" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
          What do you stand for?
        </h3>
        <p className="text-sm text-metadata-grey font-inter max-w-md mx-auto">
          Define content pillars and competitive positioning to guide AI topic selection and tone.
        </p>
      </div>

      {/* Content Pillars */}
      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Content Pillars
        </label>
        <p className="text-[11px] text-metadata-grey mb-3 font-inter">
          The core themes your brand consistently talks about.
        </p>
        <div className="space-y-3">
          {pillars.map((pillar, idx) => (
            <div
              key={idx}
              className="p-4 rounded-lg border border-soft-grey bg-paper/30"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-ink-black font-inter">
                  Pillar {idx + 1}
                </span>
                <button
                  onClick={() => {
                    const next = [...pillars];
                    next.splice(idx, 1);
                    update("content_pillars", next);
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-50 text-metadata-grey hover:text-red-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={pillar.topic}
                  onChange={(e) => {
                    const next = [...pillars];
                    next[idx] = { ...pillar, topic: e.target.value };
                    update("content_pillars", next);
                  }}
                  placeholder="Topic name (e.g. Brand Profiles)"
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
                <input
                  type="text"
                  value={pillar.description || ""}
                  onChange={(e) => {
                    const next = [...pillars];
                    next[idx] = { ...pillar, description: e.target.value };
                    update("content_pillars", next);
                  }}
                  placeholder="Brief description"
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pillar.posting_frequency || ""}
                    onChange={(e) => {
                      const next = [...pillars];
                      next[idx] = {
                        ...pillar,
                        posting_frequency: e.target.value,
                      };
                      update("content_pillars", next);
                    }}
                    placeholder="Frequency (e.g. 2x/week)"
                    className="flex-1 px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            onClick={() =>
              update("content_pillars", [
                ...pillars,
                { topic: "", description: "", posting_frequency: "" },
              ])
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Content Pillar
          </button>
        </div>
      </div>

      {/* Competitive Positioning */}
      <div className="pt-4 border-t border-soft-grey">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-4 h-4 text-ink-black" />
          <h4 className="font-inter text-sm font-semibold text-ink-black">
            Competitive Positioning
          </h4>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Market Category
          </label>
          <input
            type="text"
            value={cp.market_category || ""}
            onChange={(e) =>
              update("competitive_positioning", {
                ...cp,
                market_category: e.target.value,
              })
            }
            placeholder="e.g. editorial journalism, sustainable fashion..."
            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <TagList
            label="Key Differentiators"
            items={cp.differentiators || []}
            onChange={(items) =>
              update("competitive_positioning", {
                ...cp,
                differentiators: items,
              })
            }
            placeholder="e.g. pan-African coverage, artist-first..."
          />
          <TagList
            label="Reference Brands"
            items={cp.reference_brands || []}
            onChange={(items) =>
              update("competitive_positioning", {
                ...cp,
                reference_brands: items,
              })
            }
            placeholder="e.g. The Fader, OkayAfrica..."
          />
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Competitive Advantage
          </label>
          <textarea
            value={cp.competitive_advantage || ""}
            onChange={(e) =>
              update("competitive_positioning", {
                ...cp,
                competitive_advantage: e.target.value,
              })
            }
            placeholder="What makes this brand uniquely positioned? Why should audiences choose you?"
            rows={3}
            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
          />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// STEP 5: Design
// ═══════════════════════════════════════════════════════════════
function StepDesign({
  draft,
  update,
}: {
  draft: BrandRulebook;
  update: <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => void;
}) {
  const dp = draft.design_preferences || {};

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mx-auto mb-3">
          <Paintbrush className="w-6 h-6 text-ink-black" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-ink-black mb-1">
          How does this brand look?
        </h3>
        <p className="text-sm text-metadata-grey font-inter max-w-md mx-auto">
          Define visual preferences that guide template matching and design AI suggestions.
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Layout Density
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(["sparse", "balanced", "dense"] as const).map((density) => (
            <button
              key={density}
              onClick={() =>
                update("design_preferences", { ...dp, layout_density: density })
              }
              className={`px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-colors capitalize ${
                dp.layout_density === density
                  ? "bg-ink-black text-white border-ink-black"
                  : "bg-white text-metadata-grey border-soft-grey hover:text-ink-black hover:border-metadata-grey"
              }`}
            >
              {density}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-metadata-grey mt-1 font-inter">
          How much information and breathing room should templates have?
        </p>
      </div>

      <Slider
        label="Minimal vs Maximal"
        value={dp.minimal_vs_maximal || 3}
        onChange={(v) =>
          update("design_preferences", { ...dp, minimal_vs_maximal: v })
        }
        labels={["Very minimal", "Minimal", "Balanced", "Maximal", "Very maximal"]}
      />

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Whitespace Usage
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(["generous", "moderate", "tight"] as const).map((usage) => (
            <button
              key={usage}
              onClick={() =>
                update("design_preferences", { ...dp, whitespace_usage: usage })
              }
              className={`px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-colors capitalize ${
                dp.whitespace_usage === usage
                  ? "bg-ink-black text-white border-ink-black"
                  : "bg-white text-metadata-grey border-soft-grey hover:text-ink-black hover:border-metadata-grey"
              }`}
            >
              {usage}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Icon Style
          </label>
          <input
            type="text"
            value={dp.icon_style || ""}
            onChange={(e) =>
              update("design_preferences", { ...dp, icon_style: e.target.value })
            }
            placeholder="e.g. line icons, filled, hand-drawn..."
            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
            Illustration Preference
          </label>
          <input
            type="text"
            value={dp.illustration_preference || ""}
            onChange={(e) =>
              update("design_preferences", {
                ...dp,
                illustration_preference: e.target.value,
              })
            }
            placeholder="e.g. 3D renders, flat vector, photography-only..."
            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Animation Style
        </label>
        <input
          type="text"
          value={dp.animation_style || ""}
          onChange={(e) =>
            update("design_preferences", {
              ...dp,
              animation_style: e.target.value,
            })
          }
          placeholder="e.g. subtle fade-ins, bold transitions, none..."
          className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
          Photography Style
        </label>
        <input
          type="text"
          value={draft.visual_identity?.photography_style || ""}
          onChange={(e) =>
            update("visual_identity", {
              ...draft.visual_identity,
              photography_style: e.target.value,
            })
          }
          placeholder="e.g. candid documentary, high-fashion studio, lo-fi..."
          className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
        />
      </div>

      <TagList
        label="Mood Descriptors"
        items={draft.visual_identity?.mood_descriptors || []}
        onChange={(items) =>
          update("visual_identity", {
            ...draft.visual_identity,
            mood_descriptors: items,
          })
        }
        placeholder="e.g. warm, gritty, nostalgic, futuristic..."
      />
    </div>
  );
}