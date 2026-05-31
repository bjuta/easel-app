import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Shield,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { ArtDirectionService } from "@/lib/easel-api";
import type { BrandDesignSystem } from "@/lib/easel-api/artDirection";

interface CanvasArtDirectionPanelProps {
  currentSurface?: string;
  templateFamily?: string;
}

export default function CanvasArtDirectionPanel({
  currentSurface = "social",
  templateFamily = "",
}: CanvasArtDirectionPanelProps) {
  const { organizationId } = useBrandConfig();
  const [expanded, setExpanded] = useState(true);
  const [system, setSystem] = useState<BrandDesignSystem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!organizationId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      // Pick the first approved system for this org
      const orgId = organizationId ? String(organizationId) : "org_001";
      const { data } = await ArtDirectionService.listBrandDesignSystems(orgId);
      const approved = data?.find((s) => s.status === "approved") || data?.[0] || null;
      setSystem(approved);
      setLoading(false);
    }
    load();
  }, [organizationId]);

  if (loading) {
    return (
      <div className="bg-white border border-[#eceae6] rounded-lg p-3 flex items-center gap-2 mb-3">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7a7068]" />
        <span className="text-xs text-[#7a7068] font-inter">Loading art direction...</span>
      </div>
    );
  }

  if (!system) {
    return (
      <div className="bg-[#faf9f7] border border-[#eceae6] rounded-lg p-3 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <Compass className="w-3.5 h-3.5 text-[#7a7068]" />
          <span className="text-xs font-inter font-medium text-[#2a1810]">Art Direction</span>
        </div>
        <p className="text-[11px] text-[#7a7068] font-inter mb-2">
          No design system active. Create one to guide asset generation.
        </p>
        <Link
          to="/studio/art-direction/new"
          className="inline-flex items-center gap-1 text-[11px] text-[#c45d3a] font-inter hover:underline"
        >
          Create system
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    );
  }

  const surfaceRule = system.surfaceRules?.[currentSurface];

  const warnings: string[] = [];
  if (surfaceRule) {
    // Simulate some warnings based on context
    if (currentSurface === "google_ad") {
      warnings.push("CTA contrast may be below recommended threshold");
    }
  }

  const appliedRules: string[] = surfaceRule?.ctaRules?.slice(0, 2) || [];
  const doRules = surfaceRule?.do?.slice(0, 2) || [];

  return (
    <div className="bg-white border border-[#eceae6] rounded-lg overflow-hidden mb-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-[#faf9f7] transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#2a1810] flex items-center justify-center">
            <Compass className="w-3 h-3 text-white" />
          </div>
          <span className="text-xs font-inter font-semibold text-[#2a1810]">Art Direction</span>
          {warnings.length > 0 && (
            <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-inter font-bold flex items-center justify-center">
              {warnings.length}
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-3.5 h-3.5 text-[#7a7068]" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-[#7a7068]" />
        )}
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-3 border-t border-[#eceae6]">
          {/* Active system */}
          <div className="pt-3">
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Active System</p>
            <div className="flex items-center justify-between">
              <p className="text-xs font-inter font-medium text-[#2a1810]">{system.name}</p>
              <Link
                to={`/studio/art-direction/${system.id}`}
                className="text-[10px] text-[#c45d3a] font-inter hover:underline flex items-center gap-0.5"
              >
                View
                <ExternalLink className="w-2.5 h-2.5" />
              </Link>
            </div>
            <p className="text-[10px] text-[#7a7068] font-inter">
              {system.artDirectionDna?.primaryReferenceSchool} direction
            </p>
          </div>

          {/* Surface */}
          <div>
            <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1">Surface</p>
            <p className="text-xs font-inter font-medium text-[#2a1810] capitalize">
              {currentSurface.replace("_", " ")}
            </p>
          </div>

          {/* Applied rules */}
          {(appliedRules.length > 0 || doRules.length > 0) && (
            <div>
              <p className="text-[10px] text-[#7a7068] font-inter uppercase tracking-wider mb-1.5">Rules Applied</p>
              <ul className="space-y-1">
                {[...appliedRules, ...doRules].slice(0, 3).map((rule, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[11px] text-[#2a1810] font-inter">
                    <CheckCircle2 className="w-3 h-3 text-green-600 shrink-0 mt-0.5" />
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings */}
          {warnings.length > 0 && (
            <div className="bg-amber-50 rounded-md p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                <p className="text-[10px] font-inter font-semibold text-amber-800 uppercase tracking-wider">Warnings</p>
              </div>
              <ul className="space-y-1">
                {warnings.map((w, i) => (
                  <li key={i} className="text-[11px] text-amber-700 font-inter">{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Quality gate indicator */}
          <div className="flex items-center gap-2 pt-1">
            <Shield className="w-3 h-3 text-[#7a7068]" />
            <p className="text-[10px] text-[#7a7068] font-inter">
              {system.qualityGates?.mustAlways?.length || 0} quality gates active
            </p>
          </div>
        </div>
      )}
    </div>
  );
}