// ═══════════════════════════════════════════════════════════════
// Consequence Engine
//
// On every recompile of a valid candidate, diff candidate vs
// last-validated and report downstream impact before the user commits:
//
//   - which templateBriefs / template families are invalidated
//     (required atoms changed)
//   - which surfaceRules changed, and therefore which surface
//     generations must re-run
//   - which qualityGates change pass/fail state (re-run QA
//     expectations against the clean and flawed blueprint fixtures)
//
// Output: { regeneratedTemplates, affectedSurfaces, gateStateChanges }
// Never auto-apply — present, then commit on approval.
// ═══════════════════════════════════════════════════════════════

import type {
  ConsequenceReport,
  TemplateImpact,
  SurfaceImpact,
  GateStateChange,
  AtomChange,
} from './types.js';
import { recompile } from './recompiler.js';

// ─── Helpers ─────────────────────────────────────────────────────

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

/** Deep-compare two values — returns true if semantically equal */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (a !== null && typeof a === 'object' && b !== null && typeof b === 'object') {
    const aKeys = Object.keys(a as Record<string, unknown>).sort();
    const bKeys = Object.keys(b as Record<string, unknown>).sort();
    if (aKeys.length !== bKeys.length || !deepEqual(aKeys, bKeys)) return false;
    return aKeys.every(k =>
      deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])
    );
  }
  return false;
}

// ─── Atom Change Detection ────────────────────────────────────────

const TRACKED_ATOM_PATHS: Array<{ field: string; family: string }> = [
  { field: 'artDirectionDna.dominantAtoms.composition_bias', family: 'composition_bias' },
  { field: 'artDirectionDna.dominantAtoms.typographic_temperament', family: 'typographic_temperament' },
  { field: 'artDirectionDna.dominantAtoms.color_application_strategy', family: 'color_application_strategy' },
  { field: 'artDirectionDna.dominantAtoms.imagery_mode', family: 'imagery_mode' },
  { field: 'artDirectionDna.dominantAtoms.density', family: 'density' },
  { field: 'artDirectionDna.dominantAtoms.motion_behavior', family: 'motion_behavior' },
  { field: 'artDirectionDna.dominantAtoms.cta_behavior', family: 'cta_behavior' },
  { field: 'layoutSystem.compositionBias', family: 'composition_bias' },
  { field: 'layoutSystem.density', family: 'density' },
  { field: 'typographySystem.temperament', family: 'typographic_temperament' },
  { field: 'imagerySystem.mode', family: 'imagery_mode' },
  { field: 'motionSystem.behavior', family: 'motion_behavior' },
  { field: 'ctaSystem.intent', family: 'cta_behavior' },
  { field: 'artDirectionDna.primaryReferenceSchool', family: 'reference_school' },
  { field: 'colorSystem.applicationStrategy', family: 'color_application_strategy' },
];

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[p];
    else return undefined;
  }
  return cur;
}

function detectAtomChanges(prev: Record<string, unknown>, next: Record<string, unknown>): AtomChange[] {
  const changes: AtomChange[] = [];
  for (const { field, family } of TRACKED_ATOM_PATHS) {
    const prevVal = getNestedValue(prev, field);
    const nextVal = getNestedValue(next, field);
    if (!deepEqual(prevVal, nextVal)) {
      changes.push({ family, field, from: prevVal, to: nextVal });
    }
  }
  return changes;
}

// ─── Template Impact ──────────────────────────────────────────────

/**
 * Determine which templateBriefs are invalidated by atom changes.
 * A brief is invalidated if its required composition type changed,
 * or if the surface's brand behavior changed significantly.
 */
