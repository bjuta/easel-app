import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Shield,
  Palette,
  Type,
  Layout,
  Image,
  Play,
  MousePointerClick,
  Layers,
  FileText,
  Eye,
  Sparkles,
  ChevronRight,
  Send,
  Ban,
  Check,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { ArtDirectionService } from "@/lib/easel-api";
import type { BrandDesignSystem } from "@/lib/easel-api/artDirection";

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  draft: { label: "Draft", color: "bg-amber-100 text-amber-800", icon: Clock },
  needs_review: { label: "Needs Review", color: "bg-orange-100 text-orange-800", icon: AlertCircle },
  approved: { label: "Approved", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle },
  outdated: { label: "Outdated", color: "bg-gray-100 text-gray-800", icon: RefreshCw },
};

const tabs = [
  { id: "overview", label: "Overview", icon: Eye },
  { id: "dna", label: "DNA", icon: Sparkles },
  { id: "tokens", label: "Tokens", icon: Palette },
  { id: "typography", label: "Typography", icon: Type },
  { id: "color", label: "Color", icon: Palette },
  { id: "layout", label: "Layout", icon: Layout },
  { id: "imagery", label: "Imagery", icon: Image },
  { id: "motion", label: "Motion", icon: Play },
  { id: "cta", label: "CTA", icon: MousePointerClick },
  { id: "surfaces", label: "Surfaces", icon: Layers },
  { id: "templates", label: "Templates", icon: FileText },
  { id: "quality", label: "Quality Gates", icon: Shield },
  { id: "review", label: "Review", icon: CheckCircle2 },
];

