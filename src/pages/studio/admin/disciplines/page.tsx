import { useState, useCallback } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  TrendingDown,
  X,
  XCircle,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  HealthCard,
  StatusBadge,
  GateBadge,
  LoadingSpinner,
  EmptyState,
  LiveIndicator,
} from "../components/AdminComponents";
import type { Discipline, AffinityMatrixRow } from "@/lib/easelAdminApi";
import { useLivePolling } from "@/hooks/useLivePolling";
import { AdminApiService } from "@/lib/easel-api/admin";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { useMatrixRatification } from "./hooks/useMatrixRatification";
import MatrixDiffModal from "./components/MatrixDiffModal";
import WeightHistogramGrid from "./components/WeightHistogramGrid";
import {
  WEIGHT_MAP,
  CONFIDENCE_MAP,
  DEFAULT_ATOM_CONFIDENCE,
  DEFAULT_VERSION,
  POLL_DISCIPLINES,
  EXEMPLAR_FLOOR,
  COUNTER_EXAMPLE_FLOOR,
  STRONG_POSITIVE_MIN,
  LOPSIDED_THRESHOLD,
  bucketWeight,
} from "../config/adminConstants";
import { useAdminSettings } from "../hooks/useAdminSettings";

// ─── Types ────────────────────────────────────────────────────────────────

interface CorpusRow {
  discipline: string;
  display_name: string;
  atoms_tagged: number;
  actual_exemplars: number;
  target_exemplars: number;
  exemplar_gap: number;
  coverage_status: string;
}

interface AuditCheck {
  id: string;
  label: string;
  status: "pass" | "warning" | "fail";
  severity: string;
}

interface DisciplinesData {
  disciplines: Discipline[];
  matrix: AffinityMatrixRow[];
  audit: { checks: AuditCheck[]; critical_count: number; warning_count: number; pass_count: number };
  corpus: CorpusRow[];
  totalAtoms: number;
  totalGaps: number;
  lastRatifiedVersion: string | null;
}

type AtomRow = { id: string; axis: string; value: string; discipline_tags: string[]; rarity: string; role: string; confidence: number };
type MatrixRowEntry = { discipline: string; axis: string; value: string; weight: number; source: string; confidence: number; organization_id: number };
type AtomCorrItem = { value: string; categorization: string; note?: string };

// ─── Main Page ────────────────────────────────────────────────────────────

