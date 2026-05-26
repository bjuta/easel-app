import { useState, useCallback, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  Filter,
  Search,
  ChevronDown,
  Eye,
  Plus,
  Minus,
  Save,
  AlertTriangle,
  Maximize2,
  X,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  BarChart3,
  GitMerge,
  Tag,
} from "lucide-react";
import { getSchoolColor } from "./lib/schoolAtoms";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  HealthCard,
  StatusBadge,
  SeverityBadge,
  LoadingSpinner,
  EmptyState,
  DetailDrawer,
  ConfirmModal,
  LiveIndicator,
} from "../components/AdminComponents";
import type {
  Specimen,
  AtomAssignment,
  SpecimenFilters,
} from "@/lib/easelAdminApi";
import { easelApi } from "@/lib/easelApi";
import { supabase } from "@/lib/supabase";
import {
  listSpecimens,
  approveSpecimen,
  rejectSpecimen,
  updateSpecimenAtoms,
  batchReview,
} from "@/lib/easelAdminApi";
import { useLivePolling } from "@/hooks/useLivePolling";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { POLL_DESIGN_LIBRARY, DEFAULT_ATOM_CONFIDENCE } from "../config/adminConstants";
import { computeMarketplacePrice } from "@/lib/marketplacePricing";
import ImportSpecimenModal from "./components/ImportSpecimenModal";
import CoverageDashboard from "./components/CoverageDashboard";
import BatchGeneratorModal from "./components/BatchGeneratorModal";
import PreflightScorePanel from "./components/PreflightScorePanel";
import SpecimenRenderer from "./components/SpecimenRenderer";

