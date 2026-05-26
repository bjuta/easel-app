import React, { useMemo, useCallback } from "react";
import { generateCompositionSVG, svgToDataURL, type SVGSpecimen } from "@/lib/specimenSVG";

interface Specimen {
  school: string;
  format?: string;
  headline?: string;
  subline?: string;
  cta?: string;
  layout_family?: string;
  entity_type?: string;
  imageUrl?: string;
  atoms?: Record<string, string>;
}

interface SpecimenRendererProps {
  specimen: Specimen;
  width?: number;
  height?: number;
  className?: string;
  seed?: number;
  onSeedChange?: (seed: number) => void;
}

const FORMAT_DIMS: Record<string, { w: number; h: number }> = {
  feed: { w: 400, h: 400 },
  portrait: { w: 400, h: 500 },
  story: { w: 360, h: 640 },
  banner: { w: 640, h: 360 },
  carousel: { w: 400, h: 400 },
};

const SpecimenRenderer: React.FC<SpecimenRendererProps> = ({
  specimen,
  width = 400,
  height,
  className = "",
  seed = 1,
  onSeedChange,
}) => {
  const svgSpecimen: SVGSpecimen = useMemo(
    () => ({
      school: specimen.school,
      format: specimen.format,
      headline: specimen.headline,
      subline: specimen.subline,
      cta: specimen.cta,
      layout_family: specimen.layout_family,
      entity_type: specimen.entity_type,
      imageUrl: specimen.imageUrl,
      atoms: specimen.atoms,
    }),
    [specimen]
  );

  const svgString = useMemo(() => generateCompositionSVG(svgSpecimen, seed), [svgSpecimen, seed]);

  const dims = FORMAT_DIMS[specimen.format || "feed"] || FORMAT_DIMS.feed;
  const aspect = dims.w / dims.h;
  const displayH = height || width / aspect;

  const handleRefresh = useCallback(() => {
    if (onSeedChange) {
      onSeedChange(Math.floor(Math.random() * 1000000));
    }
  }, [onSeedChange]);

  return (
    <div className={`relative ${className}`} style={{ width, height: displayH }}>
      <div
        className="w-full h-full"
        dangerouslySetInnerHTML={{ __html: svgString }}
        style={{ width: "100%", height: "100%" }}
      />
      {onSeedChange && (
        <button
          onClick={handleRefresh}
          className="absolute top-2 right-2 bg-white/90 hover:bg-white text-wk-ink text-[10px] font-medium px-2 py-1 rounded shadow-sm border border-wk-border transition-colors whitespace-nowrap"
        >
          Resample
        </button>
      )}
    </div>
  );
};

export default SpecimenRenderer;
export { generateCompositionSVG, svgToDataURL };
export type { SVGSpecimen };