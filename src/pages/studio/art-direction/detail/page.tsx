import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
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
  Send,
  Ban,
  Check,
  Database,
  MessageSquare,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useIsProductAdmin } from "@/hooks/useIsProductAdmin";
import { ArtDirectionService } from "@/lib/easel-api";
import type { BrandDesignSystem, SourceKnowledgeItem } from "@/lib/easel-api/artDirection";

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  draft: { label: "Draft", color: "bg-amber-100 text-amber-800", icon: Clock },
  needs_review: { label: "Needs Review", color: "bg-orange-100 text-orange-800", icon: AlertCircle },
  approved: { label: "Approved", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle },
  outdated: { label: "Outdated", color: "bg-gray-100 text-gray-800", icon: RefreshCw },
  archived: { label: "Archived", color: "bg-gray-100 text-gray-800", icon: RefreshCw },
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
  { id: "template_generation", label: "Template Generation", icon: Sparkles },
  { id: "quality", label: "Quality Gates", icon: Shield },
  { id: "source_knowledge", label: "Source Knowledge", icon: Database },
  { id: "review", label: "Review", icon: CheckCircle2 },
];

const sourceKnowledgeTypeConfig: Record<string, { label: string; color: string; icon: string }> = {
  reference_school: { label: "Reference School", color: "bg-indigo-100 text-indigo-800", icon: "ri-school-line" },
  surface_system: { label: "Surface System", color: "bg-cyan-100 text-cyan-800", icon: "ri-layout-line" },
  taxonomy: { label: "Taxonomy", color: "bg-teal-100 text-teal-800", icon: "ri-node-tree" },
  specimen: { label: "Specimen", color: "bg-rose-100 text-rose-800", icon: "ri-file-code-line" },
  constitution: { label: "Constitution", color: "bg-emerald-100 text-emerald-800", icon: "ri-book-2-line" },
  schema: { label: "Schema", color: "bg-violet-100 text-violet-800", icon: "ri-brackets-line" },
  example: { label: "Example", color: "bg-pink-100 text-pink-800", icon: "ri-image-line" },
  provenance: { label: "Provenance", color: "bg-gray-100 text-gray-800", icon: "ri-history-line" },
};

