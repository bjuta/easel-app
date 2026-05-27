import { useState } from "react";
import {
  Save,
  Loader2,
  Target,
  Users,
  Megaphone,
  Palette,
  Lightbulb,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  X,
  BookOpen,
  Link2,
  Layers,
  Sparkles,
} from "lucide-react";

export interface Campaign {
  id: number;
  name: string;
  description: string;
  entity_type: string;
  default_color_mode: string;
  default_typography_mode: string;
  default_logo_position: string;
  brand_strictness: string;
  status: string;
  created_at: string;
  organization_id: number | null;
  objective?: string;
  target_audience?: string;
  positioning?: string;
  proof_points?: string;
  tone?: string;
  campaign_cta?: string;
  offers?: string;
  required_formats?: string[];
  design_schools?: string[];
  brand_rules?: string;
  source_material?: string;
  brief_approval_status?: string;
  output_families?: OutputFamily[];
}

interface OutputFamily {
  id: string;
  name: string;
  description: string;
  format_count: number;
}

const OUTPUT_FORMATS = [
  "Feed Post",
  "Story",
  "Portrait",
  "Banner",
  "Carousel",
  "Landing Page Hero",
  "Email Header",
  "Print / Poster",
  "Billboard / OOH",
  "Video Thumbnail",
];

const DESIGN_SCHOOLS = [
  { key: "swiss", name: "Swiss International" },
  { key: "bauhaus", name: "Bauhaus" },
  { key: "modernist_poster", name: "Modernist Poster" },
  { key: "minimal_product", name: "Minimal Product" },
  { key: "luxury_fashion_editorial", name: "Luxury Fashion Editorial" },
  { key: "japanese_minimal", name: "Japanese Minimal" },
  { key: "information_design", name: "Information Design" },
  { key: "editorial_magazine", name: "Editorial Magazine" },
  { key: "brutalist_web", name: "Brutalist Web" },
  { key: "anti_design_diy", name: "Anti Design DIY" },
  { key: "folk_vernacular", name: "Folk Vernacular" },
  { key: "streetwear_graphic", name: "Streetwear Graphic" },
  { key: "y2k_futurist", name: "Y2K Futurist" },
  { key: "tactical_utility", name: "Tactical Utility" },
  { key: "corporate_systematic", name: "Corporate Systematic" },
  { key: "organic_expressive", name: "Organic Expressive" },
  { key: "craft_artisan", name: "Craft Artisan" },
  { key: "midcentury_modern", name: "Midcentury Modern" },
  { key: "memphis_postmodern", name: "Memphis Postmodern" },
  { key: "letterpress_hand_set", name: "Letterpress Hand Set" },
];

const TONE_OPTIONS = [
  "Authoritative",
  "Warm",
  "Edgy",
  "Professional",
  "Playful",
  "Minimal",
  "Luxurious",
  "Conversational",
  "Inspirational",
  "Technical",
];

const BRIEF_STATUSES = [
  { value: "draft", label: "Draft", icon: FileText },
  { value: "in_review", label: "In Review", icon: Clock },
  { value: "approved", label: "Approved", icon: CheckCircle2 },
  { value: "needs_revision", label: "Needs Revision", icon: AlertCircle },
];

interface CampaignBriefEditorProps {
  campaign: Campaign;
  onSave: (data: Partial<Campaign>) => Promise<void>;
  saving: boolean;
  onGenerateFromBrief?: () => void;
}

