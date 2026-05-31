import { useState, useCallback, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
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
  BookOpen,
  Database,
  Shield,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { ArtDirectionService } from "@/lib/easel-api";
import type { ActiveKnowledgeStatus } from "@/lib/easel-api/artDirection";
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

const GENERATION_PHASES = [
  { phase: "reading_brand", label: "Reading brand context..." },
  { phase: "selecting_knowledge", label: "Selecting active knowledge..." },
  { phase: "evaluating_surfaces", label: "Evaluating surfaces..." },
  { phase: "generating_dna", label: "Generating art direction DNA..." },
  { phase: "building_tokens", label: "Building design tokens..." },
  { phase: "creating_surfaces", label: "Creating surface rules..." },
  { phase: "creating_briefs", label: "Creating template briefs..." },
  { phase: "validating", label: "Validating output..." },
  { phase: "draft_ready", label: "Draft ready!" },
];

const stepsMeta = [
  { num: 1, label: "Brand", icon: Building2 },
  { num: 2, label: "Context", icon: Target },
  { num: 3, label: "Audience", icon: Users },
  { num: 4, label: "Perception", icon: Eye },
  { num: 5, label: "Surfaces", icon: Layers },
  { num: 6, label: "Generate", icon: Zap },
];

export default function ArtDirectionWizardPage() {
  const navigate = useNavigate();
  const { organizationId } = useAuthGuard();
  const { config } = useBrandConfig();
  const [step, setStep] = useState<WizardStep>(1);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generationPhase, setGenerationPhase] = useState(0);
  const [knowledgeStatus, setKnowledgeStatus] = useState<ActiveKnowledgeStatus | null>(null);
  const [loadingKnowledge, setLoadingKnowledge] = useState(false);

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

  // Load knowledge status when reaching step 6
  useEffect(() => {
    if (step === 6 && organizationId && !knowledgeStatus) {
      setLoadingKnowledge(true);
      ArtDirectionService.getActiveKnowledgeStatus(String(organizationId)).then(({ data }) => {
        setKnowledgeStatus(data);
        setLoadingKnowledge(false);
      });
    }
  }, [step, organizationId, knowledgeStatus]);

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
    setGenerating(true);
    setError(null);
    setGenerationPhase(0);

    // Animate through phases
    const phaseInterval = setInterval(() => {
      setGenerationPhase((p) => {
        if (p < GENERATION_PHASES.length - 2) return p + 1;
        return p;
      });
    }, 2200);

    const orgId = organizationId ? String(organizationId) : "org_001";

    const { data, error: err } = await ArtDirectionService.generateBrandDesignSystem({
      organizationId: orgId,
      brandId: "brand_default",
      name: `${brandName} — Art Direction`,
      onboardingInput: {
        brandName,
        industry,
        subIndustry,
        businessModel,
        marketPosition,
        pricePosition,
        salesCycle,
        regulated,
        primaryAudience,
        secondaryAudience,
        sophistication,
        selectedTrustBarriers,
        emotionalState,
        urgency,
        mainDoubt,
        shouldFeel,
        shouldNeverFeel,
        competitorsAvoid,
        referencesAdmired,
        referencesRejected,
      },
      requiredSurfaces: selectedSurfaces,
      preferredReferenceSchools: referencesAdmired.length > 0 ? referencesAdmired : undefined,
      excludedReferenceSchools: referencesRejected.length > 0 ? referencesRejected : undefined,
    });

    clearInterval(phaseInterval);
    setGenerationPhase(GENERATION_PHASES.length - 1);

    setGenerating(false);

    if (err) {
      setError(err);
    } else if (data?.brandDesignSystemId) {
      setTimeout(() => {
        navigate(`/studio/art-direction/${data.brandDesignSystemId}`);
      }, 800);
    }
  };

  const riskLevel =
    regulated || selectedTrustBarriers.includes("Fear of fraud or scams") || selectedTrustBarriers.includes("Concern about quality")
      ? "high"
      : selectedTrustBarriers.length > 2 ? "medium" : "low";

  return (
    <div className="min-h-screen bg-paper font-inter">
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to Art Direction
          </Link>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-md bg-[#2a1810] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-garamond text-xl font-semibold text-[#2a1810]">
                Generate Brand Design System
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
          <div className="flex items-center gap-1 mt-3 flex-wrap">
            {stepsMeta.map((s) => (
              <button
                key={s.num}
                onClick={() => !generating && setStep(s.num as WizardStep)}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-inter font-medium transition-colors cursor-pointer ${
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
            <div>
              <p className="text-sm text-red-700 font-inter font-medium">Generation failed</p>
              <p className="text-xs text-red-600 font-inter mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Generation progress overlay */}
        {generating && (
          <div className="mb-4 p-5 rounded-lg bg-[#2a1810] text-white">
            <div className="flex items-center gap-3 mb-4">
              <Loader2 className="w-5 h-5 animate-spin" />
              <h3 className="font-garamond text-lg font-semibold">
                Generating from active knowledge...
              </h3>
            </div>
            <div className="space-y-2">
              {GENERATION_PHASES.map((p, idx) => (
                <div
                  key={p.phase}
                  className={`flex items-center gap-2 text-sm font-inter transition-opacity ${
                    idx < generationPhase ? "opacity-50" :
                    idx === generationPhase ? "opacity-100" : "opacity-20"
                  }`}
                >
                  {idx < generationPhase ? (
                    <CheckCircle2 className="w-4 h-4 text-[#c45d3a]" />
                  ) : idx === generationPhase ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#c45d3a]" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-white/20" />
                  )}
                  {p.label}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-white/50 font-inter mt-4">
              This takes 20–90 seconds depending on knowledge base size.
            </p>
          </div>
        )}

        {/* Step content */}
        <div className="bg-white rounded-lg border border-[#eceae6] p-6">
          {step === 1 && (
            <Step1Brand
              brandName={brandName}
              hasBrandAssets={hasBrandAssets}
              hasRulebook={hasRulebook}
              hasSourcePacks={hasSourcePacks}
              organizationId={organizationId ? String(organizationId) : undefined}
            />
          )}
          {step === 2 && (
            <Step2Context
              industry={industry} setIndustry={setIndustry}
              subIndustry={subIndustry} setSubIndustry={setSubIndustry}
              businessModel={businessModel} setBusinessModel={setBusinessModel}
              marketPosition={marketPosition} setMarketPosition={setMarketPosition}
              pricePosition={pricePosition} setPricePosition={setPricePosition}
              salesCycle={salesCycle} setSalesCycle={setSalesCycle}
              regulated={regulated} setRegulated={setRegulated}
            />
          )}
          {step === 3 && (
            <Step3Audience
              primaryAudience={primaryAudience} setPrimaryAudience={setPrimaryAudience}
              secondaryAudience={secondaryAudience} setSecondaryAudience={setSecondaryAudience}
              sophistication={sophistication} setSophistication={setSophistication}
              selectedTrustBarriers={selectedTrustBarriers} toggleTrustBarrier={toggleTrustBarrier}
              emotionalState={emotionalState} setEmotionalState={setEmotionalState}
              urgency={urgency} setUrgency={setUrgency}
              mainDoubt={mainDoubt} setMainDoubt={setMainDoubt}
            />
          )}
          {step === 4 && (
            <Step4Perception
              shouldFeel={shouldFeel} setShouldFeel={setShouldFeel}
              shouldNeverFeel={shouldNeverFeel} setShouldNeverFeel={setShouldNeverFeel}
              competitorsAvoid={competitorsAvoid} setCompetitorsAvoid={setCompetitorsAvoid}
              referencesAdmired={referencesAdmired} setReferencesAdmired={setReferencesAdmired}
              referencesRejected={referencesRejected} setReferencesRejected={setReferencesRejected}
              addTag={addTag} removeTag={removeTag}
            />
          )}
          {step === 5 && (
            <Step5Surfaces
              selectedSurfaces={selectedSurfaces}
              toggleSurface={toggleSurface}
            />
          )}
          {step === 6 && (
            <Step6Generate
              brandName={brandName}
              industry={industry}
              selectedSurfaces={selectedSurfaces}
              selectedTrustBarriers={selectedTrustBarriers}
              referencesAdmired={referencesAdmired}
              riskLevel={riskLevel}
              knowledgeStatus={knowledgeStatus}
              loadingKnowledge={loadingKnowledge}
              organizationId={organizationId ? String(organizationId) : undefined}
            />
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={goBack}
            disabled={step === 1 || generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          {step < 6 ? (
            <button
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={generating || (knowledgeStatus !== null && !knowledgeStatus?.hasKnowledge)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c45d3a] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#b55232] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {generating ? "Generating..." : "Generate Draft Design System"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Step 1: Brand ────────────────────────────────────────────
function Step1Brand({
  brandName, hasBrandAssets, hasRulebook, hasSourcePacks, organizationId,
}: {
  brandName: string;
  hasBrandAssets: boolean;
  hasRulebook: boolean;
  hasSourcePacks: boolean;
  organizationId?: string;
}) {
  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
          <Building2 className="w-6 h-6 text-[#2a1810]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">Select brand</h3>
        <p className="text-sm text-[#7a7068] font-inter">Review existing brand assets before creating the design system.</p>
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
          {[
            { label: "Assets", found: hasBrandAssets },
            { label: "Rulebook", found: hasRulebook },
            { label: "Source Packs", found: hasSourcePacks },
          ].map((item) => (
            <div key={item.label} className="bg-white rounded-md border border-[#eceae6] p-2">
              <p className="text-[10px] text-[#7a7068] font-inter">{item.label}</p>
              <p className={`text-sm font-medium font-inter ${item.found ? "text-green-600" : "text-[#7a7068]"}`}>
                {item.found ? "Found" : "None"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {!organizationId && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 font-inter">Create an organization first to generate a brand design system.</p>
        </div>
      )}
    </div>
  );
}

// ─── Step 2: Context ──────────────────────────────────────────
function Step2Context({
  industry, setIndustry, subIndustry, setSubIndustry, businessModel, setBusinessModel,
  marketPosition, setMarketPosition, pricePosition, setPricePosition, salesCycle, setSalesCycle,
  regulated, setRegulated,
}: {
  industry: string; setIndustry: (v: string) => void;
  subIndustry: string; setSubIndustry: (v: string) => void;
  businessModel: string; setBusinessModel: (v: string) => void;
  marketPosition: string; setMarketPosition: (v: string) => void;
  pricePosition: string; setPricePosition: (v: string) => void;
  salesCycle: string; setSalesCycle: (v: string) => void;
  regulated: boolean; setRegulated: (v: boolean) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
          <Target className="w-6 h-6 text-[#2a1810]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">Business context</h3>
        <p className="text-sm text-[#7a7068] font-inter">Industry is context, not visual destiny. It helps the engine understand constraints.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Industry</label>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select industry...</option>
            {industries.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Sub-industry</label>
          <input type="text" value={subIndustry} onChange={(e) => setSubIndustry(e.target.value)} placeholder="e.g. Used car marketplace" className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Business Model</label>
          <select value={businessModel} onChange={(e) => setBusinessModel(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select model...</option>
            {businessModels.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Market Position</label>
          <input type="text" value={marketPosition} onChange={(e) => setMarketPosition(e.target.value)} placeholder="e.g. Trust-led marketplace utility" className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Price Position</label>
          <select value={pricePosition} onChange={(e) => setPricePosition(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select...</option>
            <option value="budget">Budget / Accessible</option>
            <option value="mid">Mid-market</option>
            <option value="premium">Premium</option>
            <option value="luxury">Luxury</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Sales Cycle</label>
          <select value={salesCycle} onChange={(e) => setSalesCycle(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select...</option>
            <option value="impulse">Impulse — Minutes</option>
            <option value="short">Short — Days</option>
            <option value="medium">Medium — Weeks</option>
            <option value="long">Long — Months</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
        <input type="checkbox" id="regulated" checked={regulated} onChange={(e) => setRegulated(e.target.checked)} className="w-4 h-4 rounded border-[#eceae6] text-[#c45d3a] focus:ring-[#c45d3a]" />
        <label htmlFor="regulated" className="text-sm font-inter text-[#2a1810] cursor-pointer">This is a regulated or compliance-heavy industry</label>
      </div>
    </div>
  );
}

// ─── Step 3: Audience ─────────────────────────────────────────
function Step3Audience({
  primaryAudience, setPrimaryAudience, secondaryAudience, setSecondaryAudience,
  sophistication, setSophistication, selectedTrustBarriers, toggleTrustBarrier,
  emotionalState, setEmotionalState, urgency, setUrgency, mainDoubt, setMainDoubt,
}: {
  primaryAudience: string; setPrimaryAudience: (v: string) => void;
  secondaryAudience: string; setSecondaryAudience: (v: string) => void;
  sophistication: string; setSophistication: (v: string) => void;
  selectedTrustBarriers: string[]; toggleTrustBarrier: (v: string) => void;
  emotionalState: string; setEmotionalState: (v: string) => void;
  urgency: string; setUrgency: (v: string) => void;
  mainDoubt: string; setMainDoubt: (v: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
          <Users className="w-6 h-6 text-[#2a1810]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">Audience and trust context</h3>
        <p className="text-sm text-[#7a7068] font-inter">Define who you are speaking to and what trust barriers they face.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Primary Audience</label>
          <input type="text" value={primaryAudience} onChange={(e) => setPrimaryAudience(e.target.value)} placeholder="e.g. Budget-conscious car buyers" className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Secondary Audience</label>
          <input type="text" value={secondaryAudience} onChange={(e) => setSecondaryAudience(e.target.value)} placeholder="e.g. First-time vehicle owners" className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Audience Sophistication</label>
          <select value={sophistication} onChange={(e) => setSophistication(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select...</option>
            {audienceSophistication.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Decision Urgency</label>
          <select value={urgency} onChange={(e) => setUrgency(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select...</option>
            {decisionUrgency.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#2a1810] mb-2 font-inter">Trust Barriers</label>
        <div className="flex flex-wrap gap-2">
          {trustBarriers.map((barrier) => (
            <button key={barrier} onClick={() => toggleTrustBarrier(barrier)} className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-colors cursor-pointer ${selectedTrustBarriers.includes(barrier) ? "bg-[#c45d3a] text-white" : "bg-[#faf9f7] border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810]"}`}>
              {selectedTrustBarriers.includes(barrier) && <Check className="w-3 h-3" />}
              {barrier}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Emotional State</label>
          <select value={emotionalState} onChange={(e) => setEmotionalState(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]">
            <option value="">Select...</option>
            {emotionalStates.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Main Doubt</label>
          <input type="text" value={mainDoubt} onChange={(e) => setMainDoubt(e.target.value)} placeholder="e.g. Is this car reliable?" className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]" />
        </div>
      </div>
    </div>
  );
}

// ─── Step 4: Perception ───────────────────────────────────────
function Step4Perception({
  shouldFeel, setShouldFeel, shouldNeverFeel, setShouldNeverFeel,
  competitorsAvoid, setCompetitorsAvoid, referencesAdmired, setReferencesAdmired,
  referencesRejected, setReferencesRejected, addTag, removeTag,
}: {
  shouldFeel: string[]; setShouldFeel: React.Dispatch<React.SetStateAction<string[]>>;
  shouldNeverFeel: string[]; setShouldNeverFeel: React.Dispatch<React.SetStateAction<string[]>>;
  competitorsAvoid: string[]; setCompetitorsAvoid: React.Dispatch<React.SetStateAction<string[]>>;
  referencesAdmired: string[]; setReferencesAdmired: React.Dispatch<React.SetStateAction<string[]>>;
  referencesRejected: string[]; setReferencesRejected: React.Dispatch<React.SetStateAction<string[]>>;
  addTag: (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => void;
  removeTag: (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
          <Eye className="w-6 h-6 text-[#2a1810]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">Brand perception</h3>
        <p className="text-sm text-[#7a7068] font-inter">Define what the brand should feel like and what to avoid.</p>
      </div>

      <TagInput label="The brand should feel..." tags={shouldFeel} onAdd={(v) => addTag(setShouldFeel, v)} onRemove={(v) => removeTag(setShouldFeel, v)} placeholder="e.g. trustworthy, modern, approachable" />
      <TagInput label="The brand should never feel..." tags={shouldNeverFeel} onAdd={(v) => addTag(setShouldNeverFeel, v)} onRemove={(v) => removeTag(setShouldNeverFeel, v)} placeholder="e.g. cheap, aggressive, outdated" />
      <TagInput label="Competitors to avoid resembling" tags={competitorsAvoid} onAdd={(v) => addTag(setCompetitorsAvoid, v)} onRemove={(v) => removeTag(setCompetitorsAvoid, v)} placeholder="e.g. BudgetCarMart, QuickSell" />
      <TagInput label="Brands / design references admired" tags={referencesAdmired} onAdd={(v) => addTag(setReferencesAdmired, v)} onRemove={(v) => removeTag(setReferencesAdmired, v)} placeholder="e.g. Apple, Patagonia, Monocle" />
      <TagInput label="Brands / design references rejected" tags={referencesRejected} onAdd={(v) => addTag(setReferencesRejected, v)} onRemove={(v) => removeTag(setReferencesRejected, v)} placeholder="e.g. FlashyDeals, CheapAuto" />
    </div>
  );
}

// ─── Step 5: Surfaces ─────────────────────────────────────────
function Step5Surfaces({
  selectedSurfaces, toggleSurface,
}: { selectedSurfaces: string[]; toggleSurface: (id: string) => void }) {
  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
          <Layers className="w-6 h-6 text-[#2a1810]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">Required surfaces</h3>
        <p className="text-sm text-[#7a7068] font-inter">Select every surface this brand needs to appear on.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {availableSurfaces.map((surface) => {
          const selected = selectedSurfaces.includes(surface.id);
          return (
            <button key={surface.id} onClick={() => toggleSurface(surface.id)} className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${selected ? "bg-[#c45d3a]/5 border-[#c45d3a] text-[#2a1810]" : "bg-white border-[#eceae6] text-[#7a7068] hover:border-[#c45d3a]/30"}`}>
              <div className={`w-8 h-8 flex items-center justify-center rounded-md shrink-0 ${selected ? "bg-[#c45d3a] text-white" : "bg-[#faf9f7] text-[#7a7068]"}`}>
                <i className={`${surface.icon} text-sm`} />
              </div>
              <span className="text-sm font-inter font-medium">{surface.label}</span>
              {selected && <Check className="w-4 h-4 text-[#c45d3a] ml-auto shrink-0" />}
            </button>
          );
        })}
      </div>

      {selectedSurfaces.length > 0 && (
        <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-center gap-2">
          <Info className="w-4 h-4 text-[#7a7068]" />
          <p className="text-xs font-inter text-[#7a7068]">
            <span className="text-[#2a1810] font-medium">{selectedSurfaces.length} surface{selectedSurfaces.length !== 1 ? "s" : ""} selected.</span>{" "}
            Each will get its own layout, typography, imagery, and CTA rules.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Step 6: Generate ─────────────────────────────────────────
function Step6Generate({
  brandName, industry, selectedSurfaces, selectedTrustBarriers, referencesAdmired,
  riskLevel, knowledgeStatus, loadingKnowledge, organizationId,
}: {
  brandName: string;
  industry: string;
  selectedSurfaces: string[];
  selectedTrustBarriers: string[];
  referencesAdmired: string[];
  riskLevel: string;
  knowledgeStatus: ActiveKnowledgeStatus | null;
  loadingKnowledge: boolean;
  organizationId?: string;
}) {
  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-[#faf9f7] flex items-center justify-center mx-auto mb-3">
          <Zap className="w-6 h-6 text-[#c45d3a]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-1">Generation preview</h3>
        <p className="text-sm text-[#7a7068] font-inter">Review what the engine will use before generating the draft.</p>
      </div>

      {/* Active knowledge status */}
      {loadingKnowledge && (
        <div className="p-4 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#c45d3a]" />
          <p className="text-sm text-[#7a7068] font-inter">Checking active knowledge...</p>
        </div>
      )}

      {knowledgeStatus && !loadingKnowledge && (
        <div className={`p-4 rounded-lg border ${knowledgeStatus.hasKnowledge ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
          <div className="flex items-center gap-2 mb-2">
            <Database className={`w-4 h-4 ${knowledgeStatus.hasKnowledge ? "text-emerald-600" : "text-amber-600"}`} />
            <span className={`text-sm font-inter font-medium ${knowledgeStatus.hasKnowledge ? "text-emerald-800" : "text-amber-800"}`}>
              {knowledgeStatus.hasKnowledge ? "Active knowledge available" : "No active knowledge"}
            </span>
          </div>
          {knowledgeStatus.hasKnowledge ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
              {[
                { label: "Reference Schools", count: knowledgeStatus.referenceSchoolCount },
                { label: "Surface Systems", count: knowledgeStatus.surfaceSystemCount },
                { label: "Taxonomies", count: knowledgeStatus.taxonomyCount },
                { label: "Specimens", count: knowledgeStatus.specimenCount },
                { label: "Schemas", count: knowledgeStatus.schemaCount },
                { label: "Examples", count: knowledgeStatus.exampleCount },
              ].map((item) => (
                <div key={item.label} className="bg-white rounded-md border border-emerald-200 p-2 text-center">
                  <p className="text-[10px] text-[#7a7068] font-inter">{item.label}</p>
                  <p className="text-sm font-medium text-[#2a1810] font-inter">{item.count}</p>
                </div>
              ))}
            </div>
          ) : (
            <div>
              <p className="text-sm text-amber-800 font-inter mb-2">
                No active art direction knowledge is available. Upload, map, review, and activate a research pack first.
              </p>
              <Link
                to="/studio/art-direction/research-packs"
                className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-medium hover:underline"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Go to Research Packs
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Generation summary */}
      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-5">
        <h4 className="font-inter font-semibold text-[#2a1810] mb-3 text-sm">The engine will generate:</h4>
        <ul className="space-y-2">
          {[
            "Art Direction DNA (reference school selection + rationale)",
            "Design tokens (color, typography, spacing, grid, motion)",
            `Typography system (8 roles)`,
            `Color system (10 semantic tokens)`,
            "Layout and composition rules",
            "Image treatment guidelines",
            "CTA system with intent mapping",
            `${selectedSurfaces.length} surface rule sets`,
            "Template generation briefs",
            "Quality gates and accessibility requirements",
          ].map((item, i) => (
            <li key={i} className="flex items-center gap-2 text-sm font-inter text-[#2a1810]">
              <CheckCircle2 className="w-4 h-4 text-[#c45d3a] shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* Summary grid */}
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
          <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Risk Profile</p>
          <p className={`font-medium font-inter ${riskLevel === "high" ? "text-red-600" : riskLevel === "medium" ? "text-amber-600" : "text-green-600"}`}>
            {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)}
          </p>
        </div>
        {referencesAdmired.length > 0 && (
          <div className="bg-white rounded-lg border border-[#eceae6] p-3 col-span-full">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Preferred Reference Schools</p>
            <p className="font-medium text-[#2a1810] font-inter">{referencesAdmired.join(", ")}</p>
          </div>
        )}
      </div>

      {/* Human review notice */}
      <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2">
        <Shield className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-medium text-[#2a1810] font-inter">Human review required</p>
          <p className="text-[11px] text-[#7a7068] font-inter mt-0.5">
            The generated system will be stored as a draft. It cannot guide templates or canvas behavior until reviewed and approved.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Tag Input ───────────────────────────────────────────────
function TagInput({ label, tags, onAdd, onRemove, placeholder }: {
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
          <span key={tag} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#faf9f7] border border-[#eceae6] text-xs font-inter text-[#2a1810]">
            {tag}
            <button onClick={() => onRemove(tag)} className="w-3.5 h-3.5 flex items-center justify-center rounded-sm hover:bg-[#eceae6] transition-colors cursor-pointer">
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAdd(input); setInput(""); } }} placeholder={placeholder} className="flex-1 px-3 py-2 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a]" />
        <button onClick={() => { onAdd(input); setInput(""); }} disabled={!input.trim()} className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#eceae6] hover:bg-[#faf9f7] transition-colors disabled:opacity-30 cursor-pointer">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}