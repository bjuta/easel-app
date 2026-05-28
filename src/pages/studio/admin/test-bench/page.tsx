import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FlaskConical,
  Play,
  XCircle,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  HealthCard,
  StatusBadge,
  LoadingSpinner,
  EmptyState,
  DetailDrawer,
  LiveIndicator,
} from "../components/AdminComponents";
import { useLivePolling } from "@/hooks/useLivePolling";
import { supabase } from "@/lib/supabase";
import { AdminApiService } from "@/lib/easel-api/admin";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { useAdminSettings } from "../hooks/useAdminSettings";
import { POLL_TEST_BENCH } from "../config/adminConstants";
import { Link } from "react-router-dom";

// ─── Types ────────────────────────────────────────────────────────────────

interface ShadowDiff {
  id: string;
  route: string;
  severity: "info" | "warning" | "blocker" | "critical";
  judgement: "equal" | "better" | "worse";
  changed_atoms: string[];
  rollback_recommended: boolean;
}

interface HarnessResult {
  layers_ok: boolean;
  safe_zones_ok: boolean;
  overflow_check: boolean;
  aspect_ratios_ok: boolean;
  cta_legal: boolean;
  logo_legal: boolean;
  export_match: boolean;
  issues: string[];
}

interface ReviewItem {
  scenario_id: string;
  dna_preset: string;
  format: string;
  intent: string;
  curator_decision: "accept" | "accept_with_notes" | "reject";
  failure_reason?: string;
}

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

