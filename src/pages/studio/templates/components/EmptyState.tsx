import { Link } from "react-router-dom";
import { Dna, FlaskConical, Library, Sparkles, ArrowRight } from "lucide-react";

interface EmptyStateProps {
  hasBrandDNA: boolean;
  hasSpecimens: boolean;
  hasTemplateFamilies: boolean;
  organizationId: number | null;
  onGenerate?: () => void;
  generating?: boolean;
}

export function EmptyState({
  hasBrandDNA,
  hasSpecimens,
  hasTemplateFamilies,
  organizationId,
  onGenerate,
  generating,
}: EmptyStateProps) {
  // If absolutely nothing exists
  if (!hasBrandDNA && !hasSpecimens && !hasTemplateFamilies) {
    return (
      <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-[var(--wk-paper)] border border-[var(--wk-soft-grey)] flex items-center justify-center mx-auto mb-4">
          <Dna className="w-6 h-6 text-[var(--wk-meta-grey)]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[var(--wk-ink)] mb-2">
          No templates yet
        </h3>
        <p className="text-sm text-[var(--wk-meta-grey)] font-inter max-w-md mx-auto mb-6">
          Your Template Directory pulls from three sources: your Brand DNA, the Design Library
          specimens, and the template family database. Set these up to start generating
          DNA-matched templates.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left mb-6">
          <div className="p-4 rounded-lg bg-[var(--wk-paper)] border border-[var(--wk-soft-grey)]">
            <FlaskConical className="w-4 h-4 text-[var(--wk-meta-grey)] mb-2" />
            <p className="text-xs font-inter font-semibold text-[var(--wk-ink)] mb-1">
              1. Brand DNA
            </p>
            <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter">
              Define your industry, visual identity, and design preferences so templates can
              match your brand.
            </p>
            {organizationId && (
              <Link
                to="/studio/brand-config"
                className="inline-flex items-center gap-1 mt-2 text-[11px] font-inter text-[var(--wk-ink)] hover:underline"
              >
                Set up <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="p-4 rounded-lg bg-[var(--wk-paper)] border border-[var(--wk-soft-grey)]">
            <Library className="w-4 h-4 text-[var(--wk-meta-grey)] mb-2" />
            <p className="text-xs font-inter font-semibold text-[var(--wk-ink)] mb-1">
              2. Design Library
            </p>
            <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter">
              Add approved specimens and atoms to the admin Design Library. These become the
              visual references for template generation.
            </p>
            <Link
              to="/studio/admin/design-library"
              className="inline-flex items-center gap-1 mt-2 text-[11px] font-inter text-[var(--wk-ink)] hover:underline"
            >
              Open Library <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-4 rounded-lg bg-[var(--wk-paper)] border border-[var(--wk-soft-grey)]">
            <Sparkles className="w-4 h-4 text-[var(--wk-meta-grey)] mb-2" />
            <p className="text-xs font-inter font-semibold text-[var(--wk-ink)] mb-1">
              3. Generate
            </p>
            <p className="text-[11px] text-[var(--wk-meta-grey)] font-inter">
              Once your Brand DNA is set, auto-generate template families matched to your
              industry and design preferences.
            </p>
            {onGenerate && (
              <button
                onClick={onGenerate}
                disabled={generating}
                className="inline-flex items-center gap-1 mt-2 text-[11px] font-inter text-[var(--wk-ink)] hover:underline cursor-pointer disabled:opacity-50"
              >
                {generating ? "Generating..." : "Generate Now"}{" "}
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // If we have brand DNA but no templates yet
  if (hasBrandDNA && !hasTemplateFamilies) {
    return (
      <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-[var(--wk-paper)] border border-[var(--wk-soft-grey)] flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-6 h-6 text-[var(--wk-meta-grey)]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[var(--wk-ink)] mb-2">
          Brand DNA is set — generate templates
        </h3>
        <p className="text-sm text-[var(--wk-meta-grey)] font-inter max-w-md mx-auto mb-6">
          Your Brand DNA is configured. Generate template families matched to your industry
          and design preferences to populate the directory.
        </p>
        {onGenerate && (
          <button
            onClick={onGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--wk-ink)] text-white text-sm font-inter font-medium hover:bg-[var(--wk-soft-black)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? "Generating..." : "Generate Template Families"}
          </button>
        )}
      </div>
    );
  }

  // If we have templates but no specimens (partial match state)
  if (hasTemplateFamilies && !hasSpecimens) {
    return (
      <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-[var(--wk-paper)] border border-[var(--wk-soft-grey)] flex items-center justify-center mx-auto mb-4">
          <Library className="w-6 h-6 text-[var(--wk-meta-grey)]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-[var(--wk-ink)] mb-2">
          Templates are live — enrich with specimens
        </h3>
        <p className="text-sm text-[var(--wk-meta-grey)] font-inter max-w-md mx-auto mb-6">
          Template families are loaded, but no Design Library specimens have been matched yet.
          Add approved specimens and atoms to unlock DNA-matched scoring and richer template
          provenance.
        </p>
        <Link
          to="/studio/admin/design-library"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--wk-ink)] text-white text-sm font-inter font-medium hover:bg-[var(--wk-soft-black)] transition-colors cursor-pointer"
        >
          <Library className="w-4 h-4" />
          Open Design Library
        </Link>
      </div>
    );
  }

  // Fallback — generic empty
  return (
    <div className="bg-white rounded-xl border border-[var(--wk-soft-grey)] p-10 text-center">
      <h3 className="font-garamond text-xl font-semibold text-[var(--wk-ink)] mb-2">
        No templates match
      </h3>
      <p className="text-sm text-[var(--wk-meta-grey)] font-inter">
        Try adjusting your filters or search query.
      </p>
    </div>
  );
}