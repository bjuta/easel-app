import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  CheckCircle2,
  X,
  Plus,
  Building2,
  Target,
  Users,
  Eye,
  Layers,
  Zap,
  Loader2,
  AlertCircle,
  Check,
  Info,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { ArtDirectionService } from "@/lib/easel-api";
import {
  industries,
  businessModels,
  trustBarriers,
  audienceSophistication,
  emotionalStates,
  decisionUrgency,
  availableSurfaces,
} from "@/mocks/artDirection";

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6;

const stepsMeta = [
  { num: 1, label: "Brand", icon: Building2 },
  { num: 2, label: "Context", icon: Target },
  { num: 3, label: "Audience", icon: Users },
  { num: 4, label: "Perception", icon: Eye },
  { num: 5, label: "Surfaces", icon: Layers },
  { num: 6, label: "Preview", icon: Zap },
];

export default function ArtDirectionWizardPage() {
  const navigate = useNavigate();
  const { organizationId } = useAuthGuard();
  const { config } = useBrandConfig();
  const [step, setStep] = useState<WizardStep>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Brand
  const [brandName] = useState(config.brand_name || "Your Brand");
  const [hasBrandAssets] = useState(true);
  const [hasRulebook] = useState(true);
  const [hasSourcePacks] = useState(false);

  // Step 2: Business context
  const [industry, setIndustry] = useState("");
  const [subIndustry, setSubIndustry] = useState("");
  const [businessModel, setBusinessModel] = useState("");
  const [marketPosition, setMarketPosition] = useState("");
  const [pricePosition, setPricePosition] = useState("");
  const [salesCycle, setSalesCycle] = useState("");
  const [regulated, setRegulated] = useState(false);

  // Step 3: Audience
  const [primaryAudience, setPrimaryAudience] = useState("");
  const [secondaryAudience, setSecondaryAudience] = useState("");
  const [sophistication, setSophistication] = useState("");
  const [selectedTrustBarriers, setSelectedTrustBarriers] = useState<string[]>([]);
  const [emotionalState, setEmotionalState] = useState("");
  const [urgency, setUrgency] = useState("");
  const [mainDoubt, setMainDoubt] = useState("");

  // Step 4: Brand perception
  const [shouldFeel, setShouldFeel] = useState<string[]>([]);
  const [shouldNeverFeel, setShouldNeverFeel] = useState<string[]>([]);
  const [competitorsAvoid, setCompetitorsAvoid] = useState<string[]>([]);
  const [referencesAdmired, setReferencesAdmired] = useState<string[]>([]);
  const [referencesRejected, setReferencesRejected] = useState<string[]>([]);

  // Step 5: Surfaces
  const [selectedSurfaces, setSelectedSurfaces] = useState<string[]>([]);

  const toggleSurface = (id: string) => {
    setSelectedSurfaces((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const toggleTrustBarrier = (barrier: string) => {
    setSelectedTrustBarriers((prev) =>
      prev.includes(barrier) ? prev.filter((b) => b !== barrier) : [...prev, barrier]
    );
  };

  const addTag = (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    if (value.trim()) setter((prev) => [...prev, value.trim()]);
  };
  const removeTag = (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    setter((prev) => prev.filter((t) => t !== value));
  };

  const goNext = () => { if (step < 6) setStep((s) => (s + 1) as WizardStep); };
  const goBack = () => { if (step > 1) setStep((s) => (s - 1) as WizardStep); };

  const progress = ((step - 1) / 5) * 100;

  const handleGenerate = async () => {
    setSaving(true);
    setError(null);

    const { data, error: err } = await ArtDirectionService.createBrandDesignSystemDraft({
      organizationId: organizationId ? String(organizationId) : "org_001",
      brandId: "brand_default",
      name: `${brandName} Art Direction`,
      brandSummary: {
        name: brandName,
        industry,
        subIndustry,
        positioning: marketPosition,
        audience: [primaryAudience, secondaryAudience].filter(Boolean),
        trustNeeds: selectedTrustBarriers,
        riskProfile: regulated ? ["Regulated industry"] : [],
      },
      artDirectionDna: {
        primaryReferenceSchool: "Information Design",
        secondaryReferenceSchools: ["Minimal Product"],
        forbiddenReferenceSchools: [],
        rationale: `Generated for ${industry || "general"} industry with ${businessModel || "unknown"} business model.`,
        coreVisualPromise: "Trust-led clarity",
        risks: ["Over-minimalism may feel cold"],
        whenToBreak: "Brand awareness campaigns",
        whenNotToBreak: "Trust-critical flows",
      },
      tokens: {
        color: { primary: { value: "#C45D3A", usage: "CTA", do: "Use for actions", dont: "Use as background" } },
        typography: { display: { value: "Inter / 48px / 700", usage: "Headlines", do: "Keep short", dont: "Use for body" } },
        spacing: { unit: { value: "8px", usage: "Base unit", do: "Use multiples", dont: "Arbitrary values" } },
        grid: { base: { value: "12-col", usage: "Layout", do: "Use consistently", dont: "Override" } },
        radius: { card: { value: "8px", usage: "Cards", do: "Use for cards", dont: "Use for warnings" } },
        stroke: { divider: { value: "1px", usage: "Dividers", do: "Use subtly", dont: "Heavy borders" } },
        shadow: { card: { value: "0 2px 8px", usage: "Elevation", do: "Use sparingly", dont: "Stack shadows" } },
        motion: { fade: { value: "200ms", usage: "Transitions", do: "Use for UI", dont: "Use for warnings" } },
      },
      compositionRules: {
        layoutPrinciples: ["Information-first hierarchy", "Proof-point before CTA"],
        hierarchyRules: ["Headline > Proof > CTA > Trust badge"],
        negativeSpaceRules: ["Whitespace signals trust"],
        logoPlacementRules: ["Always visible in top-left"],
        imageCropRules: ["Product in context"],
        densityRules: ["Sparse for trust moments"],
      },
      surfaceRules: {},
      ctaSystem: { intents: [] },
      qualityGates: {
        mustAlways: ["Preserve CTA contrast", "Keep legal legible"],
        mustNever: ["Use decorative warnings", "Use off-brand stock"],
        needsHumanReviewWhen: ["Cultural references", "Safety claims"],
        accessibilityRequirements: ["WCAG AA contrast"],
        brandRiskChecks: ["Logo compliance", "Color validation"],
      },
      templateBriefs: [],
    });

    setSaving(false);
    if (err) {
      setError(err);
    } else if (data) {
      navigate(`/studio/art-direction/${data.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-paper font-inter">
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-md bg-[#2a1810] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-garamond text-xl font-semibold text-[#2a1810]">
                Create Brand Design System
              </h1>
              <p className="text-[11px] text-[#7a7068] font-inter">
                Step {step} of 6 — {stepsMeta[step - 1].label}
              </p>
            </div>
          </div>

          {/* Progress */}
          <div className="w-full h-1.5 bg-[#eceae6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#c45d3a] rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Step indicators */}
          <div className="flex items-center gap-1 mt-3">
            {stepsMeta.map((s) => (
              <button
                key={s.num}
                onClick={() => setStep(s.num as WizardStep)}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-inter font-medium transition-colors ${
                  step === s.num
                    ? "bg-[#2a1810] text-white"
                    : step > s.num
                    ? "bg-[#c45d3a]/10 text-[#c45d3a]"
                    : "bg-[#faf9f7] text-[#7a7068]"
                }`}
              >
                {step > s.num ? <CheckCircle2 className="w-3 h-3" /> : <s.icon className="w-3 h-3" />}
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {/* Step content */}
        <div className="bg-white rounded-lg border border-[#eceae6] p-6">
          {step === 1 && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
                  <Building2 className="w-6 h-6 text-[#2a1810]" />
                </div>
                <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">
                  Select brand
                </h3>
                <p className="text-sm text-[#7a7068] font-inter">
                  Review existing brand assets before creating the design system.
                </p>
              </div>

              <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-md bg-[#2a1810] flex items-center justify-center text-white font-garamond font-bold text-lg">
                    {brandName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-inter font-semibold text-[#2a1810]">{brandName}</p>
                    <p className="text-[11px] text-[#7a7068] font-inter">Organization: {organizationId || "Not selected"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded-md border border-[#eceae6] p-2">
                    <p className="text-[10px] text-[#7a7068] font-inter">Assets</p>
                    <p className={`text-sm font-medium font-inter ${hasBrandAssets ? "text-green-600" : "text-[#7a7068]"}`}>
                      {hasBrandAssets ? "Found" : "None"}
                    </p>
                  </div>
                  <div className="bg-white rounded-md border border-[#eceae6] p-2">
                    <p className="text-[10px] text-[#7a7068] font-inter">Rulebook</p>
                    <p className={`text-sm font-medium font-inter ${hasRulebook ? "text-green-600" : "text-[#7a7068]"}`}>
                      {hasRulebook ? "Found" : "None"}
                    </p>
                  </div>
                  <div className="bg-white rounded-md border border-[#eceae6] p-2">
                    <p className="text-[10px] text-[#7a7068] font-inter">Source Packs</p>
                    <p className={`text-sm font-medium font-inter ${hasSourcePacks ? "text-green-600" : "text-[#7a7068]"}`}>
                      {hasSourcePacks ? "Found" : "None"}
                    </p>
                  </div>
                </div>
              </div>

              {!organizationId && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-800 font-inter">
                    Create an organization first to generate a brand design system.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
                  <Target className="w-6 h-6 text-[#2a1810]" />
                </div>
                <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">
                  Business context
                </h3>
                <p className="text-sm text-[#7a7068] font-inter">
                  Industry helps Easel understand constraints. It does not automatically decide the visual style.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Industry</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select industry...</option>
                    {industries.map((i) => (
                      <option key={i.value} value={i.value}>{i.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Sub-industry</label>
                  <input
                    type="text"
                    value={subIndustry}
                    onChange={(e) => setSubIndustry(e.target.value)}
                    placeholder="e.g. Used car marketplace"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Business Model</label>
                  <select
                    value={businessModel}
                    onChange={(e) => setBusinessModel(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select model...</option>
                    {businessModels.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Market Position</label>
                  <input
                    type="text"
                    value={marketPosition}
                    onChange={(e) => setMarketPosition(e.target.value)}
                    placeholder="e.g. Trust-led marketplace utility"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Price Position</label>
                  <select
                    value={pricePosition}
                    onChange={(e) => setPricePosition(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select...</option>
                    <option value="budget">Budget / Accessible</option>
                    <option value="mid">Mid-market</option>
                    <option value="premium">Premium</option>
                    <option value="luxury">Luxury</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Sales Cycle</label>
                  <select
                    value={salesCycle}
                    onChange={(e) => setSalesCycle(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select...</option>
                    <option value="impulse">Impulse — Minutes</option>
                    <option value="short">Short — Days</option>
                    <option value="medium">Medium — Weeks</option>
                    <option value="long">Long — Months</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
                <input
                  type="checkbox"
                  id="regulated"
                  checked={regulated}
                  onChange={(e) => setRegulated(e.target.checked)}
                  className="w-4 h-4 rounded border-[#eceae6] text-[#c45d3a] focus:ring-[#c45d3a]"
                />
                <label htmlFor="regulated" className="text-sm font-inter text-[#2a1810]">
                  This is a regulated or compliance-heavy industry
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
                  <Users className="w-6 h-6 text-[#2a1810]" />
                </div>
                <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">
                  Audience and trust context
                </h3>
                <p className="text-sm text-[#7a7068] font-inter">
                  Define who you are speaking to and what trust barriers they face.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Primary Audience</label>
                  <input
                    type="text"
                    value={primaryAudience}
                    onChange={(e) => setPrimaryAudience(e.target.value)}
                    placeholder="e.g. Budget-conscious car buyers"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Secondary Audience</label>
                  <input
                    type="text"
                    value={secondaryAudience}
                    onChange={(e) => setSecondaryAudience(e.target.value)}
                    placeholder="e.g. First-time vehicle owners"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Audience Sophistication</label>
                  <select
                    value={sophistication}
                    onChange={(e) => setSophistication(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select...</option>
                    {audienceSophistication.map((a) => (
                      <option key={a.value} value={a.value}>{a.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Decision Urgency</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select...</option>
                    {decisionUrgency.map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2a1810] mb-2 font-inter">Trust Barriers</label>
                <div className="flex flex-wrap gap-2">
                  {trustBarriers.map((barrier) => (
                    <button
                      key={barrier}
                      onClick={() => toggleTrustBarrier(barrier)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-colors ${
                        selectedTrustBarriers.includes(barrier)
                          ? "bg-[#c45d3a] text-white"
                          : "bg-[#faf9f7] border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810]"
                      }`}
                    >
                      {selectedTrustBarriers.includes(barrier) && <Check className="w-3 h-3" />}
                      {barrier}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Emotional State During Decision</label>
                  <select
                    value={emotionalState}
                    onChange={(e) => setEmotionalState(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  >
                    <option value="">Select...</option>
                    {emotionalStates.map((e) => (
                      <option key={e.value} value={e.value}>{e.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Main Doubt the Audience Has</label>
                  <input
                    type="text"
                    value={mainDoubt}
                    onChange={(e) => setMainDoubt(e.target.value)}
                    placeholder="e.g. Is this car reliable?"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
                  <Eye className="w-6 h-6 text-[#2a1810]" />
                </div>
                <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">
                  Brand perception
                </h3>
                <p className="text-sm text-[#7a7068] font-inter">
                  Define what the brand should feel like and what to avoid.
                </p>
              </div>

              <TagInput
                label="The brand should feel..."
                tags={shouldFeel}
                onAdd={(v) => addTag(setShouldFeel, v)}
                onRemove={(v) => removeTag(setShouldFeel, v)}
                placeholder="e.g. trustworthy, modern, approachable"
              />
              <TagInput
                label="The brand should never feel..."
                tags={shouldNeverFeel}
                onAdd={(v) => addTag(setShouldNeverFeel, v)}
                onRemove={(v) => removeTag(setShouldNeverFeel, v)}
                placeholder="e.g. cheap, aggressive, outdated"
              />
              <TagInput
                label="Competitors to avoid resembling"
                tags={competitorsAvoid}
                onAdd={(v) => addTag(setCompetitorsAvoid, v)}
                onRemove={(v) => removeTag(setCompetitorsAvoid, v)}
                placeholder="e.g. BudgetCarMart, QuickSell"
              />
              <TagInput
                label="Brands / design references admired"
                tags={referencesAdmired}
                onAdd={(v) => addTag(setReferencesAdmired, v)}
                onRemove={(v) => removeTag(setReferencesAdmired, v)}
                placeholder="e.g. Apple, Patagonia, Monocle"
              />
              <TagInput
                label="Brands / design references rejected"
                tags={referencesRejected}
                onAdd={(v) => addTag(setReferencesRejected, v)}
                onRemove={(v) => removeTag(setReferencesRejected, v)}
                placeholder="e.g. FlashyDeals, CheapAuto"
              />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
                  <Layers className="w-6 h-6 text-[#2a1810]" />
                </div>
                <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">
                  Required surfaces
                </h3>
                <p className="text-sm text-[#7a7068] font-inter">
                  Select every surface this brand needs to appear on.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {availableSurfaces.map((surface) => {
                  const selected = selectedSurfaces.includes(surface.id);
                  return (
                    <button
                      key={surface.id}
                      onClick={() => toggleSurface(surface.id)}
                      className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                        selected
                          ? "bg-[#c45d3a]/5 border-[#c45d3a] text-[#2a1810]"
                          : "bg-white border-[#eceae6] text-[#7a7068] hover:border-[#c45d3a]/30"
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                        selected ? "bg-[#c45d3a] text-white" : "bg-[#faf9f7] text-[#7a7068]"
                      }`}>
                        <i className={`${surface.icon} text-sm`} />
                      </div>
                      <span className="text-sm font-inter font-medium">{surface.label}</span>
                      {selected && <Check className="w-4 h-4 text-[#c45d3a] ml-auto shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedSurfaces.length > 0 && (
                <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
                  <div className="flex items-center gap-2 mb-2">
                    <Info className="w-4 h-4 text-[#7a7068]" />
                    <span className="text-xs font-medium text-[#2a1810] font-inter">
                      {selectedSurfaces.length} surface{selectedSurfaces.length !== 1 ? "s" : ""} selected
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7a7068] font-inter">
                    Each surface will have its own rules for layout, typography, imagery, and CTA behavior.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
                  <Zap className="w-6 h-6 text-[#c45d3a]" />
                </div>
                <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">
                  Generation preview
                </h3>
                <p className="text-sm text-[#7a7068] font-inter">
                  Review what Easel will generate before submitting.
                </p>
              </div>

              <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-5">
                <h4 className="font-inter font-semibold text-[#2a1810] mb-3 text-sm">
                  Easel will generate:
                </h4>
                <ul className="space-y-2">
                  {[
                    "Art Direction DNA",
                    "Design tokens (color, typography, spacing, grid)",
                    "Typography rules",
                    "Color behavior rules",
                    "Layout and composition rules",
                    "Image treatment guidelines",
                    "CTA system",
                    `${selectedSurfaces.length} surface rule sets`,
                    "Template generation briefs",
                    "Quality gates",
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm font-inter text-[#2a1810]">
                      <CheckCircle2 className="w-4 h-4 text-[#c45d3a] shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-white rounded-lg border border-[#eceae6] p-3">
                  <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Brand</p>
                  <p className="font-medium text-[#2a1810] font-inter">{brandName}</p>
                </div>
                <div className="bg-white rounded-lg border border-[#eceae6] p-3">
                  <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Industry</p>
                  <p className="font-medium text-[#2a1810] font-inter">{industries.find(i => i.value === industry)?.label || industry || "Not specified"}</p>
                </div>
                <div className="bg-white rounded-lg border border-[#eceae6] p-3">
                  <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Surfaces</p>
                  <p className="font-medium text-[#2a1810] font-inter">{selectedSurfaces.length} selected</p>
                </div>
                <div className="bg-white rounded-lg border border-[#eceae6] p-3">
                  <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Trust Barriers</p>
                  <p className="font-medium text-[#2a1810] font-inter">{selectedTrustBarriers.length} identified</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={goBack}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          {step < 6 ? (
            <button
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c45d3a] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#b55232] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {saving ? "Generating..." : "Generate Draft Design System"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Tag Input Component ─────────────────────────────────────
function TagInput({
  label,
  tags,
  onAdd,
  onRemove,
  placeholder,
}: {
  label: string;
  tags: string[];
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
  placeholder: string;
}) {
  const [input, setInput] = useState("");

  return (
    <div>
      <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">{label}</label>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#faf9f7] border border-[#eceae6] text-xs font-inter text-[#2a1810]"
          >
            {tag}
            <button
              onClick={() => onRemove(tag)}
              className="w-3.5 h-3.5 flex items-center justify-center rounded-sm hover:bg-[#eceae6] transition-colors"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd(input);
              setInput("");
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]"
        />
        <button
          onClick={() => { onAdd(input); setInput(""); }}
          disabled={!input.trim()}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#eceae6] hover:bg-[#faf9f7] transition-colors disabled:opacity-30"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}