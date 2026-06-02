// ═══════════════════════════════════════════════════════════════
// Recompiler / Validator
//
// Pipeline:
//   candidate = applyPatch(lastValidatedSystem, patch)
//   → validate against brand_design_system.schema.json (via Zod)
//   → run constitution gates (§2 drivers, §3 high-risk, §4 DNA completeness)
//   → run per-role/per-surface contrast gate
//   → return { valid, errors[], warnings[], gateResults[] }
//
// Constitution Gates (blocking):
//   §2 — ≥2 drivers with ≥2 non-industry
//   §3 — On high-risk surfaces, accessibility and clarity gates blocking
//   §4 — DNA retains coreVisualPromise (non-empty, ≥12 chars) and ≥1 distinctiveDecision
//
// Contrast gate:
//   Per-role, per-surface check, NOT global.
//   Peach #FE3176 with white text is below WCAG AA 4.5:1 for small text.
//   On financing/insurance/logbook_transfer surfaces this is a blocking clarity failure.
// ═══════════════════════════════════════════════════════════════

import type {
  RecompileResult,
  RecompileError,
  RecompileWarning,
  GateResult,
} from './types.js';
import { isHighRiskSurface } from './types.js';
import { meetsWcagAA, isAtomRefusedBySchool, isValidAtomValue } from './atomTaxonomy.js';

// ─── Deep Merge (patch onto base) ────────────────────────────────

function deepMerge(base: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };
  for (const [key, patchVal] of Object.entries(patch)) {
    const baseVal = result[key];
    if (
      patchVal !== null &&
      typeof patchVal === 'object' &&
      !Array.isArray(patchVal) &&
      baseVal !== null &&
      typeof baseVal === 'object' &&
      !Array.isArray(baseVal)
    ) {
      result[key] = deepMerge(
        baseVal as Record<string, unknown>,
        patchVal as Record<string, unknown>
      );
    } else {
      result[key] = patchVal;
    }
  }
  return result;
}

// ─── Helpers ─────────────────────────────────────────────────────

function getStr(obj: Record<string, unknown>, ...paths: string[]): string {
  for (const path of paths) {
    const parts = path.split('.');
    let cur: unknown = obj;
    for (const p of parts) {
      if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[p];
      else { cur = undefined; break; }
    }
    if (typeof cur === 'string' && cur.trim()) return cur;
  }
  return '';
}

function getArr(obj: Record<string, unknown>, ...paths: string[]): unknown[] {
  for (const path of paths) {
    const parts = path.split('.');
    let cur: unknown = obj;
    for (const p of parts) {
      if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[p];
      else { cur = undefined; break; }
    }
    if (Array.isArray(cur)) return cur;
  }
  return [];
}

function getObj(obj: Record<string, unknown>, ...paths: string[]): Record<string, unknown> {
  for (const path of paths) {
    const parts = path.split('.');
    let cur: unknown = obj;
    for (const p of parts) {
      if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[p];
      else { cur = undefined; break; }
    }
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) return cur as Record<string, unknown>;
  }
  return {};
}

// ─── Constitution Gates ───────────────────────────────────────────

/**
 * Gate §4: DNA completeness
 * - coreVisualPromise must be non-empty and ≥12 chars
 * - ≥1 distinctiveDecision (either from artDirectionDna.distinctiveDecisions or dominantAtoms)
 */
