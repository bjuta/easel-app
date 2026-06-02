// ═══════════════════════════════════════════════════════════════
// Projector — brandDesignSystem JSON → design.md
//
// Deterministic, byte-stable: projecting the same input twice
// yields byte-identical output (stable key ordering, no timestamps
// outside the lock block).
//
// Must satisfy: parse(project(sys)) ≡ sys for all steerable fields.
// ═══════════════════════════════════════════════════════════════

import type { ProjectorOptions } from './types.js';

// ─── Projector Version ───────────────────────────────────────────

const PROJECTOR_VERSION = '0.4.0';
const SCHEMA = 'brand_design_system.schema.json';
const SCHEMA_VERSION = '0.4.0';

// ─── Helpers ─────────────────────────────────────────────────────

function safe(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v);
}

function safeArr(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(String);
}

/** Emit a backticked code span for atom/school values */
function bt(v: string): string {
  return `\`${v}\``;
}

/** Emit a newline-separated block body */
function body(lines: string[]): string {
  return lines.join('\n');
}

/** Emit a bullet list */
function bullets(items: string[]): string {
  if (!items.length) return '_none_';
  return items.map(i => `- ${i}`).join('\n');
}

/** Emit an easel:bind anchor comment */
function bindAnchor(path: string, type: string, family?: string): string {
  const familyAttr = family ? ` family="${family}"` : '';
  return `<!--easel:bind path="${path}" type="${type}"${familyAttr}-->`;
}

/** Emit an easel:readonly anchor comment */
function readonlyAnchor(path: string): string {
  return `<!--easel:readonly path="${path}"-->`;
}

// ─── Getters ─────────────────────────────────────────────────────

function getStr(obj: Record<string, unknown>, ...paths: string[]): string {
  for (const path of paths) {
    const parts = path.split('.');
    let cur: unknown = obj;
    for (const p of parts) {
      if (cur && typeof cur === 'object') {
        cur = (cur as Record<string, unknown>)[p];
      } else {
        cur = undefined;
        break;
      }
    }
    if (cur !== undefined && cur !== null && String(cur).trim() !== '') {
      return String(cur);
    }
  }
  return '';
}

function getArr(obj: Record<string, unknown>, ...paths: string[]): string[] {
  for (const path of paths) {
    const parts = path.split('.');
    let cur: unknown = obj;
    for (const p of parts) {
      if (cur && typeof cur === 'object') {
        cur = (cur as Record<string, unknown>)[p];
      } else {
        cur = undefined;
        break;
      }
    }
    if (Array.isArray(cur)) return cur.map(String);
  }
  return [];
}

function getObj(obj: Record<string, unknown>, ...paths: string[]): Record<string, unknown> {
  for (const path of paths) {
    const parts = path.split('.');
    let cur: unknown = obj;
    for (const p of parts) {
      if (cur && typeof cur === 'object') {
        cur = (cur as Record<string, unknown>)[p];
      } else {
        cur = undefined;
        break;
      }
    }
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
      return cur as Record<string, unknown>;
    }
  }
  return {};
}

// ─── Section Emitters ────────────────────────────────────────────

function emitBrandSummary(sys: Record<string, unknown>): string {
  const bs = getObj(sys, 'brandSummary');
  const name = getStr(bs, 'name') || getStr(sys, 'name') || '[Brand Name]';
  const positioning = getStr(bs, 'positioning');
  const audience = getArr(bs, 'audience');
  const trustNeeds = getArr(bs, 'trustNeeds');
  const riskProfile = getArr(bs, 'riskProfile');
  const industry = getStr(bs, 'industry');

  const lines: string[] = [];
  lines.push(`Brand name: ${name}`);
  if (industry) lines.push(`Industry: ${industry}`);
  if (positioning) lines.push(`Positioning: ${positioning}`);
  if (audience.length) lines.push(`Audience: ${audience.join('; ')}`);
  if (trustNeeds.length) lines.push(`Trust needs: ${trustNeeds.join('; ')}`);
  if (riskProfile.length) lines.push(`Risk profile: ${riskProfile.join('; ')}`);

  return [
    '# Brand Summary',
    '',
    readonlyAnchor('brandSummary'),
    '',
    body(lines),
  ].join('\n');
}

function emitCoreVisualPromise(sys: Record<string, unknown>): string {
  const dna = getObj(sys, 'artDirectionDna');
  const promise = getStr(dna, 'coreVisualPromise');

  return [
    '# Core Visual Promise',
    '',
    bindAnchor('artDirectionDna.coreVisualPromise', 'string'),
    '',
    promise || '[Describe the core visual promise — one sentence.]',
  ].join('\n');
}

