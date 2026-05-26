import { PipelineAsset, PipelineStage, STAGE_CONFIG, STAGE_ORDER } from "@/hooks/usePipelineAssets";
import PipelineCard from "./PipelineCard";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  stage: PipelineStage;
  assets: PipelineAsset[];
  activeDragAsset: number | null;
  onCardDragStart?: (assetId: number) => void;
  onCardDragEnd?: () => void;
  onDropAsset?: (assetId: number, newStage: PipelineStage, currentStage: PipelineStage) => void;
  onMoveToStage?: (assetId: number, targetStage: PipelineStage) => void;
  onPublish?: (assetId: number, title: string) => void;
}

export default function PipelineColumn({
  stage,
  assets,
  activeDragAsset,
  onCardDragStart,
  onCardDragEnd,
  onDropAsset,
  onMoveToStage,
  onPublish,
}: Props) {
  const config = STAGE_CONFIG[stage];
  const navigate = useNavigate();
  const stageIndex = STAGE_ORDER.indexOf(stage);

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as { assetId: number; currentStage: PipelineStage };
      onDropAsset?.(data.assetId, stage, data.currentStage);
    } catch {
      // ignore invalid drop data
    }
  }

  return (
    <div className="flex flex-col min-w-[280px] w-[280px] flex-shrink-0 snap-start">
      {/* Column Header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${config.bg.replace("bg-", "bg-").replace("50", "400")}`} />
          <h3 className="text-xs font-inter font-semibold text-ink-black">
            {config.label}
          </h3>
          <span className="text-[11px] font-inter font-medium text-metadata-grey bg-white border border-soft-grey px-1.5 py-0.5 rounded-full">
            {assets.length}
          </span>
        </div>
        {stage === "draft" && (
          <button
            onClick={() => navigate("/studio/editor")}
            className="w-6 h-6 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
            title="New asset"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Droppable Area */}
      <div
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`flex-1 rounded-xl p-2 space-y-2.5 min-h-[200px] transition-colors bg-paper/60 border-2 border-transparent`}
      >
        {assets.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-[11px] text-metadata-grey font-inter">
              {stageIndex === 0
                ? "Drop assets here or create new"
                : `Drag assets here to move to ${config.label}`}
            </p>
          </div>
        )}

        {assets.map((asset) => (
          <PipelineCard
            key={asset.id}
            asset={asset}
            isDragging={activeDragAsset === asset.id}
            onDragStart={onCardDragStart}
            onDragEnd={onCardDragEnd}
            onMoveToStage={onMoveToStage}
            onPublish={onPublish}
          />
        ))}
      </div>
    </div>
  );
}