export default function ArtDirectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { organizationId } = useAuthGuard();
  const navigate = useNavigate();
  const isProductAdmin = useIsProductAdmin();
  const [system, setSystem] = useState<BrandDesignSystem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [sourceKnowledge, setSourceKnowledge] = useState<SourceKnowledgeItem[]>([]);
  const [loadingSourceKnowledge, setLoadingSourceKnowledge] = useState(false);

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

  useEffect(() => {
    if (activeTab === "source_knowledge" && id && sourceKnowledge.length === 0) {
      setLoadingSourceKnowledge(true);
      ArtDirectionService.getBrandDesignSystemSourceKnowledge(id).then(({ data }) => {
        setSourceKnowledge(data || []);
        setLoadingSourceKnowledge(false);
      });
    }
  }, [activeTab, id, sourceKnowledge.length]);

  const handleReview = async (action: "approve" | "reject" | "submit" | "request_changes") => {
    if (!id) return;
    setReviewing(true);
    let result;
    if (action === "submit") {
      result = await ArtDirectionService.submitBrandDesignSystemForReview(id);
    } else if (action === "approve") {
      result = await ArtDirectionService.approveBrandDesignSystem(id);
    } else if (action === "reject") {
      result = await ArtDirectionService.rejectBrandDesignSystem(id);
    } else {
      result = await ArtDirectionService.requestBrandDesignSystemChanges(id, reviewNote);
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
  const isGenerated = !!system.generatedAt;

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
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h1 className="font-garamond text-2xl font-semibold text-[#2a1810]">{system.name}</h1>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${status.color}`}>
                  <StatusIcon className="w-3 h-3" />
                  {status.label}
                </span>
                {isGenerated && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium bg-[#c45d3a]/10 text-[#c45d3a]">
                    <Sparkles className="w-3 h-3" />
                    AI Generated
                  </span>
                )}
              </div>
              <p className="text-sm text-[#7a7068] font-inter">
                {system.brandSummary?.name || "Unnamed brand"} — v{system.version} —{" "}
                {Math.round(system.confidence * 100)}% confidence
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {system.status === "draft" && (
                <button
                  onClick={() => handleReview("submit")}
                  disabled={reviewing}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {reviewing ? "Submitting..." : "Submit for Review"}
                </button>
              )}
              {system.status === "needs_review" && (
                <>
                  <button
                    onClick={() => handleReview("request_changes")}
                    disabled={reviewing}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-amber-300 text-sm font-inter font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Request Changes
                  </button>
                  <button
                    onClick={() => handleReview("reject")}
                    disabled={reviewing}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Ban className="w-4 h-4" />
                    Reject
                  </button>
                  <button
                    onClick={() => handleReview("approve")}
                    disabled={reviewing}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-inter font-medium hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Approve
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Generation banner */}
        {isGenerated && (
          <div className="mb-5 p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-inter font-medium text-amber-800">
                Draft generated from active knowledge. Human review required.
              </p>
              <p className="text-xs text-amber-700 font-inter mt-0.5">
                This system cannot guide templates or canvas behavior until reviewed and approved.
                Generated {system.generatedAt ? new Date(system.generatedAt).toLocaleDateString() : "recently"}.
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-[#eceae6] mb-6 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {tabs.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-inter font-medium transition-colors border-b-2 whitespace-nowrap cursor-pointer ${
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
          {activeTab === "overview" && <OverviewTab system={system} isGenerated={isGenerated} />}
          {activeTab === "dna" && <DNATab system={system} />}
          {activeTab === "tokens" && <TokensTab system={system} />}
          {activeTab === "typography" && <TypographyTab system={system} />}
          {activeTab === "color" && <ColorTab system={system} />}
          {activeTab === "layout" && <LayoutTab system={system} />}
          {activeTab === "imagery" && <ImageryTab system={system} />}
          {activeTab === "motion" && <MotionTab />}
          {activeTab === "cta" && <CTATab system={system} />}
          {activeTab === "surfaces" && <SurfacesTab system={system} />}
          {activeTab === "templates" && <TemplatesTab system={system} />}
          {activeTab === "template_generation" && (
            <TemplateGenerationTab
              system={system}
              organizationId={organizationId || ""}
              isProductAdmin={isProductAdmin}
              onGenerated={(ids) => navigate(`/studio/art-direction/template-family-drafts`)}
            />
          )}
          {activeTab === "quality" && <QualityTab system={system} />}
          {activeTab === "source_knowledge" && (
            <SourceKnowledgeTab
              system={system}
              sourceKnowledge={sourceKnowledge}
              loading={loadingSourceKnowledge}
            />
          )}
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
function OverviewTab({ system, isGenerated }: { system: BrandDesignSystem; isGenerated: boolean }) {
  const payload = system.payloadJson as Record<string, unknown> | undefined;
  const reviewFlags = payload?.reviewFlags as Array<{ category: string; severity: string; message: string; context?: string }> | undefined;
  const risks = (system.risks || []) as string[];
  const unresolvedQuestions = (system.unresolvedQuestions || []) as string[];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-2">System Summary</h3>
        <p className="text-sm text-[#7a7068] font-inter leading-relaxed">
          {isGenerated ? (
            <>Generated from active art direction knowledge. This brand should feel like{" "}
            <strong className="text-[#2a1810]">{system.artDirectionDna?.coreVisualPromise || "competent clarity"}</strong>
            . The system covers{" "}
            <strong className="text-[#2a1810]">{Object.keys(system.surfaceRules || {}).length} surfaces</strong>{" "}
            with {system.templateBriefs?.length || 0} template briefs.</>
          ) : (
            <>This brand should feel like{" "}
            <strong className="text-[#2a1810]">{system.artDirectionDna?.coreVisualPromise || "competent clarity"}</strong>
            . The system covers{" "}
            <strong className="text-[#2a1810]">{Object.keys(system.surfaceRules || {}).length} surfaces</strong>.</>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Status", value: system.status.replace("_", " ") },
          { label: "Confidence", value: `${Math.round(system.confidence * 100)}%` },
          { label: "Surfaces", value: String(Object.keys(system.surfaceRules || {}).length) },
          { label: "Templates", value: String(system.templateBriefs?.length || 0) },
        ].map((item) => (
          <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
            <p className="font-inter font-semibold text-[#2a1810] text-sm">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Review flags from AI generation */}
      {reviewFlags && reviewFlags.length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-3">Generation Flags</h4>
          <div className="space-y-2">
            {reviewFlags.map((flag, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 p-3 rounded-lg border ${
                  flag.severity === "critical" ? "bg-red-50 border-red-200" :
                  flag.severity === "warning" ? "bg-amber-50 border-amber-200" :
                  "bg-[#faf9f7] border-[#eceae6]"
                }`}
              >
                <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${
                  flag.severity === "critical" ? "text-red-500" :
                  flag.severity === "warning" ? "text-amber-500" :
                  "text-[#7a7068]"
                }`} />
                <div>
                  <span className="text-xs font-medium text-[#2a1810] font-inter">[{flag.category}] </span>
                  <span className="text-xs text-[#7a7068] font-inter">{flag.message}</span>
                  {flag.context && <p className="text-[11px] text-[#7a7068] font-inter mt-0.5">{flag.context}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risks */}
      {risks.length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Identified Risks</h4>
          <ul className="space-y-1">
            {risks.map((risk, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#7a7068] font-inter">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                {risk}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Unresolved questions */}
      {unresolvedQuestions.length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Unresolved Questions</h4>
          <ul className="space-y-1">
            {unresolvedQuestions.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#7a7068] font-inter">
                <Info className="w-3.5 h-3.5 text-[#c45d3a] shrink-0 mt-0.5" />
                {q}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Primary Direction</h4>
          <p className="text-sm text-[#7a7068] font-inter">{system.artDirectionDna?.primaryReferenceSchool || "Not set"}</p>
        </div>
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Industry Context</h4>
          <p className="text-sm text-[#7a7068] font-inter">{system.brandSummary?.industry || "Not specified"}</p>
        </div>
      </div>

      {isGenerated && system.requiresHumanApproval && (
        <div className="p-4 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-3">
          <Shield className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-[#2a1810] font-inter">Human approval required</p>
            <p className="text-xs text-[#7a7068] font-inter mt-0.5">
              This system is a draft generated from active knowledge. It will not affect brand system generation, template matching, canvas rules, or AI prompt context until reviewed and approved.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Source Knowledge Tab ────────────────────────────────────
function SourceKnowledgeTab({
  system,
  sourceKnowledge,
  loading,
}: {
  system: BrandDesignSystem;
  sourceKnowledge: SourceKnowledgeItem[];
  loading: boolean;
}) {
  const provenance = system.provenanceJson as Record<string, unknown> | undefined;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Source Knowledge Used</h3>
        <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2 mb-4">
          <Info className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
          <p className="text-xs text-[#7a7068] font-inter">
            Shows which activated knowledge records informed this brand design system. Approving items here does NOT activate them.
          </p>
        </div>
      </div>

      {/* Provenance */}
      {provenance && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Generator Version", value: String(provenance.generatorVersion || "—") },
            { label: "Prompt Version", value: String(provenance.promptVersion || "—") },
            { label: "Provider", value: String(provenance.provider || "—") },
            { label: "Model", value: String(provenance.model || "—") },
          ].map((item) => (
            <div key={item.label} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-3">
              <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">{item.label}</p>
              <p className="text-sm font-mono text-[#2a1810]">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Missing surfaces */}
      {provenance?.missingSurfaces && (provenance.missingSurfaces as string[]).length > 0 && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-medium text-amber-800 font-inter">Missing Surface Systems</span>
          </div>
          <p className="text-xs text-amber-700 font-inter mb-2">
            These surfaces were requested but do not have active surface system records. The engine still generated the system but flagged them for review.
          </p>
          <div className="flex flex-wrap gap-2">
            {(provenance.missingSurfaces as string[]).map((s) => (
              <span key={s} className="px-2 py-1 rounded-md bg-amber-100 text-amber-800 text-xs font-inter font-medium">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Knowledge items */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 text-[#c45d3a] animate-spin" />
        </div>
      )}

      {!loading && sourceKnowledge.length === 0 && (
        <div className="text-center py-12">
          <Database className="w-10 h-10 text-[#7a7068] mx-auto mb-3" />
          <p className="text-sm text-[#7a7068] font-inter">No source knowledge provenance recorded.</p>
          <p className="text-xs text-[#7a7068] font-inter mt-1">This system may have been created manually, not via AI generation.</p>
        </div>
      )}

      {!loading && sourceKnowledge.length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-3">
            Knowledge Records Used ({sourceKnowledge.length})
          </h4>
          <div className="space-y-3">
            {sourceKnowledge.map((item, i) => {
              const typeConf = sourceKnowledgeTypeConfig[item.type] || sourceKnowledgeTypeConfig.provenance;
              return (
                <div key={i} className="bg-white rounded-lg border border-[#eceae6] p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 flex items-center justify-center rounded-md bg-[#faf9f7] shrink-0">
                        <i className={`${typeConf.icon} text-sm text-[#2a1810]`} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-inter font-semibold text-[#2a1810] text-sm truncate">{item.name}</p>
                        <p className="text-[10px] text-[#7a7068] font-mono">{item.id}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium shrink-0 ${typeConf.color}`}>
                      {typeConf.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-[#7a7068] font-inter">
                    <span><span className="font-medium text-[#2a1810]">Version:</span> {item.version}</span>
                    <span><span className="font-medium text-[#2a1810]">Relevance:</span> {item.relevance}</span>
                  </div>
                  {item.fieldsUsed && item.fieldsUsed.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {item.fieldsUsed.map((field) => (
                        <span key={field} className="px-1.5 py-0.5 rounded-sm bg-[#faf9f7] border border-[#eceae6] text-[10px] font-mono text-[#7a7068]">{field}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DNA Tab ─────────────────────────────────────────────────
function DNATab({ system }: { system: BrandDesignSystem }) {
  const dna = system.artDirectionDna as Record<string, unknown>;
  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Art Direction DNA</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Primary Direction</h4>
          <p className="text-sm text-[#2a1810] font-inter font-medium">{String(dna?.primaryReferenceSchool || "Not set")}</p>
          <p className="text-xs text-[#7a7068] font-inter mt-1">{String(dna?.rationale || "No rationale provided")}</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Core Visual Promise</h4>
          <p className="text-sm text-[#2a1810] font-inter font-medium">{String(dna?.coreVisualPromise || "Not set")}</p>
        </div>
      </div>
      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Secondary Influences</h4>
        <div className="flex flex-wrap gap-2">
          {((dna?.secondaryReferenceSchools || []) as string[]).map((school) => (
            <span key={school} className="px-3 py-1.5 rounded-md bg-[#c45d3a]/10 text-[#c45d3a] text-xs font-inter font-medium">{school}</span>
          ))}
        </div>
      </div>
      <div>
        <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Forbidden Directions</h4>
        <div className="flex flex-wrap gap-2">
          {((dna?.forbiddenReferenceSchools || []) as string[]).map((school) => (
            <span key={school} className="px-3 py-1.5 rounded-md bg-red-50 text-red-700 text-xs font-inter font-medium">{school}</span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">When to Break</h4>
          <p className="text-sm text-[#7a7068] font-inter">{String(dna?.whenToBreak || "Not specified")}</p>
        </div>
        <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">When Not to Break</h4>
          <p className="text-sm text-[#7a7068] font-inter">{String(dna?.whenNotToBreak || "Not specified")}</p>
        </div>
      </div>
      {dna?.culturalSensitivity && (
        <div className="bg-amber-50 rounded-lg border border-amber-200 p-4">
          <h4 className="font-inter font-semibold text-amber-800 text-sm mb-2">Cultural Sensitivity</h4>
          <p className="text-sm text-amber-700 font-inter">{String(dna.culturalSensitivity)}</p>
        </div>
      )}
      {dna?.risks && (dna.risks as string[]).length > 0 && (
        <div>
          <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-2">Risks</h4>
          <ul className="space-y-1">
            {(dna.risks as string[]).map((risk, i) => (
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
        const catTokens = (tokens as Record<string, unknown>)[cat.key] as Record<string, { value: string; usage: string; do: string; dont: string }> | undefined;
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
                      <div className="w-6 h-6 rounded border border-[#eceae6]" style={{ backgroundColor: token.value }} />
                    )}
                  </div>
                  <p className="text-xs text-[#7a7068] font-mono mb-1">{token.value}</p>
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
      {Object.keys(tokens as Record<string, unknown>).length === 0 && (
        <p className="text-sm text-[#7a7068] font-inter text-center py-8">No design tokens defined.</p>
      )}
    </div>
  );
}

// ─── Typography Tab ─────────────────────────────────────────
function TypographyTab({ system }: { system: BrandDesignSystem }) {
  const payload = system.payloadJson as Record<string, unknown> | undefined;
  const typSystem = payload?.typographySystem as Record<string, { value: string; usage: string; do: string; dont: string; philosophy?: string }> | undefined;
  const typeTokens = typSystem || (system.tokens as Record<string, unknown>)?.typography as Record<string, { value: string; usage: string; do: string; dont: string }> | undefined || {};
  const roles = ["display", "section", "body", "caption", "metadata", "cta", "warning", "legal"];

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Typography</h3>
      {typSystem?.philosophy && (
        <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
          <p className="text-xs font-medium text-[#2a1810] font-inter mb-1">Philosophy</p>
          <p className="text-sm text-[#7a7068] font-inter">{String(typSystem.philosophy)}</p>
        </div>
      )}
      <div className="space-y-3">
        {roles.map((role) => {
          const token = (typeTokens as Record<string, { value: string; usage: string; do: string; dont: string } | undefined>)[role];
          return (
            <div key={role} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-inter font-semibold text-[#2a1810] text-sm capitalize">{role}</h4>
                {token && <span className="text-[10px] text-[#7a7068] font-mono">{token.value}</span>}
              </div>
              {token ? (
                <>
                  <p className="text-xs text-[#7a7068] font-inter mb-2">{token.usage}</p>
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-inter">
                    <span className="text-green-700">Do: {token.do}</span>
                    <span className="text-red-700">Don&apos;t: {token.dont}</span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#7a7068] font-inter">Not defined</p>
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
  const payload = system.payloadJson as Record<string, unknown> | undefined;
  const colorSystem = payload?.colorSystem as Record<string, { value: string; usage: string; do: string; dont: string; philosophy?: string }> | undefined;
  const colorTokens = colorSystem || (system.tokens as Record<string, unknown>)?.color as Record<string, { value: string; usage: string; do: string; dont: string }> | undefined || {};

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Color</h3>
      {colorSystem?.philosophy && (
        <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
          <p className="text-xs font-medium text-[#2a1810] font-inter mb-1">Color Philosophy</p>
          <p className="text-sm text-[#7a7068] font-inter">{String(colorSystem.philosophy)}</p>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(colorTokens).filter(([k]) => k !== "philosophy").map(([name, token]) => {
          if (typeof token !== "object" || !token.value) return null;
          return (
            <div key={name} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
              <div className="h-20 w-full border-b border-[#eceae6]" style={{ backgroundColor: token.value }} />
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
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Layout Tab ─────────────────────────────────────────────
function LayoutTab({ system }: { system: BrandDesignSystem }) {
  const payload = system.payloadJson as Record<string, unknown> | undefined;
  const layoutSystem = payload?.layoutSystem as Record<string, unknown> | undefined;
  const rules = layoutSystem || system.compositionRules || {};

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Layout</h3>
      {Object.entries(rules as Record<string, unknown>).map(([key, values]) => {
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
    </div>
  );
}

// ─── Imagery Tab ────────────────────────────────────────────
function ImageryTab({ system }: { system: BrandDesignSystem }) {
  const payload = system.payloadJson as Record<string, unknown> | undefined;
  const imagerySystem = payload?.imagerySystem as Record<string, string> | undefined;

  const items = imagerySystem
    ? Object.entries(imagerySystem).map(([key, value]) => ({
        title: key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()),
        desc: value,
      }))
    : [
        { title: "Photography Style", desc: "Product in context, real-world" },
        { title: "Cropping Rules", desc: "Faces visible, never cropped at joints" },
        { title: "Portrait Treatment", desc: "Natural light, environmental context" },
      ];

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Imagery</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <div key={item.title} className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4">
            <h4 className="font-inter font-semibold text-[#2a1810] text-sm mb-1">{item.title}</h4>
            <p className="text-xs text-[#7a7068] font-inter">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Motion Tab ─────────────────────────────────────────────
function MotionTab() {
  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Motion</h3>
      <div className="text-center py-8">
        <p className="text-sm text-[#7a7068] font-inter">Motion system details will appear here when generated by the AI engine.</p>
      </div>
    </div>
  );
}

// ─── CTA Tab ────────────────────────────────────────────────
function CTATab({ system }: { system: BrandDesignSystem }) {
  const intents = (system.ctaSystem?.intents || []) as Array<{
    intent: string; visualTreatment: string; tone: string; placement: string; riskLevel: string; surfaceCompatibility: string[];
  }>;
  const philosophy = system.ctaSystem?.philosophy as string | undefined;

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">CTA System</h3>
      {philosophy && (
        <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6]">
          <p className="text-xs font-medium text-[#2a1810] font-inter mb-1">Philosophy</p>
          <p className="text-sm text-[#7a7068] font-inter">{philosophy}</p>
        </div>
      )}
      <div className="space-y-3">
        {intents.map((cta) => (
          <div key={cta.intent} className="bg-white rounded-lg border border-[#eceae6] p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-inter font-semibold text-[#2a1810] text-sm">{cta.intent}</h4>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${cta.riskLevel === "high" ? "bg-red-100 text-red-800" : cta.riskLevel === "medium" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                {cta.riskLevel} risk
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#7a7068] font-inter">
              {[["Treatment", cta.visualTreatment], ["Tone", cta.tone], ["Placement", cta.placement], ["Surfaces", cta.surfaceCompatibility?.join(", ")]].map(([label, value]) => (
                <div key={label}>
                  <span className="text-[10px] uppercase tracking-wider text-[#7a7068]">{label}</span>
                  <p className="text-[#2a1810]">{value || "—"}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
        {intents.length === 0 && <p className="text-sm text-[#7a7068] font-inter text-center py-8">No CTA intents defined.</p>}
      </div>
    </div>
  );
}

// ─── Surfaces Tab ───────────────────────────────────────────
function SurfacesTab({ system }: { system: BrandDesignSystem }) {
  const surfaces = system.surfaceRules as Record<string, { purpose: string; brandBehavior: string; do?: string[]; dont?: string[]; formats?: string[] }> || {};

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Surface Rules</h3>
      <div className="space-y-4">
        {Object.entries(surfaces).map(([key, surface]) => (
          <div key={key} className="bg-white rounded-lg border border-[#eceae6] overflow-hidden">
            <div className="bg-[#faf9f7] px-4 py-3 border-b border-[#eceae6] flex items-center justify-between">
              <h4 className="font-inter font-semibold text-[#2a1810] text-sm capitalize">{key.replace(/_/g, " ")}</h4>
              <span className="text-[10px] text-[#7a7068] font-inter">{surface.formats?.join(", ")}</span>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-sm text-[#7a7068] font-inter"><strong className="text-[#2a1810]">Purpose:</strong> {surface.purpose}</p>
              <p className="text-sm text-[#7a7068] font-inter"><strong className="text-[#2a1810]">Behavior:</strong> {surface.brandBehavior}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {surface.do && surface.do.length > 0 && (
                  <div>
                    <h5 className="text-[10px] uppercase tracking-wider text-[#7a7068] font-inter mb-1">Do</h5>
                    <ul className="space-y-1">
                      {surface.do.map((item, i) => <li key={i} className="flex items-start gap-1.5 text-xs text-[#2a1810] font-inter"><Check className="w-3 h-3 text-green-600 shrink-0 mt-0.5" />{item}</li>)}
                    </ul>
                  </div>
                )}
                {surface.dont && surface.dont.length > 0 && (
                  <div>
                    <h5 className="text-[10px] uppercase tracking-wider text-[#7a7068] font-inter mb-1">Don&apos;t</h5>
                    <ul className="space-y-1">
                      {surface.dont.map((item, i) => <li key={i} className="flex items-start gap-1.5 text-xs text-red-700 font-inter"><Ban className="w-3 h-3 shrink-0 mt-0.5" />{item}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {Object.keys(surfaces).length === 0 && <p className="text-sm text-[#7a7068] font-inter text-center py-8">No surface rules defined.</p>}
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
      <div className="space-y-3">
        {(briefs as Array<Record<string, unknown>>).map((brief, i) => (
          <div key={String(brief.id || i)} className="bg-white rounded-lg border border-[#eceae6] p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-inter font-semibold text-[#2a1810] text-sm">{String(brief.name || "Unnamed")}</h4>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${String(brief.status) === "ready" ? "bg-green-100 text-green-800" : String(brief.status) === "generated" ? "bg-[#c45d3a]/10 text-[#c45d3a]" : "bg-amber-100 text-amber-800"}`}>
                {String(brief.status || "draft")}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-[#7a7068] font-inter mb-2">
              <span>Surface: <strong className="text-[#2a1810]">{String(brief.surface || "—")}</strong></span>
              <span>Intent: <strong className="text-[#2a1810]">{String(brief.intent || "—")}</strong></span>
              {brief.ctaBehavior && <span>CTA: <strong className="text-[#2a1810]">{String(brief.ctaBehavior)}</strong></span>}
            </div>
            {brief.responsiveVariants && (
              <div className="flex flex-wrap gap-1">
                {(brief.responsiveVariants as string[]).map((v) => (
                  <span key={v} className="px-2 py-0.5 rounded-md bg-[#faf9f7] border border-[#eceae6] text-[10px] font-inter text-[#7a7068]">{v}</span>
                ))}
              </div>
            )}
          </div>
        ))}
        {briefs.length === 0 && <p className="text-sm text-[#7a7068] font-inter text-center py-8">No template briefs defined.</p>}
      </div>
    </div>
  );
}

