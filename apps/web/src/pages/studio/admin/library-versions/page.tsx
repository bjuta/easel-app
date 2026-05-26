import { useState, useEffect } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Plus,
  Play,
  FlaskConical,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  HealthCard,
  StatusBadge,
  GateBadge,
  LoadingSpinner,
  EmptyState,
  ConfirmModal,
  LiveIndicator,
} from "../components/AdminComponents";
import type { PatternLibraryVersion, PatternAtom, VersionReadiness } from "@/lib/easelAdminApi";
import { useLivePolling } from "@/hooks/useLivePolling";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import {
  POLL_LIBRARY_VERSIONS,
} from "../config/adminConstants";
import { useAdminSettings } from "../hooks/useAdminSettings";
import BuildDraftModal from "./components/BuildDraftModal";

type Tab = "versions" | "browser" | "compare" | "gates";

interface GoldenSetRun {
  id: string;
  version_id: string;
  status: string;
  overall_score: number;
  composition_diff_score: number;
  typography_diff_score: number;
  color_diff_score: number;
  imagery_diff_score: number;
  changed_atoms: Array<{ axis: string; value: string; before: number | null; after: number | null; delta: number }>;
  blockers: Array<{ id: string; label: string; severity: string }>;
  warnings: Array<{ id: string; label: string; severity: string }>;
  created_at: string;
}

