import { Check, Image, AlertTriangle } from "lucide-react";
import type { SelectedAsset } from "../types";

interface AssetPickerProps {
  assets: SelectedAsset[];
  onToggle: (id: number) => void;
}

const ASSET_TYPE_LABELS: Record<string, string> = {
  hero_image: "Hero Image",
  logo: "Logo",
  product_photo: "Product Photo",
  lifestyle: "Lifestyle",
  infographic: "Infographic",
};

const TYPE_DOT_COLORS: Record<string, string> = {
  hero_image: "bg-blue-500",
  logo: "bg-ink-black",
  product_photo: "bg-rose-500",
  lifestyle: "bg-amber-500",
  infographic: "bg-violet-500",
};

export default function AssetPicker({ assets, onToggle }: AssetPickerProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
          Select Assets
        </h2>
        <span className="text-xs text-metadata-grey font-inter">
          {assets.filter((a) => a.selected).length} of {assets.length} selected
        </span>
      </div>

      <p className="text-xs text-metadata-grey font-inter leading-relaxed max-w-2xl">
        Choose visual assets to include in your Source Pack. The Editor can use these as hero images,
        product shots, or supporting visuals. Assets marked "needs review" have not passed rights clearance.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {assets.map((asset) => {
          const label = ASSET_TYPE_LABELS[asset.asset_type] || asset.asset_type;
          const dotColor = TYPE_DOT_COLORS[asset.asset_type] || "bg-metadata-grey";
          return (
            <button
              key={asset.id}
              onClick={() => onToggle(asset.id)}
              className={`relative text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                asset.selected
                  ? "border-easel-green ring-2 ring-easel-green/20"
                  : "border-soft-grey hover:border-ink-black/20"
              }`}
            >
              {/* Thumbnail */}
              <div className="aspect-square bg-paper relative">
                {asset.thumbnail ? (
                  <img
                    src={asset.thumbnail}
                    alt={label}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Image className="w-8 h-8 text-soft-grey" />
                  </div>
                )}

                {/* Check overlay */}
                {asset.selected && (
                  <div className="absolute inset-0 bg-easel-green/10 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-easel-green flex items-center justify-center shadow-md">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  </div>
                )}

                {/* Rights warning */}
                {asset.approval_state === "needs_review" && (
                  <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center shadow-sm">
                    <AlertTriangle className="w-3 h-3 text-white" />
                  </div>
                )}
              </div>

              {/* Info bar */}
              <div className="p-2.5 bg-white">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                  <span className="text-[11px] font-medium text-ink-black font-inter">{label}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-metadata-grey font-inter">{asset.dimensions}</span>
                  <span className="text-[10px] text-metadata-grey font-inter">{asset.quality_score}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {assets.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-soft-grey">
          <Image className="w-8 h-8 text-soft-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-inter">No visual assets found.</p>
          <p className="text-xs text-metadata-grey/60 font-inter mt-1">
            Upload brand files or connect a website to populate assets.
          </p>
        </div>
      )}
    </div>
  );
}