function gateSection4DnaCompleteness(candidate: Record<string, unknown>): GateResult {
  const dna = getObj(candidate, 'artDirectionDna');
  const promise = getStr(dna, 'coreVisualPromise');

  if (!promise || promise.trim().length < 12) {
    return {
      gate: 'section4_dna_completeness',
      passed: false,
      blocking: true,
      message: `artDirectionDna.coreVisualPromise is missing or too short (min 12 chars). Got: "${promise?.slice(0, 50) || 'empty'}"`,
      details: { coreVisualPromise: promise },
    };
  }

  // Check for at least one distinctive decision
  const distinctiveDecisions = getArr(dna, 'distinctiveDecisions');
  const dominantAtoms = getObj(dna, 'dominantAtoms');
  const hasDominantAtom = Object.keys(dominantAtoms).length > 0;
  const hasDistinctiveDecision = distinctiveDecisions.length > 0 || hasDominantAtom;

  if (!hasDistinctiveDecision) {
    return {
      gate: 'section4_dna_completeness',
      passed: false,
      blocking: true,
      message: 'DNA must contain at least one distinctiveDecision or dominantAtom (constitution §4)',
    };
  }

  return {
    gate: 'section4_dna_completeness',
    passed: true,
    blocking: true,
    message: 'DNA completeness check passed',
  };
}

/**
 * Gate §2: Drivers completeness
 * - ≥2 drivers total
 * - ≥2 non-industry drivers
 *
 * Note: drivers are stored in artDirectionDna.drivers or derived from brandSummary.riskProfile, trustNeeds, etc.
 * We check for the presence of rationale and reference schools as a proxy for driver completeness
 * when explicit driver fields are absent.
 */