// ─── Quality Gates Tab ────────────────────────────────────────
function QualityTab({ system }: { system: BrandDesignSystem }) {
  const gates = system.qualityGates as Record<string, string[] | undefined> || {};

  const sections = [
    { key: "mustAlways", label: "Must Always", cls: "bg-green-50 border-green-200", textCls: "text-green-800", icon: Check, iconCls: "text-green-600" },
    { key: "mustNever", label: "Must Never", cls: "bg-red-50 border-red-200", textCls: "text-red-800", icon: Ban, iconCls: "text-red-600" },
    { key: "needsHumanReviewWhen", label: "Needs Human Review When", cls: "bg-amber-50 border-amber-200", textCls: "text-amber-800", icon: AlertCircle, iconCls: "text-amber-600" },
    { key: "accessibilityRequirements", label: "Accessibility Requirements", cls: "bg-[#faf9f7] border-[#eceae6]", textCls: "text-[#2a1810]", icon: CheckCircle2, iconCls: "text-[#c45d3a]" },
    { key: "brandRiskChecks", label: "Brand Risk Checks", cls: "bg-[#faf9f7] border-[#eceae6]", textCls: "text-[#2a1810]", icon: Shield, iconCls: "text-[#c45d3a]" },
  ];

  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Quality Gates</h3>
      {sections.map((section) => {
        const items = gates[section.key] || [];
        if (items.length === 0) return null;
        const Icon = section.icon;
        return (
          <div key={section.key} className={`rounded-lg border p-4 ${section.cls}`}>
            <h4 className={`font-inter font-semibold text-sm mb-2 ${section.textCls}`}>{section.label}</h4>
            <ul className="space-y-1">
              {items.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm font-inter">
                  <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${section.iconCls}`} />
                  <span className={section.textCls}>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// ─── Template Generation Tab ────────────────────────────────
function TemplateGenerationTab({
  system,
  organizationId,
  isProductAdmin,
  onGenerated,
}: {
  system: BrandDesignSystem;
  organizationId: string;
  isProductAdmin: boolean;
  onGenerated: (ids: string[]) => void;
}) {
  const [generating, setGenerating] = useState(false);
  const [genResult, setGenResult] = useState<{ draftCount: number; ids: string[] } | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [selectedBriefIds, setSelectedBriefIds] = useState<Set<string>>(new Set());
  const [selectedSurfaces, setSelectedSurfaces] = useState<string[]>([]);
  const [selectedIntents, setSelectedIntents] = useState<string[]>([]);

  const isApproved = system.status === "approved" || system.reviewStatus === "approved";
  const briefs = (system.templateBriefs || []) as Array<Record<string, unknown>>;

  // Unique surfaces and intents from briefs
  const surfaces = Array.from(new Set(briefs.map((b) => String(b.surface || "")).filter(Boolean)));
  const intents = Array.from(new Set(briefs.map((b) => String(b.intent || "")).filter(Boolean)));

  const handleSelectBrief = (briefId: string) => {
    setSelectedBriefIds((prev) => {
      const next = new Set(prev);
      if (next.has(briefId)) next.delete(briefId);
      else next.add(briefId);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedBriefIds.size === briefs.length) {
      setSelectedBriefIds(new Set());
    } else {
      setSelectedBriefIds(new Set(briefs.map((b) => String(b.id || ""))));
    }
  };

  const handleGenerate = async () => {
    if (!isApproved || !isProductAdmin) return;
    setGenerating(true);
    setGenError(null);
    const result = await ArtDirectionService.generateTemplateFamilies({
      organizationId,
      brandId: system.brandId,
      brandDesignSystemId: system.id,
      selectedTemplateBriefIds: selectedBriefIds.size > 0 ? Array.from(selectedBriefIds) : undefined,
      selectedSurfaces: selectedSurfaces.length > 0 ? selectedSurfaces : undefined,
      selectedIntents: selectedIntents.length > 0 ? selectedIntents : undefined,
    });
    if (result.error || !result.data) {
      setGenError(result.error || "Generation failed.");
    } else {
      setGenResult({ draftCount: result.data.draftCount, ids: result.data.templateFamilyDraftIds });
      onGenerated(result.data.templateFamilyDraftIds);
    }
    setGenerating(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-2">Template Generation</h3>
        <p className="text-sm text-[#7a7068] font-inter leading-relaxed">
          Generate draft template families from this approved Brand Design System.
          All generated drafts require human review before they can be used in the canvas.
        </p>
      </div>

      {/* Approval gate */}
      {!isApproved && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 font-inter">Approval required</p>
            <p className="text-xs text-amber-700 font-inter mt-0.5">
              This Brand Design System must be approved before template family drafts can be generated.
              Submit it for review, then approve it to enable generation.
            </p>
          </div>
        </div>
      )}

      {/* Admin gate */}
      {!isProductAdmin && (
        <div className="p-4 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-3">
          <Shield className="w-4 h-4 text-[#7a7068] shrink-0 mt-0.5" />
          <p className="text-sm text-[#7a7068] font-inter">Product admin access required to generate template families.</p>
        </div>
      )}

      {/* Success result */}
      {genResult && (
        <div className="p-4 rounded-lg bg-green-50 border border-green-200 flex items-start gap-3">
          <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-green-800 font-inter">Generated {genResult.draftCount} template family draft{genResult.draftCount !== 1 ? "s" : ""}</p>
            <p className="text-xs text-green-700 font-inter mt-0.5">
              Drafts are ready for review in the Template Family Drafts page.
            </p>
            <Link
              to="/studio/art-direction/template-family-drafts"
              className="inline-flex items-center gap-1 text-xs text-green-700 hover:text-green-900 font-inter font-medium mt-1 underline cursor-pointer"
            >
              View Drafts
            </Link>
          </div>
        </div>
      )}

      {/* Error */}
      {genError && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 font-inter">{genError}</p>
        </div>
      )}

      {/* Surface / Intent filters */}
      {isApproved && isProductAdmin && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-[#2a1810] font-inter mb-2">Filter by Surface (optional)</p>
              <div className="flex flex-wrap gap-1.5">
                {surfaces.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSurfaces((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s])}
                    className={`px-2.5 py-1 rounded-md text-xs font-inter font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selectedSurfaces.includes(s)
                        ? "bg-[#2a1810] text-white"
                        : "bg-[#faf9f7] border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-[#2a1810] font-inter mb-2">Filter by Intent (optional)</p>
              <div className="flex flex-wrap gap-1.5">
                {intents.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedIntents((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s])}
                    className={`px-2.5 py-1 rounded-md text-xs font-inter font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selectedIntents.includes(s)
                        ? "bg-[#c45d3a] text-white"
                        : "bg-[#faf9f7] border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Brief selection */}
          {briefs.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-[#2a1810] font-inter">
                  Template Briefs ({selectedBriefIds.size > 0 ? `${selectedBriefIds.size} selected` : "all selected"})
                </p>
                <button
                  onClick={handleSelectAll}
                  className="text-xs text-[#c45d3a] font-inter hover:underline cursor-pointer"
                >
                  {selectedBriefIds.size === briefs.length ? "Deselect All" : "Select All"}
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {briefs.map((brief, i) => {
                  const briefId = String(brief.id || i);
                  const selected = selectedBriefIds.size === 0 || selectedBriefIds.has(briefId);
                  const readinessScore = brief.minConfidence ? `${Math.round(Number(brief.minConfidence) * 100)}%` : null;
                  return (
                    <div
                      key={briefId}
                      onClick={() => handleSelectBrief(briefId)}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedBriefIds.size === 0 || selectedBriefIds.has(briefId)
                          ? "bg-white border-[#c45d3a]/40"
                          : "bg-[#faf9f7] border-[#eceae6]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${
                          selectedBriefIds.size === 0 || selectedBriefIds.has(briefId)
                            ? "border-[#c45d3a] bg-[#c45d3a]"
                            : "border-[#eceae6] bg-white"
                        }`}>
                          {(selectedBriefIds.size === 0 || selectedBriefIds.has(briefId)) && (
                            <i className="ri-check-line text-white text-[10px]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-inter font-semibold text-[#2a1810] truncate">{String(brief.name || "Unnamed")}</p>
                          <div className="flex items-center gap-2 text-[10px] text-[#7a7068] font-inter flex-wrap">
                            <span>{String(brief.surface || "—")}</span>
                            <span>·</span>
                            <span>{String(brief.intent || "—")}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {readinessScore && (
                          <span className="text-[10px] text-[#7a7068] font-inter">{readinessScore}</span>
                        )}
                        {brief.status && (
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-inter font-medium ${
                            String(brief.status) === "ready" ? "bg-green-100 text-green-800" :
                            String(brief.status) === "generated" ? "bg-[#c45d3a]/10 text-[#c45d3a]" :
                            "bg-amber-100 text-amber-800"
                          }`}>{String(brief.status)}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {briefs.length === 0 && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
              <p className="text-sm text-amber-800 font-inter">
                No template briefs found in this system. The AI generator will attempt to create template families from surface rules and CTA intents.
              </p>
            </div>
          )}

          {/* Notice */}
          <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
            <p className="text-xs text-[#7a7068] font-inter">
              Generated drafts <strong className="text-[#2a1810]">do not</strong> automatically become selectable templates in the canvas.
              Each draft requires human review and approval before promotion in a future patch.
            </p>
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={generating || !isApproved}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Template Family Drafts
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}

// ─── Review Tab ─────────────────────────────────────────────
function ReviewTab({
  system, reviewNote, setReviewNote, onReview, reviewing,
}: {
  system: BrandDesignSystem;
  reviewNote: string;
  setReviewNote: (v: string) => void;
  onReview: (action: "approve" | "reject" | "submit" | "request_changes") => void;
  reviewing: boolean;
}) {
  return (
    <div className="space-y-6">
      <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-4">Review</h3>

      <div className="bg-[#faf9f7] rounded-lg border border-[#eceae6] p-4 mb-4">
        <div className="flex items-center gap-2 mb-2">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${statusConfig[system.status]?.color || "bg-gray-100 text-gray-800"}`}>
            {system.status.replace("_", " ")}
          </span>
        </div>
        <p className="text-sm text-[#7a7068] font-inter">Review this design system before it can affect live campaigns or template generation.</p>
        {system.requiresHumanApproval && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-[#c45d3a] font-inter">
            <Shield className="w-3.5 h-3.5" />
            Human approval required — this is an AI-generated draft
          </div>
        )}
      </div>

      {system.reviewNotes && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-xs font-medium text-amber-800 font-inter mb-1">Previous Review Notes</p>
          <p className="text-sm text-amber-700 font-inter">{system.reviewNotes}</p>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-[#2a1810] mb-1.5 font-inter">Review Notes</label>
        <textarea
          value={reviewNote}
          onChange={(e) => setReviewNote(e.target.value)}
          rows={4}
          placeholder="Add notes, feedback, or concerns..."
          className="w-full px-3 py-2.5 rounded-lg border border-[#eceae6] bg-white text-sm font-inter text-[#2a1810] focus:outline-none focus:border-[#c45d3a] resize-none"
          maxLength={500}
        />
        <p className="text-[10px] text-[#7a7068] font-inter mt-1">{reviewNote.length}/500</p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {system.status === "draft" && (
          <button
            onClick={() => onReview("submit")}
            disabled={reviewing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {reviewing ? "Submitting..." : "Submit for Review"}
          </button>
        )}
        {system.status === "needs_review" && (
          <>
            <button onClick={() => onReview("request_changes")} disabled={reviewing} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-amber-300 text-sm font-inter font-medium text-amber-700 hover:bg-amber-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">
              <MessageSquare className="w-4 h-4" />
              Request Changes
            </button>
            <button onClick={() => onReview("reject")} disabled={reviewing} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-sm font-inter font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">
              <Ban className="w-4 h-4" />
              Reject
            </button>
            <button onClick={() => onReview("approve")} disabled={reviewing} className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-inter font-medium hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer">
              <Check className="w-4 h-4" />
              Approve
            </button>
          </>
        )}
      </div>
    </div>
  );
}