function emitReferenceSchool(sys: Record<string, unknown>): string {
  const dna = getObj(sys, 'artDirectionDna');
  const primary = getStr(dna, 'primaryReferenceSchool');
  const secondary = getArr(dna, 'secondaryReferenceSchools');

  const lines: string[] = [];
  lines.push(`Primary: ${primary ? bt(primary) : '[primary_school_id]'}`);
  if (secondary.length) {
    lines.push(`Secondary: ${secondary.map(bt).join(', ')}`);
  }

  const secSection: string[] = [
    bindAnchor('artDirectionDna.primaryReferenceSchool', 'school'),
    '',
    lines[0],
    '',
    bindAnchor('artDirectionDna.secondaryReferenceSchools', 'school-list'),
    '',
    secondary.length ? `Secondary: ${secondary.map(bt).join(', ')}` : 'Secondary: _none_',
  ];

  return [
    '# Art Direction DNA',
    '',
    '# Reference school',
    '',
    ...secSection,
  ].join('\n');
}

function emitRationale(sys: Record<string, unknown>): string {
  const dna = getObj(sys, 'artDirectionDna');
  const rationale = getStr(dna, 'rationale');
  const risks = getArr(dna, 'risks');

  return [
    '# Why this DNA (industry is context, not destiny)',
    bindAnchor('artDirectionDna.rationale', 'string'),
    '',
    rationale || '[Explain why this DNA was chosen — industry context, audience, trust requirements.]',
    '',
    readonlyAnchor('artDirectionDna.drivers'),
    '',
    risks.length ? risks.join('\n') : '_No risks recorded._',
  ].join('\n');
}

function emitDistinctiveDecisions(sys: Record<string, unknown>): string {
  const dna = getObj(sys, 'artDirectionDna');
  // Derive from dominant atoms — these are the distinctive decisions
  const dominantAtoms = getObj(dna, 'dominantAtoms');
  const distinctiveDecisions: string[] = [];
  for (const [family, value] of Object.entries(dominantAtoms)) {
    if (value && String(value).trim()) {
      distinctiveDecisions.push(`**${family}:** ${bt(String(value))}`);
    }
  }

  return [
    '# Distinctive decisions',
    '',
    readonlyAnchor('artDirectionDna.distinctiveDecisions'),
    '',
    distinctiveDecisions.length ? distinctiveDecisions.join('\n\n') : '_Derived from dominant atoms._',
  ].join('\n');
}

function emitDominantAtoms(sys: Record<string, unknown>): string {
  const dna = getObj(sys, 'artDirectionDna');
  const dominantAtoms = getObj(dna, 'dominantAtoms');
  const refusedAtoms = getObj(dna, 'refusedAtoms');

  // Emit each dominant atom as a separate bind
  const domLines: string[] = [];
  const knownFamilies: Record<string, string> = {
    composition_bias: 'composition_bias',
    typographic_temperament: 'typographic_temperament',
    color_application_strategy: 'color_application_strategy',
    imagery_mode: 'imagery_mode',
    density: 'density',
    motion_behavior: 'motion_behavior',
    cta_behavior: 'cta_behavior',
  };

  for (const [family, value] of Object.entries(dominantAtoms)) {
    if (!value || !String(value).trim()) continue;
    domLines.push(bindAnchor(`artDirectionDna.dominantAtoms.${family}`, 'atom', family));
    domLines.push('');
    const humanLabel = family.replace(/_/g, ' ');
    domLines.push(`**${humanLabel.charAt(0).toUpperCase() + humanLabel.slice(1)}:** ${bt(String(value))}`);
    domLines.push('');
  }

  // Refused atoms
  const refLines: string[] = [];
  if (typeof refusedAtoms === 'object' && refusedAtoms !== null) {
    const entries = Object.entries(refusedAtoms as Record<string, unknown>);
    if (entries.length) {
      refLines.push(bindAnchor('artDirectionDna.refusedAtoms', 'atom-list'));
      refLines.push('');
      for (const [family, values] of entries) {
        const valArr = Array.isArray(values) ? values : [values];
        refLines.push(`${family}: ${valArr.map(v => bt(String(v))).join(', ')}`);
      }
    }
  }

  return [
    '# Dominant atoms',
    '',
    ...domLines,
    '# Refused atoms',
    '',
    ...(refLines.length ? refLines : [readonlyAnchor('artDirectionDna.refusedAtoms'), '', '_None specified._']),
  ].join('\n');
}

