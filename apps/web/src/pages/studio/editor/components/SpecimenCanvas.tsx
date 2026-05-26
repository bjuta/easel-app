import { useCallback } from "react";
import type { EditorState } from "../page";
import SpecimenRenderer from "@/pages/studio/admin/design-library/components/SpecimenRenderer";
import { disciplineToSchoolKey } from "../hooks/useApprovedSpecimens";
import { ASPECT_RATIOS } from "./compositions/shared";

interface SpecimenCanvasProps {
  state: EditorState;
}

export default function SpecimenCanvas({ state }: SpecimenCanvasProps) {
  const schoolKey = disciplineToSchoolKey(state.designSchool) || "swiss";

  const specimen = {
    school: schoolKey,
    format: state.format,
    headline: state.headline,
    subline: state.subline,
    cta: state.cta,
    layout_family: state.templateFamily,
    entity_type: state.entityType,
    imageUrl: state.imageUrl,
    atoms: state.selectedSpecimenAtoms || undefined,
  };

  const ar = ASPECT_RATIOS[state.format] || ASPECT_RATIOS.feed;

  const handleResample = useCallback(() => {
    state.setSpecimenSeed(Math.floor(Math.random() * 1000000));
    state.setSelectedSpecimenId(null);
    state.setSelectedSpecimenAtoms(null);
  }, [state]);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full gap-4">
      <div className="relative rounded-lg overflow-hidden shadow-2xl" style={{ maxWidth: "100%", maxHeight: "calc(100% - 60px)" }}>
        <SpecimenRenderer
          specimen={specimen}
          width={ar.w}
          seed={state.specimenSeed}
          onSeedChange={(seed) => state.setSpecimenSeed(seed)}
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleResample}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-soft-grey text-[11px] font-inter font-medium text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5 transition-colors cursor-pointer"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          Resample
        </button>
        <span className="text-[10px] text-metadata-grey font-inter">
          {schoolKey.replace(/_/g, " ")} · seed {state.specimenSeed}
          {state.selectedSpecimenId && " · atoms locked"}
        </span>
      </div>

      <p className="text-[11px] text-wk-metaGrey font-inter">
        {ar.w} × {ar.h} specimen preview
      </p>
    </div>
  );
}