export default function ArtDirectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { organizationId } = useAuthGuard();
  const [system, setSystem] = useState<BrandDesignSystem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      const { data, error: err } = await ArtDirectionService.getBrandDesignSystem(id);
      if (err) setError(err);
      else setSystem(data);
      setLoading(false);
    }
    load();
  }, [id]);

  const handleReview = async (action: "approve" | "reject" | "submit") => {
    if (!id) return;
    setReviewing(true);
    let result;
    if (action === "submit") {
      result = await ArtDirectionService.submitBrandDesignSystemForReview(id);
    } else if (action === "approve") {
      result = await ArtDirectionService.approveBrandDesignSystem(id);
    } else {
      result = await ArtDirectionService.rejectBrandDesignSystem(id);
    }
    if (result.data) {
      setSystem(result.data);
    }
    setReviewing(false);
    setReviewNote("");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-[#c45d3a] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#7a7068]">Loading design system...</p>
        </div>
      </div>
    );
  }

  if (!system) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
          <p className="text-sm text-red-700">Design system not found.</p>
        </div>
      </div>
    );
  }

  const status = statusConfig[system.status] || statusConfig.draft;
  const StatusIcon = status.icon;

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Art Direction
          </Link>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="font-garamond text-2xl font-semibold text-[#2a1810]">
                  {system.name}
                </h1>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${status.color}`}>
                  <StatusIcon className="w-3 h-3" />
                  {status.label}
                </span>
              </div>
              <p className="text-sm text-[#7a7068] font-inter">
                {system.brandSummary?.name || "Unnamed brand"} — v{system.version} —{" "}
                {Math.round(system.confidence * 100)}% confidence
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {system.status === "draft" && (
                <button
                  onClick={() => handleReview("submit")}
                  disabled={reviewing}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  {reviewing ? "Submitting..." : "Submit for Review"}
                </button>
              )}
              {system.status === "needs_review" && (
                <>
                  <button
                    onClick={() => handleReview("reject")}
                    disabled={reviewing}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <Ban className="w-4 h-4" />
                    Reject
                  </button>
                  <button
                    onClick={() => handleReview("approve")}
                    disabled={reviewing}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-inter font-medium hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <Check className="w-4 h-4" />
                    Approve
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-[#eceae6] mb-6 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {tabs.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-inter font-medium transition-colors border-b-2 whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-[#c45d3a] text-[#c45d3a]"
                      : "border-transparent text-[#7a7068] hover:text-[#2a1810]"
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-lg border border-[#eceae6] p-6">
          {activeTab === "overview" && <OverviewTab system={system} />}
          {activeTab === "dna" && <DNATab system={system} />}
          {activeTab === "tokens" && <TokensTab system={system} />}
          {activeTab === "typography" && <TypographyTab system={system} />}
          {activeTab === "color" && <ColorTab system={system} />}
          {activeTab === "layout" && <LayoutTab system={system} />}
          {activeTab === "imagery" && <ImageryTab system={system} />}
          {activeTab === "motion" && <MotionTab system={system} />}
          {activeTab === "cta" && <CTATab system={system} />}
          {activeTab === "surfaces" && <SurfacesTab system={system} />}
          {activeTab === "templates" && <TemplatesTab system={system} />}
          {activeTab === "quality" && <QualityTab system={system} />}
          {activeTab === "review" && (
            <ReviewTab
              system={system}
              reviewNote={reviewNote}
              setReviewNote={setReviewNote}
              onReview={handleReview}
              reviewing={reviewing}
            />
          )}
        </div>
      </main>
    </div>
  );
}

// ─── Overview Tab ───────────────────────────────────────────
function OverviewTab({ system }: { system: BrandDesignSystem }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-2">System Summary</h3>
        <p className="text-sm text-[#7a7068] font-inter leading-relaxed">
          This brand should feel like{" "}
          <strong className="text-[#2a1810]">{system.artDirectionDna?.coreVisualPromise || "competent clarity"}</strong>
          . The system prioritizes{" "}
          <strong className="text-[#2a1810]">{system.brandSummary?.trustNeeds?.join(", ") || "trust"}</strong>
          , structured evidence, direct CTAs, and restrained visual expression across{" "}
          <strong className="text-[#2a1810]">{Object.keys(system.surfaceRules || {}).length} surfaces</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Status</p>
          <p className="font-inter font-semibold text-[#2a1810] text-sm">{system.status.replace("_", " ")}</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Confidence</p>
          <p className="font-inter font-semibold text-[#2a1810] text-sm">{Math.round(system.confidence * 100)}%</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Surfaces</p>
          <p className="font-inter font-semibold text-[#2a1810] text-sm">{Object.keys(system.surfaceRules || {}).length}</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Templates</p>
          <p className="font-inter font-semibold text-[#2a1810] text-sm">{system.templateBriefs?.length || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Primary Direction</h4>
          <p className="text-sm text-[#7a7068] font-inter">{system.artDirectionDna?.primaryReferenceSchool || "Not set"}</p>
        </div>
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Generated From</h4>
          <p className="text-sm text-[#7a7068] font-inter">{system.brandSummary?.industry || "Industry not specified"}</p>
        </div>
      </div>
    </div>
  );
}

// ─── DNA Tab ─────────────────────────────────────────────────
function DNATab({ system }: { system: BrandDesignSystem }) {
  const dna = system.artDirectionDna;
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Art Direction DNA</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Primary Direction</h4>
          <p className="text-sm text-[#2a1810] font-inter font-medium">{dna?.primaryReferenceSchool || "Not set"}</p>
          <p className="text-xs text-[#7a7068] font-inter mt-1">{dna?.rationale || "No rationale provided"}</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Core Visual Promise</h4>
          <p className="text-sm text-[#2a1810] font-inter font-medium">{dna?.coreVisualPromise || "Not set"}</p>
        </div>
      </div>

      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Secondary Influences</h4>
        <div className="flex flex-wrap gap-2">
          {(dna?.secondaryReferenceSchools || []).map((school) => (
            <span key={school} className="px-3 py-1.5 rounded-md bg-[#c45d3a]/10 text-[#c45d3a] text-xs font-inter font-medium">
              {school}
            </span>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Forbidden Directions</h4>
        <div className="flex flex-wrap gap-2">
          {(dna?.forbiddenReferenceSchools || []).map((school) => (
            <span key={school} className="px-3 py-1.5 rounded-md bg-red-50 text-red-700 text-xs font-inter font-medium">
              {school}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">When to Break</h4>
          <p className="text-sm text-[#7a7068] font-inter">{dna?.whenToBreak || "Not specified"}</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">When Not to Break</h4>
          <p className="text-sm text-[#7a7068] font-inter">{dna?.whenNotToBreak || "Not specified"}</p>
        </div>
      </div>

      {dna?.risks && dna.risks.length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Risks</h4>
          <ul className="space-y-1">
            {dna.risks.map((risk, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#7a7068] font-inter">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                {risk}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Tokens Tab ──────────────────────────────────────────────
function TokensTab({ system }: { system: BrandDesignSystem }) {
  const tokens = system.tokens || {};
  const categories = [
    { key: "color", label: "Color Palette" },
    { key: "typography", label: "Typography Scale" },
    { key: "spacing", label: "Spacing Scale" },
    { key: "grid", label: "Grid System" },
    { key: "radius", label: "Border Radius" },
    { key: "stroke", label: "Stroke Width" },
    { key: "shadow", label: "Shadow / Elevation" },
    { key: "motion", label: "Motion" },
  ];

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Design Tokens</h3>

      {categories.map((cat) => {
        const catTokens = tokens[cat.key as keyof typeof tokens] as Record<string, { value: string; usage: string; do: string; dont: string }> | undefined;
        if (!catTokens || Object.keys(catTokens).length === 0) return null;

        return (
          <div key={cat.key}>
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-3">{cat.label}</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(catTokens).map(([name, token]) => (
                <div key={name} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-inter font-semibold text-[#2a1810] text-sm capitalize">{name}</span>
                    {cat.key === "color" && (
                      <div
                        className="w-6 h-6 rounded border border-[#eceae6]"
                        style={{ backgroundColor: token.value }}
                      />
                    )}
                  </div>
                  <p className="text-xs text-[#7a7068] font-inter mb-2">{token.value}</p>
                  <p className="text-xs text-[#7a7068] font-inter">{token.usage}</p>
                  <div className="mt-2 pt-2 border-t border-[#eceae6] grid grid-cols-2 gap-2 text-[10px] font-inter">
                    <span className="text-green-700">Do: {token.do}</span>
                    <span className="text-red-700">Don&apos;t: {token.dont}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Typography Tab ─────────────────────────────────────────
function TypographyTab({ system }: { system: BrandDesignSystem }) {
  const typeTokens = (system.tokens?.typography || {}) as Record<string, { value: string; usage: string; do: string; dont: string }>;

  const roles = [
    { id: "display", label: "Display / Headline", desc: "Campaign headlines, hero statements" },
    { id: "section", label: "Section Title", desc: "Page and section titles" },
    { id: "body", label: "Body", desc: "Primary reading text" },
    { id: "caption", label: "Caption", desc: "Image captions, metadata" },
    { id: "metadata", label: "Metadata", desc: "Timestamps, labels, small print" },
    { id: "cta", label: "CTA", desc: "Button text, links" },
    { id: "warning", label: "Warning Label", desc: "Safety and compliance text" },
    { id: "legal", label: "Legal Copy", desc: "Disclaimers, terms" },
  ];

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Typography</h3>

      <div className="space-y-3">
        {roles.map((role) => {
          const token = typeTokens[role.id];
          return (
            <div key={role.id} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-inter font-semibold text-[#2a1810] text-sm">{role.label}</h4>
                {token && <span className="text-[10px] text-[#7a7068] font-inter">{token.value}</span>}
              </div>
              <p className="text-xs text-[#7a7068] font-inter mb-2">{role.desc}</p>
              {token && (
                <div className="grid grid-cols-2 gap-2 text-[10px] font-inter">
                  <span className="text-green-700">Do: {token.do}</span>
                  <span className="text-red-700">Don&apos;t: {token.dont}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Color Tab ───────────────────────────────────────────────
function ColorTab({ system }: { system: BrandDesignSystem }) {
  const colorTokens = (system.tokens?.color || {}) as Record<string, { value: string; usage: string; do: string; dont: string; surfaceExceptions?: string[] }>;

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Color</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(colorTokens).map(([name, token]) => (
          <div key={name} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
            <div
              className="h-20 w-full border-b border-[#eceae6]"
              style={{ backgroundColor: token.value }}
            />
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-inter font-semibold text-[#2a1810] text-sm capitalize">{name}</h4>
                <span className="text-[10px] font-mono text-[#7a7068]">{token.value}</span>
              </div>
              <p className="text-xs text-[#7a7068] font-inter mb-2">{token.usage}</p>
              <div className="space-y-1 text-[10px] font-inter">
                <p className="text-green-700">Do: {token.do}</p>
                <p className="text-red-700">Don&apos;t: {token.dont}</p>
              </div>
              {token.surfaceExceptions && token.surfaceExceptions.length > 0 && (
                <div className="mt-2 pt-2 border-t border-[#eceae6]">
                  <p className="text-[10px] text-[#7a7068] font-inter">
                    Exceptions: {token.surfaceExceptions.join(", ")}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Color Philosophy</h4>
        <p className="text-sm text-[#7a7068] font-inter">
          Accent colors may support hierarchy but should not become decoration. 
          Warning colors override brand warmth when safety or compliance is involved.
        </p>
      </div>
    </div>
  );
}

// ─── Layout Tab ─────────────────────────────────────────────
function LayoutTab({ system }: { system: BrandDesignSystem }) {
  const rules = system.compositionRules || {};

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Layout</h3>

      {Object.entries(rules).map(([key, values]) => {
        if (!Array.isArray(values) || values.length === 0) return null;
        const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase());
        return (
          <div key={key}>
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">{label}</h4>
            <ul className="space-y-1.5">
              {values.map((v, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[#7a7068] font-inter">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#c45d3a] shrink-0 mt-0.5" />
                  {v}
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {/* Layout previews */}
      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-3">Layout Previews</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {["Poster", "Social", "Banner", "Brochure"].map((layout) => (
            <div key={layout} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4 text-center">
              <div className="w-full aspect-[3/4] bg-[#eceae6] rounded mb-2 flex items-center justify-center">
                <span className="text-[10px] text-[#7a7068] font-inter">{layout} layout</span>
              </div>
              <p className="text-xs font-inter font-medium text-[#2a1810]">{layout}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Imagery Tab ────────────────────────────────────────────
function ImageryTab({ system }: { system: BrandDesignSystem }) {
  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Imagery</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          { title: "Photography Style", desc: "Product in context, real-world, no heavy stock" },
          { title: "Cropping Rules", desc: "Faces visible, never cropped at joints, landscape preferred" },
          { title: "Portrait Treatment", desc: "Natural light, environmental context, candid feel" },
          { title: "Product Treatment", desc: "In-use context, clean backgrounds for technical shots" },
          { title: "Background Treatment", desc: "Subtle, contextual, never distracting from subject" },
          { title: "Illustration Rules", desc: "Minimal, iconographic only, no decorative illustrations" },
          { title: "Iconography", desc: "Line style, consistent stroke weight, monochrome" },
          { title: "Texture Rules", desc: "Subtle grain only, no heavy textures" },
        ].map((item) => (
          <div key={item.title} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-1">{item.title}</h4>
            <p className="text-xs text-[#7a7068] font-inter">{item.desc}</p>
            <div className="mt-2 pt-2 border-t border-[#eceae6] flex gap-3 text-[10px] font-inter">
              <span className="text-green-700">Use when: Content needs visual evidence</span>
              <span className="text-red-700">Avoid when: Safety or compliance content</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Motion Tab ─────────────────────────────────────────────
function MotionTab({ system }: { system: BrandDesignSystem }) {
  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Motion</h3>

      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4 mb-4">
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Motion Personality</h4>
        <p className="text-sm text-[#7a7068] font-inter">
          Subtle, deliberate, and functional. Motion should guide attention, not distract from it.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: "Allowed Transitions", items: ["Subtle fade", "Staggered reveal", "Hard cut"], color: "text-green-700" },
          { label: "Forbidden Transitions", items: ["Bouncy elastic", "Spin/rotate", "Flash/strobe"], color: "text-red-700" },
        ].map((group) => (
          <div key={group.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">{group.label}</h4>
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item} className={`text-sm font-inter ${group.color}`}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {[
          { title: "Kinetic Type Rules", desc: "Subtle entrance only, no continuous motion" },
          { title: "Video Intro Behavior", desc: "Logo fade-in, 1.5s max, no sound required" },
          { title: "Video Outro Behavior", desc: "CTA reveal, brand lockup, 2s max" },
          { title: "Logo Animation", desc: "Static preferred, subtle pulse if animated" },
          { title: "CTA Animation", desc: "Hover state only, no continuous pulse" },
          { title: "Warning Animation", desc: "No motion — static, high contrast" },
          { title: "Reduced Motion Fallback", desc: "All motion disabled, static states only" },
        ].map((item) => (
          <div key={item.title} className="bg-white rounded-lg border border-[#eceae6] p-3 flex items-center justify-between">
            <div>
              <h4 className="font-inter font-medium text-[#2a1810] text-sm">{item.title}</h4>
              <p className="text-xs text-[#7a7068] font-inter">{item.desc}</p>
            </div>
            <div className="text-[10px] text-[#7a7068] font-inter text-right">
              <p className="text-green-700">When allowed: Functional</p>
              <p className="text-red-700">When forbidden: Decorative</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── CTA Tab ────────────────────────────────────────────────
function CTATab({ system }: { system: BrandDesignSystem }) {
  const intents = (system.ctaSystem?.intents || []) as Array<{
    intent: string;
    visualTreatment: string;
    tone: string;
    placement: string;
    riskLevel: string;
    surfaceCompatibility: string[];
  }>;

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">CTA System</h3>

      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4 mb-4">
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">CTA Philosophy</h4>
        <p className="text-sm text-[#7a7068] font-inter">
          Every CTA must map to a clear intent, visual treatment, tone, placement, risk level, and surface compatibility.
        </p>
      </div>

      <div className="space-y-3">
        {intents.map((cta) => (
          <div key={cta.intent} className="bg-white rounded-lg border border-[#eceae6] p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-inter font-semibold text-[#2a1810] text-sm">{cta.intent}</h4>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${
                cta.riskLevel === "high" ? "bg-red-100 text-red-800" :
                cta.riskLevel === "medium" ? "bg-amber-100 text-amber-800" :
                "bg-green-100 text-green-800"
              }`}>
                {cta.riskLevel} risk
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#7a7068] font-inter">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#7a7068]">Treatment</span>
                <p className="text-[#2a1810]">{cta.visualTreatment}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#7a7068]">Tone</span>
                <p className="text-[#2a1810]">{cta.tone}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#7a7068]">Placement</span>
                <p className="text-[#2a1810]">{cta.placement}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#7a7068]">Surfaces</span>
                <p className="text-[#2a1810]">{cta.surfaceCompatibility.join(", ")}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Surfaces Tab ───────────────────────────────────────────