function emitTypography(sys: Record<string, unknown>): string {
  const typo = getObj(sys, 'typographySystem');
  const temperament = getStr(typo, 'temperament') || getStr(typo, 'body', 'value');
  const philosophy = getStr(typo, 'philosophy');
  const roles = ['display', 'subhead', 'body', 'eyebrow', 'cta', 'legal'];

  const roleLines = roles.map(role => {
    const roleObj = getObj(typo, role);
    const val = getStr(roleObj, 'value');
    const usage = getStr(roleObj, 'usage');
    return `${role}: ${val || '_[define]_'}${usage ? ` — ${usage}` : ''}`;
  });

  return [
    '# Typography',
    '',
    bindAnchor('typographySystem.temperament', 'atom', 'typographic_temperament'),
    '',
    `Temperament: ${temperament ? bt(temperament) : bt('grotesque_neutral')}`,
    '',
    readonlyAnchor('typographySystem.roles'),
    '',
    philosophy ? philosophy : 'Roles (projected): ' + roleLines.join('; '),
  ].join('\n');
}

function emitColor(sys: Record<string, unknown>): string {
  const color = getObj(sys, 'colorSystem');
  const strategy = getStr(color, 'applicationStrategy') || getStr(color, 'philosophy');
  const roles: string[] = [];

  for (const role of ['primary', 'secondary', 'accent', 'background', 'surface', 'text', 'warning', 'error', 'success', 'neutral']) {
    const roleObj = getObj(color, role);
    const val = getStr(roleObj, 'value');
    const usage = getStr(roleObj, 'usage');
    if (val) {
      roles.push(`${role}: ${val}${usage ? ` — ${usage}` : ''}`);
    }
  }

  const philosophy = getStr(color, 'philosophy');

  return [
    '# Color',
    '',
    readonlyAnchor('colorSystem.applicationStrategy'),
    '',
    `Strategy: ${strategy ? bt(strategy) : bt('accent_only')}`,
    bindAnchor('colorSystem.roles', 'prose-list'),
    '',
    roles.length ? bullets(roles) : '_No color roles defined._',
    '',
    philosophy ? `> ${philosophy}` : '',
  ].join('\n');
}

function emitLayout(sys: Record<string, unknown>): string {
  const layout = getObj(sys, 'layoutSystem');
  const compositionBias = getStr(layout, 'compositionBias');
  const density = getStr(layout, 'density');
  const principles = getArr(layout, 'layoutPrinciples');

  return [
    '# Layout',
    '',
    bindAnchor('layoutSystem.compositionBias', 'atom', 'composition_bias'),
    '',
    `Composition bias: ${compositionBias ? bt(compositionBias) : bt('modular_grid')}`,
    '',
    bindAnchor('layoutSystem.density', 'atom', 'density'),
    '',
    `Density: ${density ? bt(density) : bt('balanced')}`,
    '',
    readonlyAnchor('layoutSystem.grid'),
    '',
    principles.length ? bullets(principles) : '_Derived from composition bias and density._',
  ].join('\n');
}

function emitImagery(sys: Record<string, unknown>): string {
  const imagery = getObj(sys, 'imagerySystem');
  const mode = getStr(imagery, 'mode') || getStr(imagery, 'photographyStyle');
  const cropLogic = getStr(imagery, 'croppingRules') || getStr(imagery, 'cropLogic');

  return [
    '# Imagery',
    '',
    bindAnchor('imagerySystem.mode', 'atom', 'imagery_mode'),
    '',
    `Mode: ${mode ? bt(mode) : bt('documentary')}`,
    '',
    readonlyAnchor('imagerySystem.cropLogic'),
    '',
    cropLogic || '_Crop and treatment derived from imagery mode._',
  ].join('\n');
}

function emitMotion(sys: Record<string, unknown>): string {
  const motion = getObj(sys, 'motionSystem');
  const behavior = getStr(motion, 'behavior') || getStr(motion, 'personality');
  const principles = getArr(motion, 'allowedTransitions');

  return [
    '# Motion',
    '',
    bindAnchor('motionSystem.behavior', 'atom', 'motion_behavior'),
    '',
    `Behavior: ${behavior ? bt(behavior) : bt('subtle_fade')}`,
    '',
    readonlyAnchor('motionSystem.principles'),
    '',
    principles.length ? bullets(principles) : '_Motion principles derived from behavior atom._',
  ].join('\n');
}

function emitCTA(sys: Record<string, unknown>): string {
  const cta = getObj(sys, 'ctaSystem');
  const intent = getStr(cta, 'intent');
  const rules = getArr(cta, 'rules');
  const hierarchyRules = getArr(cta, 'hierarchyRules');
  const philosophy = getStr(cta, 'philosophy');

  const allRules = [...rules, ...hierarchyRules];
  if (philosophy) allRules.unshift(philosophy);

  return [
    '# CTA',
    '',
    bindAnchor('ctaSystem.intent', 'atom', 'cta_behavior'),
    '',
    `Intent/behavior: ${intent ? bt(intent) : bt('direct_button')}`,
    '',
    bindAnchor('ctaSystem.rules', 'prose-list'),
    '',
    allRules.length ? bullets(allRules) : '_CTA rules defined in ctaSystem._',
  ].join('\n');
}