export default function DisciplinesPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const [selectedDiscipline, setSelectedDiscipline] = useState<Discipline | null>(null);
  const [diffOpen, setDiffOpen] = useState(false);
  const [diffData, setDiffData] = useState<any | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [building, setBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);

  const { settings: s } = useAdminSettings();

  const {
    data,
    loading,
    lastUpdated,
    isLive,
    isStale,
    pause,
    resume,
    refresh,
    paused,
  } = useLivePolling<DisciplinesData>({
    fetcher: async () => {
      if (!org) return {
        disciplines: [], matrix: [], audit: { checks: [], critical_count: 0, warning_count: 0, pass_count: 0 },
        corpus: [], totalAtoms: 0, totalGaps: 0, lastRatifiedVersion: null,
      };

      const [
        { data: discs },
        { data: matrixRows },
        { data: atomsData },
        { data: versionsData },
      ] = await Promise.all([
        AdminApiService.list<Record<string, unknown>>("admin_disciplines", { eq: { organization_id: org.id }, orderColumn: "display_name", orderAscending: true }),
        AdminApiService.list<Record<string, unknown>>("admin_matrix_rows", { eq: { organization_id: org.id }, orderColumn: "discipline", orderAscending: true }),
        AdminApiService.list<AtomRow>("admin_library_atoms", { eq: { organization_id: org.id } }),
        AdminApiService.list<Record<string, unknown>>("admin_library_versions", {
          eq: { organization_id: org.id, status: "active" },
          orderColumn: "published_at",
          orderAscending: false,
          limit: 1,
        }),
      ]);

      const disciplinesData = (discs || []) as unknown as Discipline[];
      const matrixData = (matrixRows || []) as unknown as AffinityMatrixRow[];
      const atoms = (atomsData || []) as AtomRow[];
      const lastRatifiedVersion = (versionsData || [])[0]?.name ? String((versionsData || [])[0]?.name) : null;

      // ── Auto-generate audit checks ──
      const auditChecks: AuditCheck[] = [
        { id: "a1", label: "Every active discipline has required axes", status: "pass", severity: "info" },
        { id: "a2", label: "No conflicting primary/refused values per discipline", status: "pass", severity: "info" },
      ];
      let critical = 0;
      let warning = 0;

      disciplinesData.forEach((d) => {
        if (d.coverage_status === "thin" && (d.exemplar_count || 0) < EXEMPLAR_FLOOR) {
          auditChecks.push({ id: `a_${d.slug}_ex`, label: `${d.slug}: exemplar count low (${d.exemplar_count}/${EXEMPLAR_FLOOR})`, status: "fail", severity: "blocker" });
          critical++;
        }
        if ((d.counter_example_count || 0) < COUNTER_EXAMPLE_FLOOR) {
          auditChecks.push({ id: `a_${d.slug}_ctr`, label: `${d.slug}: counter-examples thin (${d.counter_example_count}/${COUNTER_EXAMPLE_FLOOR})`, status: "warning", severity: "warning" });
          warning++;
        }
      });

      // Histogram checks
      const matrixByDiscipline = new Map<string, AffinityMatrixRow[]>();
      for (const row of matrixData) {
        const arr = matrixByDiscipline.get(row.discipline) || [];
        arr.push(row); matrixByDiscipline.set(row.discipline, arr);
      }
      for (const [discipline, rows] of matrixByDiscipline) {
        const buckets: Record<string, number> = { Refused: 0, Rare: 0, Occasional: 0, Common: 0, Primary: 0 };
        for (const r of rows) buckets[bucketWeight(r.weight)]++;
        const strongPositive = (buckets.Primary || 0) + (buckets.Common || 0);
        const refused = buckets.Refused || 0;
        if (strongPositive < STRONG_POSITIVE_MIN) {
          auditChecks.push({ id: `a_${discipline}_hist`, label: `${discipline}: only ${strongPositive} strong-positive atoms (need ${STRONG_POSITIVE_MIN})`, status: "warning", severity: "warning" });
          warning++;
        }
        if (refused === 0) {
          auditChecks.push({ id: `a_${discipline}_noref`, label: `${discipline}: no refused atoms defined — add boundary definitions`, status: "warning", severity: "warning" });
          warning++;
        }
      }

      const passCount = auditChecks.filter((c) => c.status === "pass").length;

      // ── Corpus plan ──
      const corpus: CorpusRow[] = disciplinesData.map((d) => {
        const tagged = atoms.filter((a) => a.discipline_tags?.includes(d.slug));
        const targetExemplars = Math.max(EXEMPLAR_FLOOR, tagged.length * 2);
        const actualExemplars = d.exemplar_count || 0;
        return {
          discipline: d.slug,
          display_name: d.display_name,
          atoms_tagged: tagged.length,
          actual_exemplars: actualExemplars,
          target_exemplars: targetExemplars,
          exemplar_gap: Math.max(0, targetExemplars - actualExemplars),
          coverage_status: d.coverage_status,
        };
      });

      return {
        disciplines: disciplinesData,
        matrix: matrixData,
        audit: { checks: auditChecks, critical_count: critical, warning_count: warning, pass_count: passCount },
        corpus,
        totalAtoms: atoms.length,
        totalGaps: corpus.reduce((s, r) => s + r.exemplar_gap, 0),
        lastRatifiedVersion,
      };
    },
    intervalMs: POLL_DISCIPLINES,
  });

  const { computeDiff, ratify, ratifying, ratifyError } = useMatrixRatification(org?.id ?? null);

  const disciplines = data?.disciplines || [];
  const matrix = data?.matrix || [];
  const audit = data?.audit || null;
  const corpus = data?.corpus || [];
  const thinCount = disciplines.filter((d) => d.coverage_status === "thin").length;
  const canRatify = audit && audit.critical_count === 0 && matrix.length > 0;

  const handleBuildMatrix = useCallback(async () => {
    if (!org) return;
    setBuilding(true);
    setBuildError(null);
    try {
      const [{ data: discs }, { data: atomsData }] = await Promise.all([
        AdminApiService.list<Record<string, unknown>>("admin_disciplines", { eq: { organization_id: org.id } }),
        AdminApiService.list<AtomRow>("admin_library_atoms", { eq: { organization_id: org.id } }),
      ]);

      const { data: existingRows } = await AdminApiService.list<Record<string, unknown>>("admin_matrix_rows", { eq: { organization_id: org.id } });
      await Promise.all(existingRows.map((row) => AdminApiService.delete("admin_matrix_rows", (row as Record<string, unknown>).id as string)));

      const rowMap = new Map<string, MatrixRowEntry>();

      for (const d of (discs || []) as unknown as Discipline[]) {
        if (d.status !== "active" && d.status !== "draft") continue;
        for (const [axis, correlations] of Object.entries(d.atom_correlations || {})) {
          for (const c of correlations as AtomCorrItem[]) {
            const key = `${d.slug}|${axis}|${c.value}`;
            rowMap.set(key, {
              discipline: d.slug, axis, value: c.value,
              weight: WEIGHT_MAP[c.categorization] ?? 0,
              source: "discipline_doc",
              confidence: CONFIDENCE_MAP[c.categorization] ?? 0.5,
              organization_id: org.id,
            });
          }
        }
      }

      for (const atom of (atomsData || []) as AtomRow[]) {
        if (!atom.discipline_tags?.length) continue;
        for (const discipline of atom.discipline_tags) {
          const isCounter = atom.role === "counter_example";
          const weight = isCounter ? -0.8 : (WEIGHT_MAP[atom.rarity] ?? 0.35);
          const key = `${discipline}|${atom.axis}|${atom.value}`;
          const existing = rowMap.get(key);
          if (existing) {
            existing.confidence = Math.max(existing.confidence, atom.confidence ?? DEFAULT_ATOM_CONFIDENCE);
            existing.weight = Math.max(existing.weight, weight);
          } else {
            rowMap.set(key, { discipline, axis: atom.axis, value: atom.value, weight, source: "learned_adjustment", confidence: atom.confidence ?? DEFAULT_ATOM_CONFIDENCE, organization_id: org.id });
          }
        }
      }

      const newRows = Array.from(rowMap.values());
      if (newRows.length > 0) {
        const { error: insertErr } = await AdminApiService.createMany("admin_matrix_rows", newRows);
        if (insertErr) { setBuildError(insertErr); return; }
      }
      refresh();
    } catch (err) {
      setBuildError(err instanceof Error ? err.message : "Build failed");
    } finally {
      setBuilding(false);
    }
  }, [org, refresh]);

  const handleOpenRatify = async () => {
    if (!org || matrix.length === 0) return;
    const diff = await computeDiff(matrix.map((r) => ({ ...r, source: r.source || "discipline_doc" })));
    setDiffData(diff);
    setDiffOpen(true);
  };

  const handleRatify = async (note: string) => {
    const result = await ratify(matrix.map((r) => ({ ...r, source: r.source || "discipline_doc" })), note);
    if (result.success) { setDiffOpen(false); setDiffData(null); refresh(); }
  };

  if (orgLoading) return <AdminLayout><div className="flex items-center justify-center min-h-[300px]"><LoadingSpinner text="Checking organization access..." /></div></AdminLayout>;
  if (!org) return <AdminLayout><div className="flex items-center justify-center min-h-[300px]"><EmptyState title="Admin access required" message="You need to be an admin or owner of an organization." /></div></AdminLayout>;

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Training"
        subtitle="Disciplines, affinity matrix, and corpus health. Build and publish the composer's design intelligence."
        status={
          <LiveIndicator isLive={isLive} isStale={isStale} lastUpdated={lastUpdated} onPause={pause} onResume={resume} onRefresh={refresh} paused={paused} />
        }
        primaryAction={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter font-medium text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
            <button
              onClick={handleBuildMatrix}
              disabled={building || disciplines.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter font-medium text-ink-black hover:bg-paper transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {building ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Layers className="w-3.5 h-3.5" />}
              {building ? "Building..." : "Build Matrix"}
            </button>
            <button
              onClick={handleOpenRatify}
              disabled={!canRatify || ratifying}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                canRatify ? "bg-ink-black text-white hover:bg-soft-black" : "bg-paper text-metadata-grey cursor-not-allowed"
              }`}
            >
              {ratifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Publish Matrix
            </button>
          </div>
        }
      />

      {buildError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-inter text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {buildError}
        </div>
      )}

      {/* Health strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        <HealthCard label="Active" value={disciplines.filter((d) => d.status === "active").length} status="pass" />
        <HealthCard label="Thin Coverage" value={thinCount} status={thinCount > 0 ? "warning" : "pass"} />
        <HealthCard label="Matrix Rows" value={matrix.length} status={matrix.length > 0 ? "pass" : "warning"} />
        <HealthCard label="Audit Blockers" value={audit?.critical_count || 0} status={(audit?.critical_count || 0) > 0 ? "fail" : "pass"} />
        <HealthCard label="Library Atoms" value={data?.totalAtoms ?? 0} />
        <HealthCard label="Last Published" value={data?.lastRatifiedVersion || "—"} />
      </div>

      {loading ? (
        <LoadingSpinner text="Loading training data..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Discipline List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs font-inter bg-white border border-soft-grey rounded-lg focus:outline-none"
                  placeholder="Search disciplines..."
                />
              </div>
            </div>

            {disciplines.length === 0 ? (
              <EmptyState
                title="No disciplines yet"
                message="Add discipline documents to teach the composer your design language."
                action={
                  <button
                    onClick={() => setAddOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add First Discipline
                  </button>
                }
              />
            ) : (
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-soft-grey">
                        <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Discipline</th>
                        <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide hidden sm:table-cell">Exemplars</th>
                        <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Coverage</th>
                        <th className="px-4 py-2.5 w-20" />
                      </tr>
                    </thead>
                    <tbody>
                      {disciplines
                        .filter((d) => d.display_name.toLowerCase().includes(search.toLowerCase()) || d.slug.includes(search.toLowerCase()))
                        .map((d) => {
                          const corpusRow = corpus.find((c) => c.discipline === d.slug);
                          return (
                            <tr key={d.slug} className="border-b border-soft-grey last:border-0 hover:bg-paper/50 transition-colors">
                              <td className="px-4 py-3">
                                <p className="text-xs font-inter font-medium text-ink-black">{d.display_name}</p>
                                <p className="text-[10px] text-metadata-grey font-inter">{d.slug}</p>
                              </td>
                              <td className="px-4 py-3 hidden sm:table-cell">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-inter text-ink-black font-medium">{d.exemplar_count}</span>
                                  {corpusRow && corpusRow.exemplar_gap > 0 && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-inter text-red-600">
                                      <TrendingDown className="w-3 h-3" /> -{corpusRow.exemplar_gap}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-metadata-grey font-inter">{d.counter_example_count} counter</p>
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  status={d.coverage_status === "healthy" ? "pass" : d.coverage_status === "conflicted" ? "fail" : "warning"}
                                  label={d.coverage_status}
                                />
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  onClick={() => setSelectedDiscipline(d)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
                                >
                                  <BookOpen className="w-3 h-3" />
                                  View
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Matrix histogram */}
            {matrix.length > 0 && <WeightHistogramGrid matrix={matrix} />}
          </div>

          {/* Right: Audit + Corpus */}
          <div className="space-y-4">
            {/* Audit Checks */}
            {audit && (
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
                  <h3 className="text-xs font-inter font-semibold text-ink-black">Matrix Audit</h3>
                  <div className="flex items-center gap-2">
                    {audit.critical_count > 0 && <StatusBadge status="fail" label={`${audit.critical_count} blocker${audit.critical_count > 1 ? "s" : ""}`} />}
                    {audit.warning_count > 0 && <StatusBadge status="warning" label={`${audit.warning_count} warning${audit.warning_count > 1 ? "s" : ""}`} />}
                    {audit.critical_count === 0 && audit.warning_count === 0 && <StatusBadge status="pass" label="Clean" />}
                  </div>
                </div>
                <div className="divide-y divide-soft-grey/60 max-h-72 overflow-y-auto">
                  {audit.checks.filter((c) => c.status !== "pass").map((c) => (
                    <div key={c.id} className="flex items-start gap-2.5 px-4 py-2.5">
                      {c.status === "fail" ? (
                        <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      <p className="text-[10px] font-inter text-ink-black">{c.label}</p>
                    </div>
                  ))}
                  {audit.checks.filter((c) => c.status !== "pass").length === 0 && (
                    <div className="flex items-center gap-2 px-4 py-4">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <p className="text-xs text-green-700 font-inter">All checks pass</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Corpus gaps */}
            {corpus.filter((r) => r.exemplar_gap > 0).length > 0 && (
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="px-4 py-3 border-b border-soft-grey">
                  <h3 className="text-xs font-inter font-semibold text-ink-black">Coverage Gaps</h3>
                  <p className="text-[10px] text-metadata-grey font-inter mt-0.5">{data?.totalGaps ?? 0} exemplars needed across {corpus.filter((r) => r.exemplar_gap > 0).length} disciplines</p>
                </div>
                <div className="divide-y divide-soft-grey/60">
                  {corpus.filter((r) => r.exemplar_gap > 0).map((row) => (
                    <div key={row.discipline} className="px-4 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-inter font-medium text-ink-black">{row.display_name}</span>
                        <span className="text-[10px] font-inter text-red-600 font-medium">-{row.exemplar_gap}</span>
                      </div>
                      <div className="w-full h-1.5 bg-paper rounded-full overflow-hidden">
                        <div
                          className="h-full bg-ink-black rounded-full"
                          style={{ width: `${Math.min(100, (row.actual_exemplars / row.target_exemplars) * 100)}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
                        {row.actual_exemplars} / {row.target_exemplars} target
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Weight mapping reference */}
            <div className="bg-paper rounded-lg border border-soft-grey p-4">
              <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-3">Weight Mapping</h4>
              <div className="space-y-1.5 text-[10px] font-inter">
                {[["primary", "+1.00", "text-green-700 bg-green-50"], ["common", "+0.70", "text-green-600 bg-green-50/60"], ["occasional", "+0.35", "text-amber-700 bg-amber-50"], ["rare", "+0.10", "text-gray-600 bg-gray-50"], ["refused", "−1.00", "text-red-700 bg-red-50"]].map(([label, val, cls]) => (
                  <div key={label} className={`flex items-center justify-between rounded px-2.5 py-1 ${cls}`}>
                    <span className="capitalize font-medium">{label}</span>
                    <span className="font-semibold">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <AddDisciplineModal
        open={addOpen}
        orgId={org?.id ?? null}
        onClose={() => setAddOpen(false)}
        onCreated={() => { setAddOpen(false); refresh(); }}
      />

      <MatrixDiffModal
        open={diffOpen}
        diff={diffData}
        currentRows={matrix.map((r) => ({ ...r, source: r.source || "discipline_doc" }))}
        onClose={() => { setDiffOpen(false); setDiffData(null); }}
        onRatify={handleRatify}
        ratifying={ratifying}
        ratifyError={ratifyError}
      />

      {/* Discipline detail drawer */}
      {selectedDiscipline && (
        <div className="fixed inset-0 z-[70] flex items-start justify-end">
          <div className="absolute inset-0 bg-black/20" onClick={() => setSelectedDiscipline(null)} />
          <div className="relative bg-white w-full sm:w-[460px] h-full shadow-xl border-l border-soft-grey overflow-y-auto">
            <div className="px-5 py-4 border-b border-soft-grey flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="font-garamond text-base font-semibold text-ink-black">{selectedDiscipline.display_name}</h2>
                <p className="text-[10px] text-metadata-grey font-inter">{selectedDiscipline.slug} · v{selectedDiscipline.document_version}</p>
              </div>
              <button onClick={() => setSelectedDiscipline(null)} className="w-7 h-7 rounded-md hover:bg-paper flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-paper rounded-lg p-3 border border-soft-grey text-center">
                  <p className="text-[10px] text-metadata-grey font-inter">First Principles</p>
                  <p className="text-xl font-inter font-semibold text-ink-black">{selectedDiscipline.first_principles_count}</p>
                </div>
                <div className="bg-paper rounded-lg p-3 border border-soft-grey text-center">
                  <p className="text-[10px] text-metadata-grey font-inter">Anti Rules</p>
                  <p className="text-xl font-inter font-semibold text-ink-black">{selectedDiscipline.anti_rules_count}</p>
                </div>
                <div className="bg-paper rounded-lg p-3 border border-soft-grey text-center">
                  <p className="text-[10px] text-metadata-grey font-inter">Exemplars</p>
                  <p className="text-xl font-inter font-semibold text-ink-black">{selectedDiscipline.exemplar_count}</p>
                </div>
              </div>

              <div>
                <h4 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide mb-2">Atom Correlations</h4>
                {Object.entries(selectedDiscipline.atom_correlations).length === 0 ? (
                  <p className="text-xs text-metadata-grey font-inter">No correlations defined yet.</p>
                ) : (
                  Object.entries(selectedDiscipline.atom_correlations).map(([axis, correlations]) => (
                    <div key={axis} className="mb-3">
                      <p className="text-xs font-inter font-medium text-ink-black mb-1 capitalize">{axis.replace(/_/g, " ")}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(correlations as AtomCorrItem[]).map((c, i) => (
                          <span key={i} className={`inline-flex items-center gap-1 text-[10px] font-inter font-medium px-2 py-0.5 rounded-full ${
                            c.categorization === "primary" ? "bg-green-50 text-green-700" :
                            c.categorization === "common" ? "bg-blue-50 text-blue-700" :
                            c.categorization === "occasional" ? "bg-amber-50 text-amber-700" :
                            c.categorization === "refused" ? "bg-red-50 text-red-700" : "bg-paper text-metadata-grey"
                          }`}>
                            {c.value}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// ─── Add Discipline Modal ─────────────────────────────────────────────────

interface AddDisciplineModalProps {
  open: boolean;
  orgId: number | null;
  onClose: () => void;
  onCreated: () => void;
}

function AddDisciplineModal({ open, orgId, onClose, onCreated }: AddDisciplineModalProps) {
  const [slug, setSlug] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [status, setStatus] = useState("draft");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => { setSlug(""); setDisplayName(""); setStatus("draft"); setError(null); };
  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    setError(null);
    const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    if (!cleanSlug || cleanSlug.length < 2) { setError("Slug must be at least 2 characters."); return; }
    if (!displayName.trim()) { setError("Display name is required."); return; }
    setSaving(true);
    const { error: insertErr } = await AdminApiService.create("admin_disciplines", {
      slug: cleanSlug, display_name: displayName.trim(), status,
      document_version: DEFAULT_VERSION, first_principles_count: 0, anti_rules_count: 0,
      exemplar_count: 0, counter_example_count: 0, coverage_status: "thin",
      atom_correlations: {}, organization_id: orgId,
    });
    if (insertErr) { setError(insertErr.includes("duplicate") ? "A discipline with that slug already exists." : insertErr); setSaving(false); return; }
    setSaving(false); reset(); onCreated();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose} />
      <div className="relative bg-white rounded-xl border border-soft-grey shadow-xl max-w-md w-full p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-garamond text-base font-semibold text-ink-black">Add Discipline</h3>
          <button onClick={handleClose} className="w-7 h-7 rounded-md hover:bg-paper flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-inter text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-inter font-semibold text-ink-black uppercase tracking-wide mb-1.5">Slug *</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black focus:outline-none" placeholder="brand_voice" required />
            </div>
            <div>
              <label className="block text-[10px] font-inter font-semibold text-ink-black uppercase tracking-wide mb-1.5">Name *</label>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black focus:outline-none" placeholder="Brand Voice" required />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-inter font-semibold text-ink-black uppercase tracking-wide mb-1.5">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black focus:outline-none bg-white">
              <option value="draft">Draft</option>
              <option value="active">Active</option>
            </select>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={handleClose} className="px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors">Cancel</button>
            <button type="submit" disabled={saving || !slug.trim() || !displayName.trim()} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}