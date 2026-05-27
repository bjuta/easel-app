import { useEffect } from "react";
import type { EditorState } from "../page";
import MetadataToggles from "./MetadataToggles";
import CompositionEditor from "./CompositionEditor";
import SourceContentPanel from "./SourceContentPanel";
import { PackageOpen } from "lucide-react";
import {
  CONTENT_TYPES,
  PRIMARY_INTENTS,
  OUTPUT_FORMATS,
  CONTENT_TYPE_SCHEMAS,
  getIntentHint,
  getDefaultCtaForIntent,
  type ContentType,
} from "@/types/workspace";

import SmartTemplateSuggester from "./SmartTemplateSuggester";
import type { Suggestion } from "./SmartTemplateSuggester";
import DesignSchoolPicker from "./DesignSchoolPicker";

interface LeftPanelProps {
  state: EditorState;
  organizationId?: string | number | null;
}

export default function LeftPanel({ state, organizationId }: LeftPanelProps) {
  const schema = CONTENT_TYPE_SCHEMAS[state.entityType as ContentType] || CONTENT_TYPE_SCHEMAS.article;

  function handleApplySuggestion(suggestion: Suggestion) {
    state.setTemplateFamily(suggestion.display_name || suggestion.family_key);
    state.setCompositionType(suggestion.composition_type);
    state.setColorMode(suggestion.color_mode);
    state.setTypographyMode(suggestion.typography_mode);
    state.setEntityType(suggestion.entity_type);
  }

  const snapshot = {
    entityType: state.entityType,
    primaryIntent: state.primaryIntent,
    outputFormat: state.outputFormat,
    templateFamily: state.templateFamily,
    colorMode: state.colorMode,
    typographyMode: state.typographyMode,
    headline: state.headline,
    subline: state.subline,
    cta: state.cta,
    imageUrl: state.imageUrl,
    imageRole: state.imageRole,
    density: state.density,
    logoPosition: state.logoPosition,
  };

  function loadDemoContent(type: ContentType) {
    const tSchema = CONTENT_TYPE_SCHEMAS[type];
    state.setEntityType(type);
    state.setHeadline(tSchema.headlinePlaceholder);
    state.setSubline(tSchema.sublinePlaceholder);
    state.setCta(tSchema.ctaPlaceholder);
    state.setMetadata([...tSchema.defaultMetadata]);
    state.setImageUrl(
      `https://readdy.ai/api/search-image?query=$%7BencodeURIComponent%28tSchema.defaultImageQuery%29%7D&width=800&height=1000&seq=${type}1&orientation=portrait`
    );
    state.setEntityMeta({});
    const firstComp = tSchema.supportedCompositions[0] || "editorial_split";
    state.setCompositionType(firstComp);
  }

  useEffect(() => {
    const defaultCta = getDefaultCtaForIntent(state.primaryIntent as any);
    if (!state.cta || state.cta === schema.ctaPlaceholder) {
      state.setCta(defaultCta);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.primaryIntent]);

  return (
    <div className="h-full flex flex-col studio-scroll overflow-y-auto">
      <div className="p-5 border-b border-soft-grey">
        <SmartTemplateSuggester
          snapshot={snapshot}
          onApply={handleApplySuggestion}
          organizationId={organizationId}
        />

        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-4">
          Quick Start
        </h2>
        <button
          onClick={() => state.setAssetPackOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg bg-paper border border-soft-grey text-xs font-inter font-medium text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5 transition-all mb-4"
        >
          <PackageOpen className="w-3.5 h-3.5 text-easel-green" />
          Start from Asset Pack
        </button>

        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-4">
          Content Source
        </h2>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {CONTENT_TYPES.map((type) => (
            <button
              key={type.key}
              onClick={() => loadDemoContent(type.key)}
              className={`px-3 py-2 rounded-md text-xs font-inter font-medium capitalize transition-colors text-left cursor-pointer ${
                state.entityType === type.key
                  ? "bg-ink-black text-white"
                  : "bg-white border border-soft-grey text-metadata-grey hover:text-ink-black"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3 mt-6">
          Primary Intent
        </h2>
        <div className="flex flex-wrap gap-2">
          {PRIMARY_INTENTS.map((intent) => (
            <button
              key={intent.key}
              onClick={() => state.setPrimaryIntent(intent.key)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.primaryIntent === intent.key
                  ? "bg-easel-green/15 text-easel-green border border-easel-green/30"
                  : "bg-white border border-soft-grey text-metadata-grey hover:text-ink-black"
              }`}
            >
              {intent.label}
            </button>
          ))}
        </div>

        {state.primaryIntent && (
          <p className="mt-3 text-[11px] text-metadata-grey font-inter leading-relaxed">
            {getIntentHint(state.entityType as ContentType, state.primaryIntent as any)}
          </p>
        )}
      </div>

      <div className="p-5 border-b border-soft-grey">
        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Output Format
        </h2>
        <div className="space-y-2">
          {OUTPUT_FORMATS.map((fmt) => (
            <button
              key={fmt.key}
              onClick={() => state.setOutputFormat(fmt.key)}
              className={`w-full text-left px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors flex items-center justify-between cursor-pointer ${
                state.outputFormat === fmt.key
                  ? "bg-ink-black text-white"
                  : "bg-white border border-soft-grey text-metadata-grey hover:text-ink-black"
              }`}
            >
              <span>{fmt.label}</span>
              <span className="text-[10px] opacity-60">{fmt.ratio}</span>
            </button>
          ))}
        </div>
      </div>

      <SourceContentPanel state={state} />

      <div className="p-5 border-b border-soft-grey">
        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Content
        </h2>
        <CompositionEditor state={state} />
      </div>

      <div className="p-5 border-b border-soft-grey">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider">
            Design School
          </h2>
          <button
            onClick={() => state.setSpecimenGalleryOpen(true)}
            className="text-[10px] font-inter font-medium text-easel-green hover:text-easel-green/80 px-2 py-1 rounded hover:bg-easel-green/5 transition-colors whitespace-nowrap"
          >
            Browse Gallery
          </button>
        </div>
        <DesignSchoolPicker state={state} />
      </div>

      <div className="p-5">
        <MetadataToggles
          entityType={state.entityType}
          values={state.entityMeta}
          onChange={state.setEntityMeta}
          onToggleMeta={(key, value) => {
            console.log("Toggle meta:", key, value);
          }}
        />
      </div>
    </div>
  );
}