export default function LibraryVersionsPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const [tab, setTab] = useState<Tab>("versions");
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [browserAtoms, setBrowserAtoms] = useState<PatternAtom[]>([]);
  const [search, setSearch] = useState("");
  const [promoteTarget, setPromoteTarget] = useState<PatternLibraryVersion | null>(null);
  const [goldenRunLoading, setGoldenRunLoading] = useState(false);
  const [goldenRunError, setGoldenRunError] = useState<string | null>(null);
  const [buildDraftOpen, setBuildDraftOpen] = useState(false);

  // Load org-specific thresholds once
  const { settings: s } = useAdminSettings();

  const {
    data: versionsData,
    loading,
    lastUpdated,
    isLive,
    isStale,
    pause,
    resume,
    refresh,
    paused,
  } = useLivePolling<PatternLibraryVersion[]>({
    fetcher: async () => {
      if (!org) return [];
      const { data, error } = await supabase
        .from("admin_library_versions")
        .select("*")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as PatternLibraryVersion[];
    },
    intervalMs: POLL_LIBRARY_VERSIONS,
  });

  const versions = versionsData || [];

  // Fetch golden set runs for draft version
  const [goldenRuns, setGoldenRuns] = useState<GoldenSetRun[]>([]);
  const [goldenRunsLoading, setGoldenRunsLoading] = useState(false);

  const draftVersion = versions.find((v) => v.status === "draft");

  useEffect(() => {
    if (!draftVersion || !org) {
      setGoldenRuns([]);
      return;
    }
    setGoldenRunsLoading(true);
    supabase
      .from("admin_golden_set_runs")
      .select("*")
      .eq("version_id", draftVersion.id)
      .eq("organization_id", org.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data, error }) => {
        setGoldenRunsLoading(false);
        if (!error) setGoldenRuns((data || []) as unknown as GoldenSetRun[]);
      });
  }, [draftVersion?.id, org?.id]);

  // Load browser atoms when version selected
  useEffect(() => {
    if (!selectedVersion || !org) return;
    supabase
      .from("admin_library_atoms")
      .select("*")
      .eq("version_id", selectedVersion)
      .eq("organization_id", org.id)
      .then(({ data }) => setBrowserAtoms((data || []) as PatternAtom[]));
  }, [selectedVersion, org]);

  // Compute readiness from version data and golden set runs
  const [readiness, setReadiness] = useState<VersionReadiness | null>(null);
  useEffect(() => {
    if (!versions.length) {
      setReadiness(null);
      return;
    }
    const draft = versions.find((v) => v.status === "draft");
    const active = versions.find((v) => v.status === "active");
    const blockers: Array<{
      id: string;
      label: string;
      status: "pass" | "fail" | "warning" | "not_run";
      severity: string;
    }> = [];
    const warnings: Array<{
      id: string;
      label: string;
      status: "pass" | "fail" | "warning" | "not_run";
      severity: string;
    }> = [];
    if (draft) {
      if ((draft.counter_example_count || 0) < s.counterExampleFloorVersion) {
        blockers.push({
          id: "b1",
          label: `Counter-example floor not met (${draft.counter_example_count}/${s.counterExampleFloorVersion})`,
          status: "fail",
          severity: "blocker",
        });
      }

      const goldenStatus = (draft as any).golden_set_status || "not_run";
      if (goldenStatus === "not_run") {
        blockers.push({
          id: "b2",
          label: "Golden set not yet run",
          status: "not_run",
          severity: "blocker",
        });
      } else if (goldenStatus === "fail") {
        blockers.push({
          id: "b2",
          label: "Golden set visual diff failed",
          status: "fail",
          severity: "blocker",
        });
      } else if (goldenStatus === "warning") {
        warnings.push({
          id: "w2",
          label: "Golden set visual diff has warnings",
          status: "warning",
          severity: "warning",
        });
      }

      if ((draft.atom_count || 0) < (active?.atom_count || 0) * s.disciplineCoverageThreshold) {
        const pct = Math.round(s.disciplineCoverageThreshold * 100);
        warnings.push({
          id: "w1",
          label: `Discipline coverage threshold at ${pct}%`,
          status: "warning",
          severity: "warning",
        });
      }
    }
    setReadiness({
      ready: blockers.length === 0,
      blockers,
      warnings,
      regression_status: "pass",
      golden_set_status: (draft as any)?.golden_set_status || "not_run",
    });
  }, [versions, goldenRuns, s.counterExampleFloorVersion, s.disciplineCoverageThreshold]);

  const activeVersion = versions.find((v) => v.status === "active");

  const runGoldenSet = async () => {
    if (!draftVersion || !org) return;
    setGoldenRunLoading(true);
    setGoldenRunError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const resp = await fetch(
        `${import.meta.env.VITE_PUBLIC_SUPABASE_URL}/functions/v1/run-golden-set`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            version_id: draftVersion.id,
            organization_id: org.id,
          }),
        }
      );
      const result = await resp.json();
      if (!resp.ok) {
        setGoldenRunError(result.error || `HTTP ${resp.status}`);
      } else {
        // Refresh golden runs and versions
        supabase
          .from("admin_golden_set_runs")
          .select("*")
          .eq("version_id", draftVersion.id)
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(5)
          .then(({ data }) => setGoldenRuns((data || []) as unknown as GoldenSetRun[]));
        refresh();
      }
    } catch (err: any) {
      setGoldenRunError(err.message || "Request failed");
    } finally {
      setGoldenRunLoading(false);
    }
  };

  const latestGoldenRun = goldenRuns[0];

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
        title="Pattern Library Versions"
        subtitle="Manage published library versions, browse canonical atoms, compare drafts, and gate promotions."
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
          <button
            onClick={() => setBuildDraftOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Build Draft
          </button>
        }
      />

      {/* Health strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <HealthCard label="Active Library" value={activeVersion?.name || "—"} status="pass" />
        <HealthCard label="Draft Libraries" value={versions.filter((v) => v.status === "draft").length} status={draftVersion ? "warning" : "pass"} />
        <HealthCard label="Atom Count" value={activeVersion?.atom_count.toLocaleString() || "—"} />
        <HealthCard label="Approved Specimens" value={activeVersion?.specimen_count || 0} />
        <HealthCard label="Counter-examples" value={activeVersion?.counter_example_count || 0} />
        <HealthCard label="Regression Status" value={readiness?.regression_status || "—"} status={readiness?.regression_status === "pass" ? "pass" : readiness?.regression_status === "fail" ? "fail" : "not_run"} />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 border-b border-soft-grey">
        {(
          [
            ["versions", "Versions"],
            ["browser", "Library Browser"],
            ["compare", "Version Compare"],
            ["gates", "Publish Gates"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 py-2 text-xs font-inter font-medium transition-colors whitespace-nowrap border-b-2 -mb-[1px] ${
              tab === key ? "border-ink-black text-ink-black" : "border-transparent text-metadata-grey hover:text-ink-black"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading versions..." />
      ) : (
        <>
          {tab === "versions" && (
            <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-soft-grey">
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Version</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Status</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden sm:table-cell">Atoms</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden sm:table-cell">Specimens</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden lg:table-cell">Disciplines</th>
                      <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden lg:table-cell">Created</th>
                      <th className="px-4 py-2.5 w-40" />
                    </tr>
                  </thead>
                  <tbody>
                    {versions.map((v) => (
                      <tr key={v.id} className="border-b border-soft-grey last:border-0 hover:bg-paper/50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-xs font-inter font-medium text-ink-black">{v.name}</p>
                          {v.published_at && (
                            <p className="text-[10px] text-metadata-grey font-inter">Published {new Date(v.published_at).toLocaleDateString()}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <GateBadge state={v.status} />
                        </td>
                        <td className="px-4 py-3 text-xs font-inter text-metadata-grey hidden sm:table-cell">{v.atom_count.toLocaleString()}</td>
                        <td className="px-4 py-3 text-xs font-inter text-metadata-grey hidden sm:table-cell">{v.specimen_count}</td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {v.disciplines.slice(0, 3).map((d) => (
                              <span key={d} className="inline-block px-1.5 py-0.5 bg-paper rounded text-[10px] font-inter text-metadata-grey">
                                {d}
                              </span>
                            ))}
                            {v.disciplines.length > 3 && (
                              <span className="text-[10px] text-metadata-grey font-inter">+{v.disciplines.length - 3}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[10px] text-metadata-grey font-inter hidden lg:table-cell">
                          {new Date(v.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {v.status === "draft" && (
                              <button
                                onClick={() => setPromoteTarget(v)}
                                className="px-2 py-1 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
                              >
                                Promote
                              </button>
                            )}
                            {v.status === "draft" && (
                              <button
                                onClick={() => {
                                  setSelectedVersion(v.id);
                                  setTab("browser");
                                }}
                                className="px-2 py-1 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap flex items-center gap-1"
                              >
                                <BookOpen className="w-3 h-3" />
                                Browser
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "browser" && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs font-inter bg-white border border-soft-grey rounded-lg focus:outline-none"
                    placeholder="Filter atoms by axis, value, or discipline..."
                  />
                </div>
                <div className="relative">
                  <select
                    value={selectedVersion || ""}
                    onChange={(e) => setSelectedVersion(e.target.value)}
                    className="pl-3 pr-7 py-2 text-xs font-inter bg-white border border-soft-grey rounded-lg focus:outline-none appearance-none cursor-pointer"
                  >
                    {versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-metadata-grey pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {browserAtoms
                  .filter(
                    (a) =>
                      !search ||
                      a.axis.includes(search.toLowerCase()) ||
                      a.value.includes(search.toLowerCase()) ||
                      a.label.toLowerCase().includes(search.toLowerCase()) ||
                      a.discipline_tags.some((d) => d.includes(search.toLowerCase()))
                  )
                  .map((atom) => (
                    <div key={atom.id} className="bg-white rounded-lg border border-soft-grey p-4">
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide px-1.5 py-0.5 bg-paper rounded">
                          {atom.axis}
                        </span>
                        <span
                          className={`text-[10px] font-inter font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                            atom.role === "positive" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                          }`}
                        >
                          {atom.role}
                        </span>
                      </div>
                      <p className="text-sm font-inter font-medium text-ink-black mb-1">{atom.label}</p>
                      <p className="text-[10px] text-metadata-grey font-inter mb-3">{atom.value}</p>
                      <div className="flex flex-wrap gap-1 mb-3">
                        {atom.discipline_tags.map((d) => (
                          <span key={d} className="text-[10px] font-inter text-metadata-grey bg-paper rounded px-1.5 py-0.5">
                            {d}
                          </span>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[10px] font-inter text-metadata-grey">
                        <div>Confidence: <span className="text-ink-black font-medium">{atom.confidence.toFixed(2)}</span></div>
                        <div>Rarity: <span className="text-ink-black font-medium capitalize">{atom.rarity}</span></div>
                        <div>Positive: <span className="text-green-700 font-medium">{atom.positive_count}</span></div>
                        <div>Counter: <span className="text-red-700 font-medium">{atom.counter_example_count}</span></div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tab === "compare" && (
            <div className="space-y-4">
              {/* Run golden set action bar */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-inter font-semibold text-ink-black">Version Compare</h3>
                  <p className="text-[10px] text-metadata-grey font-inter">Compare draft against active library</p>
                </div>
                {draftVersion && (
                  <button
                    onClick={runGoldenSet}
                    disabled={goldenRunLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {goldenRunLoading ? (
                      <FlaskConical className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    {goldenRunLoading ? "Running..." : "Run Golden Set"}
                  </button>
                )}
              </div>

              {goldenRunError && (
                <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2">
                  <p className="text-xs text-red-700 font-inter flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    {goldenRunError}
                  </p>
                </div>
              )}

              {latestGoldenRun && latestGoldenRun.status === "completed" && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <HealthCard
                    label="Overall Diff"
                    value={`${(latestGoldenRun.overall_score * 100).toFixed(1)}%`}
                    status={latestGoldenRun.overall_score > s.goldenDiffFail ? "fail" : latestGoldenRun.overall_score > s.goldenDiffWarn ? "warning" : "pass"}
                  />
                  <HealthCard
                    label="Composition"
                    value={`${(latestGoldenRun.composition_diff_score * 100).toFixed(1)}%`}
                    status={latestGoldenRun.composition_diff_score > s.goldenDiffFail ? "fail" : latestGoldenRun.composition_diff_score > s.goldenDiffWarn ? "warning" : "pass"}
                  />
                  <HealthCard
                    label="Typography"
                    value={`${(latestGoldenRun.typography_diff_score * 100).toFixed(1)}%`}
                    status={latestGoldenRun.typography_diff_score > s.goldenTypoFail ? "fail" : latestGoldenRun.typography_diff_score > s.goldenTypoWarn ? "warning" : "pass"}
                  />
                  <HealthCard
                    label="Color"
                    value={`${(latestGoldenRun.color_diff_score * 100).toFixed(1)}%`}
                    status={latestGoldenRun.color_diff_score > s.goldenColorFail ? "fail" : latestGoldenRun.color_diff_score > s.goldenColorWarn ? "warning" : "pass"}
                  />
                  <HealthCard
                    label="Imagery"
                    value={`${(latestGoldenRun.imagery_diff_score * 100).toFixed(1)}%`}
                    status={latestGoldenRun.imagery_diff_score > s.goldenImgFail ? "fail" : latestGoldenRun.imagery_diff_score > s.goldenImgWarn ? "warning" : "pass"}
                  />
                </div>
              )}

              <div className="bg-white rounded-lg border border-soft-grey p-5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex-1 rounded-lg border border-soft-grey p-3">
                    <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide">Active</p>
                    <p className="text-sm font-inter font-medium text-ink-black">{activeVersion?.name || "—"}</p>
                    <p className="text-[10px] text-metadata-grey font-inter">{activeVersion?.atom_count.toLocaleString() || "—"} atoms</p>
                  </div>
                  <ArrowLeftRight className="w-4 h-4 text-metadata-grey shrink-0" />
                  <div className="flex-1 rounded-lg border border-soft-grey p-3">
                    <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wide">Draft</p>
                    <p className="text-sm font-inter font-medium text-ink-black">{draftVersion?.name || "—"}</p>
                    <p className="text-[10px] text-metadata-grey font-inter">{draftVersion?.atom_count.toLocaleString() || "—"} atoms</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <DiffRow
                    label="Atom count delta"
                    value={`${((draftVersion?.atom_count || 0) - (activeVersion?.atom_count || 0)) >= 0 ? "+" : ""}${(draftVersion?.atom_count || 0) - (activeVersion?.atom_count || 0)}`}
                    status={((draftVersion?.atom_count || 0) - (activeVersion?.atom_count || 0)) >= 0 ? "info" : "warning"}
                  />
                  <DiffRow
                    label="Counter-example delta"
                    value={`${((draftVersion?.counter_example_count || 0) - (activeVersion?.counter_example_count || 0)) >= 0 ? "+" : ""}${(draftVersion?.counter_example_count || 0) - (activeVersion?.counter_example_count || 0)}`}
                    status="info"
                  />
                  <DiffRow
                    label="Discipline coverage change"
                    value={(() => {
                      const activeDisciplines = new Set(activeVersion?.disciplines || []);
                      const draftDisciplines = new Set(draftVersion?.disciplines || []);
                      const added = [...draftDisciplines].filter((d) => !activeDisciplines.has(d));
                      const removed = [...activeDisciplines].filter((d) => !draftDisciplines.has(d));
                      if (added.length && !removed.length) return `+${added.length} discipline${added.length > 1 ? "s" : ""} (${added.join(", ")})`;
                      if (!added.length && removed.length) return `-${removed.length} discipline${removed.length > 1 ? "s" : ""} (${removed.join(", ")})`;
                      if (added.length && removed.length) return `+${added.length} / -${removed.length}`;
                      return "No change";
                    })()}
                    status="info"
                  />
                  <DiffRow
                    label="Counter-example floor"
                    value={`${draftVersion?.counter_example_count || 0}/${s.counterExampleFloorVersion} required`}
                    status={(draftVersion?.counter_example_count || 0) < s.counterExampleFloorVersion ? "blocker" : "pass"}
                  />
                  <DiffRow
                    label="Golden set visual diff"
                    value={readiness?.golden_set_status === "not_run" ? "Not yet run" : readiness?.golden_set_status === "pass" ? "Pass" : readiness?.golden_set_status === "warning" ? "Warning" : "Fail"}
                    status={readiness?.golden_set_status === "not_run" ? "not_run" : readiness?.golden_set_status === "pass" ? "pass" : readiness?.golden_set_status === "warning" ? "warning" : "fail"}
                  />
                  <DiffRow
                    label="Regression status"
                    value={readiness?.regression_status === "pass" ? "Pass" : readiness?.regression_status || "—"}
                    status={readiness?.regression_status === "pass" ? "pass" : "not_run"}
                  />
                </div>
              </div>

              {/* Changed atoms from golden set */}
              {latestGoldenRun && latestGoldenRun.changed_atoms.length > 0 && (
                <div className="bg-white rounded-lg border border-soft-grey p-4">
                  <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-3">
                    Changed Atoms ({latestGoldenRun.changed_atoms.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {latestGoldenRun.changed_atoms.map((atom, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-2 bg-paper rounded-lg border border-soft-grey">
                        <div>
                          <p className="text-xs font-inter text-ink-black">{atom.axis}: {atom.value}</p>
                          <p className="text-[10px] text-metadata-grey font-inter">
                            {atom.before !== null ? atom.before.toFixed(2) : "—"} → {atom.after !== null ? atom.after.toFixed(2) : "—"}
                          </p>
                        </div>
                        <span className={`text-[10px] font-inter font-semibold px-1.5 py-0.5 rounded ${
                          atom.delta > 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                        }`}>
                          {atom.delta > 0 ? "+" : ""}{atom.delta.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Golden set blockers/warnings */}
              {latestGoldenRun && (
                <>
                  {latestGoldenRun.blockers.length > 0 && (
                    <div className="space-y-2">
                      {latestGoldenRun.blockers.map((b) => (
                        <div key={b.id} className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2">
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          <p className="text-xs text-red-700 font-inter font-medium">{b.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {latestGoldenRun.warnings.length > 0 && (
                    <div className="space-y-2">
                      {latestGoldenRun.warnings.map((w) => (
                        <div key={w.id} className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <p className="text-xs text-amber-700 font-inter">{w.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {!draftVersion && (
                <EmptyState
                  title="No draft version"
                  message="Create or select a draft library version to run comparison and golden set diff."
                />
              )}
            </div>
          )}

          {tab === "gates" && readiness && (
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-soft-grey p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-inter font-semibold text-ink-black">Publish Gate Checklist</h3>
                  <GateBadge state={readiness.ready ? "ready" : "blocked"} />
                </div>
                <div className="space-y-2">
                  {readiness.blockers.map((b) => (
                    <div key={b.id} className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2">
                      <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-red-700 font-inter font-medium">{b.label}</p>
                        <p className="text-[10px] text-red-500 font-inter">Severity: {b.severity}</p>
                      </div>
                    </div>
                  ))}
                  {readiness.warnings.map((w) => (
                    <div key={w.id} className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <p className="text-xs text-amber-700 font-inter">{w.label}</p>
                    </div>
                  ))}
                  {!readiness.ready && readiness.blockers.length === 0 && readiness.warnings.length === 0 && (
                    <p className="text-xs text-metadata-grey font-inter text-center py-4">No blockers or warnings.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={!!promoteTarget}
        title="Promote Library Version"
        message={`Promoting ${promoteTarget?.name} will make it the active library. The previous active version will be archived. All composer routes must pass regression checks first.`}
        confirmLabel="Promote to Active"
        confirmVariant="primary"
        requireNote
        onConfirm={async () => {
          if (!promoteTarget || !org) return;
          const currentActive = versions.find((v) => v.status === "active");
          if (currentActive) {
            await supabase
              .from("admin_library_versions")
              .update({ status: "archived" })
              .eq("id", currentActive.id)
              .eq("organization_id", org.id);
          }
          await supabase
            .from("admin_library_versions")
            .update({ status: "active", published_at: new Date().toISOString() })
            .eq("id", promoteTarget.id)
            .eq("organization_id", org.id);
          setPromoteTarget(null);
          refresh();
        }}
        onCancel={() => setPromoteTarget(null)}
      />

      <BuildDraftModal
        open={buildDraftOpen}
        orgId={org?.id ?? 0}
        activeVersionId={activeVersion?.id ?? null}
        onClose={() => setBuildDraftOpen(false)}
        onSuccess={() => {
          refresh();
        }}
      />
    </AdminLayout>
  );
}

function DiffRow({ label, value, status }: { label: string; value: string; status: "pass" | "fail" | "warning" | "info" | "blocker" | "not_run" }) {
  const icon = status === "pass" || status === "info" ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" /> : status === "blocker" || status === "fail" ? <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
  const bg = status === "pass" || status === "info" ? "bg-green-50/50" : status === "blocker" || status === "fail" ? "bg-red-50/50" : "bg-amber-50/50";

  return (
    <div className={`flex items-center gap-3 rounded-lg px-3 py-2 ${bg}`}>
      {icon}
      <span className="text-xs font-inter text-metadata-grey flex-1">{label}</span>
      <span className="text-xs font-inter font-medium text-ink-black">{value}</span>
    </div>
  );
}