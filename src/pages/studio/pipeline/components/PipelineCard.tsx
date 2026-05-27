import { useState, useRef, useCallback } from "react";
import { PipelineAsset, STAGE_CONFIG, STAGE_ORDER, PipelineStage } from "@/hooks/usePipelineAssets";
import { GripVertical, Calendar, Rocket, UserCheck, CheckCircle2, ArrowRight, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  asset: PipelineAsset;
  isDragging?: boolean;
  onDragStart?: (assetId: number) => void;
  onDragEnd?: () => void;
  onMoveToStage?: (assetId: number, targetStage: PipelineStage) => void;
  onPublish?: (assetId: number, title: string) => void;
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return `${Math.floor(diffDays / 30)}mo ago`;
}

export default function PipelineCard({
  asset,
  isDragging,
  onDragStart,
  onDragEnd,
  onMoveToStage,
  onPublish,
}: Props) {
  const navigate = useNavigate();
  const stage = asset.pipeline_stage;

  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const suppressClick = useRef(false);

  const stageIndex = STAGE_ORDER.indexOf(stage);
  const canAdvance = stageIndex < STAGE_ORDER.length - 1 && stage !== "approved";
  const canApprove = stage !== "approved" && stage !== "published" && stage !== "archived";
  const nextStage = canAdvance ? STAGE_ORDER[stageIndex + 1] : null;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    suppressClick.current = false;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    // Only respond to primarily horizontal swipes
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
      suppressClick.current = true;
      const offset = Math.max(-110, Math.min(0, dx));
      setSwipeOffset(offset);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    setSwipeOffset((prev) => {
      if (prev < -50) {
        setIsRevealed(true);
        return -100;
      }
      setIsRevealed(false);
      return 0;
    });
  }, []);

  const handleClick = useCallback(() => {
    if (suppressClick.current) return;
    if (isRevealed) {
      setIsRevealed(false);
      setSwipeOffset(0);
      return;
    }
    navigate(`/studio/editor?assetId=${asset.id}`);
  }, [isRevealed, asset.id, navigate]);

  const handleAdvance = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (nextStage) {
        onMoveToStage?.(asset.id, nextStage);
      }
      setIsRevealed(false);
      setSwipeOffset(0);
    },
    [nextStage, asset.id, onMoveToStage]
  );

  const handleApprove = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onMoveToStage?.(asset.id, "approved");
      setIsRevealed(false);
      setSwipeOffset(0);
    },
    [asset.id, onMoveToStage]
  );

  const handlePublish = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onPublish?.(asset.id, asset.title);
      setIsRevealed(false);
      setSwipeOffset(0);
    },
    [asset.id, asset.title, onPublish]
  );

  const handleCloseActions = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRevealed(false);
    setSwipeOffset(0);
  }, []);

  return (
    <div
      className="relative overflow-hidden rounded-lg select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Action layer revealed on swipe */}
      <div className="absolute inset-y-0 right-0 z-0 flex items-center gap-1.5 px-2 bg-paper border-y border-r border-soft-grey rounded-r-lg">
        {canApprove && (
          <button
            onClick={handleApprove}
            className="w-10 h-10 rounded-lg bg-easel-green/10 text-easel-green flex items-center justify-center hover:bg-easel-green/20 transition-colors"
            aria-label="Approve asset"
            title="Approve"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
        )}
        {canAdvance && nextStage && (
          <button
            onClick={handleAdvance}
            className="w-10 h-10 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center hover:bg-sky-100 transition-colors"
            aria-label={`Move to ${STAGE_CONFIG[nextStage].label}`}
            title={`Move to ${STAGE_CONFIG[nextStage].label}`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        {stage === "approved" && (
          <button
            onClick={handlePublish}
            className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 transition-colors"
            aria-label="Publish asset"
            title="Publish"
          >
            <Rocket className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={handleCloseActions}
          className="w-10 h-10 rounded-lg bg-white border border-soft-grey text-metadata-grey flex items-center justify-center hover:bg-soft-grey/30 transition-colors"
          aria-label="Close actions"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Card content */}
      <div
        style={{
          transform: `translateX(${swipeOffset}px)`,
          transition:
            swipeOffset === 0 || isRevealed
              ? "transform 0.2s ease-out"
              : "none",
        }}
        className={`relative z-10 bg-white rounded-lg border border-soft-grey transition-shadow group cursor-pointer touch-manipulation ${
          isDragging ? "opacity-40" : "hover:border-metadata-grey/40"
        }`}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(
            "application/json",
            JSON.stringify({ assetId: asset.id, currentStage: stage })
          );
          e.dataTransfer.effectAllowed = "move";
          onDragStart?.(asset.id);
        }}
        onDragEnd={() => {
          onDragEnd?.();
        }}
        onClick={handleClick}
      >
        {/* Thumbnail */}
        <div className="relative w-full h-28 rounded-t-lg overflow-hidden bg-paper">
          {asset.image_url ? (
            <img
              src={asset.image_url}
              alt={asset.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-soft-grey/30">
              <span className="text-xs text-metadata-grey font-inter">No preview</span>
            </div>
          )}
          {/* Drag handle — desktop only */}
          <div
            className="hidden md:flex absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-white/90 backdrop-blur-sm border border-soft-grey/50 items-center justify-center text-metadata-grey hover:text-ink-black opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
            title="Drag to move"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>
          {/* Publish button for approved assets — desktop only */}
          {asset.pipeline_stage === "approved" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                window.dispatchEvent(
                  new CustomEvent("easel-publish-asset", {
                    detail: { assetId: asset.id, title: asset.title },
                  })
                );
              }}
              className="hidden md:flex absolute top-1.5 left-1.5 w-7 h-7 rounded-md bg-emerald-50 backdrop-blur-sm border border-emerald-200 items-center justify-center text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Publish to channels"
            >
              <Rocket className="w-3.5 h-3.5" />
            </button>
          )}
          {/* Stage badge */}
          {STAGE_CONFIG[asset.pipeline_stage as keyof typeof STAGE_CONFIG] && (
            <div className="absolute bottom-1.5 left-1.5">
              <span
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full font-inter ${
                  STAGE_CONFIG[asset.pipeline_stage as keyof typeof STAGE_CONFIG].bg
                } ${STAGE_CONFIG[asset.pipeline_stage as keyof typeof STAGE_CONFIG].color} border ${
                  STAGE_CONFIG[asset.pipeline_stage as keyof typeof STAGE_CONFIG].border
                }`}
              >
                {STAGE_CONFIG[asset.pipeline_stage as keyof typeof STAGE_CONFIG].label}
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-2.5">
          <h4 className="text-xs font-inter font-semibold text-ink-black line-clamp-1 mb-1">
            {asset.title}
          </h4>
          <div className="flex items-center gap-1.5 flex-wrap">
            {asset.format && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-paper text-metadata-grey font-inter capitalize">
                {asset.format}
              </span>
            )}
            {asset.campaign_name && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 font-inter truncate max-w-[100px]">
                {asset.campaign_name}
              </span>
            )}
            {asset.assigned_to && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-inter flex items-center gap-1">
                <UserCheck className="w-2.5 h-2.5" />
                Assigned
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 mt-1.5 text-[10px] text-metadata-grey font-inter">
            <Calendar className="w-3 h-3" />
            {formatRelativeDate(asset.updated_at)}
          </div>
        </div>
      </div>
    </div>
  );
}