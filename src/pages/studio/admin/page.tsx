import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Beaker,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Cpu,
  FlaskConical,
  GraduationCap,
  Layers,
  Loader2,
  Microscope,
  Play,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  XCircle,
  Zap,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import {
  AdminPageHeader,
  StatusBadge,
  LoadingSpinner,
} from "./components/AdminComponents";
import AvoidedTicketsWidget from "./components/AvoidedTicketsWidget";
import ApiStatusDiagnostic from "./components/ApiStatusDiagnostic";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { AdminApiService } from "@/lib/easel-api/admin";
import {
  EXEMPLAR_FLOOR,
  COUNTER_EXAMPLE_FLOOR,
  SCORE_PASS,
  SCORE_WARNING,
  GOLDEN_DIFF_FAIL,
  GOLDEN_DIFF_WARN,
} from "./config/adminConstants";

// ─── Types ───────────────────────────────────────────────────────────────

interface HealthScores {
  overall: number;
  corpus: number;
  qa: number;
  system: number;
  learning: number;
}

interface Issue {
  id: string;
  severity: "critical" | "warning" | "info";
  module: string;
  message: string;
  actionLabel: string;
  actionPath?: string;
  actionHandler?: () => void;
  actionLoading?: boolean;
}

interface ActivityEvent {
  id: string;
  type: "publish" | "test" | "build" | "learn" | "alert" | "rollout" | "info";
  message: string;
  timestamp: string;
  module: string;
}

interface ComposerHealth {
  scores: HealthScores;
  issues: Issue[];
  activity: ActivityEvent[];
  summary: {
    activeDisciplines: number;
    totalDisciplines: number;
    thinDisciplines: number;
    atomCount: number;
    matrixRows: number;
    latestGoldenScore: number | null;
    goldenStatus: "pass" | "warning" | "fail" | "not_run";
    harnessPassCount: number;
    harnessTotal: number;
    activeVersion: string | null;
    draftVersion: string | null;
    rolloutPhase: string;
    telemetryEvents: number;
    privacyAuditPass: boolean;
    globalAggActive: boolean;
    activeBlockers: number;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

function scoreStatus(score: number): "pass" | "warning" | "fail" {
  if (score >= 80) return "pass";
  if (score >= 60) return "warning";
  return "fail";
}

function healthColor(score: number): string {
  if (score >= 80) return "#16a34a";
  if (score >= 60) return "#d97706";
  return "#dc2626";
}

function healthBg(score: number): string {
  if (score >= 80) return "bg-green-50 text-green-700 border-green-200";
  if (score >= 60) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-red-50 text-red-700 border-red-200";
}

// ─── Data Fetcher ────────────────────────────────────────────────────────

async function fetchComposerHealth(orgId: number): Promise<ComposerHealth> {
  const [
    disciplinesRes,
    atomsRes,
    versionsRes,
    matrixRes,
    goldenRunsRes,
    harnessRes,
    shadowDiffsRes,
    rolloutRes,
    learningRes,
    notificationsRes,
  ] = await Promise.all([
    AdminApiService.list("admin_disciplines", { eq: { organization_id: orgId } }),
    AdminApiService.list("admin_library_atoms", { eq: { organization_id: orgId } }),
    AdminApiService.list("admin_library_versions", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
    }),
    AdminApiService.list("admin_matrix_rows", { eq: { organization_id: orgId } }),
    AdminApiService.list("admin_golden_set_runs", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
      limit: 1,
    }),
    AdminApiService.list("admin_test_harness", { eq: { organization_id: orgId }, limit: 1 }),
    AdminApiService.list("admin_test_shadow_diffs", { eq: { organization_id: orgId } }),
    AdminApiService.list("admin_rollout_phases", { eq: { organization_id: orgId }, orderColumn: "id", orderAscending: true }),
    AdminApiService.list("admin_learning_loop", { eq: { organization_id: orgId }, limit: 1 }),
    AdminApiService.list("admin_notifications", {
      eq: { organization_id: orgId, read: false },
      orderColumn: "created_at",
      orderAscending: false,
      limit: 20,
    }),
  ]);

