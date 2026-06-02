// ═══════════════════════════════════════════════════════════════
// design.md Integration — Core Types
// Defines all shared types for the Projector, Parser, Recompiler,
// Lock Engine, Consequence Engine, and Campaign Overlay Resolver.
// ═══════════════════════════════════════════════════════════════

// ─── Anchor Types ────────────────────────────────────────────────

/** Anchor type from the design.md format spec */
export type AnchorType = 'meta' | 'bind' | 'readonly' | 'lock';

/** Bind type — controls parse logic for each field */
export type BindType =
  | 'string'
  | 'school'
  | 'school-list'
  | 'atom'
  | 'atom-list'
  | 'prose-list';

/** A parsed anchor comment from design.md */
export interface ParsedAnchor {
  type: AnchorType;
  path?: string;
  bindType?: BindType;
  family?: string;
  raw: string;
  line: number;
}

// ─── Meta Block ──────────────────────────────────────────────────

/** The easel:meta document header */
export interface DesignMdMeta {
  schema: string;
  schemaVersion: string;
  brandId: string;
  status: 'draft' | 'locked' | 'needs_review';
}

// ─── Parse Result ────────────────────────────────────────────────

/** A field-scoped parse error */
export interface ParseFieldError {
  path: string;
  line: number;
  reason: string;
}

/** A field-scoped parse warning */
export interface ParseFieldWarning {
  path: string;
  line: number;
  reason: string;
}

/** Result of parsing a design.md document */
export interface ParseResult {
  ok: boolean;
  meta?: DesignMdMeta;
  /** Sparse patch — only steerable fields that were successfully parsed */
  patch: Record<string, unknown>;
  errors: ParseFieldError[];
  warnings: ParseFieldWarning[];
}

// ─── Recompile Result ────────────────────────────────────────────

/** Result of running the Recompiler/Validator on a parsed patch */
export interface RecompileResult {
  valid: boolean;
  candidate: Record<string, unknown>;
  errors: RecompileError[];
  warnings: RecompileWarning[];
  gateResults: GateResult[];
}

export interface RecompileError {
  gate: string;
  path?: string;
  message: string;
  blocking: true;
}

export interface RecompileWarning {
  gate: string;
  path?: string;
  message: string;
  blocking: false;
}

/** Detailed result for a single constitution / clarity gate */
export interface GateResult {
  gate: string;
  passed: boolean;
  blocking: boolean;
  message: string;
  details?: Record<string, unknown>;
}

// ─── Lock Result ─────────────────────────────────────────────────

/** Result of attempting the draft → locked transition */
export interface LockResult {
  ok: boolean;
  locked?: boolean;
  systemHash?: string;
  parentHash?: string | null;
  lockedAt?: string;
  error?: string;
}

// ─── Consequence Engine ──────────────────────────────────────────

export interface ConsequenceReport {
  regeneratedTemplates: TemplateImpact[];
  affectedSurfaces: SurfaceImpact[];
  gateStateChanges: GateStateChange[];
  atomChanges: AtomChange[];
  summary: string;
}

export interface TemplateImpact {
  briefId: string;
  briefName: string;
  surface: string;
  reason: string;
  wasValid: boolean;
  nowValid: boolean;
}

export interface SurfaceImpact {
  surface: string;
  reason: string;
  ruleChanged: string;
}

export interface GateStateChange {
  gate: string;
  wasPass: boolean;
  nowPass: boolean;
  message: string;
}

export interface AtomChange {
  family: string;
  field: string;
  from: unknown;
  to: unknown;
}

// ─── Campaign Overlay ────────────────────────────────────────────

export interface CampaignOverlay {
  campaignId?: string;
  campaignSlug?: string;
  overrides: Record<string, unknown>;
}

export interface CampaignOverlayResult {
  ok: boolean;
  resolved?: Record<string, unknown>;
  errors: RecompileError[];
  warnings: RecompileWarning[];
}

// ─── Projector Options ───────────────────────────────────────────

export interface ProjectorOptions {
  schemaVersion?: string;
  brandId: string;
  status?: 'draft' | 'locked' | 'needs_review';
}

// ─── Atom Taxonomy ───────────────────────────────────────────────

/** A single atom family with all its valid values */
export interface AtomFamily {
  key: string;
  values: string[];
  description?: string;
}

/** Full atom taxonomy from the knowledge base */
export interface AtomTaxonomy {
  families: Record<string, AtomFamily>;
}

/** A reference school entry */
export interface ReferenceSchoolEntry {
  id: string;
  name: string;
  refusedAtoms?: Record<string, string[]>; // family → refused values
  antiRules?: Record<string, string[]>;     // family → anti-rule values
  hybridRules?: Record<string, string[]>;   // compatible secondary school ids
}

// ─── Steerable field manifest ────────────────────────────────────

export interface SteerableField {
  path: string;
  type: BindType;
  family?: string;
}

/** The complete allowlist of steerable fields */
export const STEERABLE_FIELDS: SteerableField[] = [
  { path: 'artDirectionDna.coreVisualPromise', type: 'string' },
  { path: 'artDirectionDna.rationale', type: 'string' },
  { path: 'artDirectionDna.primaryReferenceSchool', type: 'school' },
  { path: 'artDirectionDna.secondaryReferenceSchools', type: 'school-list' },
  { path: 'artDirectionDna.dominantAtoms', type: 'atom-list' },
  { path: 'artDirectionDna.refusedAtoms', type: 'atom-list' },
  { path: 'typographySystem.temperament', type: 'atom', family: 'typographic_temperament' },
  { path: 'colorSystem.applicationStrategy', type: 'atom', family: 'color_application_strategy' },
  { path: 'layoutSystem.compositionBias', type: 'atom', family: 'composition_bias' },
  { path: 'layoutSystem.density', type: 'atom', family: 'density' },
  { path: 'colorSystem.roles', type: 'prose-list' },
  { path: 'imagerySystem.mode', type: 'atom', family: 'imagery_mode' },
  { path: 'motionSystem.behavior', type: 'atom', family: 'motion_behavior' },
  { path: 'ctaSystem.intent', type: 'atom', family: 'cta_behavior' },
  { path: 'ctaSystem.rules', type: 'prose-list' },
  // Surface rules — matched by surfaceRules.* wildcard
];

/** Check if a dotted path is in the steerable allowlist */
export function isSteerablePath(path: string): boolean {
  // Exact match
  if (STEERABLE_FIELDS.some(f => f.path === path)) return true;
  // surfaceRules.* wildcard
  if (path.startsWith('surfaceRules.')) return true;
  return false;
}

/** Get the steerable field definition for a path, or null */
export function getSteerableField(path: string): SteerableField | null {
  const exact = STEERABLE_FIELDS.find(f => f.path === path);
  if (exact) return exact;
  // surface rules get a generic prose-list treatment
  if (path.startsWith('surfaceRules.')) {
    return { path, type: 'string' };
  }
  return null;
}

// ─── High-risk surfaces (constitution §3) ────────────────────────

export const HIGH_RISK_SURFACES: readonly string[] = [
  'financing',
  'insurance',
  'logbook_transfer',
  'legal',
  'medical',
  'financial',
  'warning',
  'disclaimer',
];

export function isHighRiskSurface(surface: string): boolean {
  const lower = surface.toLowerCase();
  return HIGH_RISK_SURFACES.some(s => lower.includes(s));
}