import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Wand2, Dna, ChevronDown, ChevronUp, Microscope, Atom } from "lucide-react";
import { TemplateMiniCanvas } from "./TemplateMiniCanvas";
import type { DNATemplateCard } from "@/hooks/useTemplateDirectory";
import { getSafeCompositionLabel } from "@/types/workspace";

interface TemplateCardProps {
  template: DNATemplateCard;
  viewMode: "grid" | "list";
}

const TIER_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  perfect: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  strong: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  good: { bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
  weak: { bg: "bg-stone-50", text: "text-stone-600", border: "border-stone-200" },
  none: { bg: "bg-stone-50", text: "text-stone-500", border: "border-stone-200" },
};

function MatchBadge({ tier, score }: { tier: string; score: number }) {
  const style = TIER_STYLES[tier] || TIER_STYLES.none;
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-inter font-semibold px-2 py-0.5 rounded-full border ${style.bg} ${style.text} ${style.border}`}
    >
      <Dna className="w-3 h-3" />
      {score}%
    </span>
  );
}

function ProvenanceSection({ template }: { template: DNATemplateCard }) {
  const [open, setOpen] = useState(false);
  const hasProvenance =
    template.provenanceSpecimens.length > 0 || template.provenanceAtoms.length > 0;

  if (!hasProvenance) return null;

  return (
    <div className="mt-3 pt-3 border-t border-[var(--wk-soft-grey)]">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-[11px] font-inter text-[var(--wk-meta-grey)] hover:text-[var(--wk-ink)] transition-colors cursor-pointer"
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        Provenance ({template.provenanceSpecimens.length} specimen
        {template.provenanceSpecimens.length !== 1 ? "s" : ""}, {template.provenanceAtoms.length} atom
        {template.provenanceAtoms.length !== 1 ? "s" : ""})
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          {template.provenanceSpecimens.length > 0 && (
            <div>
              <p className="text-[10px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-1 flex items-center gap-1">
                <Microscope className="w-3 h-3" />
                Specimens
              </p>
              <div className="flex flex-wrap gap-1.5">
                {template.provenanceSpecimens.map((sp) => (
                  <span
                    key={sp.id}
                    className="inline-flex items-center gap-1 text-[10px] font-inter bg-[var(--wk-paper)] text-[var(--wk-ink)] border border-[var(--wk-soft-grey)] px-2 py-0.5 rounded-full"
                    title={`${sp.title} (${sp.matchScore}% match)`}
                  >
                    {sp.previewUrl && (
                      <img
                        src={sp.previewUrl}
                        alt=""
                        className="w-3 h-3 rounded-sm object-cover"
                      />
                    )}
                    {sp.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          {template.provenanceAtoms.length > 0 && (
            <div>
              <p className="text-[10px] font-inter font-semibold text-[var(--wk-meta-grey)] uppercase tracking-wider mb-1 flex items-center gap-1">
                <Atom className="w-3 h-3" />
                Atoms
              </p>
              <div className="flex flex-wrap gap-1.5">
                {template.provenanceAtoms.map((atom) => (
                  <span
                    key={atom.id}
                    className="text-[10px] font-inter bg-[var(--wk-paper)] text-[var(--wk-ink)] border border-[var(--wk-soft-grey)] px-2 py-0.5 rounded-full"
                    title={`${atom.axis}: ${atom.label} (${Math.round(atom.confidence * 100)}% confidence)`}
                  >
                    {atom.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function TemplateCard({ template, viewMode }: TemplateCardProps) {
  const navigate = useNavigate();

  function handleUseTemplate() {
    const params = new URLSearchParams({
      composition: template.composition,
      colorMode: template.colorMode,
      typographyMode: template.typographyMode,
    });
    navigate(`/studio/editor?${params.toString()}`);
  }

  const tierLabel =
    template.matchTier === "perfect"
      ? "Perfect DNA Match"
      : template.matchTier === "strong"
        ? "Strong DNA Match"
        : template.matchTier === "good"
          ? "Good Match"
          : template.matchTier === "weak"
            ? "Partial Match"
            : "Generic Template";

  if (viewMode === "list") {
    return (
      <div className="group bg-white rounded-xl border border-[var(--wk-soft-grey)] hover:border-[var(--wk-green)]/30 transition-all p-4 flex items-center gap-5">
        {/* Mini preview */}
        <div className="w-[80px] h-[60px] rounded-lg overflow-hidden flex-shrink-0">
          <TemplateMiniCanvas
            composition={template.composition}
            colorMode={template.colorMode}
            typographyMode={template.typographyMode}
          />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <h3 className="font-garamond text-base font-semibold text-[var(--wk-ink)]">
              {template.name}
            </h3>
            <MatchBadge tier={template.matchTier} score={template.dnaMatchScore} />
            {template.dnaMatchScore >= 65 && (
              <span className="text-[10px] font-inter text-[var(--wk-meta-grey)]">
                {tierLabel}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter">
            {template.description}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className="text-[10px] font-inter bg-[var(--wk-soft-grey)]/40 text-[var(--wk-meta-grey)] px-2 py-0.5 rounded-full">
              {getSafeCompositionLabel(template.composition)}
            </span>
            {template.supportedContentTypes.slice(0, 3).map((ct) => (
              <span
                key={ct}
                className="text-[10px] font-inter bg-[var(--wk-soft-grey)]/40 text-[var(--wk-meta-grey)] px-2 py-0.5 rounded-full capitalize"
              >
                {ct}
              </span>
            ))}
          </div>
        </div>

        {/* Intents */}
        <div className="hidden lg:flex flex-col gap-1 w-[120px] flex-shrink-0">
          {template.supportedIntents.slice(0, 3).map((intent) => (
            <span key={intent} className="text-[10px] font-inter text-[var(--wk-meta-grey)]">
              {intent}
            </span>
          ))}
        </div>

        {/* Formats */}
        <div className="hidden lg:flex flex-col gap-1 w-[80px] flex-shrink-0">
          <span className="text-[10px] font-inter text-[var(--wk-meta-grey)] capitalize">
            {template.format}
          </span>
        </div>

        <button
          onClick={handleUseTemplate}
          className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--wk-ink)] text-white text-xs font-inter font-medium hover:bg-[var(--wk-soft-black)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Wand2 className="w-3 h-3" />
          Use
        </button>
      </div>
    );
  }

  return (
    <div className="group bg-white rounded-xl border border-[var(--wk-soft-grey)] overflow-hidden hover:border-[var(--wk-green)]/30 transition-all flex flex-col">
      {/* Preview canvas */}
      <div className="relative h-[200px] overflow-hidden">
        <div className="absolute inset-0 p-3">
          <TemplateMiniCanvas
            composition={template.composition}
            colorMode={template.colorMode}
            typographyMode={template.typographyMode}
          />
        </div>

        {/* DNA match badge */}
        <div className="absolute top-3 left-3">
          <MatchBadge tier={template.matchTier} score={template.dnaMatchScore} />
        </div>

        {/* Format badge */}
        <div className="absolute top-3 right-3">
          <span className="text-[10px] font-inter font-semibold bg-white/90 text-[var(--wk-ink)] border border-[var(--wk-soft-grey)] px-2 py-0.5 rounded-full capitalize">
            {template.format}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between mb-1.5 gap-2">
          <h3 className="font-garamond text-base font-semibold text-[var(--wk-ink)] leading-tight">
            {template.name}
          </h3>
        </div>

        <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter leading-relaxed mb-3">
          {template.description}
        </p>

        {/* Composition + format tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className="text-[10px] font-inter bg-[var(--wk-soft-grey)]/40 text-[var(--wk-meta-grey)] px-2 py-0.5 rounded-full">
            {getSafeCompositionLabel(template.composition)}
          </span>
          <span className="text-[10px] font-inter bg-[var(--wk-soft-grey)]/40 text-[var(--wk-meta-grey)] px-2 py-0.5 rounded-full capitalize">
            {template.format}
          </span>
          {template.styleTags.slice(0, 2).map((s) => (
            <span
              key={s}
              className="text-[10px] font-inter bg-[var(--wk-soft-grey)]/40 text-[var(--wk-meta-grey)] px-2 py-0.5 rounded-full capitalize"
            >
              {s}
            </span>
          ))}
        </div>

        {/* Match reasons */}
        {template.matchReasons.length > 0 && (
          <div className="mb-3">
            <p className="text-[10px] font-inter text-[var(--wk-meta-grey)] italic">
              {template.matchReasons.join(" · ")}
            </p>
          </div>
        )}

        {/* Provenance (collapsible) */}
        <ProvenanceSection template={template} />

        {/* Spacer */}
        <div className="flex-1" />

        {/* CTA */}
        <button
          onClick={handleUseTemplate}
          className="w-full mt-3 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--wk-ink)] text-white text-xs font-inter font-medium hover:bg-[var(--wk-soft-black)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Wand2 className="w-3 h-3" />
          Use Template
        </button>
      </div>
    </div>
  );
}