  const disciplines = (disciplinesRes.data || []) as Array<{
    slug: string;
    status: string;
    coverage_status: string;
    exemplar_count: number;
    counter_example_count: number;
  }>;
  const atoms = atomsRes.data || [];
  const versions = versionsRes.data || [];
  const matrix = matrixRes.data || [];
  const goldenRuns = goldenRunsRes.data || [];
  const harness = (harnessRes.data?.[0] || null) as Record<string, unknown> | null;
  const shadowDiffs = shadowDiffsRes.data || [];
  const rollout = rolloutRes.data || [];
  const learning = (learningRes.data?.[0] || null) as Record<string, unknown> | null;
  const notifications = notificationsRes.data || [];

  const activeDisciplines = disciplines.filter((d) => d.status === "active").length;
  const thinDisciplines = disciplines.filter((d) => d.coverage_status === "thin").length;

  // ── Corpus Score (40%) ──
  let corpusScore = 100;
  if (disciplines.length === 0) corpusScore = 0;
  else {
    if (thinDisciplines > 0) corpusScore -= thinDisciplines * 15;
    if (atoms.length < EXEMPLAR_FLOOR) corpusScore -= 20;
    if (matrix.length === 0) corpusScore -= 15;
  }
  corpusScore = clamp(corpusScore);

  // ── QA Score (30%) ──
  let qaScore = 100;
  const latestGolden = goldenRuns[0] as
    | { overall_score: number; status: string }
    | undefined;
  const goldenScore = latestGolden ? latestGolden.overall_score : null;

  if (!latestGolden) qaScore = 60; // no tests run yet
  else if (latestGolden.status === "fail") qaScore = 30;
  else if (goldenScore !== null && goldenScore < GOLDEN_DIFF_FAIL) qaScore -= 40;
  else if (goldenScore !== null && goldenScore < GOLDEN_DIFF_WARN) qaScore -= 20;

  const harnessChecks = harness
    ? [
        harness.layers_ok,
        harness.safe_zones_ok,
        harness.overflow_check,
        harness.aspect_ratios_ok,
        harness.cta_legal,
        harness.logo_legal,
        harness.export_match,
      ]
    : [true, true, true, true, true, true, true];
  const harnessPass = harnessChecks.filter(Boolean).length;
  const harnessTotal = harnessChecks.length;
  if (harnessPass < harnessTotal) qaScore -= (harnessTotal - harnessPass) * 8;

  const criticalShadows = shadowDiffs.filter(
    (d: { severity: string }) => d.severity === "critical" || d.severity === "blocker"
  ).length;
  if (criticalShadows > 0) qaScore -= criticalShadows * 10;

  qaScore = clamp(qaScore);

  // ── System Score (20%) ──
  let systemScore = 100;
  const blockedPhases = rollout.filter(
    (p: { state: string }) => p.state === "blocked" || p.state === "rolled_back"
  ).length;
  if (blockedPhases > 0) systemScore -= blockedPhases * 20;
  const activeVersion = versions.find((v: { status: string }) => v.status === "active");
  if (!activeVersion) systemScore -= 25;
  systemScore = clamp(systemScore);

  // ── Learning Score (10%) ──
  let learningScore = 100;
  const telemetry = learning?.editor_telemetry as { error_count?: number } | undefined;
  const privacy = learning?.privacy_audit as { pass?: boolean } | undefined;
  const globalAgg = learning?.global_aggregator as { active?: boolean } | undefined;
  const loopBlockers = (learning?.blockers || []) as Array<{ status: string }>;

  if (telemetry && telemetry.error_count && telemetry.error_count > 10) learningScore -= 15;
  if (privacy && !privacy.pass) learningScore -= 30;
  if (globalAgg && !globalAgg.active) learningScore -= 10;
  if (loopBlockers.some((b) => b.status === "fail")) learningScore -= 25;
  learningScore = clamp(learningScore);

  const overall = Math.round(corpusScore * 0.4 + qaScore * 0.3 + systemScore * 0.2 + learningScore * 0.1);

  // ── Generate Issues ──
  const issues: Issue[] = [];

  if (disciplines.length === 0) {
    issues.push({
      id: "no-disciplines",
      severity: "critical",
      module: "training",
      message: "No disciplines defined. The composer cannot generate on-brand assets without training data.",
      actionLabel: "Add Discipline",
      actionPath: "/studio/admin/disciplines",
    });
  }

