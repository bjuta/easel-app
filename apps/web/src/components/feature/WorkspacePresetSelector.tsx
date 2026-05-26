import { Check, Globe, Cpu, ShoppingBag, Music } from "lucide-react";
import type { WorkspacePreset } from "@/types/workspace";

interface WorkspacePresetSelectorProps {
  presets: WorkspacePreset[];
  activeId: string;
  onSelect: (id: string) => void;
}

const PRESET_ICONS: Record<string, typeof Globe> = {
  generic: Globe,
  "tech-saas": Cpu,
  "fashion-retail": ShoppingBag,
  wakilisha: Music,
};

const PRESET_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  generic: { bg: "bg-stone-100", text: "text-stone-700", dot: "bg-stone-500" },
  "tech-saas": { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  "fashion-retail": { bg: "bg-rose-50", text: "text-rose-700", dot: "bg-rose-500" },
  wakilisha: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
};

export default function WorkspacePresetSelector({ presets, activeId, onSelect }: WorkspacePresetSelectorProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
          Workspace Preset
        </h2>
        <span className="text-[11px] text-metadata-grey font-inter">
          Choose your industry vertical
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {presets.map((preset) => {
          const Icon = PRESET_ICONS[preset.id] || Globe;
          const colors = PRESET_COLORS[preset.id] || PRESET_COLORS.generic;
          const isActive = activeId === preset.id;
          const mappedTypes = Object.keys(preset.contentTypeMap || {});

          return (
            <button
              key={preset.id}
              onClick={() => onSelect(preset.id)}
              className={`group relative text-left rounded-xl border p-4 transition-all ${
                isActive
                  ? "border-easel-green bg-white shadow-[0_0_0_1px_rgba(133,196,65,0.3)]"
                  : "border-soft-grey bg-white hover:border-stone-300"
              }`}
            >
              {/* Active checkmark */}
              {isActive && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-easel-green flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}

              <div className="flex items-start gap-3 mb-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colors.bg}`}>
                  <Icon className={`w-4 h-4 ${colors.text}`} />
                </div>
                <div className="flex-1 min-w-0 pr-5">
                  <h3 className="font-garamond text-sm font-semibold text-ink-black leading-tight">
                    {preset.name}
                  </h3>
                  <span className={`inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${colors.bg} ${colors.text}`}>
                    {preset.industry}
                  </span>
                </div>
              </div>

              <p className="text-xs text-metadata-grey font-inter leading-relaxed mb-3">
                {preset.description}
              </p>

              {/* Content type pills */}
              {mappedTypes.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {mappedTypes.map((type) => (
                    <span
                      key={type}
                      className="text-[10px] font-medium text-metadata-grey bg-paper px-2 py-0.5 rounded-full"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}