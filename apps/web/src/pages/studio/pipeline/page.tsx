import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { usePipelineAssets, STAGE_ORDER, STAGE_CONFIG, type PipelineStage } from "@/hooks/usePipelineAssets";
import { useSubscription } from "@/hooks/useSubscription";
import PipelineColumn from "./components/PipelineColumn";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import PublishDrawer from "@/pages/studio/publish-connectors/components/PublishDrawer";
import { usePublishConnectors } from "@/hooks/usePublishConnectors";
import {
  ArrowLeft,
  Kanban,
  Loader2,
  Building2,
  RefreshCw,
  Filter,
  CheckCircle2,
  Clock,
  FileText,
  Rocket,
  Archive,
} from "lucide-react";

const STAGE_ICONS: Record<PipelineStage, React.ElementType> = {
  draft: FileText,
  in_review: Clock,
  approved: CheckCircle2,
  published: Rocket,
  archived: Archive,
};

function PipelinePageContent() {
  const navigate = useNavigate();
  const { organizationId } = useBrandConfig();
  const { effectivePlan } = useSubscription(organizationId);
  const isTeamPlan = effectivePlan === "Team" || effectivePlan === "Enterprise";

  const { assets, loading, error, campaigns, refresh, moveAsset } = usePipelineAssets(organizationId);
  const [selectedCampaign, setSelectedCampaign] = useState<number | "all">("all");
  const [activeDragAsset, setActiveDragAsset] = useState<number | null>(null);

  // Publish drawer state
  const [publishDrawerOpen, setPublishDrawerOpen] = useState(false);
  const [publishAssetId, setPublishAssetId] = useState<number | null>(null);
  const [publishAssetTitle, setPublishAssetTitle] = useState("");
  const {
    connectors: publishConnectors,
    publishAsset,
  } = usePublishConnectors(organizationId);

  // Listen for publish event from PipelineCard
  useEffect(() => {
    const handler = (e: CustomEvent<{ assetId: number; title: string }>) => {
      setPublishAssetId(e.detail.assetId);
      setPublishAssetTitle(e.detail.title);
      setPublishDrawerOpen(true);
    };
    window.addEventListener("easel-publish-asset", handler as unknown as any);
    return () => window.removeEventListener("easel-publish-asset", handler as unknown as any);
  }, []);

  const filteredAssets = useMemo(() => {
    if (selectedCampaign === "all") return assets;
    return assets.filter((a) => a.campaign_id === selectedCampaign);
  }, [assets, selectedCampaign]);

  const assetsByStage = useMemo(() => {
    const map: Record<string, typeof assets> = {};
    for (const stage of STAGE_ORDER) {
      map[stage] = filteredAssets.filter((a) => a.pipeline_stage === stage);
    }
    return map;
  }, [filteredAssets]);

  const stats = useMemo(() => {
    return STAGE_ORDER.map((stage) => ({
      stage,
      count: assetsByStage[stage].length,
      ...STAGE_CONFIG[stage],
      Icon: STAGE_ICONS[stage],
    }));
  }, [assetsByStage]);

  function handleCardDragStart(assetId: number) {
    setActiveDragAsset(assetId);
  }

  function handleCardDragEnd() {
    setActiveDragAsset(null);
  }

  async function handleDropOnColumn(assetId: number, newStage: PipelineStage, currentStage: PipelineStage) {
    if (newStage === currentStage) {
      setActiveDragAsset(null);
      return;
    }
    await moveAsset(assetId, newStage);
    setActiveDragAsset(null);
  }

  async function handleMoveToStage(assetId: number, targetStage: PipelineStage) {
    const asset = assets.find((a) => a.id === assetId);
    if (!asset || asset.pipeline_stage === targetStage) return;
    await moveAsset(assetId, targetStage);
  }

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-[1600px] mx-auto px-4 md:px-6 py-6">
        {/* Breadcrumb */}
        <div className="mb-5">
          <button
            onClick={() => navigate("/studio")}
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-3 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center">
              <Kanban className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <h1 className="font-garamond text-2xl font-semibold text-ink-black">Pipeline Board</h1>
              <p className="text-xs text-metadata-grey font-inter mt-0.5">
                Drag assets between stages to move them through your content pipeline.
              </p>
            </div>
          </div>
        </div>

        {/* No org warning */}
        {!organizationId && (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <Building2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-inter font-medium">Select an Organization</p>
              <p className="text-xs text-amber-700 font-inter mt-0.5">
                The pipeline board is scoped to an organization. Choose one from the navbar dropdown.
              </p>
            </div>
          </div>
        )}

        {/* Plan gate */}
        {organizationId && !isTeamPlan && (
          <div className="mb-5">
            <UpgradeBanner
              feature="Pipeline board"
              requiredPlan="Team"
              currentPlan={effectivePlan}
            />
          </div>
        )}

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            {error}
          </div>
        )}

        {organizationId && isTeamPlan && (
          <>
            {/* Stats Row */}
            <div className="flex items-center gap-2 md:gap-3 mb-5 overflow-x-auto pb-1">
              {stats.map((stat) => {
                const Icon = stat.Icon;
                return (
                  <div
                    key={stat.stage}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${stat.border} ${stat.bg} min-w-fit flex-shrink-0`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${stat.color}`} />
                    <span className="text-xs font-inter font-semibold text-ink-black">
                      {stat.count}
                    </span>
                    <span className="text-[11px] font-inter text-metadata-grey">
                      {stat.label}
                    </span>
                  </div>
                );
              })}
              <div className="flex-1" />
              {/* Campaign filter */}
              {campaigns.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-metadata-grey" />
                  <select
                    value={selectedCampaign}
                    onChange={(e) => setSelectedCampaign(e.target.value === "all" ? "all" : parseInt(e.target.value))}
                    className="px-2.5 py-1.5 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  >
                    <option value="all">All campaigns</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                onClick={() => refresh()}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors flex-shrink-0"
                title="Refresh"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Publish Drawer */}
            <PublishDrawer
              isOpen={publishDrawerOpen}
              onClose={() => {
                setPublishDrawerOpen(false);
                setPublishAssetId(null);
              }}
              connectors={publishConnectors}
              assetId={publishAssetId || 0}
              assetTitle={publishAssetTitle}
              onPublish={publishAsset}
            />

            {/* Kanban Board */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-5 h-5 text-metadata-grey animate-spin" />
                <span className="ml-2 text-sm text-metadata-grey font-inter">Loading pipeline...</span>
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth">
                {STAGE_ORDER.map((stage) => (
                  <PipelineColumn
                    key={stage}
                    stage={stage}
                    assets={assetsByStage[stage]}
                    activeDragAsset={activeDragAsset}
                    onCardDragStart={handleCardDragStart}
                    onCardDragEnd={handleCardDragEnd}
                    onDropAsset={handleDropOnColumn}
                    onMoveToStage={handleMoveToStage}
                    onPublish={(assetId, title) => {
                      setPublishAssetId(assetId);
                      setPublishAssetTitle(title);
                      setPublishDrawerOpen(true);
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function PipelinePage() {
  return (
    <BrandConfigProvider>
      <PipelinePageContent />
    </BrandConfigProvider>
  );
}