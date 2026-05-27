import { supabase } from "./supabase";

export type EaselAdminCapability =
  | "manage_easel_training"
  | "review_easel_specimens"
  | "publish_easel_library"
  | "ratify_affinity_matrix"
  | "run_composer_tests"
  | "manage_runtime_rollout"
  | "execute_decommission"
  | "manage_learning_loop"
  | "view_system_readiness"
  | "manage_ai_settings";

interface EaselAdminConfig {
  restUrl: string;
  nonce: string;
  userId: number;
  capabilities: EaselAdminCapability[];
  activeOrganizationId?: string;
  environment: "wordpress" | "supabase";
}

function getConfig(): EaselAdminConfig {
  const w = window as unknown as Record<string, unknown>;
  const cfg = (w.EASEL_APP_CONFIG || {}) as Partial<EaselAdminConfig>;
  return {
    restUrl: cfg.restUrl || "",
    nonce: cfg.nonce || "",
    userId: cfg.userId || 0,
    capabilities: cfg.capabilities || [],
    activeOrganizationId: cfg.activeOrganizationId,
    environment: cfg.environment || "supabase",
  };
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string; details?: unknown };
  audit_id?: string;
  generated_at: string;
}

export type GateState =
  | "not_started"
  | "draft"
  | "ready"
  | "passed"
  | "blocked"
  | "paused"
  | "rolled_back"
  | "complete";

export type Severity = "info" | "warning" | "blocker" | "critical";

export interface Decision {
  id: string;
  actor_id: number;
  action: string;
  note?: string;
  created_at: string;
  result: GateState;
}

export interface Check {
  id: string;
  label: string;
  status: "pass" | "fail" | "warning" | "not_run";
  severity: Severity;
  details?: string;
}

// Minimal request options for fetch (avoids DOM-only type references)
interface _RequestInit {
  method?: string;
  headers?: Record<string, string> | Headers;
  body?: string | null;
  [key: string]: unknown;
}