interface TestBenchData {
  diffs: ShadowDiff[];
  harness: HarnessResult | null;
  reviews: ReviewItem[];
  goldenRuns: GoldenSetRun[];
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function TestBenchPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [drawerReview, setDrawerReview] = useState<ReviewItem | null>(null);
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
  } = useLivePolling<TestBenchData>({
    fetcher: async () => {
      if (!org) return { diffs: [], harness: null, reviews: [], goldenRuns: [] };
      const [
        { data: diffs },
        { data: harness },
        { data: reviews },
        { data: goldenRuns },
      ] = await Promise.all([
        AdminApiService.list<Record<string, unknown>>("admin_test_shadow_diffs", { eq: { organization_id: org.id }, orderColumn: "id", orderAscending: true }),
        AdminApiService.list<Record<string, unknown>>("admin_test_harness", { eq: { id: 1, organization_id: org.id }, limit: 1 }),
        AdminApiService.list<Record<string, unknown>>("admin_test_reviews", { eq: { organization_id: org.id }, orderColumn: "id", orderAscending: true }),
        AdminApiService.list<Record<string, unknown>>("admin_golden_set_runs", {
          eq: { organization_id: org.id },
          orderColumn: "created_at",
          orderAscending: false,
          limit: 10,
        }),
      ]);
      return {
        diffs: (diffs || []) as unknown as ShadowDiff[],
        harness: (harness?.[0] || null) as unknown as HarnessResult | null,
        reviews: (reviews || []) as unknown as ReviewItem[],
        goldenRuns: (goldenRuns || []) as unknown as GoldenSetRun[],
      };
    },
    intervalMs: POLL_TEST_BENCH,
  });

  const diffs = data?.diffs || [];
  const harness = data?.harness;
  const reviews = data?.reviews || [];
  const goldenRuns = data?.goldenRuns || [];
  const latestGolden = goldenRuns[0];

  const harnessChecks = harness
    ? [harness.layers_ok, harness.safe_zones_ok, harness.overflow_check, harness.aspect_ratios_ok, harness.cta_legal, harness.logo_legal, harness.export_match]
    : [];
  const harnessPassCount = harnessChecks.filter(Boolean).length;
  const harnessTotal = harnessChecks.length;

  const criticalDiffs = diffs.filter((d) => d.severity === "critical" || d.severity === "blocker").length;
  const rollbackCount = diffs.filter((d) => d.rollback_recommended).length;

  const runTest = async () => {
    if (!org) return;
    setRunning(true);
    setRunError(null);
    try {
      const { data: draftVersions } = await AdminApiService.list<Record<string, unknown>>("admin_library_versions", {
        eq: { organization_id: org.id, status: "draft" },
        orderColumn: "created_at",
        orderAscending: false,
        limit: 1,
      });

      const draftVersion = draftVersions?.[0];
      if (!draftVersion) {
        setRunError("No draft library version found. Create a draft in Library Versions first.");
        setRunning(false);
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const resp = await fetch(
        `${import.meta.env.VITE_PUBLIC_SUPABASE_URL}/functions/v1/run-golden-set`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            version_id: draftVersion.id,
            organization_id: org.id,
            // Smart defaults — no manual config needed
            dna_preset: "editorial_default",
            format: "portrait",
            entity_type: "article",
            intent: "announce",
            temperature: 0.7,
          }),
        }
      );

      const result = await resp.json();
      if (!resp.ok) {
        setRunError(result.error || `HTTP ${resp.status}`);
      } else {
        refresh();
      }
    } catch (err: any) {
      setRunError(err.message || "Request failed");
    } finally {
      setRunning(false);
    }
  };

  const scoreStatus = (score: number): "pass" | "warning" | "fail" =>
    score >= s.scorePass ? "pass" : score >= s.scoreWarning ? "warning" : "fail";

  if (orgLoading) return <AdminLayout><div className="flex items-center justify-center min-h-[300px]"><LoadingSpinner text="Checking organization access..." /></div></AdminLayout>;
  if (!org) return <AdminLayout><div className="flex items-center justify-center min-h-[300px]"><EmptyState title="Admin access required" message="You need to be an admin or owner." /></div></AdminLayout>;

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Quality"
        subtitle="Composer QA, layout validation, and visual regression diffs."
        status={
          <LiveIndicator isLive={isLive} isStale={isStale} lastUpdated={lastUpdated} onPause={pause} onResume={resume} onRefresh={refresh} paused={paused} />
        }
        primaryAction={
          <div className="flex items-center gap-2">
            <Link
              to="/studio/admin/library-versions"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter font-medium text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
            >
              Library Versions
            </Link>
            <button
              onClick={runTest}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {running ? <FlaskConical className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              {running ? "Running..." : "Run QA"}
            </button>
          </div>
        }
      />

      {runError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-inter text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {runError}
        </div>
      )}

      {/* Health strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <HealthCard
          label="Latest Score"
          value={latestGolden ? `${(latestGolden.overall_score * 100).toFixed(1)}%` : "—"}
          status={latestGolden ? scoreStatus(latestGolden.overall_score) : undefined}
        />
        <HealthCard
          label="Layout Checks"
          value={`${harnessPassCount}/${harnessTotal}`}
          status={harnessPassCount === harnessTotal ? "pass" : harnessPassCount >= s.harnessWarnThreshold ? "warning" : "fail"}
        />
        <HealthCard label="Shadow Diffs" value={diffs.length} status={criticalDiffs > 0 ? "fail" : diffs.length > 0 ? "warning" : "pass"} />
        <HealthCard label="Rollback Flags" value={rollbackCount} status={rollbackCount > 0 ? "fail" : "pass"} />
        <HealthCard label="QA Runs" value={goldenRuns.length} />
        <HealthCard label="Review Board" value={reviews.length} />
      </div>

      {loading ? (
        <LoadingSpinner text="Loading QA data..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Latest Results */}
          <div className="lg:col-span-2 space-y-5">
            {/* Golden Run Score */}
            {!latestGolden ? (
              <div className="bg-white rounded-lg border border-soft-grey p-8 text-center">
                <FlaskConical className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
                <p className="text-sm font-inter font-medium text-ink-black">No QA runs yet</p>
                <p className="text-xs text-metadata-grey font-inter mt-1 mb-4">Click "Run QA" to test the composer against the current draft library.</p>
                <button
                  onClick={runTest}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  Run First QA
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-soft-grey p-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xs font-inter font-semibold text-ink-black">Latest QA Run</h3>
                    <p className="text-[10px] text-metadata-grey font-inter">{new Date(latestGolden.created_at).toLocaleString()}</p>
                  </div>
                  <StatusBadge status={scoreStatus(latestGolden.overall_score)} label={`${(latestGolden.overall_score * 100).toFixed(1)}%`} size="md" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  {[
                    ["Composition", latestGolden.composition_diff_score],
                    ["Typography", latestGolden.typography_diff_score],
                    ["Color", latestGolden.color_diff_score],
                    ["Imagery", latestGolden.imagery_diff_score],
                  ].map(([label, val]) => (
                    <div key={label as string} className="bg-paper rounded-lg p-3 border border-soft-grey">
                      <p className="text-[10px] text-metadata-grey font-inter mb-1">{label as string}</p>
                      <p className="text-sm font-inter font-semibold text-ink-black">
                        {((val as number) * 100).toFixed(1)}%
                      </p>
                      <StatusBadge status={scoreStatus(val as number)} size="sm" />
                    </div>
                  ))}
                </div>

                {latestGolden.changed_atoms.length > 0 && (
                  <div className="border border-soft-grey rounded-lg overflow-hidden">
                    <div className="px-3 py-2 bg-paper border-b border-soft-grey">
                      <p className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">
                        Changed Atoms ({latestGolden.changed_atoms.length})
                      </p>
                    </div>
                    <div className="max-h-48 overflow-y-auto divide-y divide-soft-grey/50">
                      {latestGolden.changed_atoms.map((atom, i) => (
                        <div key={i} className="flex items-center justify-between px-3 py-2">
                          <div>
                            <p className="text-xs font-inter text-ink-black">{atom.axis}: {atom.value}</p>
                            <p className="text-[10px] text-metadata-grey font-inter">
                              {atom.before !== null ? atom.before.toFixed(2) : "—"} → {atom.after !== null ? atom.after.toFixed(2) : "—"}
                            </p>
                          </div>
                          <span className={`text-[10px] font-inter font-semibold px-1.5 py-0.5 rounded ${atom.delta > 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                            {atom.delta > 0 ? "+" : ""}{atom.delta.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {latestGolden.blockers.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {latestGolden.blockers.map((b) => (
                      <div key={b.id} className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2">
                        <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        <p className="text-xs text-red-700 font-inter font-medium">{b.label}</p>
                      </div>
                    ))}
                  </div>
                )}

                {latestGolden.warnings.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {latestGolden.warnings.map((w) => (
                      <div key={w.id} className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <p className="text-xs text-amber-700 font-inter">{w.label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Shadow Diffs */}
            {diffs.length > 0 && (
              <div>
                <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-2">
                  Shadow Diffs
                  {criticalDiffs > 0 && <StatusBadge status="fail" label={`${criticalDiffs} critical`} />}
                </h3>
                <div className="space-y-2">
                  {diffs.map((d) => (
                    <div key={d.id} className={`rounded-lg border p-3 ${d.rollback_recommended ? "bg-red-50 border-red-100" : d.severity === "warning" ? "bg-amber-50 border-amber-100" : "bg-white border-soft-grey"}`}>
                      <div className="flex items-start justify-between mb-1">
                        <p className="text-xs font-inter font-medium text-ink-black">{d.route}</p>
                        <StatusBadge
                          status={d.judgement === "better" ? "pass" : d.judgement === "worse" ? "fail" : "info"}
                          label={d.judgement}
                        />
                      </div>
                      <p className="text-[10px] text-metadata-grey font-inter">{d.changed_atoms.join(", ")}</p>
                      {d.rollback_recommended && (
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <XCircle className="w-3 h-3 text-red-500" />
                          <span className="text-[10px] text-red-700 font-inter font-medium">Rollback recommended</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Run History */}
            {goldenRuns.length > 1 && (
              <div>
                <h3 className="text-xs font-inter font-semibold text-ink-black mb-3">Run History</h3>
                <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-soft-grey">
                          <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Date</th>
                          <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Score</th>
                          <th className="px-4 py-2.5 text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wide">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {goldenRuns.slice(1).map((run) => (
                          <tr key={run.id} className="border-b border-soft-grey last:border-0 hover:bg-paper/50">
                            <td className="px-4 py-2.5 text-xs font-inter text-metadata-grey">
                              {new Date(run.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-2.5 text-xs font-inter font-semibold text-ink-black">
                              {(run.overall_score * 100).toFixed(1)}%
                            </td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={scoreStatus(run.overall_score)} size="sm" />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Layout Harness + Review Board */}
          <div className="space-y-4">
            {/* Harness */}
            <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
              <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
                <h3 className="text-xs font-inter font-semibold text-ink-black">Layout Validation</h3>
                <span className="text-[10px] text-metadata-grey font-inter">{harnessPassCount}/{harnessTotal} pass</span>
              </div>
              <div className="p-3 space-y-2">
                {[
                  ["Layers render", harness?.layers_ok ?? true],
                  ["Safe zones", harness?.safe_zones_ok ?? true],
                  ["No text overflow", harness?.overflow_check ?? true],
                  ["Aspect ratios OK", harness?.aspect_ratios_ok ?? true],
                  ["CTA legal", harness?.cta_legal ?? true],
                  ["Logo placement", harness?.logo_legal ?? true],
                  ["Export match", harness?.export_match ?? true],
                ].map(([label, pass]) => (
                  <div key={label as string} className={`flex items-center justify-between rounded-md px-3 py-1.5 ${pass ? "bg-green-50/60" : "bg-red-50/60"}`}>
                    <span className="text-[10px] font-inter text-ink-black">{label as string}</span>
                    {pass ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-500" />
                    )}
                  </div>
                ))}
              </div>
              {harness?.issues && harness.issues.length > 0 && (
                <div className="px-4 pb-3">
                  {harness.issues.map((issue, i) => (
                    <p key={i} className="text-[10px] text-amber-700 font-inter">• {issue}</p>
                  ))}
                </div>
              )}
            </div>

            {/* Review Board */}
            {reviews.length > 0 && (
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="px-4 py-3 border-b border-soft-grey">
                  <h3 className="text-xs font-inter font-semibold text-ink-black">Golden Set Reviews</h3>
                </div>
                <div className="divide-y divide-soft-grey/60 max-h-64 overflow-y-auto">
                  {reviews.map((r) => (
                    <div key={r.scenario_id} className="px-4 py-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-inter font-medium text-ink-black">{r.scenario_id}</p>
                        <p className="text-[10px] text-metadata-grey font-inter">{r.format} · {r.intent}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={r.curator_decision === "accept" ? "pass" : r.curator_decision === "accept_with_notes" ? "warning" : "fail"}
                          size="sm"
                        />
                        <button
                          onClick={() => setDrawerReview(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <DetailDrawer
        open={!!drawerReview}
        title={drawerReview?.scenario_id || ""}
        onClose={() => setDrawerReview(null)}
      >
        {drawerReview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">DNA Preset</p>
                <p className="text-xs font-inter text-ink-black capitalize">{drawerReview.dna_preset.replace(/_/g, " ")}</p>
              </div>
              <div className="bg-paper rounded-lg p-3 border border-soft-grey">
                <p className="text-[10px] text-metadata-grey font-inter">Format</p>
                <p className="text-xs font-inter text-ink-black">{drawerReview.format}</p>
              </div>
            </div>
            <div className="bg-paper rounded-lg p-3 border border-soft-grey">
              <p className="text-[10px] text-metadata-grey font-inter">Decision</p>
              <StatusBadge
                status={drawerReview.curator_decision === "accept" ? "pass" : drawerReview.curator_decision === "accept_with_notes" ? "warning" : "fail"}
                label={drawerReview.curator_decision.replace(/_/g, " ")}
              />
            </div>
            {drawerReview.failure_reason && (
              <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
                <p className="text-[10px] text-amber-700 font-inter font-medium mb-0.5">Notes</p>
                <p className="text-xs text-amber-800 font-inter">{drawerReview.failure_reason}</p>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>
    </AdminLayout>
  );
}