  if (thinDisciplines > 0) {
    issues.push({
      id: "thin-disciplines",
      severity: "warning",
      module: "training",
      message: `${thinDisciplines} discipline${thinDisciplines > 1 ? "s" : ""} have thin coverage. Add more exemplars for better composition quality.`,
      actionLabel: "View Disciplines",
      actionPath: "/studio/admin/disciplines",
    });
  }

  if (matrix.length === 0 && disciplines.length > 0) {
    issues.push({
      id: "no-matrix",
      severity: "warning",
      module: "training",
      message: "Affinity matrix is empty. Build it from your discipline documents to enable smart composition.",
      actionLabel: "Build Matrix",
      actionPath: "/studio/admin/disciplines",
    });
  }

  if (!latestGolden) {
    issues.push({
      id: "no-golden",
      severity: "info",
      module: "quality",
      message: "No QA tests have been run yet. Run a golden set to establish a quality baseline.",
      actionLabel: "Run QA",
      actionPath: "/studio/admin/test-bench",
    });
  } else if (latestGolden.status === "fail" || (goldenScore !== null && goldenScore < GOLDEN_DIFF_FAIL)) {
    issues.push({
      id: "golden-fail",
      severity: "critical",
      module: "quality",
      message: `Latest QA run scored ${Math.round((goldenScore || 0) * 100)}%. Regressions detected in composer output.`,
      actionLabel: "Review Results",
      actionPath: "/studio/admin/test-bench",
    });
  } else if (goldenScore !== null && goldenScore < GOLDEN_DIFF_WARN) {
    issues.push({
      id: "golden-warn",
      severity: "warning",
      module: "quality",
      message: `Latest QA run scored ${Math.round((goldenScore || 0) * 100)}%. Some visual drift detected.`,
      actionLabel: "Review Results",
      actionPath: "/studio/admin/test-bench",
    });
  }

  if (harnessPass < harnessTotal) {
    issues.push({
      id: "harness-fail",
      severity: "warning",
      module: "quality",
      message: `${harnessTotal - harnessPass} layout validation check${harnessTotal - harnessPass > 1 ? "s" : ""} failed. Composer may produce broken layouts.`,
      actionLabel: "View Details",
      actionPath: "/studio/admin/test-bench",
    });
  }

  if (criticalShadows > 0) {
    issues.push({
      id: "shadow-critical",
      severity: criticalShadows > 2 ? "critical" : "warning",
      module: "quality",
      message: `${criticalShadows} critical visual regression${criticalShadows > 1 ? "s" : ""} detected in shadow diffs.`,
      actionLabel: "Review Diffs",
      actionPath: "/studio/admin/test-bench",
    });
  }

  if (!activeVersion) {
    issues.push({
      id: "no-active-version",
      severity: "critical",
      module: "system",
      message: "No active library version. The composer is running without published training data.",
      actionLabel: "Publish Version",
      actionPath: "/studio/admin/library-versions",
    });
  }

  if (blockedPhases > 0) {
    issues.push({
      id: "blocked-rollout",
      severity: "warning",
      module: "system",
      message: `${blockedPhases} rollout phase${blockedPhases > 1 ? "s" : ""} blocked. Runtime migration may be stalled.`,
      actionLabel: "View Rollout",
      actionPath: "/studio/admin/runtime-rollout",
    });
  }

  if (privacy && !privacy.pass) {
    issues.push({
      id: "privacy-fail",
      severity: "warning",
      module: "learning",
      message: "Privacy audit failed. Global learning is disabled until resolved.",
      actionLabel: "Fix Privacy",
      actionPath: "/studio/admin/learning-loop",
    });
  }

  if (loopBlockers.some((b: { status: string }) => b.status === "fail")) {
    const blockerCount = loopBlockers.filter((b: { status: string }) => b.status === "fail").length;
    issues.push({
      id: "learning-blockers",
      severity: "warning",
      module: "learning",
      message: `${blockerCount} learning loop blocker${blockerCount > 1 ? "s" : ""} active. Per-brand optimization is paused.`,
      actionLabel: "View Blockers",
      actionPath: "/studio/admin/learning-loop",
    });
  }

  // ── Generate Activity Feed ──
  const activity: ActivityEvent[] = [];

