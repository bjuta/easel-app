import { useState, useCallback } from "react";
import { Play, Pause, RotateCcw, Repeat, Clock, Zap, ChevronDown, ChevronUp, Film } from "lucide-react";
import type { CompositionAnimationState, EasingFunction } from "@/lib/animation";
import { ANIMATION_PRESETS } from "@/lib/animation";

interface MotionPanelProps {
  animation: CompositionAnimationState;
  onChange: (v: CompositionAnimationState) => void;
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
  onScrub: (progress: number) => void;
  progress: number;
  onToggleLoop: () => void;
  loop: boolean;
}

const EASING_LABELS: Record<EasingFunction, string> = {
  linear: "Linear",
  easeIn: "Ease In",
  easeOut: "Ease Out",
  easeInOut: "Ease In-Out",
  easeOutBack: "Back Out",
  easeOutElastic: "Elastic",
  easeInQuad: "Quad In",
  easeOutQuad: "Quad Out",
  easeInOutQuad: "Quad In-Out",
};

export default function MotionPanel({
  animation,
  onChange,
  isPlaying,
  onPlay,
  onPause,
  onScrub,
  progress,
  onToggleLoop,
  loop,
}: MotionPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const setPreset = useCallback(
    (presetId: string | null) => {
      onChange({
        ...animation,
        enabled: !!presetId,
        presetId,
      });
    },
    [animation, onChange]
  );

  const setDuration = useCallback(
    (duration: number) => {
      onChange({ ...animation, customDuration: duration });
    },
    [animation, onChange]
  );

  const setStagger = useCallback(
    (stagger: number) => {
      onChange({ ...animation, customStagger: stagger });
    },
    [animation, onChange]
  );

  const setEasing = useCallback(
    (easing: EasingFunction) => {
      onChange({ ...animation, customEasing: easing });
    },
    [animation, onChange]
  );

  const setAutoPlay = useCallback(
    (autoPlay: boolean) => {
      onChange({ ...animation, autoPlay });
    },
    [animation, onChange]
  );

  return (
    <div className="space-y-4">
      {/* Playback controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={isPlaying ? onPause : onPlay}
          disabled={!animation.enabled}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-medium transition-colors ${
            animation.enabled
              ? isPlaying
                ? "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                : "bg-wk-green text-white hover:bg-wk-green/90"
              : "bg-wk-softGrey/50 text-wk-metaGrey cursor-not-allowed"
          }`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button
          onClick={() => onScrub(0)}
          disabled={!animation.enabled}
          className="px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-inter text-wk-metaGrey hover:text-wk-ink hover:border-wk-ink/30 transition-colors disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onToggleLoop}
          className={`px-3 py-2 rounded-lg border text-xs font-inter transition-colors ${
            loop
              ? "border-wk-green text-wk-green bg-wk-green/5"
              : "border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrub bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-inter text-wk-metaGrey">Scrub</span>
          <span className="text-[10px] font-inter text-wk-metaGrey">{Math.round(progress * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={progress}
          onChange={(e) => onScrub(Number(e.target.value))}
          className="w-full accent-wk-green"
        />
      </div>

      {/* Animation toggle */}
      <button
        onClick={() =>
          onChange({
            ...animation,
            enabled: !animation.enabled,
            presetId: animation.enabled ? null : animation.presetId || "fade_up",
          })
        }
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-inter font-medium transition-colors ${
          animation.enabled
            ? "border-wk-green/30 bg-wk-green/5 text-wk-green"
            : "border-wk-softGrey bg-white text-wk-metaGrey hover:text-wk-ink"
        }`}
      >
        <Film className="w-3.5 h-3.5" />
        <span>{animation.enabled ? "Animation ON" : "Animation OFF — composition is static"}</span>
      </button>

      {/* Preset selector */}
      {animation.enabled && (
        <div className="space-y-2">
          <h4 className="text-[11px] font-inter font-semibold text-wk-metaGrey uppercase tracking-wider">
            Presets
          </h4>
          {ANIMATION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => setPreset(preset.id)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                animation.presetId === preset.id
                  ? "border-wk-green bg-wk-green/5"
                  : "border-wk-softGrey hover:border-wk-green/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-inter font-medium text-wk-ink">{preset.name}</span>
                <Zap className="w-3 h-3 text-wk-metaGrey" />
              </div>
              <div className="text-[11px] text-wk-metaGrey mt-0.5">{preset.description}</div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-wk-softGrey/30 text-wk-metaGrey font-inter">
                  {preset.duration}ms
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-wk-softGrey/30 text-wk-metaGrey font-inter">
                  {EASING_LABELS[preset.easing]}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Advanced controls */}
      {animation.enabled && (
        <div>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between py-2 text-[11px] font-inter font-medium text-wk-metaGrey hover:text-wk-ink transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Custom Timing
            </span>
            {showAdvanced ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showAdvanced && (
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-inter text-wk-metaGrey">Duration</span>
                  <span className="text-[10px] font-inter text-wk-metaGrey">{animation.customDuration}ms</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={3000}
                  step={50}
                  value={animation.customDuration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full accent-wk-green"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-inter text-wk-metaGrey">Stagger</span>
                  <span className="text-[10px] font-inter text-wk-metaGrey">{animation.customStagger}ms</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={500}
                  step={10}
                  value={animation.customStagger}
                  onChange={(e) => setStagger(Number(e.target.value))}
                  className="w-full accent-wk-green"
                />
              </div>

              <div>
                <label className="text-[11px] font-inter text-wk-metaGrey mb-1.5 block">Easing</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(EASING_LABELS).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setEasing(key as EasingFunction)}
                      className={`px-2 py-1.5 rounded-md text-[10px] font-inter transition-colors ${
                        animation.customEasing === key
                          ? "bg-wk-ink text-white"
                          : "bg-white border border-wk-softGrey text-wk-metaGrey hover:text-wk-ink"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setAutoPlay(!animation.autoPlay)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] font-inter transition-colors ${
                  animation.autoPlay
                    ? "border-wk-green/30 bg-wk-green/5 text-wk-green"
                    : "border-wk-softGrey text-wk-metaGrey"
                }`}
              >
                <Zap className="w-3 h-3" />
                Auto-play on load
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}