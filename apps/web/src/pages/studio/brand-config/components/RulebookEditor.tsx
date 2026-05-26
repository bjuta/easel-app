import { useState, useCallback, useEffect } from "react";
import {
  Mic,
  Users,
  Target,
  Layers,
  Compass,
  Paintbrush,
  Plus,
  X,
  Save,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { BrandRulebook } from "@/types/brandRulebook";

interface RulebookEditorProps {
  rulebook: BrandRulebook;
  onSave: (data: Partial<BrandRulebook>) => Promise<boolean>;
  isSaving: boolean;
}

type Section = "voice" | "audience" | "content" | "positioning" | "design";

export default function RulebookEditor({
  rulebook,
  onSave,
  isSaving,
}: RulebookEditorProps) {
  const [activeSection, setActiveSection] = useState<Section>("voice");
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState<BrandRulebook>(rulebook);

  // Sync when rulebook prop changes
  useEffect(() => {
    setForm(rulebook);
  }, [rulebook]);

  const update = useCallback(
    <K extends keyof BrandRulebook>(key: K, value: BrandRulebook[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setSaved(false);
    },
    []
  );

  async function handleSave() {
    const success = await onSave(form);
    if (success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  const sections: { id: Section; label: string; icon: React.ReactNode }[] = [
    { id: "voice", label: "Voice & Tone", icon: <Mic className="w-3.5 h-3.5" /> },
    { id: "audience", label: "Audience", icon: <Users className="w-3.5 h-3.5" /> },
    { id: "content", label: "Content", icon: <Target className="w-3.5 h-3.5" /> },
    { id: "positioning", label: "Positioning", icon: <Compass className="w-3.5 h-3.5" /> },
    { id: "design", label: "Design", icon: <Paintbrush className="w-3.5 h-3.5" /> },
  ];

  // --- Tag list helper ---
  function TagList({
    items,
    onChange,
    placeholder,
    maxItems = 10,
  }: {
    items: string[];
    onChange: (items: string[]) => void;
    placeholder: string;
    maxItems?: number;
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

  // --- Slider helper ---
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
                  i + 1 === value ? "text-ink-black font-medium" : "text-metadata-grey"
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

  return (
    <section className="bg-white rounded-lg border border-soft-grey p-6">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center">
          <Layers className="w-4 h-4 text-ink-black" />
        </div>
        <div className="flex-1">
          <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
            Brand DNA / Rulebook
          </h2>
          <p className="text-[11px] text-metadata-grey font-inter">
            The richer your brand DNA, the better AI copy and template
            matching becomes.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-3 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {isSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : saved ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          {saved ? "Saved" : isSaving ? "Saving..." : "Save DNA"}
        </button>
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-1.5 mb-6 border-b border-soft-grey pb-3">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap ${
              activeSection === s.id
                ? "bg-ink-black text-white"
                : "text-metadata-grey hover:text-ink-black hover:bg-paper"
            }`}
          >
            {s.icon}
            {s.label}
          </button>
        ))}
      </div>

      {/* Voice & Tone */}
      {activeSection === "voice" && (
        <div className="space-y-5">
          <TagList
            items={form.voice_tone?.personality_traits || []}
            onChange={(items) =>
              update("voice_tone", { ...form.voice_tone, personality_traits: items })
            }
            placeholder="Add personality trait (e.g. bold, witty, warm)..."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Slider
              label="Formality Level"
              value={form.voice_tone?.formality_level || 3}
              onChange={(v) =>
                update("voice_tone", { ...form.voice_tone, formality_level: v })
              }
              labels={["Very casual", "Casual", "Balanced", "Formal", "Very formal"]}
            />
            <Slider
              label="Humor Level"
              value={form.voice_tone?.humor_level || 2}
              onChange={(v) =>
                update("voice_tone", { ...form.voice_tone, humor_level: v })
              }
              labels={["Serious", "Subtle", "Balanced", "Playful", "Very playful"]}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Language Style
            </label>
            <input
              type="text"
              value={form.voice_tone?.language_style || ""}
              onChange={(e) =>
                update("voice_tone", { ...form.voice_tone, language_style: e.target.value })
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
              value={form.voice_tone?.sentence_length_preference || "mixed"}
              onChange={(e) =>
                update("voice_tone", {
                  ...form.voice_tone,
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
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Do Say — words/phrases the brand uses
            </label>
            <TagList
              items={form.voice_tone?.do_say || []}
              onChange={(items) =>
                update("voice_tone", { ...form.voice_tone, do_say: items })
              }
              placeholder="e.g. 'community first', 'authentic'..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Don't Say — words/phrases the brand avoids
            </label>
            <TagList
              items={form.voice_tone?.dont_say || []}
              onChange={(items) =>
                update("voice_tone", { ...form.voice_tone, dont_say: items })
              }
              placeholder="e.g. 'cheap', 'guaranteed'..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Sample Phrases
            </label>
            <TagList
              items={form.voice_tone?.sample_phrases || []}
              onChange={(items) =>
                update("voice_tone", { ...form.voice_tone, sample_phrases: items })
              }
              placeholder="Add a phrase that sounds like your brand..."
              maxItems={8}
            />
          </div>
        </div>
      )}

      {/* Audience */}
      {activeSection === "audience" && (
        <div className="space-y-5">
          <TagList
            items={form.audience?.primary_platforms || []}
            onChange={(items) =>
              update("audience", { ...form.audience, primary_platforms: items })
            }
            placeholder="e.g. Instagram, TikTok, LinkedIn..."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                Age Range
              </label>
              <input
                type="text"
                value={form.audience?.demographics?.age_range || ""}
                onChange={(e) =>
                  update("audience", {
                    ...form.audience,
                    demographics: {
                      ...form.audience?.demographics,
                      age_range: e.target.value,
                    },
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
                value={form.audience?.demographics?.gender_split || ""}
                onChange={(e) =>
                  update("audience", {
                    ...form.audience,
                    demographics: {
                      ...form.audience?.demographics,
                      gender_split: e.target.value,
                    },
                  })
                }
                placeholder="e.g. 60% female, 40% male"
                className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Key Locations
            </label>
            <TagList
              items={form.audience?.demographics?.locations || []}
              onChange={(items) =>
                update("audience", {
                  ...form.audience,
                  demographics: {
                    ...form.audience?.demographics,
                    locations: items,
                  },
                })
              }
              placeholder="e.g. New York, London, Berlin..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Audience Values
            </label>
            <TagList
              items={form.audience?.psychographics?.values || []}
              onChange={(items) =>
                update("audience", {
                  ...form.audience,
                  psychographics: {
                    ...form.audience?.psychographics,
                    values: items,
                  },
                })
              }
              placeholder="e.g. authenticity, sustainability, community..."
            />
          </div>
        </div>
      )}

      {/* Content */}
      {activeSection === "content" && (
        <div className="space-y-4">
          {(form.content_pillars || []).map((pillar, idx) => (
            <div
              key={idx}
              className="p-4 rounded-lg border border-soft-grey bg-paper/50"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-ink-black font-inter">
                  Pillar {idx + 1}
                </span>
                <button
                  onClick={() => {
                    const next = [...(form.content_pillars || [])];
                    next.splice(idx, 1);
                    update("content_pillars", next);
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-red-50 text-metadata-grey hover:text-red-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={pillar.topic}
                  onChange={(e) => {
                    const next = [...(form.content_pillars || [])];
                    next[idx] = { ...pillar, topic: e.target.value };
                    update("content_pillars", next);
                  }}
                  placeholder="Topic name"
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
                <input
                  type="text"
                  value={pillar.description || ""}
                  onChange={(e) => {
                    const next = [...(form.content_pillars || [])];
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
                      const next = [...(form.content_pillars || [])];
                      next[idx] = { ...pillar, posting_frequency: e.target.value };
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
            onClick={() => {
              update("content_pillars", [
                ...(form.content_pillars || []),
                { topic: "", description: "", posting_frequency: "" },
              ]);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Content Pillar
          </button>
        </div>
      )}

      {/* Positioning */}
      {activeSection === "positioning" && (
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Market Category
            </label>
            <input
              type="text"
              value={form.competitive_positioning?.market_category || ""}
              onChange={(e) =>
                update("competitive_positioning", {
                  ...form.competitive_positioning,
                  market_category: e.target.value,
                })
              }
              placeholder="e.g. editorial journalism, sustainable fashion..."
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Key Differentiators
            </label>
            <TagList
              items={form.competitive_positioning?.differentiators || []}
              onChange={(items) =>
                update("competitive_positioning", {
                  ...form.competitive_positioning,
                  differentiators: items,
                })
              }
              placeholder="e.g. pan-African coverage, artist-first ethos..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Reference Brands (for style benchmarking)
            </label>
            <TagList
              items={form.competitive_positioning?.reference_brands || []}
              onChange={(items) =>
                update("competitive_positioning", {
                  ...form.competitive_positioning,
                  reference_brands: items,
                })
              }
              placeholder="e.g. The Fader, OkayAfrica, Pitchfork..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Competitive Advantage
            </label>
            <textarea
              value={form.competitive_positioning?.competitive_advantage || ""}
              onChange={(e) =>
                update("competitive_positioning", {
                  ...form.competitive_positioning,
                  competitive_advantage: e.target.value,
                })
              }
              placeholder="What makes this brand uniquely positioned?"
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
            />
          </div>
        </div>
      )}

      {/* Design */}
      {activeSection === "design" && (
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Layout Density
            </label>
            <select
              value={form.design_preferences?.layout_density || "balanced"}
              onChange={(e) =>
                update("design_preferences", {
                  ...form.design_preferences,
                  layout_density: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            >
              <option value="sparse">Sparse — lots of breathing room</option>
              <option value="balanced">Balanced — moderate spacing</option>
              <option value="dense">Dense — information-rich</option>
            </select>
          </div>
          <Slider
            label="Minimal vs Maximal"
            value={form.design_preferences?.minimal_vs_maximal || 3}
            onChange={(v) =>
              update("design_preferences", {
                ...form.design_preferences,
                minimal_vs_maximal: v,
              })
            }
            labels={["Very minimal", "Minimal", "Balanced", "Maximal", "Very maximal"]}
          />
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Icon Style
            </label>
            <input
              type="text"
              value={form.design_preferences?.icon_style || ""}
              onChange={(e) =>
                update("design_preferences", {
                  ...form.design_preferences,
                  icon_style: e.target.value,
                })
              }
              placeholder="e.g. line icons, filled, hand-drawn, none..."
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Illustration Preference
            </label>
            <input
              type="text"
              value={form.design_preferences?.illustration_preference || ""}
              onChange={(e) =>
                update("design_preferences", {
                  ...form.design_preferences,
                  illustration_preference: e.target.value,
                })
              }
              placeholder="e.g. 3D renders, flat vector, photography-only..."
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Animation Style
            </label>
            <input
              type="text"
              value={form.design_preferences?.animation_style || ""}
              onChange={(e) =>
                update("design_preferences", {
                  ...form.design_preferences,
                  animation_style: e.target.value,
                })
              }
              placeholder="e.g. subtle fade-ins, bold transitions, none..."
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Whitespace Usage
            </label>
            <select
              value={form.design_preferences?.whitespace_usage || "moderate"}
              onChange={(e) =>
                update("design_preferences", {
                  ...form.design_preferences,
                  whitespace_usage: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            >
              <option value="generous">Generous — lots of negative space</option>
              <option value="moderate">Moderate — balanced whitespace</option>
              <option value="tight">Tight — minimal gaps</option>
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