export default function CampaignBriefEditor({
  campaign,
  onSave,
  saving,
  onGenerateFromBrief,
}: CampaignBriefEditorProps) {
  const [form, setForm] = useState<Partial<Campaign>>({
    objective: campaign.objective || "",
    target_audience: campaign.target_audience || "",
    positioning: campaign.positioning || "",
    proof_points: campaign.proof_points || "",
    tone: campaign.tone || "",
    campaign_cta: campaign.campaign_cta || "",
    offers: campaign.offers || "",
    required_formats: campaign.required_formats || [],
    design_schools: campaign.design_schools || [],
    brand_rules: campaign.brand_rules || "",
    source_material: campaign.source_material || "",
    brief_approval_status: campaign.brief_approval_status || "draft",
    output_families: campaign.output_families || [],
  });

  const [newFamily, setNewFamily] = useState({ name: "", description: "", format_count: 3 });

  function toggleFormat(format: string) {
    const current = form.required_formats || [];
    if (current.includes(format)) {
      setForm({ ...form, required_formats: current.filter((f) => f !== format) });
    } else {
      setForm({ ...form, required_formats: [...current, format] });
    }
  }

  function toggleSchool(schoolKey: string) {
    const current = form.design_schools || [];
    if (current.includes(schoolKey)) {
      setForm({ ...form, design_schools: current.filter((s) => s !== schoolKey) });
    } else {
      setForm({ ...form, design_schools: [...current, schoolKey] });
    }
  }

  function addOutputFamily() {
    if (!newFamily.name.trim()) return;
    const family: OutputFamily = {
      id: `family_${Date.now()}`,
      name: newFamily.name.trim(),
      description: newFamily.description.trim(),
      format_count: newFamily.format_count,
    };
    setForm({
      ...form,
      output_families: [...(form.output_families || []), family],
    });
    setNewFamily({ name: "", description: "", format_count: 3 });
  }

  function removeOutputFamily(familyId: string) {
    setForm({
      ...form,
      output_families: (form.output_families || []).filter((f) => f.id !== familyId),
    });
  }

  async function handleSave() {
    await onSave(form);
  }

  const briefStatus = BRIEF_STATUSES.find((s) => s.value === form.brief_approval_status) || BRIEF_STATUSES[0];
  const StatusIcon = briefStatus.icon;

  const formatCount = (form.required_formats || []).length;
  const schoolCount = (form.design_schools || []).length;
  const familyCount = (form.output_families || []).length;
  const hasContent = !!(form.objective || form.target_audience || form.positioning);

  const completeness = [
    form.objective ? 1 : 0,
    form.target_audience ? 1 : 0,
    form.positioning ? 1 : 0,
    form.tone ? 1 : 0,
    form.campaign_cta ? 1 : 0,
    formatCount > 0 ? 1 : 0,
    schoolCount > 0 ? 1 : 0,
    familyCount > 0 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);
  const completenessPercent = Math.round((completeness / 8) * 100);

  return (
    <div className="space-y-8">
      {/* Brief Header + Status */}
      <div className="bg-white rounded-lg border border-soft-grey p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="font-garamond text-xl font-semibold text-ink-black">Campaign Brief</h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-inter font-medium ${
                  form.brief_approval_status === "approved"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : form.brief_approval_status === "in_review"
                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                    : form.brief_approval_status === "needs_revision"
                    ? "bg-red-50 text-red-700 border border-red-200"
                    : "bg-slate-50 text-slate-600 border border-slate-200"
                }`}
              >
                <StatusIcon className="w-3 h-3" />
                {briefStatus.label}
              </span>
            </div>
            <p className="text-xs text-metadata-grey">
              The strategic container for this campaign. Defines what we are making, for whom, and why.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-xs text-metadata-grey font-inter mb-0.5">Brief completeness</div>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 rounded-full bg-soft-grey overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      completenessPercent >= 75
                        ? "bg-emerald-500"
                        : completenessPercent >= 40
                        ? "bg-amber-500"
                        : "bg-slate-400"
                    }`}
                    style={{ width: `${completenessPercent}%` }}
                  />
                </div>
                <span className="text-xs font-mono font-medium text-ink-black">{completenessPercent}%</span>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Brief
            </button>
          </div>
        </div>
      </div>

      {/* Strategy Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column — Strategic Core */}
        <div className="space-y-6">
          <SectionCard icon={Target} title="Objective" subtitle="What are we trying to accomplish with this campaign?">
            <textarea
              value={form.objective || ""}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
              placeholder="e.g., Launch the new product line to DTC customers and drive 10K pre-orders in the first 30 days. Establish the brand as the premium choice in the category."
              rows={4}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
            />
          </SectionCard>

          <SectionCard icon={Users} title="Target Audience" subtitle="Who are we speaking to? Be specific about demographics, psychographics, and behaviors.">
            <textarea
              value={form.target_audience || ""}
              onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
              placeholder="e.g., Urban professionals 25–40 who value design-forward products. Early adopters with household income $100K+. Active on Instagram and TikTok. They care about sustainability and aesthetics equally."
              rows={4}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
            />
          </SectionCard>

          <SectionCard icon={Megaphone} title="Positioning" subtitle="How should the brand/product be perceived in the market?">
            <textarea
              value={form.positioning || ""}
              onChange={(e) => setForm({ ...form, positioning: e.target.value })}
              placeholder="e.g., The only [category] that combines [unique benefit] with [emotional benefit]. Unlike competitors who [competitor weakness], we [our advantage]."
              rows={3}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
            />
          </SectionCard>

          <SectionCard icon={Lightbulb} title="Proof Points" subtitle="What evidence supports our claims? Features, specs, testimonials, awards.">
            <textarea
              value={form.proof_points || ""}
              onChange={(e) => setForm({ ...form, proof_points: e.target.value })}
              placeholder="• 100% recycled materials, carbon-neutral certified&#10;• 4.8★ from 2,500+ verified reviews&#10;• Featured in Vogue, GQ, and Wallpaper*&#10;• 30-day risk-free trial, lifetime warranty"
              rows={4}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
            />
          </SectionCard>
        </div>

        {/* Right Column — Voice & Execution */}
        <div className="space-y-6">
          <SectionCard icon={Palette} title="Tone of Voice" subtitle="What emotional register should all campaign copy use?">
            <div className="flex flex-wrap gap-2 mb-3">
              {TONE_OPTIONS.map((t) => {
                const selected = (form.tone || "").includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      const current = form.tone || "";
                      if (current.includes(t)) {
                        setForm({ ...form, tone: current.replace(new RegExp(`(${t},?\\s*)`, "g"), "").trim().replace(/,$/, "").trim() });
                      } else {
                        setForm({ ...form, tone: current ? `${current}, ${t}` : t });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-colors border ${
                      selected
                        ? "bg-ink-black text-white border-ink-black"
                        : "bg-white text-metadata-grey border-soft-grey hover:border-ink-black/30"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={form.tone || ""}
              onChange={(e) => setForm({ ...form, tone: e.target.value })}
              placeholder="Or type custom tones, comma-separated..."
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green"
            />
          </SectionCard>

          <SectionCard icon={Megaphone} title="Call to Action (CTA)" subtitle="Primary action we want the audience to take.">
            <input
              type="text"
              value={form.campaign_cta || ""}
              onChange={(e) => setForm({ ...form, campaign_cta: e.target.value })}
              placeholder="e.g., Shop the Collection, Pre-Order Now, Sign Up for Early Access, Learn More"
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green"
            />
          </SectionCard>

          <SectionCard icon={Layers} title="Offers & Incentives" subtitle="What are we offering? Discounts, bundles, limited editions, events.">
            <textarea
              value={form.offers || ""}
              onChange={(e) => setForm({ ...form, offers: e.target.value })}
              placeholder="• Early-bird pricing: 20% off first 500 orders&#10;• Free shipping on orders $75+&#10;• Bundle: buy 2, get 1 free on accessories&#10;• Limited-edition colorway for launch week only"
              rows={4}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
            />
          </SectionCard>

          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Brief Approval Status</label>
            <select
              value={form.brief_approval_status || "draft"}
              onChange={(e) => setForm({ ...form, brief_approval_status: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            >
              {BRIEF_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Formats + Schools Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          icon={FileText}
          title="Required Formats"
          subtitle={`${formatCount} selected — What deliverables does this campaign need?`}
        >
          <div className="flex flex-wrap gap-2">
            {OUTPUT_FORMATS.map((format) => {
              const selected = (form.required_formats || []).includes(format);
              return (
                <button
                  key={format}
                  type="button"
                  onClick={() => toggleFormat(format)}
                  className={`px-3 py-2 rounded-lg text-xs font-inter font-medium transition-colors border ${
                    selected
                      ? "bg-easel-green/10 text-easel-green border-easel-green/30"
                      : "bg-white text-metadata-grey border-soft-grey hover:border-easel-green/30"
                  }`}
                >
                  {format}
                </button>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          icon={Palette}
          title="Design Schools to Explore"
          subtitle={`${schoolCount} selected — Which visual directions should we pursue?`}
        >
          <div className="flex flex-wrap gap-1.5 max-h-[220px] overflow-y-auto pr-1">
            {DESIGN_SCHOOLS.map((school) => {
              const selected = (form.design_schools || []).includes(school.key);
              return (
                <button
                  key={school.key}
                  type="button"
                  onClick={() => toggleSchool(school.key)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-inter font-medium transition-colors border text-left ${
                    selected
                      ? "bg-ink-black text-white border-ink-black"
                      : "bg-white text-metadata-grey border-soft-grey hover:border-ink-black/30"
                  }`}
                >
                  {school.name}
                </button>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Brand Rules + Source Material */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard icon={BookOpen} title="Brand Rules" subtitle="Any brand constraints or mandatory guidelines for this campaign.">
          <textarea
            value={form.brand_rules || ""}
            onChange={(e) => setForm({ ...form, brand_rules: e.target.value })}
            placeholder="• Must use primary brand palette only&#10;• Logo always top-left on light backgrounds&#10;• No illustration — photography only&#10;• Headlines capped at 8 words"
            rows={4}
            className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
          />
        </SectionCard>

        <SectionCard icon={Link2} title="Source Material" subtitle="Reference links, mood boards, competitor examples, swipe files.">
          <textarea
            value={form.source_material || ""}
            onChange={(e) => setForm({ ...form, source_material: e.target.value })}
            placeholder="• Mood board: https://...&#10;• Competitor campaign reference: https://...&#10;• Product catalog: https://...&#10;• Brand guidelines PDF: link"
            rows={4}
            className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-easel-green resize-none"
          />
        </SectionCard>
      </div>

      {/* Output Families */}
      <div className="bg-white rounded-lg border border-soft-grey p-6">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center shrink-0 mt-0.5">
            <Layers className="w-4 h-4 text-violet-600" />
          </div>
          <div>
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-0.5">Output Families</h3>
            <p className="text-xs text-metadata-grey">
              Group assets into coordinated families. Each family is a set of related formats that work together as a system (e.g., Hero + Feed Posts, Email Campaign, Launch Day Pack).
            </p>
          </div>
        </div>

        {/* Existing families */}
        {(form.output_families || []).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
            {(form.output_families || []).map((family) => (
              <div
                key={family.id}
                className="flex items-start justify-between p-3 rounded-lg border border-soft-grey bg-paper/50 group hover:border-violet-200 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-black font-inter truncate">{family.name}</p>
                  {family.description && (
                    <p className="text-[11px] text-metadata-grey mt-0.5 line-clamp-2">{family.description}</p>
                  )}
                  <span className="inline-block mt-1.5 text-[10px] font-medium text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full">
                    {family.format_count} asset{family.format_count !== 1 ? "s" : ""}
                  </span>
                </div>
                <button
                  onClick={() => removeOutputFamily(family.id)}
                  className="w-6 h-6 rounded flex items-center justify-center text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add family */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
          <div className="flex-1 w-full sm:w-auto">
            <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Family Name</label>
            <input
              type="text"
              value={newFamily.name}
              onChange={(e) => setNewFamily({ ...newFamily, name: e.target.value })}
              placeholder="e.g., Launch Day Pack"
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-violet-400"
            />
          </div>
          <div className="flex-1 w-full sm:w-auto">
            <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Description (optional)</label>
            <input
              type="text"
              value={newFamily.description}
              onChange={(e) => setNewFamily({ ...newFamily, description: e.target.value })}
              placeholder="e.g., Hero + 3 social posts"
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-violet-400"
            />
          </div>
          <div className="w-24">
            <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Assets</label>
            <input
              type="number"
              min={1}
              max={20}
              value={newFamily.format_count}
              onChange={(e) => setNewFamily({ ...newFamily, format_count: parseInt(e.target.value, 10) || 1 })}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-violet-400"
            />
          </div>
          <button
            onClick={addOutputFamily}
            disabled={!newFamily.name.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-inter font-medium hover:bg-violet-700 transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Family
          </button>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between bg-white rounded-lg border border-soft-grey p-4">
        <div className="text-xs text-metadata-grey">
          {hasContent ? (
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Brief has strategic content — ready to generate coordinated outputs
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              Fill in the strategic fields above to unlock campaign generation
            </span>
          )}
        </div>
        <button
          onClick={onGenerateFromBrief}
          disabled={!hasContent}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-inter font-medium hover:bg-emerald-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          Generate Campaign Assets
        </button>
      </div>
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg border border-soft-grey p-5">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-7 h-7 rounded-lg bg-paper flex items-center justify-center shrink-0 mt-0.5">
          <Icon className="w-3.5 h-3.5 text-ink-black/60" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-black font-inter">{title}</h3>
          <p className="text-[11px] text-metadata-grey mt-0.5 leading-relaxed">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}