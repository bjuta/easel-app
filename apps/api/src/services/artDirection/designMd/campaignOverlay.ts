// ═══════════════════════════════════════════════════════════════
// Campaign Overlay Resolver
//
// resolve(brandSystem, campaignOverlay):
//   - Deep-merge campaign-scoped overrides onto the locked brand system
//   - Validate the merged result against both campaign_system.schema.json
//     and the brand's blocking gates
//   - Reject if any overlay value relaxes a brand blocking gate or
//     touches a non-campaign-scoped field
//
// Output is a campaign-resolved system the existing surface pipeline consumes.
// ═══════════════════════════════════════════════════════════════

import type { CampaignOverlay, CampaignOverlayResult, RecompileError, RecompileWarning } from './types.js';
import { recompile } from './recompiler.js';
import { isHighRiskSurface } from './types.js';

// ─── Campaign-scoped field allowlist ─────────────────────────────

/**
 * Fields that a campaign overlay is PERMITTED to override.
 * Campaign overlays cannot touch brand-level blocking fields.
 */
const CAMPAIGN_ALLOWED_OVERRIDES: readonly string[] = [
  // Surface behavior strings (campaign-specific surfaces)
  'surfaceRules',
  // CTA behavior override for this campaign
  'ctaSystem.rules',
  'ctaSystem.intent',
  // Tone and copy overrides
  'artDirectionDna.coreVisualPromise',
  'artDirectionDna.rationale',
  // Secondary reference schools can be overridden at campaign level
  'artDirectionDna.secondaryReferenceSchools',
];

/**
 * Fields that a campaign overlay is PROHIBITED from touching.
 * These are brand-level architectural decisions.
 */
const CAMPAIGN_BLOCKED_OVERRIDES: readonly string[] = [
  // Primary school is a brand-level decision
  'artDirectionDna.primaryReferenceSchool',
  // Core atoms are brand-level
  'artDirectionDna.dominantAtoms',
  'artDirectionDna.refusedAtoms',
  // Color system is brand-level (campaigns can add tonal notes via surfaceRules)
  'colorSystem',
  // Typography system is brand-level
  'typographySystem',
  // Layout system is brand-level
  'layoutSystem.compositionBias',
  'layoutSystem.density',
  // Quality gates are brand-level
  'qualityGates',
];

// ─── Helpers ─────────────────────────────────────────────────────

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
      result[key] = deepMerge(baseVal as Record<string, unknown>, patchVal as Record<string, unknown>);
    } else {
      result[key] = patchVal;
    }
  }
  return result;
}

/**
 * Check if a path in the overlay touches a blocked field.
 * Returns the blocked prefix if matched, null otherwise.
 */
function findBlockedOverride(path: string): string | null {
  for (const blocked of CAMPAIGN_BLOCKED_OVERRIDES) {
    if (path === blocked || path.startsWith(blocked + '.')) {
      return blocked;
    }
  }
  return null;
}

/**
 * Check if a path in the overlay is within the allowed set.
 */
function isAllowedOverride(path: string): boolean {
  for (const allowed of CAMPAIGN_ALLOWED_OVERRIDES) {
    if (path === allowed || path.startsWith(allowed + '.')) {
      return true;
    }
  }
  return false;
}

/** Flatten an object into dotted paths */
function flattenPaths(obj: Record<string, unknown>, prefix = ''): string[] {
  const paths: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    paths.push(fullPath);
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      paths.push(...flattenPaths(value as Record<string, unknown>, fullPath));
    }
  }
  return paths;
}

// ─── Brand gate check ────────────────────────────────────────────

/**
 * Run the brand blocking gates on the resolved system and check
 * that no campaign override has relaxed them vs the locked brand system.
 */
function checkOverlayRelaxesGates(
  brandSystem: Record<string, unknown>,
  resolved: Record<string, unknown>
): Array<{ gate: string; message: string }> {
  const violations: Array<{ gate: string; message: string }> = [];

  // Run recompile gates on both
  const brandResult = recompile(brandSystem, {});
  const resolvedResult = recompile(resolved, {});

  // Compare: any gate that was passing on brand but is now failing on resolved
  const brandGateMap = new Map(brandResult.gateResults.map(g => [g.gate, g]));
  const resolvedGateMap = new Map(resolvedResult.gateResults.map(g => [g.gate, g]));

  for (const [gate, brandGate] of brandGateMap) {
    if (!brandGate.passed) continue; // already failing on brand — not a relaxation
    const resolvedGate = resolvedGateMap.get(gate);
    if (resolvedGate && !resolvedGate.passed && resolvedGate.blocking) {
      violations.push({
        gate,
        message: `Campaign overlay relaxes brand blocking gate "${gate}": ${resolvedGate.message}`,
      });
    }
  }

  return violations;
}

// ─── High-risk surface safety ─────────────────────────────────────

/**
 * Verify campaign overlay doesn't remove safety overrides from high-risk surfaces.
 */
