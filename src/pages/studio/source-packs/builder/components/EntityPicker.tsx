import { Check, FileText, Calendar, BarChart2, Rocket, ClipboardList, Star, ShoppingBag, UserCheck, AlertTriangle } from "lucide-react";
import type { SelectedEntity } from "../types";

interface EntityPickerProps {
  entities: SelectedEntity[];
  onToggle: (id: number) => void;
}

const TYPE_ICONS: Record<string, typeof FileText> = {
  article: FileText,
  event: Calendar,
  report: BarChart2,
  launch: Rocket,
  brief: ClipboardList,
  testimonial: UserCheck,
  product: ShoppingBag,
};

const TYPE_COLORS: Record<string, string> = {
  article: "bg-blue-50 text-blue-700 border-blue-100",
  event: "bg-amber-50 text-amber-700 border-amber-100",
  report: "bg-emerald-50 text-emerald-700 border-emerald-100",
  launch: "bg-rose-50 text-rose-700 border-rose-100",
  brief: "bg-violet-50 text-violet-700 border-violet-100",
  testimonial: "bg-teal-50 text-teal-700 border-teal-100",
  product: "bg-orange-50 text-orange-700 border-orange-100",
};

export default function EntityPicker({ entities, onToggle }: EntityPickerProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
          Select Entities
        </h2>
        <span className="text-xs text-metadata-grey font-inter">
          {entities.filter((e) => e.selected).length} of {entities.length} selected
        </span>
      </div>

      <p className="text-xs text-metadata-grey font-inter leading-relaxed max-w-2xl">
        Choose content entities from your connected sources. These become the primary subject matter
        for your generated asset. The Editor will use entity titles, types, and metadata to inform composition.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {entities.map((entity) => {
          const Icon = TYPE_ICONS[entity.entity_type] || FileText;
          const colorClass = TYPE_COLORS[entity.entity_type] || "bg-soft-grey text-metadata-grey border-soft-grey";
          return (
            <button
              key={entity.id}
              onClick={() => onToggle(entity.id)}
              className={`relative text-left p-4 rounded-xl border transition-all cursor-pointer ${
                entity.selected
                  ? "border-easel-green bg-easel-green/5 shadow-sm"
                  : "border-soft-grey bg-white hover:border-ink-black/20 hover:shadow-sm"
              }`}
            >
              {/* Check indicator */}
              <div
                className={`absolute top-3 right-3 w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                  entity.selected
                    ? "bg-easel-green border-easel-green"
                    : "border-soft-grey bg-white"
                }`}
              >
                {entity.selected && <Check className="w-3 h-3 text-white" />}
              </div>

              <div className="flex items-start gap-3 pr-8">
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${colorClass}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-ink-black font-inter truncate">
                    {entity.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-[10px] font-inter font-medium uppercase tracking-wider px-1.5 py-0.5 rounded border bg-paper text-metadata-grey border-soft-grey">
                      {entity.entity_type}
                    </span>
                    <span className="text-[10px] font-inter text-metadata-grey">
                      {entity.source}
                    </span>
                    {entity.needs_review && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-inter text-amber-700">
                        <AlertTriangle className="w-3 h-3" />
                        Needs review
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex items-center gap-1">
                      <div
                        className="h-1 rounded-full bg-easel-green"
                        style={{ width: `${entity.confidence * 0.4}px` }}
                      />
                      <span className="text-[10px] text-metadata-grey font-inter">{entity.confidence}%</span>
                    </div>
                    <span
                      className={`text-[10px] font-inter capitalize ${
                        entity.freshness === "current"
                          ? "text-emerald-600"
                          : entity.freshness === "stale"
                          ? "text-amber-600"
                          : "text-red-600"
                      }`}
                    >
                      {entity.freshness}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {entities.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-soft-grey">
          <FileText className="w-8 h-8 text-soft-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-inter">No entities found in connected sources.</p>
          <p className="text-xs text-metadata-grey/60 font-inter mt-1">
            Connect a website or upload files to populate this list.
          </p>
        </div>
      )}
    </div>
  );
}