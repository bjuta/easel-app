import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  Plus,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  ChevronRight,
  Sparkles,
  FileText,
  Layers,
  Shield,
} from "lucide-react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { ArtDirectionService } from "@/lib/easel-api";
import type { BrandDesignSystem } from "@/lib/easel-api/artDirection";

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  draft: { label: "Draft", color: "bg-amber-100 text-amber-800", icon: Clock },
  needs_review: { label: "Needs Review", color: "bg-orange-100 text-orange-800", icon: AlertCircle },
  approved: { label: "Approved", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle },
  outdated: { label: "Outdated", color: "bg-gray-100 text-gray-800", icon: RefreshCw },
};

export default function ArtDirectionOverviewPage() {
  const { organizationId } = useAuthGuard();
  const [systems, setSystems] = useState<BrandDesignSystem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      // Default to org_001 in mock mode if no org set
      const orgId = organizationId ? String(organizationId) : "org_001";
      const { data, error: err } = await ArtDirectionService.listBrandDesignSystems(orgId);
      if (err) setError(err);
      else setSystems(data || []);
      setLoading(false);
    }
    load();
  }, [organizationId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-[#c45d3a] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#7a7068]">Loading art direction systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Studio
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-md bg-[#2a1810] flex items-center justify-center">
                  <Compass className="w-4 h-4 text-white" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">
                  Art Direction
                </h1>
              </div>
              <p className="text-sm text-[#7a7068]">
                Design systems that define how your brand behaves across every surface.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/studio/art-direction/template-family-drafts"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                Template Drafts
              </Link>
              <Link
                to="/studio/art-direction/promoted-template-families"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors whitespace-nowrap"
              >
                <i className="ri-check-double-line text-sm" />
                Promoted Families
              </Link>
              <Link
                to="/studio/art-direction/canvas-instances"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#c45d3a] bg-[#c45d3a]/5 hover:bg-[#c45d3a]/10 transition-colors whitespace-nowrap"
              >
                <i className="ri-edit-box-line text-sm" />
                Canvas Instances
              </Link>
              <Link
                to="/studio/art-direction/knowledge"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
              >
                <i className="ri-book-open-line text-sm" />
                Active Knowledge
              </Link>
              <Link
                to="/studio/art-direction/research-packs"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Research Packs
              </Link>
              <Link
                to="/studio/art-direction/review"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#eceae6] text-xs font-inter font-medium text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5" />
                Review Queue
              </Link>
              <Link
                to="/studio/art-direction/new"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Create System
              </Link>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {systems.length === 0 && !error && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-full bg-[#faf9f7] border border-[#eceae6] flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7 text-[#7a7068]" />
            </div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">
              No art direction systems yet
            </h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">
              Create a brand design system to help Easel generate better templates, layouts, campaigns, and assets.
            </p>
            <Link
              to="/studio/art-direction/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Create Design System
            </Link>
          </div>
        )}

        {/* System cards grid */}
        {systems.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {systems.map((system) => {
              const status = statusConfig[system.status] || statusConfig.draft;
              const StatusIcon = status.icon;
              const surfaces = Object.keys(system.surfaceRules || {}).length;
              const templates = system.templateBriefs?.length || 0;

              return (
                <Link
                  key={system.id}
                  to={`/studio/art-direction/${system.id}`}
                  className="group bg-white rounded-lg border border-[#eceae6] p-5 hover:border-[#c45d3a]/30 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${status.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {status.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#7a7068] font-inter">
                      v{system.version}
                    </span>
                  </div>

                  <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-1 group-hover:text-[#c45d3a] transition-colors">
                    {system.brandSummary?.name || system.name}
                  </h3>
                  <p className="text-xs text-[#7a7068] font-inter mb-3">
                    {system.artDirectionDna?.primaryReferenceSchool || "No primary direction"}
                  </p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-xs text-[#7a7068] font-inter">
                      <Layers className="w-3.5 h-3.5" />
                      <span>{surfaces} surfaces defined</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#7a7068] font-inter">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{templates} template briefs</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#7a7068] font-inter">
                      <Shield className="w-3.5 h-3.5" />
                      <span>{system.qualityGates?.mustAlways?.length || 0} quality gates</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#eceae6]">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-[#7a7068] font-inter">Confidence</span>
                      <span className="text-xs font-medium text-[#2a1810] font-inter">
                        {Math.round(system.confidence * 100)}%
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#c45d3a] font-inter group-hover:translate-x-0.5 transition-transform">
                      Open System
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Info panel */}
        <div className="mt-10 bg-white rounded-lg border border-[#eceae6] p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-[#faf9f7] border border-[#eceae6] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#c45d3a]" />
            </div>
            <div>
              <h3 className="font-garamond text-lg font-semibold text-[#2a1810] mb-1">
                How Art Direction works
              </h3>
              <p className="text-sm text-[#7a7068] font-inter leading-relaxed mb-3">
                Easel creates a design system for each brand before generating campaign assets. 
                This system defines how the brand behaves across posters, ads, videos, brochures, 
                social media, product launches, warnings, signage, and other surfaces.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Brand DNA", "Design Tokens", "Surface Rules", "Template Briefs", "Quality Gates"].map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#faf9f7] border border-[#eceae6] text-[11px] font-inter text-[#7a7068]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}