function computeTemplateImpacts(
  prev: Record<string, unknown>,
  next: Record<string, unknown>,
  atomChanges: AtomChange[]
): TemplateImpact[] {
  const impacts: TemplateImpact[] = [];
  const prevBriefs = getArr(prev, 'templateBriefs');
  const nextBriefs = getArr(next, 'templateBriefs');
  const changedFamilies = new Set(atomChanges.map(c => c.family));

  const compositionChanged = changedFamilies.has('composition_bias');
  const densityChanged = changedFamilies.has('density');
  const imageryChanged = changedFamilies.has('imagery_mode');
  const ctaChanged = changedFamilies.has('cta_behavior');
  const schoolChanged = changedFamilies.has('reference_school');

  for (const brief of prevBriefs) {
    if (!brief || typeof brief !== 'object') continue;
    const b = brief as Record<string, unknown>;
    const id = String(b.id || '');
    const name = String(b.name || b.id || 'Unknown');
    const surface = String(b.surface || '');
    const compositionType = String(b.compositionType || '');
    const intent = String(b.intent || '');

    // Determine if this brief is impacted
    let reason = '';
    let isImpacted = false;

    if (schoolChanged) {
      reason = `Primary reference school changed — regenerates all template briefs`;
      isImpacted = true;
    } else if (compositionChanged && compositionType) {
      reason = `composition_bias changed — "${compositionType}" composition template may need regeneration`;
      isImpacted = true;
    } else if (densityChanged && ['dense', 'information_dense', 'maximal', 'spacious'].some(d => intent.toLowerCase().includes(d))) {
      reason = `density atom changed — information hierarchy templates affected`;
      isImpacted = true;
    } else if (imageryChanged && ['image', 'photo', 'product', 'lifestyle'].some(kw => name.toLowerCase().includes(kw))) {
      reason = `imagery_mode changed — imagery-heavy templates affected`;
      isImpacted = true;
    } else if (ctaChanged) {
      reason = `cta_behavior changed — all template CTA patterns may need update`;
      isImpacted = true;
    }

    if (!isImpacted) continue;

    // Was the brief previously valid and is it still valid?
    const wasValid = String(b.status || '') === 'ready' || String(b.status || '') === 'generated';
    // After atom change, composition briefs need_review
    const nowValid = !compositionChanged && !schoolChanged;

    impacts.push({
      briefId: id,
      briefName: name,
      surface,
      reason,
      wasValid,
      nowValid,
    });
  }

  return impacts;
}

// ─── Surface Impact ───────────────────────────────────────────────

function computeSurfaceImpacts(
  prev: Record<string, unknown>,
  next: Record<string, unknown>,
  atomChanges: AtomChange[]
): SurfaceImpact[] {
  const impacts: SurfaceImpact[] = [];
  const prevSurfaces = getObj(prev, 'surfaceRules');
  const nextSurfaces = getObj(next, 'surfaceRules');

  const allSurfaces = new Set([
    ...Object.keys(prevSurfaces),
    ...Object.keys(nextSurfaces),
  ]);

  for (const surface of allSurfaces) {
    const prevRule = prevSurfaces[surface];
    const nextRule = nextSurfaces[surface];

    if (!deepEqual(prevRule, nextRule)) {
      const prevBehavior = prevRule && typeof prevRule === 'object'
        ? String((prevRule as Record<string, unknown>).brandBehavior || '')
        : '';
      const nextBehavior = nextRule && typeof nextRule === 'object'
        ? String((nextRule as Record<string, unknown>).brandBehavior || '')
        : '';

      impacts.push({
        surface,
        reason: prevBehavior !== nextBehavior
          ? `Surface brand behavior changed: "${prevBehavior.slice(0, 50)}" → "${nextBehavior.slice(0, 50)}"`
          : `Surface rules for "${surface}" have changed`,
        ruleChanged: surface,
      });
    }
  }

  // Also flag surfaces affected by atom changes
  const changedFamilies = new Set(atomChanges.map(c => c.family));
  if (changedFamilies.size > 0) {
    // All surfaces that reference changed atom families
    for (const surface of Object.keys(nextSurfaces)) {
      if (!impacts.some(imp => imp.surface === surface)) {
        // Flag if composition, imagery, or CTA changed
        if (changedFamilies.has('composition_bias') || changedFamilies.has('imagery_mode')) {
          impacts.push({
            surface,
            reason: `Atom changes (${[...changedFamilies].join(', ')}) may affect surface generation for "${surface}"`,
            ruleChanged: surface,
          });
        }
      }
    }
  }

  return impacts;
}