function SurfacesTab({ system }: { system: BrandDesignSystem }) {
  const surfaces = system.surfaceRules || {};

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Surface Rules</h3>

      <div className="space-y-4">
        {Object.entries(surfaces).map(([key, surface]) => {
          const s = surface as { purpose: string; brandBehavior: string; layoutRules: string[]; typographyRules: string[]; imageRules: string[]; ctaRules: string[]; do: string[]; dont: string[]; formats: string[] };
          return (
            <div key={key} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
              <div className="bg-[#faf9f7] px-4 py-3 border-b border-[#eceae6] flex items-center justify-between">
                <h4 className="font-inter font-semibold text-[#2a1810] text-sm capitalize">{key.replace("_", " ")}</h4>
                <span className="text-[10px] text-[#7a7068] font-inter">{s.formats?.join(", ")}</span>
              </div>
              <div className="p-4 space-y-3">
                <p className="text-sm text-[#7a7068] font-inter">
                  <strong className="text-[#2a1810]">Purpose:</strong> {s.purpose}
                </p>
                <p className="text-sm text-[#7a7068] font-inter">
                  <strong className="text-[#2a1810]">Behavior:</strong> {s.brandBehavior}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h5 className="text-[10px] uppercase tracking-wider text-[#7a7068] font-inter mb-1">Do</h5>
                    <ul className="space-y-1">
                      {s.do?.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-[#2a1810] font-inter">
                          <Check className="w-3 h-3 text-green-600 shrink-0 mt-0.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h5 className="text-[10px] uppercase tracking-wider text-[#7a7068] font-inter mb-1">Don&apos;t</h5>
                    <ul className="space-y-1">
                      {s.dont?.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-red-700 font-inter">
                          <Ban className="w-3 h-3 shrink-0 mt-0.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Templates Tab ──────────────────────────────────────────
function TemplatesTab({ system }: { system: BrandDesignSystem }) {
  const briefs = system.templateBriefs || [];

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Template Briefs</h3>

      <p className="text-sm text-[#7a7068] font-inter mb-4">
        These briefs bridge the system to the template library. Each one describes a template family
        that Easel can generate.
      </p>

      <div className="space-y-3">
        {briefs.map((brief) => (
          <div key={brief.id} className="bg-white rounded-lg border border-[#eceae6] p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-inter font-semibold text-[#2a1810] text-sm">{brief.name}</h4>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${
                brief.status === "ready" ? "bg-green-100 text-green-800" :
                brief.status === "generated" ? "bg-[#c45d3a]/10 text-[#c45d3a]" :
                "bg-amber-100 text-amber-800"
              }`}>
                {brief.status}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-[#7a7068] font-inter mb-2">
              <span>Surface: <strong className="text-[#2a1810]">{brief.surface}</strong></span>
              <span>Intent: <strong className="text-[#2a1810]">{brief.intent}</strong></span>
            </div>
            <p className="text-xs text-[#7a7068] font-inter mb-2">{brief.ctaBehavior}</p>
            <div className="flex flex-wrap gap-1">
              {brief.responsiveVariants?.map((v) => (
                <span key={v} className="px-2 py-0.5 rounded-md bg-[#faf9f7] border border-[#eceae6] text-[10px] font-inter text-[#7a7068]">
                  {v}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {briefs.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-[#7a7068] font-inter">No template briefs yet.</p>
        </div>
      )}

      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm">Generate Template Family</h4>
            <p className="text-xs text-[#7a7068] font-inter">
              Coming after research pack importer integration
            </p>
          </div>
          <button
            disabled
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#eceae6] text-[#7a7068] rounded-lg text-xs font-inter font-medium cursor-not-allowed whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Generate
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Quality Gates Tab ────────────────────────────────────────
function QualityTab({ system }: { system: BrandDesignSystem }) {
  const gates = system.qualityGates || {};

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Quality Gates</h3>

      <div className="space-y-4">
        <div className="bg-green-50 rounded-lg border border-green-200 p-4">
          <h4 className="font-inter font-semibold text-green-800 text-sm mb-2">Must Always</h4>
          <ul className="space-y-1">
            {(gates.mustAlways || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-green-700 font-inter">
                <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-red-50 rounded-lg border border-red-200 p-4">
          <h4 className="font-inter font-semibold text-red-800 text-sm mb-2">Must Never</h4>
          <ul className="space-y-1">
            {(gates.mustNever || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-red-700 font-inter">
                <Ban className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-amber-50 rounded-lg border border-amber-200 p-4">
          <h4 className="font-inter font-semibold text-amber-800 text-sm mb-2">Needs Human Review When</h4>
          <ul className="space-y-1">
            {(gates.needsHumanReviewWhen || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-amber-700 font-inter">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Accessibility Requirements</h4>
          <ul className="space-y-1">
            {(gates.accessibilityRequirements || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#7a7068] font-inter">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#c45d3a] shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Brand Risk Checks</h4>
          <ul className="space-y-1">
            {(gates.brandRiskChecks || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#7a7068] font-inter">
                <Shield className="w-3.5 h-3.5 text-[#c45d3a] shrink-0 mt-0.5" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ─── Review Tab ─────────────────────────────────────────────
function ReviewTab({
  system,
  reviewNote,
  setReviewNote,
  onReview,
  reviewing,
}: {
  system: BrandDesignSystem;
  reviewNote: string;
  setReviewNote: (v: string) => void;
  onReview: (action: "approve" | "reject" | "submit") => void;
  reviewing: boolean;
}) {
  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Review</h3>

      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4 mb-4">
        <div className="flex items-center gap-2 mb-2">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${
            system.status === "approved" ? "bg-green-100 text-green-800" :
            system.status === "rejected" ? "bg-red-100 text-red-800" :
            system.status === "needs_review" ? "bg-orange-100 text-orange-800" :
            "bg-amber-100 text-amber-800"
          }`}>
            {system.status === "approved" ? <CheckCircle2 className="w-3 h-3" /> :
             system.status === "rejected" ? <XCircle className="w-3 h-3" /> :
             system.status === "needs_review" ? <AlertCircle className="w-3 h-3" /> :
             <Clock className="w-3 h-3" />}
            {system.status.replace("_", " ")}
          </span>
        </div>
        <p className="text-sm text-[#7a7068] font-inter">
          Review this design system before it affects live campaigns.
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Review Notes</label>
        <textarea
          value={reviewNote}
          onChange={(e) => setReviewNote(e.target.value)}
          rows={4}
          placeholder="Add notes, feedback, or concerns..."
          className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] resize-none"
        />
      </div>

      <div className="flex items-center gap-3">
        {system.status === "draft" && (
          <button
            onClick={() => onReview("submit")}
            disabled={reviewing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            {reviewing ? "Submitting..." : "Submit for Review"}
          </button>
        )}
        {system.status === "needs_review" && (
          <>
            <button
              onClick={() => onReview("reject")}
              disabled={reviewing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Ban className="w-4 h-4" />
              Reject
            </button>
            <button
              onClick={() => onReview("approve")}
              disabled={reviewing}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-inter font-medium hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              Approve
            </button>
          </>
        )}
      </div>
    </div>
  );
}