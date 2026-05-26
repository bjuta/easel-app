/**
 * Admin Console Configuration Constants
 *
 * Centralizes all thresholds, score boundaries, weight mappings, and
 * default values used across the admin disciplines, library versions,
 * test bench, and design library modules.
 *
 * All hardcoded business-rule numbers live here so they can be adjusted
 * in one place without touching UI code.
 */

// ── Discipline & Matrix Weight Mapping ─────────────────────────────────────
export const WEIGHT_MAP: Record<string, number> = {
  primary: 1.0,
  common: 0.7,
  occasional: 0.35,
  rare: 0.1,
  refused: -1.0,
};

export const CONFIDENCE_MAP: Record<string, number> = {
  primary: 0.95,
  common: 0.85,
  occasional: 0.7,
  rare: 0.5,
  refused: 0.9,
};

export const DEFAULT_ATOM_CONFIDENCE = 0.7;

// ── Histogram Bucket Boundaries ────────────────────────────────────────────
export interface WeightBucket {
  label: string;
  min: number;
  max: number;
  color: string;
}

export const WEIGHT_BUCKETS: WeightBucket[] = [
  { label: "Refused", min: -Infinity, max: 0, color: "#b91c1c" },
  { label: "Rare", min: 0, max: 0.25, color: "#9ca3af" },
  { label: "Occasional", min: 0.25, max: 0.55, color: "#d97706" },
  { label: "Common", min: 0.55, max: 0.85, color: "#15803d" },
  { label: "Primary", min: 0.85, max: Infinity, color: "#16a34a" },
];

/**
 * Return the bucket label for a given weight value.
 */
export function bucketWeight(w: number): string {
  for (const b of WEIGHT_BUCKETS) {
    if (w >= b.min && w < b.max) return b.label;
  }
  return "Primary";
}

// ── Coverage & Audit Thresholds ──────────────────────────────────────────
export const EXEMPLAR_FLOOR = 40;
export const COUNTER_EXAMPLE_FLOOR = 15;
export const COUNTER_EXAMPLE_FLOOR_VERSION = 50;
export const STRONG_POSITIVE_MIN = 20;
export const LOPSIDED_THRESHOLD = 0.75;
export const DISCIPLINE_COVERAGE_THRESHOLD = 0.85;

// ── Test-Bench Score Thresholds ──────────────────────────────────────────
export const SCORE_PASS = 0.80;
export const SCORE_WARNING = 0.65;

// Golden-set diff score thresholds (as ratios 0–1)
export const GOLDEN_DIFF_FAIL = 0.20;
export const GOLDEN_DIFF_WARN = 0.10;
export const GOLDEN_TYPO_FAIL = 0.15;
export const GOLDEN_TYPO_WARN = 0.08;
export const GOLDEN_COLOR_FAIL = 0.15;
export const GOLDEN_COLOR_WARN = 0.08;
export const GOLDEN_IMG_FAIL = 0.18;
export const GOLDEN_IMG_WARN = 0.08;

// Harness pass thresholds
export const HARNESS_TOTAL_CHECKS = 7;
export const HARNESS_WARN_THRESHOLD = 5;

// ── Test-Bench Default Configuration ───────────────────────────────────────
export const DEFAULT_DNA_PRESETS = [
  "editorial_default",
  "minimal_product",
  "data_signal",
  "event_poster",
];

export const DEFAULT_FORMATS = ["portrait", "feed", "story", "banner", "a4"];
export const DEFAULT_ENTITY_TYPES = [
  "article",
  "chart",
  "artist",
  "event",
  "release",
  "product",
];
export const DEFAULT_INTENTS = [
  "announce",
  "rank",
  "profile",
  "invite",
  "signal",
  "sell",
  "prove",
];

export const DEFAULT_TEMPERATURE_OPTIONS = [0, 0.7, 1] as const;
export type TemperatureOption = (typeof DEFAULT_TEMPERATURE_OPTIONS)[number];

// ── Version Naming ───────────────────────────────────────────────────────
export const VERSION_PREFIX = "library_v";
export const VERSION_ID_PREFIX = "lib-v";
export const DEFAULT_VERSION = "1.0.0";

// ── Polling Intervals (ms) ─────────────────────────────────────────────────
export const POLL_DISCIPLINES = 7000;
export const POLL_LIBRARY_VERSIONS = 8000;
export const POLL_DESIGN_LIBRARY = 6000;
export const POLL_TEST_BENCH = 8000;
export const POLL_LEARNING_LOOP = 5000;
export const POLL_RUNTIME_ROLLOUT = 4000;
export const POLL_SYSTEM_READINESS = 10000;