function specimenFallbackDataUrl(title: string, format?: string | null) {
  const safeTitle = (title || "Specimen").replace(/[<>&'"]/g, "").slice(0, 48);
  const safeFormat = (format || "feed").replace(/[<>&'"]/g, "").slice(0, 20);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='400' viewBox='0 0 640 400'><rect width='640' height='400' fill='#f5f5f4'/><rect x='16' y='16' width='608' height='368' rx='14' fill='#ffffff' stroke='#e7e5e4'/><text x='40' y='90' fill='#78716c' font-family='Inter, Arial, sans-serif' font-size='20'>Preview unavailable</text><text x='40' y='140' fill='#1c1917' font-family='Inter, Arial, sans-serif' font-size='30' font-weight='600'>${safeTitle}</text><text x='40' y='182' fill='#57534e' font-family='Inter, Arial, sans-serif' font-size='18'>${safeFormat}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Optimistic status override map: id -> status
function useOptimisticStatus() {
  const [optimisticStatus, setOptimisticStatus] = useState<Record<string, string>>({});

  const setStatus = useCallback((id: string, status: string) => {
    setOptimisticStatus((prev) => ({ ...prev, [id]: status }));
  }, []);

  const setStatuses = useCallback((ids: string[], status: string) => {
    setOptimisticStatus((prev) => {
      const next = { ...prev };
      ids.forEach((id) => (next[id] = status));
      return next;
    });
  }, []);

  const resolveMatches = useCallback((specimens: Specimen[]) => {
    setOptimisticStatus((prev) => {
      const next: Record<string, string> = {};
      let removed = false;
      for (const [id, status] of Object.entries(prev)) {
        const match = specimens.find((s) => s.id === id);
        if (!match || match.status !== status) {
          next[id] = status;
        } else {
          removed = true;
        }
      }
      return removed ? next : prev;
    });
  }, []);

  const clear = useCallback(() => setOptimisticStatus({}), []);

  return { optimisticStatus, setStatus, setStatuses, resolveMatches, clear };
}

function SpecimenCard({
  specimen,
  optimisticStatus,
  selected,
  onSelect,
  onReview,
}: {
  specimen: Specimen;
  optimisticStatus?: string;
  selected: boolean;
  onSelect: (id: string) => void;
  onReview: (s: Specimen) => void;
}) {
  const displayStatus = optimisticStatus || specimen.status;
  const statusColor =
    displayStatus === "approved"
      ? "text-green-700 bg-green-50"
      : displayStatus === "rejected"
      ? "text-red-700 bg-red-50"
      : displayStatus === "archived"
      ? "text-gray-500 bg-gray-100"
      : "text-amber-700 bg-amber-50";

  const overallScore = specimen.preflight_scores?.overall;
  const scoreColor =
    overallScore === undefined
      ? "text-metadata-grey"
      : overallScore >= 0.8
      ? "text-green-600"
      : overallScore >= 0.65
      ? "text-yellow-600"
      : "text-red-600";

  return (
    <tr className={`border-b border-soft-grey transition-colors ${selected ? "bg-paper" : "hover:bg-paper/50"}`}>
      <td className="px-4 py-3 w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect(specimen.id)}
          className="rounded border-soft-grey accent-ink-black"
        />
      </td>
      <td className="px-4 py-3 w-16">
        {specimen.preview_url ? (
          <img
            src={specimen.preview_url}
            alt={specimen.title}
            className="w-10 h-10 rounded object-cover object-top bg-paper"
            onError={(e) => {
              e.currentTarget.src = specimenFallbackDataUrl(specimen.title, specimen.format);
            }}
          />
        ) : (
          <div className="w-10 h-10 rounded bg-paper border border-soft-grey flex items-center justify-center">
            <span className="text-[10px] text-metadata-grey font-inter">
              {specimen.format?.replace(/:/g, "") || "—"}
            </span>
          </div>
        )}
      </td>
      <td className="px-4 py-3 min-w-[180px]">
        <div className="flex items-start gap-1.5">
          <p className="text-xs font-inter font-medium text-ink-black leading-snug">{specimen.title}</p>
          {specimen.is_hybrid && (
            <GitMerge className="w-3 h-3 text-metadata-grey mt-0.5 shrink-0" title="Hybrid specimen" />
          )}
          {specimen.duplicate_of && (
            <span className="inline-flex items-center px-1 rounded bg-red-50 text-[9px] text-red-600 font-inter" title={`Duplicate of ${specimen.duplicate_of}`}>
              dup
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <p className="text-[10px] text-metadata-grey font-inter">
            {specimen.source_type.replace(/_/g, " ")} · {specimen.format}
          </p>
          {specimen.industry_context && (
            <span className="text-[10px] text-metadata-grey font-inter capitalize">
              · {specimen.industry_context.replace(/_/g, " ")}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <span className="text-[10px] font-inter text-metadata-grey capitalize">{specimen.role.replace(/_/g, " ")}</span>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <div className="flex flex-wrap gap-1">
          {/* Primary discipline tag — prominent, colored */}
          {specimen.primary_discipline && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-inter font-semibold border"
              style={{
                backgroundColor: getSchoolColor(specimen.primary_discipline) + "18",
                borderColor: getSchoolColor(specimen.primary_discipline) + "40",
                color: getSchoolColor(specimen.primary_discipline),
              }}
            >
              <Tag className="w-2.5 h-2.5" />
              {specimen.primary_discipline.replace(/_/g, " ")}
            </span>
          )}
          {/* Secondary discipline tags */}
          {specimen.discipline_tags
            .filter((t) => t !== specimen.primary_discipline)
            .slice(0, 1)
            .map((t) => (
              <span key={t} className="inline-block px-1.5 py-0.5 bg-paper rounded text-[10px] font-inter text-metadata-grey">
                {t}
              </span>
            ))}
        </div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${statusColor}`}>
          {displayStatus.replace(/_/g, " ")}
        </span>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <div className="flex items-center gap-2">
          {specimen.coverage_warnings.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 font-inter">
              <AlertTriangle className="w-3 h-3" />
              {specimen.coverage_warnings.length}
            </span>
          )}
          {overallScore !== undefined && (
            <span className={`text-[10px] font-inter font-medium ${scoreColor}`}>
              {(overallScore * 100).toFixed(0)}%
            </span>
          )}
          <span className="text-[10px] text-metadata-grey font-inter">
            {(specimen.extracted_atoms?.length || 0)} atoms
          </span>
        </div>
      </td>
      <td className="px-4 py-3">
        <button
          onClick={() => onReview(specimen)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-soft-grey text-[10px] font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
        >
          <Eye className="w-3 h-3" />
          Review
        </button>
      </td>
    </tr>
  );
}

function AtomEditor({
  atoms,
  onChange,
}: {
  atoms: AtomAssignment[];
  onChange: (atoms: AtomAssignment[]) => void;
}) {
  const updateAtom = (i: number, field: keyof AtomAssignment, val: string | number) => {
    const updated = atoms.map((a, idx) => (idx === i ? { ...a, [field]: val } : a));
    onChange(updated);
  };

  const removeAtom = (i: number) => onChange(atoms.filter((_, idx) => idx !== i));

  const addAtom = () =>
    onChange([
      ...atoms,
      { axis: "", value: "", strength: "secondary", confidence: DEFAULT_ATOM_CONFIDENCE, evidence: "" },
    ]);

  return (
    <div className="space-y-2">
      {atoms.map((atom, i) => (
        <div key={i} className="rounded-lg border border-soft-grey bg-paper p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Axis
              </label>
              <input
                value={atom.axis}
                onChange={(e) => updateAtom(i, "axis", e.target.value)}
                className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
                placeholder="e.g. palette"
              />
            </div>
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Value
              </label>
              <input
                value={atom.value}
                onChange={(e) => updateAtom(i, "value", e.target.value)}
                className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ink-black/20"
                placeholder="e.g. monochromatic"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Strength
              </label>
              <select
                value={atom.strength}
                onChange={(e) => updateAtom(i, "strength", e.target.value)}
                className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none"
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="supporting">Supporting</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
                Confidence
              </label>
              <input
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={atom.confidence}
                onChange={(e) => updateAtom(i, "confidence", parseFloat(e.target.value))}
                className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => removeAtom(i)}
                className="w-full flex items-center justify-center gap-1 px-2 py-1 rounded border border-red-100 text-[10px] text-red-600 hover:bg-red-50 transition-colors"
              >
                <Minus className="w-3 h-3" />
                Remove
              </button>
            </div>
          </div>
          <div>
            <label className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide block mb-1">
              Evidence
            </label>
            <input
              value={atom.evidence}
              onChange={(e) => updateAtom(i, "evidence", e.target.value)}
              className="w-full text-xs font-inter bg-white rounded border border-soft-grey px-2 py-1 focus:outline-none"
              placeholder="Textual evidence from specimen"
            />
          </div>
        </div>
      ))}
      <button
        onClick={addAtom}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:border-metadata-grey/40 transition-colors w-full justify-center"
      >
        <Plus className="w-3 h-3" />
        Add atom
      </button>
    </div>
  );
}

export default function SpecimenReviewPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [drawerSpecimen, setDrawerSpecimen] = useState<Specimen | null>(null);
  const [editAtoms, setEditAtoms] = useState<AtomAssignment[]>([]);
  const [curatorNote, setCuratorNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [approveModal, setApproveModal] = useState<Specimen | null>(null);
  const [rejectModal, setRejectModal] = useState<Specimen | null>(null);
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [renderSeed, setRenderSeed] = useState(1);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [showCoverage, setShowCoverage] = useState(false);
  const [publishingToMarketplace, setPublishingToMarketplace] = useState(false);
  const { optimisticStatus, setStatus, setStatuses, resolveMatches, clear } = useOptimisticStatus();
  const [activeLibraryVersion, setActiveLibraryVersion] = useState<string>("—");

  // Advanced filters
  const [schoolFilter, setSchoolFilter] = useState<string>("all");
  const [formatFilter, setFormatFilter] = useState<string>("all");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [layoutFilter, setLayoutFilter] = useState<string>("all");
  const [batchFilter, setBatchFilter] = useState<string>("all");

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 25;

  const {
    data: specimensData,
    loading,
    lastUpdated,
    isLive,
    isStale,
    pause,
    resume,
    refresh,
    paused,
  } = useLivePolling<Specimen[]>({
    fetcher: async () => {
      if (!org) return [];
      const params = new URLSearchParams();
      params.set("organization_id", String(org.id));
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      if (schoolFilter !== "all") params.set("primary_discipline", schoolFilter);
      if (formatFilter !== "all") params.set("format", formatFilter);
      if (industryFilter !== "all") params.set("industry_context", industryFilter);
      if (layoutFilter !== "all") params.set("layout_family", layoutFilter);
      if (batchFilter !== "all") params.set("generation_batch", batchFilter);
      const res = await easelApi.getSpecimens(params.toString());
      const data = res.items || [];
      return (data || []).map((row) => ({
        ...row,
        discipline_tags: row.discipline_tags || [],
        use_case_affinity: row.use_case_affinity || [],
        extracted_atoms: row.extracted_atoms || [],
        corrected_atoms: row.corrected_atoms || [],
        coverage_warnings: row.coverage_warnings || [],
        primary_atoms_demonstrated: row.primary_atoms_demonstrated || [],
        secondary_atoms_demonstrated: row.secondary_atoms_demonstrated || [],
        first_principles_used: row.first_principles_used || [],
        anti_rules_checked: row.anti_rules_checked || [],
        preflight_scores: row.preflight_scores || undefined,
      })) as Specimen[];
    },
    intervalMs: POLL_DESIGN_LIBRARY,
  });


  // Resolve optimistic overrides once real data confirms the change
  useEffect(() => {
    if (specimensData && specimensData.length > 0) {
      resolveMatches(specimensData);
    }
  }, [specimensData, resolveMatches]);

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  const specimens = specimensData || [];

  const toggleSelect = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const openReview = (s: Specimen) => {
    setDrawerSpecimen(s);
    setEditAtoms(s.corrected_atoms?.length ? s.corrected_atoms : s.extracted_atoms || []);
    setCuratorNote(s.curator_notes || "");
  };

  const handleSaveAtoms = async () => {
    if (!drawerSpecimen || !org) return;
    setSaving(true);
    const res = await updateSpecimenAtoms(drawerSpecimen.id, editAtoms, curatorNote);
    if (res.ok) {
      setFeedback({ msg: "Corrections saved.", ok: true });
      refresh();
    } else {
      setFeedback({ msg: "Save failed: " + (res.error?.message || "unknown error"), ok: false });
    }
    setSaving(false);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleApprove = async (note: string) => {
    if (!approveModal || !org) return;
    setStatus(approveModal.id, "approved");

    // Generate persistent SVG preview before approving
    let previewUrl = approveModal.preview_url;
    if (!previewUrl) {
      try {
        const { generateSpecimenPreviewDataURL } = await import("@/lib/specimenSVG");
        const specimenData = {
          school: approveModal.primary_discipline || "swiss",
          format: approveModal.format || "feed",
          headline: approveModal.title || "Untitled",
          subline: approveModal.why_this_belongs || "",
          cta: "Explore",
          entity_type: approveModal.source_type || "content",
        };
        previewUrl = generateSpecimenPreviewDataURL(specimenData, 1);
      } catch {
        // Preview generation is best-effort; don't block approval
      }
    }

    try {
      await easelApi.approveSpecimen(approveModal.id, note);
      setFeedback({ msg: "Specimen approved.", ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      setFeedback({ msg: "Approval failed: " + msg, ok: false });
    }
    setApproveModal(null);
    setDrawerSpecimen(null);
    refresh();
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleReject = async (reason: string) => {
    if (!rejectModal || !org) return;
    setStatus(rejectModal.id, "rejected");
    try {
      await easelApi.rejectSpecimen(rejectModal.id, reason);
      setFeedback({ msg: "Specimen rejected.", ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      setFeedback({ msg: "Rejection failed: " + msg, ok: false });
    }
    setRejectModal(null);
    setDrawerSpecimen(null);
    refresh();
    setTimeout(() => setFeedback(null), 4000);
  };

  const handlePublishToMarketplace = async () => {
    if (!drawerSpecimen || !org) return;
    setPublishingToMarketplace(true);

    try {
      // Fetch all approved specimens for pricing comparison
      const { data: allApproved } = await supabase
        .from("admin_specimens")
        .select("id, primary_discipline, extracted_atoms")
        .eq("status", "approved")
        .eq("organization_id", org.id);

      const pricing = computeMarketplacePrice(
        drawerSpecimen,
        (allApproved || []) as { id: string; primary_discipline: string; extracted_atoms?: { axis: string; value: string }[] }[],
      );

      const { error } = await supabase
        .from("admin_specimens")
        .update({
          marketplace_status: "listed",
          marketplace_price: pricing.finalPrice,
          marketplace_pricing_factors: pricing.pricingFactors as unknown as Record<string, unknown>,
          marketplace_listed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", drawerSpecimen.id)
        .eq("organization_id", org.id);

      if (!error) {
        setFeedback({
          msg: `Listed on marketplace for $${pricing.finalPrice} (${pricing.priceLabel} tier).`,
          ok: true,
        });
      } else {
        setFeedback({ msg: "Failed to publish: " + error.message, ok: false });
      }
    } catch (err) {
      setFeedback({
        msg: "Publishing failed: " + (err instanceof Error ? err.message : "Unknown error"),
        ok: false,
      });
    } finally {
      setPublishingToMarketplace(false);
      refresh();
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleBatchAction = async (action: "approve" | "reject" | "archive") => {
    if (!selected.length || !org) return;
    const newStatus = action === "archive" ? "archived" : action === "approve" ? "approved" : "rejected";
    setStatuses(selected, newStatus);
    try {
      if (action === "approve") {
        await Promise.all(selected.map((id) => easelApi.approveSpecimen(id)));
      } else if (action === "reject") {
        await Promise.all(selected.map((id) => easelApi.rejectSpecimen(id, "Batch rejection")));
      } else {
        const res = await batchReview({ ids: selected, action: "archive" });
        if (!res.ok) throw new Error(res.error?.message || "archive failed");
      }
      setFeedback({ msg: `${selected.length} specimens ${action}d.`, ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      setFeedback({ msg: `Batch ${action} failed: ${msg}`, ok: false });
    }
    setSelected([]);
    refresh();
    setTimeout(() => setFeedback(null), 4000);
  };
  const handleDedupeGeneratedSpecimens = async () => {
    try {
      const result = await easelApi.dedupeSpecimens();
      setFeedback({
        msg: `Deduped generated specimens: ${result.duplicate_groups} duplicate groups, ${result.rows_superseded} superseded, ${result.rows_kept} kept.`,
        ok: true,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      setFeedback({ msg: `Dedupe failed: ${msg}`, ok: false });
    }
    refresh();
    setTimeout(() => setFeedback(null), 5000);
  };

  const filtered = specimens.filter((s) => {
    const matchSearch =
      !search || s.title.toLowerCase().includes(search.toLowerCase()) || s.id.includes(search);
    const matchStatus = statusFilter === "all" || s.status === statusFilter;
    const matchSchool = schoolFilter === "all" || s.primary_discipline === schoolFilter;
    const matchFormat = formatFilter === "all" || s.format === formatFilter;
    const matchIndustry = industryFilter === "all" || s.industry_context === industryFilter;
    const matchLayout = layoutFilter === "all" || s.layout_family === layoutFilter;
    const matchBatch = batchFilter === "all" || s.generation_batch === batchFilter;
    return matchSearch && matchStatus && matchSchool && matchFormat && matchIndustry && matchLayout && matchBatch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, schoolFilter, formatFilter, industryFilter, layoutFilter, batchFilter]);

  const pendingCount = specimens.filter((s) => (optimisticStatus[s.id] || s.status) === "needs_review").length;
  const warningCount = specimens.reduce((n, s) => n + s.coverage_warnings.length, 0);
  const canonicalAtoms = specimens.reduce((n, s) => n + (s.corrected_atoms?.length || 0), 0);
  const latestRunId = specimens.reduce<string | null>((latest, s) => {
    if (!s.generation_run_id) return latest;
    if (!latest) return s.generation_run_id;
    return s.created_at > (specimens.find((x) => x.generation_run_id === latest)?.created_at || "") ? s.generation_run_id : latest;
  }, null);
  const inLatestRun = (s: Specimen) => latestRunId && s.generation_run_id === latestRunId;
  const pendingLatestBatch = specimens.filter((s) => inLatestRun(s) && (optimisticStatus[s.id] || s.status) === "needs_review").length;
  const approvedLatestBatch = specimens.filter((s) => inLatestRun(s) && (optimisticStatus[s.id] || s.status) === "approved").length;
  const rejectedLatestBatch = specimens.filter((s) => inLatestRun(s) && (optimisticStatus[s.id] || s.status) === "rejected").length;

  if (orgLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner text="Checking organization access..." />
        </div>
      </AdminLayout>
    );
  }

  if (!org) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <EmptyState
            title="Admin access required"
            message="You need to be an active admin or owner of an organization to access the admin modules. Contact your organization founder to request access."
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Specimen Review Workbench"
        subtitle="Review specimens, correct atom annotations, approve usable training examples and reject weak ones."
        status={
          <LiveIndicator
            isLive={isLive}
            isStale={isStale}
            lastUpdated={lastUpdated}
            onPause={pause}
            onResume={resume}
            onRefresh={refresh}
            paused={paused}
          />
        }
        primaryAction={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBatchModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-ink-black text-xs font-inter font-medium hover:bg-paper transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3" />
              Generate Batch
            </button>
            <button
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
            >
              Import Specimens
            </button>
            <button
              onClick={handleDedupeGeneratedSpecimens}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-ink-black text-xs font-inter font-medium hover:bg-paper transition-colors whitespace-nowrap"
            >
              Clean duplicate generated specimens
            </button>
          </div>
        }
      />

      {/* Feedback toast */}
      {feedback && (
        <div
          className={`fixed bottom-6 right-6 z-[90] px-4 py-2.5 rounded-lg text-xs font-inter font-medium shadow-lg border transition-all ${
            feedback.ok
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="inline w-3 h-3 mr-1.5" /> : <XCircle className="inline w-3 h-3 mr-1.5" />}
          {feedback.msg}
        </div>
      )}

      {/* Health strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <HealthCard label="Pending Review Total" value={pendingCount} status={pendingCount > 0 ? "warning" : "pass"} />
        <HealthCard label="Pending Latest Batch" value={pendingLatestBatch} />
        <HealthCard label="Approved This Batch" value={approvedLatestBatch} />
        <HealthCard label="Rejected This Batch" value={rejectedLatestBatch} />
        <HealthCard label="Canonical Atoms (draft)" value={canonicalAtoms} status="pass" />
        <HealthCard label="Coverage Warnings" value={warningCount} status={warningCount > 0 ? "warning" : "pass"} />
        <HealthCard label="Active Draft Library" value={activeLibraryVersion} />
      </div>

      {/* Bulk action bar */}
      {selected.length > 0 && (
        <div className="mb-4 flex items-center gap-2 px-4 py-2.5 bg-white rounded-lg border border-soft-grey">
          <span className="text-xs font-inter text-metadata-grey">{selected.length} selected</span>
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              onClick={() => handleBatchAction("approve")}
              className="px-3 py-1 rounded-md bg-green-600 text-white text-xs font-inter font-medium hover:bg-green-700 transition-colors whitespace-nowrap"
            >
              Approve All
            </button>
            <button
              onClick={() => handleBatchAction("reject")}
              className="px-3 py-1 rounded-md bg-red-600 text-white text-xs font-inter font-medium hover:bg-red-700 transition-colors whitespace-nowrap"
            >
              Reject All
            </button>
            <button
              onClick={() => handleBatchAction("archive")}
              className="px-3 py-1 rounded-md border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors whitespace-nowrap"
            >
              Archive
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs font-inter bg-white border border-soft-grey rounded-lg focus:outline-none focus:ring-1 focus:ring-ink-black/20"
              placeholder="Search by title or ID..."
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-8 pr-7 py-2 text-xs font-inter bg-white border border-soft-grey rounded-lg focus:outline-none appearance-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="needs_review">Needs Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-metadata-grey pointer-events-none" />
          </div>
          <button
            onClick={() => setShowCoverage((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-inter font-medium transition-colors whitespace-nowrap ${
              showCoverage
                ? "bg-paper border-ink-black text-ink-black"
                : "bg-white border-soft-grey text-metadata-grey hover:text-ink-black"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            {showCoverage ? "Hide Coverage" : "Coverage"}
          </button>
        </div>

        {/* Advanced filter row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="text-xs font-inter bg-white border border-soft-grey rounded-lg px-3 py-2 focus:outline-none appearance-none cursor-pointer"
          >
            <option value="all">All Schools</option>
            <option value="swiss">Swiss</option>
            <option value="bauhaus">Bauhaus</option>
            <option value="modernist_poster">Modernist Poster</option>
            <option value="minimal_product">Minimal Product</option>
            <option value="luxury_fashion_editorial">Luxury Fashion</option>
            <option value="japanese_minimal">Japanese Minimal</option>
            <option value="information_design">Information Design</option>
            <option value="editorial_magazine">Editorial Magazine</option>
            <option value="brutalist_web">Brutalist Web</option>
            <option value="anti_design_diy">Anti Design DIY</option>
            <option value="folk_vernacular">Folk Vernacular</option>
            <option value="streetwear_graphic">Streetwear Graphic</option>
            <option value="y2k_futurist">Y2K Futurist</option>
            <option value="tactical_utility">Tactical Utility</option>
            <option value="corporate_systematic">Corporate Systematic</option>
            <option value="organic_expressive">Organic Expressive</option>
            <option value="craft_artisan">Craft Artisan</option>
            <option value="midcentury_modern">Midcentury Modern</option>
            <option value="memphis_postmodern">Memphis Postmodern</option>
            <option value="letterpress_hand_set">Letterpress Hand Set</option>
          </select>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="text-xs font-inter bg-white border border-soft-grey rounded-lg px-3 py-2 focus:outline-none appearance-none cursor-pointer"
          >
            <option value="all">All Formats</option>
            <option value="1:1">1:1</option>
            <option value="4:5">4:5</option>
            <option value="9:16">9:16</option>
            <option value="16:9">16:9</option>
            <option value="web_hero">Web Hero</option>
            <option value="email_header">Email Header</option>
            <option value="print_poster">Print Poster</option>
            <option value="report_card">Report Card</option>
            <option value="carousel_cover">Carousel Cover</option>
            <option value="carousel_interior">Carousel Interior</option>
            <option value="event_card">Event Card</option>
            <option value="product_feature">Product Feature</option>
          </select>
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="text-xs font-inter bg-white border border-soft-grey rounded-lg px-3 py-2 focus:outline-none appearance-none cursor-pointer"
          >
            <option value="all">All Industries</option>
            <option value="mobility">Mobility</option>
            <option value="education">Education</option>
            <option value="culture">Culture</option>
            <option value="finance">Finance</option>
            <option value="hospitality">Hospitality</option>
            <option value="healthcare">Healthcare</option>
            <option value="technology">Technology</option>
            <option value="climate">Climate</option>
            <option value="fashion">Fashion</option>
            <option value="music">Music</option>
            <option value="food">Food</option>
            <option value="logistics">Logistics</option>
            <option value="civic">Civic</option>
            <option value="professional_services">Professional Services</option>
            <option value="real_estate">Real Estate</option>
            <option value="retail">Retail</option>
            <option value="nonprofits">Nonprofits</option>
            <option value="creative_agencies">Creative Agencies</option>
          </select>
          <select
            value={layoutFilter}
            onChange={(e) => setLayoutFilter(e.target.value)}
            className="text-xs font-inter bg-white border border-soft-grey rounded-lg px-3 py-2 focus:outline-none appearance-none cursor-pointer"
          >
            <option value="all">All Layouts</option>
            <option value="sparse_premium">Sparse Premium</option>
            <option value="dense_information">Dense Information</option>
            <option value="image_led">Image Led</option>
            <option value="type_led">Type Led</option>
            <option value="grid_driven">Grid Driven</option>
            <option value="broken_grid">Broken Grid</option>
            <option value="poster_stack">Poster Stack</option>
            <option value="editorial_spread">Editorial Spread</option>
            <option value="badge_stamp">Badge / Stamp</option>
            <option value="modular_card">Modular Card</option>
            <option value="report_data">Report / Data</option>
            <option value="brand_mark_led">Brand Mark Led</option>
          </select>
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="text-xs font-inter bg-white border border-soft-grey rounded-lg px-3 py-2 focus:outline-none appearance-none cursor-pointer"
          >
            <option value="all">All Batches</option>
            <option value="A">Batch A</option>
            <option value="B">Batch B</option>
            <option value="C">Batch C</option>
            <option value="D">Batch D</option>
            <option value="manual">Manual / Import</option>
          </select>
        </div>
      </div>

      {/* Coverage Dashboard */}
      {showCoverage && (
        <div className="mb-6">
          <CoverageDashboard specimens={specimens} />
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
        <div className="overflow-x-auto">
        {loading ? (
          <div className="p-8"><LoadingSpinner text="Loading specimens..." /></div>
        ) : paginated.length === 0 ? (
          <EmptyState
            title="No specimens found"
            message="Adjust your filters, generate a batch, or import specimens."
          />
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-soft-grey">
                <th className="px-4 py-2.5 w-10">
                  <input
                    type="checkbox"
                    checked={selected.length === paginated.length && paginated.length > 0}
                    onChange={() =>
                      setSelected(selected.length === paginated.length ? [] : paginated.map((s) => s.id))
                    }
                    className="rounded border-soft-grey accent-ink-black"
                  />
                </th>
                <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide w-16" />
                <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">
                  Title
                </th>
                <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden md:table-cell">
                  Role
                </th>
                <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden lg:table-cell">
                  Disciplines
                </th>
                <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden md:table-cell">
                  Status
                </th>
                <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden lg:table-cell">
                  Score / Atoms
                </th>
                <th className="px-4 py-2.5 w-24" />
              </tr>
            </thead>
            <tbody>
              {paginated.map((s) => (
                <SpecimenCard
                  key={s.id}
                  specimen={s}
                  optimisticStatus={optimisticStatus[s.id]}
                  selected={selected.includes(s.id)}
                  onSelect={toggleSelect}
                  onReview={openReview}
                />
              ))}
            </tbody>
          </table>
        )}
        </div>
      </div>

      {/* Pagination */}
      {filtered.length > perPage && (
        <div className="flex items-center justify-between mt-4 px-1">
          <p className="text-[10px] font-inter text-metadata-grey">
            Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 rounded-md border border-soft-grey text-metadata-grey hover:text-ink-black disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`min-w-[28px] px-2 py-1 rounded-md text-[10px] font-inter font-medium transition-colors ${
                  p === page
                    ? "bg-ink-black text-white"
                    : "text-metadata-grey hover:text-ink-black hover:bg-paper"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 rounded-md border border-soft-grey text-metadata-grey hover:text-ink-black disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Review Drawer */}
      <DetailDrawer
        open={!!drawerSpecimen}
        title={drawerSpecimen?.title || ""}
        onClose={() => setDrawerSpecimen(null)}
        footer={
          drawerSpecimen && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveAtoms}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Save className="w-3 h-3" />
                {saving ? "Saving..." : "Save corrections"}
              </button>
              {drawerSpecimen.status !== "archived" && (
                <>
                  {drawerSpecimen.status !== "approved" && (
                    <button
                      onClick={() => setApproveModal(drawerSpecimen)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-inter font-medium hover:bg-green-700 transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Approve
                    </button>
                  )}
                  {drawerSpecimen.status !== "rejected" && (
                    <button
                      onClick={() => setRejectModal(drawerSpecimen)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-inter font-medium hover:bg-red-700 transition-colors whitespace-nowrap"
                    >
                      <XCircle className="w-3 h-3" />
                      Reject
                    </button>
                  )}
                  {drawerSpecimen.status === "approved" && drawerSpecimen.marketplace_status !== "listed" && (
                    <button
                      onClick={handlePublishToMarketplace}
                      disabled={publishingToMarketplace}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c45d3a] text-white text-xs font-inter font-medium hover:bg-[#c45d3a]/90 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3" />
                      {publishingToMarketplace ? "Publishing..." : "Publish to Marketplace"}
                    </button>
                  )}
                  {drawerSpecimen.marketplace_status === "listed" && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#85C441]/10 border border-[#85C441]/30 text-[#85C441] text-xs font-inter font-medium whitespace-nowrap">
                      <CheckCircle2 className="w-3 h-3" />
                      Listed — ${drawerSpecimen.marketplace_price}
                    </span>
                  )}
                </>
              )}
            </div>
          )
        }
      >
        {drawerSpecimen && (
          <div className="space-y-5">
            {/* Preview */}
            {drawerSpecimen.preview_url && (
              <div className="relative group">
                <img
                  src={drawerSpecimen.preview_url}
                  alt={drawerSpecimen.title}
                  className="w-full max-h-52 object-cover object-top rounded-lg border border-soft-grey"
                  onError={(e) => {
                    e.currentTarget.src = specimenFallbackDataUrl(drawerSpecimen.title, drawerSpecimen.format);
                  }}
                />
                <button
                  onClick={() => setLightboxOpen(true)}
                  className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 border border-soft-grey text-ink-black opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white"
                  title="View fullscreen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Programmatic Composition Preview */}
            {drawerSpecimen && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">
                    Programmatic Preview
                  </h4>
                  <span className="text-[9px] font-inter text-metadata-grey">
                    {drawerSpecimen.primary_discipline?.replace(/_/g, " ") || "Unknown school"}
                  </span>
                </div>
                <div className="rounded-lg border border-soft-grey overflow-hidden bg-white">
                  <SpecimenRenderer
                    specimen={{
                      school: drawerSpecimen.primary_discipline || "swiss",
                      format: drawerSpecimen.format?.replace(/:/g, "") || "feed",
                      headline: drawerSpecimen.title || "Untitled",
                      subline: drawerSpecimen.why_this_belongs || "",
                      cta: "Explore",
                      entity_type: drawerSpecimen.source_type || "content",
                    }}
                    width={drawerSpecimen.format === "16:9" ? 640 : drawerSpecimen.format === "9:16" ? 360 : 400}
                    seed={renderSeed}
                    onSeedChange={setRenderSeed}
                  />
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-[9px] font-inter text-metadata-grey leading-relaxed max-w-[80%]">
                    Generated from school atom correlations. Each resample randomly picks composition, density,
                    typography, color, imagery, CTA, logo, and device atoms weighted by the school's PDF-derived
                    frequency distribution.
                  </p>
                  {!drawerSpecimen.preview_url && (
                    <button
                      onClick={async () => {
                        if (!drawerSpecimen || !org) return;
                        try {
                          const { generateSpecimenPreviewDataURL } = await import("@/lib/specimenSVG");
                          const previewUrl = generateSpecimenPreviewDataURL({
                            school: drawerSpecimen.primary_discipline || "swiss",
                            format: drawerSpecimen.format || "feed",
                            headline: drawerSpecimen.title || "Untitled",
                            subline: drawerSpecimen.why_this_belongs || "",
                            cta: "Explore",
                            entity_type: drawerSpecimen.source_type || "content",
                          }, renderSeed);
                          const { error } = await supabase
                            .from("admin_specimens")
                            .update({ preview_url: previewUrl, updated_at: new Date().toISOString() })
                            .eq("id", drawerSpecimen.id)
                            .eq("organization_id", org.id);
                          if (!error) {
                            setDrawerSpecimen({ ...drawerSpecimen, preview_url: previewUrl });
                            setFeedback({ msg: "Preview generated and saved.", ok: true });
                            refresh();
                          } else {
                            setFeedback({ msg: "Failed to save preview: " + error.message, ok: false });
                          }
                          setTimeout(() => setFeedback(null), 3000);
                        } catch {
                          setFeedback({ msg: "Preview generation failed.", ok: false });
                          setTimeout(() => setFeedback(null), 3000);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-soft-grey text-[10px] font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3 h-3" />
                      Save Preview
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Preflight Score */}
            <PreflightScorePanel scores={drawerSpecimen.preflight_scores} />

            {/* Metadata */}
            <div>
              <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-2">
                Metadata
              </h4>
              {/* Primary discipline — large tag */}
              {drawerSpecimen.primary_discipline && (
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-inter font-semibold border mb-3"
                  style={{
                    backgroundColor: getSchoolColor(drawerSpecimen.primary_discipline) + "18",
                    borderColor: getSchoolColor(drawerSpecimen.primary_discipline) + "40",
                    color: getSchoolColor(drawerSpecimen.primary_discipline),
                  }}
                >
                  <Tag className="w-3 h-3" />
                  {drawerSpecimen.primary_discipline.replace(/_/g, " ")}
                </div>
              )}
              {/* Secondary discipline tags */}
              {drawerSpecimen.discipline_tags && drawerSpecimen.discipline_tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {drawerSpecimen.discipline_tags
                    .filter((t) => t !== drawerSpecimen.primary_discipline)
                    .map((t) => (
                      <span key={t} className="inline-block px-1.5 py-0.5 bg-paper rounded border border-soft-grey text-[10px] font-inter text-metadata-grey">
                        {t}
                      </span>
                    ))}
                </div>
              )}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {[
                  ["Source Type", drawerSpecimen.source_type.replace(/_/g, " ")],
                  ["Role", drawerSpecimen.role.replace(/_/g, " ")],
                  ["Format", drawerSpecimen.format],
                  ["Layout Family", drawerSpecimen.layout_family || "—"],
                  ["Industry", drawerSpecimen.industry_context || "—"],
                  ["Use Case", drawerSpecimen.intended_use_case || "—"],
                  ["Batch", drawerSpecimen.generation_batch || "manual"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <p className="text-[10px] text-metadata-grey font-inter">{k}</p>
                    <p className="text-xs font-inter text-ink-black capitalize">{v}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Why this belongs */}
            {drawerSpecimen.why_this_belongs && (
              <div>
                <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1.5">
                  Why This Belongs in Review
                </h4>
                <p className="text-xs font-inter text-ink-black leading-relaxed bg-paper rounded-lg px-3 py-2 border border-soft-grey">
                  {drawerSpecimen.why_this_belongs}
                </p>
              </div>
            )}

            {/* Risk notes */}
            {drawerSpecimen.risk_notes && (
              <div>
                <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1.5">
                  Risk Notes
                </h4>
                <p className="text-xs font-inter text-red-700 leading-relaxed bg-red-50 rounded-lg px-3 py-2 border border-red-100">
                  {drawerSpecimen.risk_notes}
                </p>
              </div>
            )}

            {/* Atoms demonstrated */}
            {(drawerSpecimen.primary_atoms_demonstrated?.length || drawerSpecimen.secondary_atoms_demonstrated?.length) ? (
              <div>
                <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1.5">
                  Atoms Demonstrated
                </h4>
                <div className="flex flex-wrap gap-1">
                  {(drawerSpecimen.primary_atoms_demonstrated || []).map((a) => (
                    <span key={a} className="px-1.5 py-0.5 rounded bg-green-50 text-[10px] text-green-700 font-inter">
                      {a}
                    </span>
                  ))}
                  {(drawerSpecimen.secondary_atoms_demonstrated || []).map((a) => (
                    <span key={a} className="px-1.5 py-0.5 rounded bg-paper text-[10px] text-metadata-grey font-inter">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* First principles & anti-rules */}
            <div className="grid grid-cols-2 gap-3">
              {drawerSpecimen.first_principles_used && drawerSpecimen.first_principles_used.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1.5">
                    First Principles Used
                  </h4>
                  <ul className="space-y-1">
                    {drawerSpecimen.first_principles_used.map((p, i) => (
                      <li key={i} className="text-[10px] font-inter text-ink-black flex items-start gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-green-600 mt-0.5 shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {drawerSpecimen.anti_rules_checked && drawerSpecimen.anti_rules_checked.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1.5">
                    Anti-Rules Checked
                  </h4>
                  <ul className="space-y-1">
                    {drawerSpecimen.anti_rules_checked.map((r, i) => (
                      <li key={i} className="text-[10px] font-inter text-ink-black flex items-start gap-1.5">
                        <XCircle className="w-3 h-3 text-red-500 mt-0.5 shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Coverage warnings */}
            {drawerSpecimen.coverage_warnings.length > 0 && (
              <div>
                <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-2">
                  Coverage Warnings
                </h4>
                <div className="space-y-1.5">
                  {drawerSpecimen.coverage_warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                      <AlertTriangle className="w-3 h-3 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <SeverityBadge severity={w.severity} />
                        <p className="text-xs text-amber-700 font-inter mt-1">{w.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Atom editor */}
            <div>
              <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-2">
                Corrected Atoms ({editAtoms.length})
              </h4>
              <AtomEditor atoms={editAtoms} onChange={setEditAtoms} />
            </div>

            {/* Curator notes */}
            <div>
              <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-1.5">
                Curator Notes
              </h4>
              <textarea
                value={curatorNote}
                onChange={(e) => setCuratorNote(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black bg-white focus:outline-none focus:ring-1 focus:ring-ink-black/20 resize-none"
                placeholder="Notes for this specimen..."
              />
            </div>

            {/* Status */}
            <div className="flex items-center justify-between py-2 border-t border-soft-grey">
              <span className="text-[10px] text-metadata-grey font-inter">Current status</span>
              <StatusBadge
                status={
                  drawerSpecimen.status === "approved"
                    ? "pass"
                    : drawerSpecimen.status === "rejected"
                    ? "fail"
                    : "warning"
                }
                label={drawerSpecimen.status.replace(/_/g, " ")}
              />
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Modals */}
      <ConfirmModal
        open={!!approveModal}
        title="Approve Specimen"
        message={`Approving "${approveModal?.title}" marks it as approved and publishes it to templates. Counter-examples require a failure-mode note.`}
        confirmLabel="Approve"
        confirmVariant="primary"
        requireNote={approveModal?.role === "counter_example"}
        onConfirm={handleApprove}
        onCancel={() => setApproveModal(null)}
      />
      <ConfirmModal
        open={!!rejectModal}
        title="Reject Specimen"
        message="Rejected specimens remain auditable and can be restored by privileged users."
        confirmLabel="Reject Specimen"
        confirmVariant="danger"
        requireNote
        onConfirm={handleReject}
        onCancel={() => setRejectModal(null)}
      />

      {/* Lightbox Overlay */}
      {lightboxOpen && drawerSpecimen?.preview_url && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-6"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={drawerSpecimen.preview_url}
            alt={drawerSpecimen.title}
            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Import Modal */}
      <ImportSpecimenModal
        open={importModalOpen}
        orgId={org?.id ?? 0}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          setFeedback({ msg: "Specimen imported successfully.", ok: true });
          refresh();
          setTimeout(() => setFeedback(null), 4000);
        }}
      />

      {/* Batch Generator Modal */}
      <BatchGeneratorModal
        open={batchModalOpen}
        orgId={org?.id ?? 0}
        onClose={() => setBatchModalOpen(false)}
        onSuccess={({ batch, created, rejected }) => {
          setFeedback({
            msg: `Batch ${batch} complete: ${created} queued, ${rejected} rejected by preflight.`,
            ok: true,
          });
          refresh();
          setTimeout(() => setFeedback(null), 5000);
        }}
      />
    </AdminLayout>
  );
}