async function wpFetch<T>(
  path: string,
  options: _RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const cfg = getConfig();
  const url = `${cfg.restUrl.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-WP-Nonce": cfg.nonce,
      ...(options.headers || {}),
    },
  } as unknown as Parameters<typeof fetch>[1]);

  if (!res.ok) {
    const text = await res.text().catch(() => "Unknown error");
    return {
      ok: false,
      error: { code: String(res.status), message: text },
      generated_at: new Date().toISOString(),
    };
  }

  const json = await res.json().catch(() => null);
  return {
    ok: true,
    data: json as T,
    generated_at: new Date().toISOString(),
  };
}

// Capability gating
export function hasCapability(cap: EaselAdminCapability): boolean {
  const demoBypass = localStorage.getItem("easel_demo_bypass") === "true";
  if (demoBypass) return true;
  const cfg = getConfig();
  return cfg.capabilities.includes(cap);
}

export function hasAnyCapability(caps: EaselAdminCapability[]): boolean {
  return caps.some((c) => hasCapability(c));
}

// ── Specimen API ──────────────────────────────────────────────────────────

export type SpecimenStatus = "needs_review" | "approved" | "rejected" | "archived";
export type SpecimenRole = "exemplar" | "counter_example" | "edge_case" | "hybrid" | "reference";
export type AtomStrength = "primary" | "secondary" | "supporting";

export interface AtomAssignment {
  axis: string;
  value: string;
  strength: AtomStrength;
  confidence: number;
  evidence: string;
  disciplines?: string[];
}

export interface CoverageWarning {
  axis: string;
  severity: Severity;
  message: string;
}

export interface Specimen {
  id: string;
  title: string;
  status: SpecimenStatus;
  founder_review_status: "pending" | "approved" | "rejected";
  role: SpecimenRole;
  source_type: "seed_102" | "generated_specimen" | "historical_reference" | "internal_design" | "partner_submission";
  source_section?: string;
  discipline_tags: string[];
  primary_discipline?: string;
  use_case_affinity: string[];
  format: string;
  preview_url?: string;
  extracted_atoms?: AtomAssignment[];
  corrected_atoms?: AtomAssignment[];
  coverage_warnings: CoverageWarning[];
  curator_notes?: string;
  // Rich metadata per instruction spec
  intended_use_case?: string;
  industry_context?: string;
  layout_family?: string;
  primary_atoms_demonstrated?: string[];
  secondary_atoms_demonstrated?: string[];
  first_principles_used?: string[];
  anti_rules_checked?: string[];
  why_this_belongs?: string;
  risk_notes?: string;
  preflight_scores?: PreflightScores;
  generation_batch?: string;
  is_hybrid?: boolean;
  duplicate_of?: string;
  // Marketplace fields
  marketplace_status?: 'draft' | 'listed' | 'sold' | 'unlisted';
  marketplace_price?: number;
  marketplace_pricing_factors?: Record<string, unknown>;
  marketplace_listed_at?: string;
  marketplace_purchaser_org_id?: number;
  created_at: string;
  updated_at: string;
}

export interface PreflightScores {
  discipline_fidelity?: number;
  corporate_readiness?: number;
  visual_quality?: number;
  compositional_logic?: number;
  content_clarity?: number;
  technical_cleanliness?: number;
  diversity_contribution?: number;
  atom_usefulness?: number;
  overall?: number;
}

export interface SpecimenFilters {
  status?: SpecimenStatus | "all";
  source_type?: string;
  discipline?: string;
  role?: string;
  format?: string;
  has_warnings?: boolean;
  search?: string;
  sort?: "newest" | "oldest" | "warnings" | "confidence" | "discipline";
  page?: number;
  perPage?: number;
}

export async function listSpecimens(
  filters: SpecimenFilters = {}
): Promise<ApiEnvelope<{ items: Specimen[]; total: number }>> {
  return wpFetch(`easel/v1/specimens?${buildQuery({ status: filters.status, discipline: filters.discipline, search: filters.search, page: filters.page, perPage: filters.perPage })}`);
}

export async function getSpecimen(id: string): Promise<ApiEnvelope<Specimen>> {
  return wpFetch(`easel/v1/specimens/${id}`);
}

export async function updateSpecimenAtoms(
  id: string,
  atoms: AtomAssignment[],
  notes?: string
): Promise<ApiEnvelope<Specimen>> {
  return wpFetch(`easel/v1/specimens/${id}/atoms`, {
    method: "POST",
    body: JSON.stringify({ atoms, notes }),
  });
}

export async function approveSpecimen(
  id: string,
  note?: string
): Promise<ApiEnvelope<{ specimen: Specimen; canonicalized_atoms: number }>> {
  return wpFetch(`easel/v1/specimens/${id}/approve`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

export async function rejectSpecimen(id: string, reason: string): Promise<ApiEnvelope<Specimen>> {
  return wpFetch(`easel/v1/specimens/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function batchReview(payload: {
  ids: string[];
  action: "save" | "approve" | "reject" | "archive";
  corrected_atoms?: Record<string, AtomAssignment[]>;
  note?: string;
}): Promise<ApiEnvelope<{ processed: number; errors: string[] }>> {
  return wpFetch("easel/v1/specimens/batch", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ── Library Versions API ──────────────────────────────────────────────────

export type LibraryVersionStatus = "draft" | "active" | "archived" | "failed";

export interface PatternAtom {
  id: string;
  axis: string;
  value: string;
  label: string;
  specimen_ids: string[];
  discipline_tags: string[];
  role: "positive" | "counter_example";
  rarity: "primary" | "common" | "occasional";
  confidence: number;
  positive_count: number;
  counter_example_count: number;
  cooccurrence_vector?: Record<string, number>;
}

export interface PatternLibraryVersion {
  id: string;
  name: string;
  status: LibraryVersionStatus;
  atom_count: number;
  specimen_count: number;
  counter_example_count: number;
  disciplines: string[];
  created_by: number;
  created_at: string;
  published_at?: string;
}

export interface VersionReadiness {
  ready: boolean;
  blockers: Check[];
  warnings: Check[];
  regression_status: "not_run" | "pass" | "fail";
  golden_set_status: "not_run" | "pass" | "warning" | "fail";
}

export interface LibraryVersionDiff {
  added_atoms: PatternAtom[];
  removed_atoms: PatternAtom[];
  changed_confidence: { atom: PatternAtom; old: number; new: number }[];
  changed_cooccurrence: { atom_id: string; changes: string[] }[];
  changed_discipline_coverage: string[];
  changed_counter_example_floor: boolean;
  golden_set_visual_differences?: string[];
}

export async function listLibraryVersions(): Promise<ApiEnvelope<PatternLibraryVersion[]>> {
  return wpFetch("easel/v1/library-versions");
}

export async function buildLibraryDraft(options?: {
  from_specimens?: string[];
  name?: string;
}): Promise<ApiEnvelope<PatternLibraryVersion>> {
  return wpFetch("easel/v1/library-versions/draft", {
    method: "POST",
    body: JSON.stringify(options || {}),
  });
}

export async function getLibraryBrowser(
  versionId: string,
  filters?: { axis?: string; discipline?: string; role?: string; rarity?: string; search?: string }
): Promise<ApiEnvelope<{ items: PatternAtom[]; total: number }>> {
  return wpFetch(`easel/v1/library-versions/${versionId}/browser?${buildQuery(filters || {})}`);
}

export async function compareLibraryVersions(
  activeId: string,
  draftId: string
): Promise<ApiEnvelope<LibraryVersionDiff>> {
  return wpFetch(`easel/v1/library-versions/compare?active=${activeId}&draft=${draftId}`);
}

export async function runVersionReadiness(versionId: string): Promise<ApiEnvelope<VersionReadiness>> {
  return wpFetch(`easel/v1/library-versions/${versionId}/readiness`, { method: "POST" });
}

export async function promoteLibraryVersion(
  versionId: string,
  decision: { note: string; actor_id: number }
): Promise<ApiEnvelope<PatternLibraryVersion>> {
  return wpFetch(`easel/v1/library-versions/${versionId}/promote`, {
    method: "POST",
    body: JSON.stringify(decision),
  });
}

export async function archiveLibraryVersion(versionId: string, reason: string): Promise<ApiEnvelope<void>> {
  return wpFetch(`easel/v1/library-versions/${versionId}/archive`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

// ── Discipline API ────────────────────────────────────────────────────────

export interface AtomCorrelation {
  axis: string;
  value: string;
  categorization: "primary" | "common" | "occasional" | "rare" | "refused";
  note?: string;
}

export interface Discipline {
  slug: string;
  display_name: string;
  status: "active" | "draft" | "proposed" | "retired";
  document_version: string;
  last_reviewed: string;
  first_principles_count: number;
  anti_rules_count: number;
  atom_correlations: Record<string, AtomCorrelation[]>;
  exemplar_count: number;
  counter_example_count: number;
  coverage_status: "healthy" | "thin" | "missing" | "conflicted";
}

export interface AffinityMatrixRow {
  discipline: string;
  axis: string;
  value: string;
  weight: number;
  source: "discipline_doc" | "curator_override" | "learned_adjustment";
  confidence: number;
}

export interface MatrixAudit {
  checks: Check[];
  critical_count: number;
  warning_count: number;
  pass_count: number;
}

export interface CorpusPlan {
  targets: Array<{
    discipline: string;
    use_case: string;
    format: string;
    role: string;
    atom_axis: string;
    target_count: number;
    actual_count: number;
    gap: number;
  }>;
}

export async function listDisciplines(): Promise<ApiEnvelope<Discipline[]>> {
  return wpFetch("easel/v1/disciplines");
}

export async function getDiscipline(slug: string): Promise<ApiEnvelope<Discipline>> {
  return wpFetch(`easel/v1/disciplines/${slug}`);
}

export async function buildAffinityMatrix(): Promise<ApiEnvelope<{ rows: AffinityMatrixRow[]; warnings: Check[] }>> {
  return wpFetch("easel/v1/disciplines/matrix/build", { method: "POST" });
}

export async function auditAffinityMatrix(matrixId?: string): Promise<ApiEnvelope<MatrixAudit>> {
  return wpFetch(`easel/v1/disciplines/matrix/audit${matrixId ? `?id=${matrixId}` : ""}`, {
    method: "POST",
  });
}

export async function ratifyAffinityMatrix(
  matrixId: string,
  decision: { note: string; actor_id: number }
): Promise<ApiEnvelope<{ ratified: boolean; matrix_id: string }>> {
  return wpFetch("easel/v1/disciplines/matrix/ratify", {
    method: "POST",
    body: JSON.stringify({ matrix_id: matrixId, ...decision }),
  });
}

export async function getDesignSchoolCorpusPlan(): Promise<ApiEnvelope<CorpusPlan>> {
  return wpFetch("easel/v1/disciplines/corpus-plan");
}

// ── Test Bench / Composer QA API ─────────────────────────────────────────

export interface TestBenchInput {
  dna_preset: string;
  format: string;
  entity_type: string;
  intent: string;
  temperature: 0 | 0.7 | 1;
  library_version_id: string;
  matrix_version_id?: string;
}

export interface CompatibilityResult {
  score_summary: { overall: number; composition: number; typography: number; color: number; imagery: number };
  ranked_atoms: Array<{ atom: PatternAtom; score: number; reason: string }>;
  constraint_result: { satisfied: boolean; violations: string[] };
  layout_plan_summary: { composition_type: string; layers: number; estimated_read_time: string };
  warnings: string[];
  blockers: string[];
}

export interface ShadowDiff {
  id: string;
  organization_id?: string;
  route: string;
  severity: Severity;
  date: string;
  intent: string;
  format: string;
  judgement: "equal" | "better" | "worse";
  changed_atoms: string[];
  changed_hierarchy: string[];
  changed_cta_behavior: string[];
  changed_image_strategy: string[];
  rollback_recommended: boolean;
}

export interface VisualReviewItem {
  scenario_id: string;
  dna_preset: string;
  source_pack_fixture: string;
  format: string;
  intent: string;
  rendered_preview_url?: string;
  curator_decision: "accept" | "accept_with_notes" | "reject";
  failure_reason?: string;
}

export async function runCompatibilityTest(
  input: TestBenchInput
): Promise<ApiEnvelope<CompatibilityResult>> {
  return wpFetch("easel/v1/test-bench/run", { method: "POST", body: JSON.stringify(input) });
}

export async function validateSourcePackContract(fixtureId: string): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch(`easel/v1/test-bench/source-pack/${fixtureId}/validate`);
}

export async function generateShadowPlan(
  input: TestBenchInput
): Promise<ApiEnvelope<{ shadow_plan: unknown; diffs: unknown[] }>> {
  return wpFetch("easel/v1/test-bench/shadow", { method: "POST", body: JSON.stringify(input) });
}

export async function listShadowDiffs(filters?: {
  organization?: string;
  route?: string;
  severity?: Severity;
}): Promise<ApiEnvelope<{ items: ShadowDiff[]; total: number }>> {
  return wpFetch(`easel/v1/test-bench/shadow-diffs?${buildQuery(filters || {})}`);
}

export async function runLayoutPlanHarness(options: {
  fixture_id: string;
  library_version_id: string;
}): Promise<ApiEnvelope<{ layers_ok: boolean; safe_zones_ok: boolean; overflow_check: boolean; aspect_ratios_ok: boolean; cta_legal: boolean; logo_legal: boolean; export_match: boolean; issues: string[] }>> {
  return wpFetch("easel/v1/test-bench/harness", { method: "POST", body: JSON.stringify(options) });
}

export async function generateGoldenSnapshots(batchId: string): Promise<ApiEnvelope<{ snapshots: VisualReviewItem[] }>> {
  return wpFetch(`easel/v1/test-bench/golden/${batchId}`, { method: "POST" });
}

export async function listVisualReviewBoard(batchId: string): Promise<ApiEnvelope<VisualReviewItem[]>> {
  return wpFetch(`easel/v1/test-bench/golden/${batchId}`);
}

export async function saveVisualReviewDecision(
  itemId: string,
  decision: VisualReviewItem["curator_decision"],
  notes?: string
): Promise<ApiEnvelope<void>> {
  return wpFetch(`easel/v1/test-bench/golden/decision`, {
    method: "POST",
    body: JSON.stringify({ item_id: itemId, decision, notes }),
  });
}

// ── Runtime Rollout API ───────────────────────────────────────────────────

export interface RolloutPhase {
  id: "one_percent" | "ten_percent" | "fifty_percent" | "hundred_percent" | "decommission";
  state: GateState;
  health: "unknown" | "healthy" | "watch" | "rollback_recommended" | "blocked";
  route_enabled: boolean;
  observation_window_days: number;
  successful_routes: number;
  fallback_rate: number;
  blocker_rate: number;
  p0_p1_count: number;
  privacy_failures: number;
  last_decision?: Decision;
  checks: Check[];
}

export interface RolloutState {
  phases: RolloutPhase[];
  current_phase: string;
  next_allowed: string | null;
}

export interface DecommissionUnit {
  id: string;
  name: string;
  state: GateState;
  files_affected: string[];
  grep_result: string;
  preflight_passed: boolean;
  execution_ready: boolean;
  executed: boolean;
  guard_clean: boolean;
  hardened: boolean;
  rollback_plan: string;
  owner_decision?: Decision;
}

export async function getRolloutState(): Promise<ApiEnvelope<RolloutState>> {
  return wpFetch("easel/v1/rollout/state");
}

export async function runRolloutPreflight(phase: string): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch(`easel/v1/rollout/${phase}/preflight`, { method: "POST" });
}

export async function activateGuardedRoute(
  phase: string,
  decision: { note: string; actor_id: number }
): Promise<ApiEnvelope<RolloutPhase>> {
  return wpFetch(`easel/v1/rollout/${phase}/activate`, {
    method: "POST",
    body: JSON.stringify(decision),
  });
}

export async function pauseRoute(phase: string, reason: string): Promise<ApiEnvelope<RolloutPhase>> {
  return wpFetch(`easel/v1/rollout/${phase}/pause`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function forceRollback(phase: string, reason: string): Promise<ApiEnvelope<{ success: boolean; phase: string }>> {
  return wpFetch(`easel/v1/rollout/${phase}/rollback`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function getDecommissionState(): Promise<ApiEnvelope<{ units: DecommissionUnit[] }>> {
  return wpFetch("easel/v1/decommission/state");
}

export async function runDecommissionPreflight(unit: string): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch(`easel/v1/decommission/${unit}/preflight`, { method: "POST" });
}

export async function executeDecommissionUnit(
  unit: string,
  decision: { note: string; confirm_phrase: string; actor_id: number }
): Promise<ApiEnvelope<{ success: boolean }>> {
  return wpFetch(`easel/v1/decommission/${unit}/execute`, {
    method: "POST",
    body: JSON.stringify(decision),
  });
}

// ── Learning Loop API ─────────────────────────────────────────────────────

export interface LearningLoopStatus {
  editor_telemetry: ComponentStatus;
  per_brand_learner: ComponentStatus;
  global_aggregator: ComponentStatus;
  privacy_audit: ComponentStatus;
  learned_bias_rows: number;
  global_weight_active: boolean;
  last_run_at?: string;
  blockers: Check[];
}

export interface ComponentStatus {
  state: GateState;
  last_run?: string;
  events_count?: number;
  error_count?: number;
}

export async function getLearningLoopStatus(): Promise<ApiEnvelope<LearningLoopStatus>> {
  return wpFetch("easel/v1/learning-loop/status");
}

export async function runTelemetryPreflight(): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch("easel/v1/learning-loop/telemetry-preflight", { method: "POST" });
}

export async function runPerBrandLearnerGuard(): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch("easel/v1/learning-loop/learner-guard", { method: "POST" });
}

export async function runGlobalAggregatorPrivacyAudit(): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean; violations: string[] }>> {
  return wpFetch("easel/v1/learning-loop/privacy-audit", { method: "POST" });
}

export async function saveGlobalAggregatorDecision(
  decision: { activate: boolean; note: string; actor_id: number }
): Promise<ApiEnvelope<Decision>> {
  return wpFetch("easel/v1/learning-loop/global-decision", {
    method: "POST",
    body: JSON.stringify(decision),
  });
}

// ── System Readiness API ────────────────────────────────────────────────

export interface InstallValidation {
  plugin_version: string;
  wp_version: string;
  php_version: string;
  db_tables: Check[];
  rest_routes: Check[];
  assets: Check[];
  capabilities: Check[];
  activation_output: Check;
  result: "pass" | "warning" | "fail";
}

export interface SmokeTest {
  id: string;
  label: string;
  route_or_endpoint: string;
  status: "pass" | "fail" | "warning" | "not_run";
  details?: string;
  screenshot_url?: string;
}

export interface FounderPacket {
  build_version: string;
  active_library_version: string;
  rollout_state: string;
  decommission_state: string;
  learning_loop_state: string;
  install_validation_result: string;
  smoke_test_result: string;
  privacy_audit_result: string;
  known_blockers: Check[];
  recommended_next_action: string;
}

export async function getRcChecklist(): Promise<ApiEnvelope<Check[]>> {
  return wpFetch("easel/v1/system-readiness/rc-checklist");
}

export async function runInstallValidation(): Promise<ApiEnvelope<InstallValidation>> {
  return wpFetch("easel/v1/system-readiness/install-validation", { method: "POST" });
}

export async function runPostInstallSmoke(): Promise<ApiEnvelope<{ tests: SmokeTest[]; overall: "pass" | "warning" | "fail" }>> {
  return wpFetch("easel/v1/system-readiness/smoke-tests", { method: "POST" });
}

export async function runTenantBoundaryAudit(): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch("easel/v1/system-readiness/tenant-boundary", { method: "POST" });
}

export async function runGlobalLearningExclusionAudit(): Promise<ApiEnvelope<{ checks: Check[]; pass: boolean }>> {
  return wpFetch("easel/v1/system-readiness/global-exclusion", { method: "POST" });
}

export async function generateFounderReviewPacket(): Promise<ApiEnvelope<FounderPacket>> {
  return wpFetch("easel/v1/system-readiness/founder-packet", { method: "POST" });
}

// ── Helpers ───────────────────────────────────────────────────────────────

function buildQuery(params: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      for (const item of v) parts.push(`${encodeURIComponent(k)}[]=${encodeURIComponent(String(item))}`);
    } else {
      parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.join("&");
}

// ── Stats helpers (fallback/mock-aware) ──────────────────────────────────

export async function getAdminOverviewStats(): Promise<ApiEnvelope<{
  specimens_pending: number;
  specimens_approved: number;
  specimens_rejected: number;
  atoms_canonical: number;
  library_versions: number;
  active_library: string | null;
  coverage_warnings: number;
  disciplines_active: number;
  disciplines_thin: number;
  rollout_phase: string;
  decommission_units_ready: number;
  decommission_units_done: number;
  telemetry_events: number;
  brands_learning: number;
  last_learner_run: string | null;
  global_aggregator_active: boolean;
  privacy_audit_pass: boolean;
  install_result: string;
  smoke_result: string;
  blockers: Check[];
}>> {
  return wpFetch("easel/v1/admin/overview");
}