  // Add version publish events
  versions
    .filter((v: { published_at: string | null }) => v.published_at)
    .slice(0, 3)
    .forEach((v: { name: string; published_at: string }) => {
      activity.push({
        id: `pub-${v.name}`,
        type: "publish",
        message: `Published library version ${v.name}`,
        timestamp: v.published_at,
        module: "training",
      });
    });

  // Add golden set events
  goldenRuns.slice(0, 3).forEach((run: { id: string; overall_score: number; created_at: string; status: string }) => {
    activity.push({
      id: `golden-${run.id}`,
      type: run.status === "fail" ? "alert" : "test",
      message: `QA run completed — ${Math.round(run.overall_score * 100)}% ${run.status === "fail" ? "(failed)" : ""}`,
      timestamp: run.created_at,
      module: "quality",
    });
  });

  // Add matrix build event
  if (matrix.length > 0) {
    activity.push({
      id: "matrix-built",
      type: "build",
      message: `Affinity matrix built with ${matrix.length} rows from ${disciplines.length} disciplines`,
      timestamp: new Date().toISOString(),
      module: "training",
    });
  }

  // Add learning events
  if (learning) {
    const lastRun = (learning.per_brand_learner as { last_run?: string } | undefined)?.last_run;
    if (lastRun) {
      activity.push({
        id: "learn-run",
        type: "learn",
        message: `Per-brand learner ran — ${learning.learned_bias_rows || 0} bias rows learned`,
        timestamp: lastRun,
        module: "learning",
      });
    }
  }

  // Add notification events
  notifications.slice(0, 5).forEach((n: { id: number; message: string; created_at: string; type: string; module?: string }) => {
    activity.push({
      id: `notif-${n.id}`,
      type: n.type === "blocker" ? "alert" : "info",
      message: n.message,
      timestamp: n.created_at,
      module: "module" in n ? String(n.module || "system") : "system",
    });
  });

  // Sort by timestamp desc
  activity.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const draftVersion = versions.find((v: { status: string }) => v.status === "draft");
  const readyPhase = rollout.find((p: { state: string }) => p.state === "ready") || rollout[rollout.length - 1];

  return {
    scores: {
      overall,
      corpus: corpusScore,
      qa: qaScore,
      system: systemScore,
      learning: learningScore,
    },
    issues,
    activity: activity.slice(0, 10),
    summary: {
      activeDisciplines,
      totalDisciplines: disciplines.length,
      thinDisciplines,
      atomCount: atoms.length,
      matrixRows: matrix.length,
      latestGoldenScore: goldenScore,
      goldenStatus: latestGolden
        ? goldenScore !== null && goldenScore < GOLDEN_DIFF_FAIL
          ? "fail"
          : goldenScore !== null && goldenScore < GOLDEN_DIFF_WARN
          ? "warning"
          : "pass"
        : "not_run",
      harnessPassCount: harnessPass,
      harnessTotal,
      activeVersion: activeVersion ? String((activeVersion as Record<string, unknown>).name || "") : null,
      draftVersion: draftVersion ? String((draftVersion as Record<string, unknown>).name || "") : null,
      rolloutPhase: readyPhase ? String((readyPhase as Record<string, unknown>).label || "").replace(/_/g, " ") : "unknown",
      telemetryEvents: (telemetry?.error_count ?? 0),
      privacyAuditPass: privacy?.pass ?? false,
      globalAggActive: globalAgg?.active ?? false,
      activeBlockers: loopBlockers.filter((b: { status: string }) => b.status === "fail").length,
    },
  };
}

// ─── Components ──────────────────────────────────────────────────────────

function HealthScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = healthColor(score);
  const status = scoreStatus(score);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-inter font-bold text-ink-black">{score}</span>
        <span className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider">
          {status}
        </span>
      </div>
    </div>
  );
}