function checkHighRiskSurfaceSafety(
  brandSystem: Record<string, unknown>,
  overlayOverrides: Record<string, unknown>
): Array<{ message: string }> {
  const violations: Array<{ message: string }> = [];

  const overlaySurfaces = overlayOverrides['surfaceRules'] as Record<string, unknown> | undefined;
  if (!overlaySurfaces) return violations;

  const brandSurfaces = (brandSystem['surfaceRules'] as Record<string, unknown>) ?? {};

  for (const [surface, overrideRule] of Object.entries(overlaySurfaces)) {
    if (!isHighRiskSurface(surface)) continue;

    const brandRule = brandSurfaces[surface] as Record<string, unknown> | undefined;
    if (!brandRule) continue;

    const brandSafetyOverrides = (brandRule['safetyOverrides'] as string[]) ?? [];
    const overrideSafetyOverrides = (overrideRule as Record<string, unknown>)?.['safetyOverrides'] as string[] | undefined;

    // Campaign cannot remove safety overrides from high-risk surfaces
    if (brandSafetyOverrides.length > 0 && overrideSafetyOverrides !== undefined) {
      const removedSafety = brandSafetyOverrides.filter(
        s => !overrideSafetyOverrides.includes(s)
      );
      if (removedSafety.length > 0) {
        violations.push({
          message: `Campaign overlay removes safety overrides from high-risk surface "${surface}": ${removedSafety.join(', ')}`,
        });
      }
    }
  }

  return violations;
}

// ─── Public API ─────────────────────────────────────────────────

/**
 * Resolve a campaign overlay onto the locked brand design system.
 *
 * @param brandSystem - The locked brand design system (immutable base)
 * @param overlay - The campaign overlay with overrides
 * @returns CampaignOverlayResult with the resolved system or errors
 */
export function resolveCampaignOverlay(
  brandSystem: Record<string, unknown>,
  overlay: CampaignOverlay
): CampaignOverlayResult {
  const errors: RecompileError[] = [];
  const warnings: RecompileWarning[] = [];

  // 1. Validate the brand system is locked (or at least valid)
  if (brandSystem['lockStatus'] && brandSystem['lockStatus'] !== 'locked') {
    warnings.push({
      gate: 'overlay_base_lock',
      message: `Brand system is not locked (status: "${brandSystem['lockStatus']}"). Campaign overlays should target locked systems.`,
      blocking: false,
    });
  }

  // 2. Check for blocked override paths
  const overridesPaths = flattenPaths(overlay.overrides);
  for (const path of overridesPaths) {
    const blockedBy = findBlockedOverride(path);
    if (blockedBy) {
      errors.push({
        gate: `overlay_blocked_field_${blockedBy.replace(/\./g, '_')}`,
        path,
        message: `Campaign overlay cannot override brand-level field "${path}" (blocked by: "${blockedBy}")`,
        blocking: true,
      });
    } else if (!isAllowedOverride(path)) {
      // Not in allowed list but also not explicitly blocked — warn
      warnings.push({
        gate: `overlay_unknown_field_${path.replace(/\./g, '_')}`,
        path,
        message: `Campaign overlay is touching field "${path}" which is not in the campaign-scoped override allowlist. Verify this is intentional.`,
        blocking: false,
      });
    }
  }

  // Stop early if there are blocked field violations
  if (errors.some(e => e.blocking)) {
    return { ok: false, errors, warnings };
  }

  // 3. Merge overlay onto brand system
  const resolved = deepMerge(brandSystem, overlay.overrides);

  // 4. Check that overlay doesn't relax brand blocking gates
  const gateViolations = checkOverlayRelaxesGates(brandSystem, resolved);
  for (const v of gateViolations) {
    errors.push({ gate: v.gate, message: v.message, blocking: true });
  }

  // 5. Check high-risk surface safety
  const safetyViolations = checkHighRiskSurfaceSafety(brandSystem, overlay.overrides);
  for (const v of safetyViolations) {
    errors.push({
      gate: 'overlay_high_risk_safety',
      message: v.message,
      blocking: true,
    });
  }

  if (errors.some(e => e.blocking)) {
    return { ok: false, errors, warnings };
  }

  // 6. Run final recompile on resolved to ensure it's still valid
  const finalCheck = recompile(resolved, {});
  if (!finalCheck.valid) {
    for (const err of finalCheck.errors) {
      errors.push(err);
    }
    return { ok: false, errors, warnings };
  }
  for (const warn of finalCheck.warnings) {
    warnings.push(warn);
  }

  // 7. Add campaign metadata to the resolved system
  const resolvedWithMeta: Record<string, unknown> = {
    ...resolved,
    _campaignOverlay: {
      campaignId: overlay.campaignId,
      campaignSlug: overlay.campaignSlug,
      resolvedAt: new Date().toISOString(),
      overriddenPaths: overridesPaths,
    },
  };

  return {
    ok: true,
    resolved: resolvedWithMeta,
    errors,
    warnings,
  };
}