function gateSection2Drivers(candidate: Record<string, unknown>): GateResult {
  const dna = getObj(candidate, 'artDirectionDna');
  const bs = getObj(candidate, 'brandSummary');

  // Explicit drivers field
  const explicitDrivers = getArr(dna, 'drivers');
  if (explicitDrivers.length >= 2) {
    // Check for ≥2 non-industry drivers
    const industryKeywords = ['industry', 'category', 'sector', 'market'];
    const nonIndustry = explicitDrivers.filter(d => {
      const s = String(d).toLowerCase();
      return !industryKeywords.some(kw => s.includes(kw));
    });
    if (nonIndustry.length < 2) {
      return {
        gate: 'section2_drivers',
        passed: false,
        blocking: true,
        message: `At least 2 non-industry drivers required (constitution §2). Found ${nonIndustry.length} non-industry among ${explicitDrivers.length} total.`,
      };
    }
    return { gate: 'section2_drivers', passed: true, blocking: true, message: 'Driver completeness check passed' };
  }

  // Fallback: check brandSummary for trust/risk context as proxy drivers
  const trustNeeds = getArr(bs, 'trustNeeds');
  const riskProfile = getArr(bs, 'riskProfile');
  const audience = getArr(bs, 'audience');
  const rationale = getStr(dna, 'rationale');

  // Count non-industry context signals
  const contextSignals = [
    trustNeeds.length > 0 ? 1 : 0,
    riskProfile.length > 0 ? 1 : 0,
    audience.length > 0 ? 1 : 0,
    rationale.length > 20 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  if (contextSignals < 2) {
    return {
      gate: 'section2_drivers',
      passed: false,
      blocking: true,
      message: 'DNA must have ≥2 non-industry context drivers. Provide trustNeeds, riskProfile, audience, or explicit drivers in artDirectionDna.rationale (constitution §2).',
    };
  }

  return { gate: 'section2_drivers', passed: true, blocking: true, message: 'Driver completeness check passed (via brandSummary context)' };
}

/**
 * Gate §3: High-risk surface safety
 * On financing, insurance, NTSA-transfer, legal, medical, or financial surfaces:
 * - Accessibility gates are blocking
 * - Clarity gates are blocking
 * - Distinctiveness is advisory only
 */
function gateSection3HighRiskSurfaces(candidate: Record<string, unknown>): GateResult[] {
  const surfaces = getObj(candidate, 'surfaceRules');
  const colorRoles = getObj(candidate, 'colorSystem');
  const results: GateResult[] = [];

  for (const [surfaceKey, rule] of Object.entries(surfaces)) {
    if (!isHighRiskSurface(surfaceKey)) continue;

    const ruleObj = (rule as Record<string, unknown>) ?? {};
    const safetyOverrides = getArr(ruleObj, 'safetyOverrides');
    const ctaRules = getArr(ruleObj, 'ctaRules');

    // Check for "no peach on disclosure" compliance
    const ctaColor = getStr(colorRoles, 'accent.value', 'primary.value');
    const textColor = getStr(colorRoles, 'text.value');
    const ctaText = getStr(colorRoles, 'ctaText.value');

    // If the CTA/accent color is a known high-contrast-failure, flag it
    if (ctaColor) {
      const isWhiteOnAccent = (ctaText?.toLowerCase() === '#ffffff' || ctaText?.toLowerCase() === 'white' || !ctaText);
      const accentIsHigh = ctaColor.toLowerCase() === '#fe3176' || ctaColor.toLowerCase() === '#ff3176';
      if (isWhiteOnAccent && accentIsHigh) {
        results.push({
          gate: `section3_high_risk_contrast_${surfaceKey}`,
          passed: false,
          blocking: true,
          message: `White-on-peach (#FE3176) small text on high-risk surface "${surfaceKey}" fails WCAG AA 4.5:1 (constitution §3, clarity gate). Use #D81B5F variant for small text.`,
          details: { surface: surfaceKey, foreground: '#FFFFFF', background: ctaColor },
        });
      }
    }

    // Check CTA rules include disclosure requirement
    const hasDisclosureRule = ctaRules.some(r => {
      const s = String(r).toLowerCase();
      return s.includes('disclose') || s.includes('disclosure') || s.includes('adjacent') || s.includes('term');
    });

    if (!hasDisclosureRule) {
      results.push({
        gate: `section3_high_risk_cta_${surfaceKey}`,
        passed: false,
        blocking: false, // advisory for now — only contrast failures are blocking §3
        message: `High-risk surface "${surfaceKey}" should have CTA rules requiring disclosure/terms adjacency (constitution §3)`,
        details: { surface: surfaceKey },
      });
    }
  }

  return results;
}

/**
 * Per-role, per-surface contrast gate.
 * Checks all colorSystem roles for WCAG AA compliance on high-risk surfaces.
 */
function gateContrastPerSurface(candidate: Record<string, unknown>): GateResult[] {
  const colorSystem = getObj(candidate, 'colorSystem');
  const surfaceRules = getObj(candidate, 'surfaceRules');
  const results: GateResult[] = [];

  // Extract color roles
  const colorMap: Record<string, string> = {};
  for (const [role, roleObj] of Object.entries(colorSystem)) {
    if (roleObj && typeof roleObj === 'object') {
      const val = getStr(roleObj as Record<string, unknown>, 'value');
      if (val) colorMap[role] = val;
    }
  }

  // Check all surface-specific foreground/background pairs on high-risk surfaces
  for (const surfaceKey of Object.keys(surfaceRules)) {
    if (!isHighRiskSurface(surfaceKey)) continue;

    // Check primary CTA foreground on accent background
    const fg = colorMap['ctaText'] || '#FFFFFF';
    const bg = colorMap['accent'] || colorMap['primary'] || '';

    if (bg && fg) {
      const isSmallText = true; // CTAs on financial surfaces may be small
      if (!meetsWcagAA(fg, bg, isSmallText)) {
        results.push({
          gate: `contrast_${surfaceKey}_cta`,
          passed: false,
          blocking: true,
          message: `Color contrast failure on high-risk surface "${surfaceKey}": foreground "${fg}" on background "${bg}" does not meet WCAG AA 4.5:1 for small text.`,
          details: { surface: surfaceKey, foreground: fg, background: bg },
        });
      }
    }
  }

  // Check global CTA white-on-peach case regardless of surface
  if (colorMap['accent']) {
    const accent = colorMap['accent'];
    const ctaTextColor = colorMap['ctaText'] || '#FFFFFF';
    // The Peach Cars case: #FE3176 with white text on any small-scale label
    if (!meetsWcagAA(ctaTextColor, accent, false)) {
      // Only blocking on high-risk surfaces (handled above) — advisory globally
      results.push({
        gate: 'contrast_global_cta_advisory',
        passed: false,
        blocking: false,
        message: `CTA text color "${ctaTextColor}" on accent "${accent}" does not meet WCAG AA 4.5:1 for small text (advisory). On high-risk surfaces this is blocking.`,
      });
    }
  }

  return results;
}

/**
 * Validate that no dominant atom is in the refused/anti-rule set of the primary school.
 */
function gateAtomSchoolCompatibility(candidate: Record<string, unknown>): GateResult[] {
  const dna = getObj(candidate, 'artDirectionDna');
  const primarySchool = getStr(dna, 'primaryReferenceSchool');
  if (!primarySchool) return [];

  const dominantAtoms = getObj(dna, 'dominantAtoms');
  const results: GateResult[] = [];

  for (const [family, value] of Object.entries(dominantAtoms)) {
    const val = String(value);
    if (isAtomRefusedBySchool(primarySchool, family, val)) {
      results.push({
        gate: `atom_school_compatibility_${family}`,
        passed: false,
        blocking: true,
        message: `Atom "${val}" (family: "${family}") is in the refused/anti-rule set for school "${primarySchool}" (constitution §4)`,
        details: { school: primarySchool, family, value: val },
      });
    }
  }

  return results;
}

// ─── Public API ─────────────────────────────────────────────────

/**
 * Recompile a candidate system by applying a patch onto the last validated system,
 * then run all constitution and contrast gates.
 *
 * @param lastValidated - The last validated brandDesignSystem JSON (base)
 * @param patch - The sparse patch from the Parser
 * @returns RecompileResult with valid flag, errors, warnings, and gate results
 */
export function recompile(
  lastValidated: Record<string, unknown>,
  patch: Record<string, unknown>
): RecompileResult {
  const errors: RecompileError[] = [];
  const warnings: RecompileWarning[] = [];
  const gateResults: GateResult[] = [];

  // 1. Apply patch onto base
  const candidate = deepMerge(lastValidated, patch);

  // 2. Basic schema validation (Zod-based) — we do structural checks here
  // Full Zod schema validation is deferred to the route handler which has the full schema
  // We run the structural gates here.

  // 3. Constitution Gate §4 — DNA completeness
  const g4 = gateSection4DnaCompleteness(candidate);
  gateResults.push(g4);
  if (!g4.passed) {
    errors.push({ gate: g4.gate, message: g4.message, blocking: true });
  }

  // 4. Constitution Gate §2 — Drivers
  const g2 = gateSection2Drivers(candidate);
  gateResults.push(g2);
  if (!g2.passed) {
    errors.push({ gate: g2.gate, message: g2.message, blocking: true });
  }

  // 5. Constitution Gate §3 — High-risk surface safety
  const g3Results = gateSection3HighRiskSurfaces(candidate);
  for (const g3 of g3Results) {
    gateResults.push(g3);
    if (!g3.passed) {
      if (g3.blocking) {
        errors.push({ gate: g3.gate, message: g3.message, blocking: true });
      } else {
        warnings.push({ gate: g3.gate, message: g3.message, blocking: false });
      }
    }
  }

  // 6. Per-role, per-surface contrast gate
  const contrastResults = gateContrastPerSurface(candidate);
  for (const cr of contrastResults) {
    gateResults.push(cr);
    if (!cr.passed) {
      if (cr.blocking) {
        errors.push({ gate: cr.gate, message: cr.message, blocking: true });
      } else {
        warnings.push({ gate: cr.gate, message: cr.message, blocking: false });
      }
    }
  }

  // 7. Atom-school compatibility
  const atomSchoolResults = gateAtomSchoolCompatibility(candidate);
  for (const ar of atomSchoolResults) {
    gateResults.push(ar);
    if (!ar.passed) {
      errors.push({ gate: ar.gate, message: ar.message, blocking: true });
    }
  }

  const valid = errors.length === 0;

  return {
    valid,
    candidate,
    errors,
    warnings,
    gateResults,
  };
}

/**
 * Apply a patch onto a base system without running gates.
 * Used internally by the Consequence Engine.
 */
export function applyPatch(base: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> {
  return deepMerge(base, patch);
}