function MiniScoreCard({
  label,
  score,
  icon: Icon,
}: {
  label: string;
  score: number;
  icon: React.ElementType;
}) {
  const status = scoreStatus(score);
  return (
    <div className={`rounded-lg border p-4 ${healthBg(score)}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 opacity-70" />
        <span className="text-[10px] font-inter font-semibold uppercase tracking-wider opacity-70">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-inter font-bold">{score}</span>
        <span className="text-xs font-inter font-medium">/ 100</span>
      </div>
      <StatusBadge status={status} size="sm" />
    </div>
  );
}

function IssueCard({ issue }: { issue: Issue }) {
  const [loading, setLoading] = useState(false);

  const handleAction = () => {
    if (issue.actionHandler) {
      setLoading(true);
      issue.actionHandler();
    }
  };

  const severityIcon =
    issue.severity === "critical" ? (
      <XCircle className="w-4 h-4 text-red-600 shrink-0" />
    ) : issue.severity === "warning" ? (
      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
    ) : (
      <InfoIcon className="w-4 h-4 text-metadata-grey shrink-0" />
    );

  const severityClass =
    issue.severity === "critical"
      ? "border-red-200 bg-red-50"
      : issue.severity === "warning"
      ? "border-amber-200 bg-amber-50"
      : "border-soft-grey bg-white";

  return (
    <div className={`rounded-lg border p-4 ${severityClass}`}>
      <div className="flex items-start gap-3">
        {severityIcon}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-inter font-medium text-ink-black mb-1">{issue.message}</p>
          <span className="inline-flex items-center gap-1 text-[10px] font-inter text-metadata-grey capitalize">
            {issue.module}
          </span>
        </div>
        {issue.actionPath ? (
          <Link
            to={issue.actionPath}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ink-black text-white text-[10px] font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap shrink-0"
          >
            {issue.actionLabel}
            <ChevronRight className="w-3 h-3" />
          </Link>
        ) : issue.actionHandler ? (
          <button
            onClick={handleAction}
            disabled={loading}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ink-black text-white text-[10px] font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-3 h-3 animate-spin" />}
            {issue.actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function InfoIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function ActivityIcon({ type }: { type: ActivityEvent["type"] }) {
  const map: Record<string, React.ElementType> = {
    publish: Rocket,
    test: Beaker,
    build: Layers,
    learn: BrainCircuit,
    alert: AlertTriangle,
    info: InfoIcon,
  };
  const Icon = map[type] || InfoIcon;
  const colorClass =
    type === "alert"
      ? "text-red-600 bg-red-50"
      : type === "publish"
      ? "text-green-700 bg-green-50"
      : type === "test"
      ? "text-blue-700 bg-blue-50"
      : "text-metadata-grey bg-paper";
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}>
      <Icon className="w-3.5 h-3.5" />
    </div>
  );
}

function QuickActionCard({
  icon: Icon,
  label,
  description,
  to,
  onClick,
  variant = "default",
}: {
  icon: React.ElementType;
  label: string;
  description: string;
  to?: string;
  onClick?: () => void;
  variant?: "default" | "primary" | "danger";
}) {
  const base =
    variant === "primary"
      ? "bg-ink-black text-white hover:bg-soft-black"
      : variant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700"
      : "bg-white border border-soft-grey text-ink-black hover:border-metadata-grey/40";

  const content = (
    <div className={`group rounded-lg p-4 transition-colors ${base}`}>
      <div className="flex items-start justify-between mb-2">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            variant === "default" ? "bg-paper" : "bg-white/10"
          }`}
        >
          <Icon className={`w-4 h-4 ${variant === "default" ? "text-ink-black" : "text-white"}`} />
        </div>
        <ArrowRight
          className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
            variant === "default" ? "text-soft-grey group-hover:text-ink-black" : "text-white/60"
          }`}
        />
      </div>
      <p className={`text-xs font-inter font-semibold mb-0.5 ${variant === "default" ? "text-ink-black" : "text-white"}`}>
        {label}
      </p>
      <p className={`text-[10px] font-inter ${variant === "default" ? "text-metadata-grey" : "text-white/70"}`}>
        {description}
      </p>
    </div>
  );

  if (to) return <Link to={to}>{content}</Link>;
  if (onClick) return <button onClick={onClick}>{content}</button>;
  return content;
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function AdminOverviewPage() {
  const { org, loading: orgLoading } = useAdminOrg();
  const [health, setHealth] = useState<ComposerHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    if (!org) return;
    setRefreshing(true);
    try {
      const data = await fetchComposerHealth(org.id);
      setHealth(data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to load composer health:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [org]);

  useEffect(() => {
    if (org) load();
  }, [org, load]);

  // Auto-refresh every 15s
  useEffect(() => {
    if (!org) return;
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [org, load]);

  const criticalCount = health?.issues.filter((i) => i.severity === "critical").length ?? 0;
  const warningCount = health?.issues.filter((i) => i.severity === "warning").length ?? 0;

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Composer Command Center"
        subtitle="Real-time health, issues, and actions for your AI design composer."
        status={
          <button
            onClick={load}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

      {orgLoading || loading ? (
        <LoadingSpinner text="Loading composer health..." />
      ) : !org ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="text-center">
            <ShieldCheck className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
            <p className="text-xs font-inter text-metadata-grey">Admin access required</p>
            <p className="text-[10px] font-inter text-metadata-grey mt-1">Organization admin or owner role needed.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Health Score + Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Big Score */}
            <div className="lg:col-span-1 bg-white rounded-xl border border-soft-grey p-6 flex flex-col items-center justify-center">
              <HealthScoreRing score={health?.scores.overall ?? 0} />
              <p className="text-xs font-inter font-medium text-metadata-grey mt-3 text-center">
                {health?.scores.overall && health.scores.overall >= 80
                  ? "Composer is healthy and ready"
                  : health?.scores.overall && health.scores.overall >= 60
                  ? "Composer functional with warnings"
                  : "Composer needs attention"}
              </p>
              {lastUpdated && (
                <p className="text-[10px] text-metadata-grey font-inter mt-1">
                  Updated {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>

            {/* Category Scores */}
            <div className="lg:col-span-2 grid grid-cols-2 gap-3">
              <MiniScoreCard label="Training Corpus" score={health?.scores.corpus ?? 0} icon={GraduationCap} />
              <MiniScoreCard label="Quality Assurance" score={health?.scores.qa ?? 0} icon={FlaskConical} />
              <MiniScoreCard label="System Health" score={health?.scores.system ?? 0} icon={Cpu} />
              <MiniScoreCard label="Learning" score={health?.scores.learning ?? 0} icon={BrainCircuit} />
            </div>
          </div>

          {/* Active Issues */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-ink-black" />
                <h2 className="font-garamond text-base font-semibold text-ink-black">
                  Active Issues
                </h2>
                {(criticalCount > 0 || warningCount > 0) && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-inter font-medium">
                    {criticalCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700">
                        {criticalCount} critical
                      </span>
                    )}
                    {warningCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                        {warningCount} warning
                      </span>
                    )}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-metadata-grey font-inter">
                {health?.issues.length ?? 0} total
              </span>
            </div>

            {health && health.issues.length === 0 ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <p className="text-sm font-inter font-medium text-green-800">All systems operational</p>
                <p className="text-xs text-green-600 font-inter mt-1">
                  No issues detected. The composer is running smoothly.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {health?.issues.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} />
                ))}
              </div>
            )}
          </section>

          {/* Quick Actions + Summary Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <section className="lg:col-span-2">
              <h2 className="font-garamond text-base font-semibold text-ink-black mb-4 flex items-center gap-2">
                <Play className="w-4 h-4" />
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <QuickActionCard
                  icon={Sparkles}
                  label="Run QA Suite"
                  description="Auto-test composer with smart defaults"
                  to="/studio/admin/test-bench"
                />
                <QuickActionCard
                  icon={BookOpen}
                  label="Build Matrix"
                  description="Generate affinity matrix from disciplines"
                  to="/studio/admin/disciplines"
                />
                <QuickActionCard
                  icon={Microscope}
                  label="Review Specimens"
                  description="Curate training corpus for quality"
                  to="/studio/admin/design-library"
                />
                <QuickActionCard
                  icon={Rocket}
                  label="Publish Version"
                  description="Promote draft to active library"
                  to="/studio/admin/library-versions"
                />
                <QuickActionCard
                  icon={Activity}
                  label="View Telemetry"
                  description="Check learning loop health"
                  to="/studio/admin/learning-loop"
                />
                <QuickActionCard
                  icon={TrendingUp}
                  label="Rollout Status"
                  description="Monitor runtime migration"
                  to="/studio/admin/runtime-rollout"
                />
              </div>
            </section>

            {/* Summary Stats */}
            <section>
              <h2 className="font-garamond text-base font-semibold text-ink-black mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                At a Glance
              </h2>
              <div className="bg-white rounded-lg border border-soft-grey p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Active Disciplines</span>
                  <span className="text-sm font-inter font-semibold text-ink-black">
                    {health?.summary.activeDisciplines ?? 0} / {health?.summary.totalDisciplines ?? 0}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-paper rounded-full overflow-hidden">
                  <div
                    className="h-full bg-ink-black rounded-full transition-all"
                    style={{
                      width:
                        health && health.summary.totalDisciplines > 0
                          ? `${(health.summary.activeDisciplines / health.summary.totalDisciplines) * 100}%`
                          : "0%",
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Library Atoms</span>
                  <span className="text-sm font-inter font-semibold text-ink-black">
                    {health?.summary.atomCount.toLocaleString() ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Matrix Rows</span>
                  <span className="text-sm font-inter font-semibold text-ink-black">
                    {health?.summary.matrixRows.toLocaleString() ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Active Version</span>
                  <span className="text-sm font-inter font-semibold text-ink-black">
                    {health?.summary.activeVersion || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Latest QA Score</span>
                  <span className="text-sm font-inter font-semibold text-ink-black flex items-center gap-1.5">
                    {health?.summary.latestGoldenScore !== null
                      ? `${Math.round((health?.summary.latestGoldenScore || 0) * 100)}%`
                      : "—"}
                    {health && <StatusBadge status={health.summary.goldenStatus} size="sm" />}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Layout Checks</span>
                  <span className="text-sm font-inter font-semibold text-ink-black flex items-center gap-1.5">
                    {health?.summary.harnessPassCount ?? 0}/{health?.summary.harnessTotal ?? 0}
                    {health && health.summary.harnessPassCount === health.summary.harnessTotal ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-metadata-grey font-inter">Global Learning</span>
                  <span
                    className={`text-sm font-inter font-semibold ${
                      health?.summary.globalAggActive ? "text-green-700" : "text-metadata-grey"
                    }`}
                  >
                    {health?.summary.globalAggActive ? "Active" : "Paused"}
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Support Deflections */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-wk-green" />
                <h2 className="font-garamond text-base font-semibold text-ink-black">
                  Support deflections
                </h2>
              </div>
              <span className="text-[10px] text-metadata-grey font-inter">
                Live
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <AvoidedTicketsWidget />
              </div>
              <div className="space-y-4">
                <div className="bg-wk-green/5 border border-wk-green/15 rounded-xl p-5">
                  <h4 className="text-xs font-inter font-semibold text-ink-black mb-2">
                    What is this?
                  </h4>
                  <p className="text-[11px] font-inter text-metadata-grey leading-relaxed">
                    When visitors use the support form, auto-suggest surfaces help articles in real time. If an article answers their question, they can mark it resolved — avoiding a ticket entirely. This widget tracks how many tickets your help center prevented.
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-soft-grey p-5">
                  <h4 className="text-xs font-inter font-semibold text-ink-black mb-2">
                    Why it matters
                  </h4>
                  <ul className="space-y-2">
                    {[
                      "Higher deflection = fewer support hours spent on repeat questions",
                      "Top articles show where your docs are strongest",
                      "Low deflection signals gaps in quick-answer content",
                    ].map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-[11px] font-inter text-metadata-grey leading-relaxed">
                        <CheckCircle2 className="w-3 h-3 text-wk-green shrink-0 mt-0.5" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* Activity Feed */}
          <section>
            <h2 className="font-garamond text-base font-semibold text-ink-black mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Recent Activity
            </h2>
            {health && health.activity.length === 0 ? (
              <div className="bg-white rounded-lg border border-soft-grey p-6 text-center">
                <p className="text-xs text-metadata-grey font-inter">No recent activity.</p>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
                <div className="divide-y divide-soft-grey/60">
                  {health?.activity.map((event) => (
                    <div key={event.id} className="px-4 py-3 flex items-start gap-3 hover:bg-paper/30 transition-colors">
                      <ActivityIcon type={event.type} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-inter text-ink-black">{event.message}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-metadata-grey font-inter capitalize">{event.module}</span>
                          <span className="text-[10px] text-soft-grey">·</span>
                          <span className="text-[10px] text-metadata-grey font-inter">
                            {timeAgo(event.timestamp)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* API Diagnostic */}
          <ApiStatusDiagnostic />
        </div>
      )}
    </AdminLayout>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}