function emitSurfaceRules(sys: Record<string, unknown>): string {
  const surfaces = getObj(sys, 'surfaceRules');
  const lines: string[] = ['# Surface Rules', ''];

  const sortedSurfaces = Object.keys(surfaces).sort();
  if (!sortedSurfaces.length) {
    lines.push(bindAnchor('surfaceRules', 'string'));
    lines.push('');
    lines.push('_No surface rules defined._');
    return lines.join('\n');
  }

  for (const surfaceKey of sortedSurfaces) {
    const rule = surfaces[surfaceKey];
    if (!rule || typeof rule !== 'object') continue;
    const r = rule as Record<string, unknown>;
    const purpose = getStr(r, 'purpose');
    const brandBehavior = getStr(r, 'brandBehavior');
    const doRules = getArr(r, 'do');
    const dontRules = getArr(r, 'dont');

    lines.push(bindAnchor(`surfaceRules.${surfaceKey}`, 'string'));
    lines.push('');

    const desc: string[] = [];
    if (purpose) desc.push(purpose);
    if (brandBehavior) desc.push(brandBehavior);
    if (doRules.length) desc.push('Do: ' + doRules.join('; '));
    if (dontRules.length) desc.push("Don't: " + dontRules.join('; '));
    lines.push(desc.join(' '));
    lines.push('');
  }

  return lines.join('\n');
}

function emitRefusalRiskPosture(sys: Record<string, unknown>): string {
  const gates = getObj(sys, 'qualityGates');
  const mustAlways = getArr(gates, 'mustAlways');
  const mustNever = getArr(gates, 'mustNever');
  const needsHuman = getArr(gates, 'needsHumanReviewWhen');

  return [
    '# Refusal & Risk Posture',
    '',
    readonlyAnchor('qualityGates'),
    '',
    'Blocking gates (projected from constitution + high-risk surfaces):',
    '',
    ...(mustAlways.length ? mustAlways.map(g => `- Always: ${g}`) : []),
    ...(mustNever.length ? mustNever.map(g => `- Never: ${g}`) : []),
    ...(needsHuman.length ? needsHuman.map(g => `- Needs review: ${g}`) : []),
    mustAlways.length || mustNever.length || needsHuman.length ? '' : '_No explicit quality gates defined._',
  ].join('\n');
}

function emitOpenQuestions(sys: Record<string, unknown>): string {
  const unresolvedQuestions = getArr(sys, 'unresolvedQuestions');
  const risks = getArr(sys, 'risks');

  return [
    '# Open Questions & Risks',
    '',
    readonlyAnchor('unresolvedQuestions'),
    '',
    unresolvedQuestions.length ? bullets(unresolvedQuestions) : '_No unresolved questions._',
    '',
    readonlyAnchor('risks'),
    '',
    risks.length ? bullets(risks) : '_No outstanding risks._',
  ].join('\n');
}

function emitLockBlock(opts: ProjectorOptions): string {
  return [
    '<!--easel:lock-->',
    '',
    '# Lock',
    '',
    'confidence: <computed-on-recompile>',
    'requiresHumanApproval: true',
    'approver: <unset>',
    'approvedAt: <unset>',
    'parentHash: <none>',
    'systemHash: <computed-on-recompile>',
  ].join('\n');
}

// ─── Public API ─────────────────────────────────────────────────

/**
 * Project a brandDesignSystem JSON object into a deterministic design.md document.
 *
 * @param sys - The validated brandDesignSystem JSON
 * @param opts - Projection options (brandId, status, etc.)
 * @returns The complete design.md string
 */
export function projectDesignMd(sys: Record<string, unknown>, opts: ProjectorOptions): string {
  const status = opts.status ?? 'draft';
  const meta = `<!--easel:meta schema="${SCHEMA}" schemaVersion="${SCHEMA_VERSION}" brandId="${opts.brandId}" status="${status}"-->`;

  const sections: string[] = [
    meta,
    '',
    `# ${getStr(sys as Record<string, unknown>, 'brandSummary.name') || getStr(sys, 'name') || 'Brand Design System'} — Brand Design System Contract`,
    '',
    emitBrandSummary(sys),
    '',
    emitCoreVisualPromise(sys),
    '',
    emitReferenceSchool(sys),
    '',
    emitRationale(sys),
    '',
    emitDistinctiveDecisions(sys),
    '',
    emitDominantAtoms(sys),
    '',
    emitTypography(sys),
    '',
    emitColor(sys),
    '',
    emitLayout(sys),
    '',
    emitImagery(sys),
    '',
    emitMotion(sys),
    '',
    emitCTA(sys),
    '',
    emitSurfaceRules(sys),
    '',
    emitRefusalRiskPosture(sys),
    '',
    emitOpenQuestions(sys),
    '',
    emitLockBlock(opts),
    '',
  ];

  return sections.join('\n');
}