// ─── Gate State Changes ───────────────────────────────────────────

function computeGateStateChanges(
  prev: Record<string, unknown>,
  next: Record<string, unknown>
): GateStateChange[] {
  // Run recompile on both prev and next with empty patches to compare gate results
  const prevResult = recompile(prev, {});
  const nextResult = recompile(next, {});

  const prevGateMap = new Map(prevResult.gateResults.map(g => [g.gate, g]));
  const nextGateMap = new Map(nextResult.gateResults.map(g => [g.gate, g]));

  const changes: GateStateChange[] = [];
  const allGates = new Set([...prevGateMap.keys(), ...nextGateMap.keys()]);

  for (const gate of allGates) {
    const prevGate = prevGateMap.get(gate);
    const nextGate = nextGateMap.get(gate);
    const wasPass = prevGate?.passed ?? true;
    const nowPass = nextGate?.passed ?? true;

    if (wasPass !== nowPass) {
      changes.push({
        gate,
        wasPass,
        nowPass,
        message: nowPass
          ? `Gate "${gate}" now passes (was failing)`
          : `Gate "${gate}" now fails (was passing): ${nextGate?.message || ''}`,
      });
    }
  }

  return changes;
}

// ─── Public API ─────────────────────────────────────────────────

/**
 * Compute the consequence report for a pending candidate patch.
 * Diffs candidate vs last-validated and reports what would change.
 *
 * This should be called after a successful recompile to give the user
 * a preview of downstream impact before they commit.
 *
 * @param lastValidated - The current (last validated) brand design system
 * @param candidate - The recompiled candidate (after patch applied)
 * @returns ConsequenceReport
 */
export function computeConsequences(
  lastValidated: Record<string, unknown>,
  candidate: Record<string, unknown>
): ConsequenceReport {
  // 1. Detect atom changes
  const atomChanges = detectAtomChanges(lastValidated, candidate);

  // 2. Compute template impacts
  const regeneratedTemplates = computeTemplateImpacts(lastValidated, candidate, atomChanges);

  // 3. Compute surface impacts
  const affectedSurfaces = computeSurfaceImpacts(lastValidated, candidate, atomChanges);

  // 4. Compute gate state changes
  const gateStateChanges = computeGateStateChanges(lastValidated, candidate);

  // 5. Build summary
  const parts: string[] = [];
  if (regeneratedTemplates.length > 0) {
    parts.push(`${regeneratedTemplates.length} template brief(s) would need regeneration`);
  }
  if (affectedSurfaces.length > 0) {
    parts.push(`${affectedSurfaces.length} surface(s) affected`);
  }
  if (gateStateChanges.length > 0) {
    const nowFailing = gateStateChanges.filter(g => !g.nowPass).length;
    const nowPassing = gateStateChanges.filter(g => g.nowPass).length;
    if (nowFailing > 0) parts.push(`${nowFailing} gate(s) newly failing`);
    if (nowPassing > 0) parts.push(`${nowPassing} gate(s) now passing`);
  }
  if (atomChanges.length > 0) {
    const changed = atomChanges.map(c => `${c.family}: ${String(c.from)} → ${String(c.to)}`);
    parts.push(`Atom changes: ${changed.join('; ')}`);
  }

  const summary = parts.length > 0
    ? parts.join('. ') + '.'
    : 'No significant downstream impact detected.';

  return {
    regeneratedTemplates,
    affectedSurfaces,
    gateStateChanges,
    atomChanges,
    summary,
  };
}