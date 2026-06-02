// ═══════════════════════════════════════════════════════════════
// Parser — design.md → candidate patch
//
// Produces a sparse patch (steerable fields only), applied onto
// the last validated brandDesignSystem — not onto defaults.
//
// Steps:
//   1. Read easel:meta
//   2. Walk anchors
//   3. For each easel:bind: extract, coerce, and validate
//   4. Skip easel:readonly bodies
//   5. Collect errors as { path, line, reason }
//
// Token-extraction rule (prescribed):
//   For atom and school binds the machine value is the backticked
//   code span in the body. Bold labels and em-dash descriptions
//   around it are human gloss and are discarded on parse.
// ═══════════════════════════════════════════════════════════════

import type {
  ParseResult,
  ParseFieldError,
  ParseFieldWarning,
  DesignMdMeta,
  BindType,
  ParsedAnchor,
} from './types.js';
import { isSteerablePath, getSteerableField, STEERABLE_FIELDS } from './types.js';
import { isValidAtomValue, isCanonicalSchoolId, areSchoolsCompatible, isAtomRefusedBySchool } from './atomTaxonomy.js';

// ─── Anchor Pattern ──────────────────────────────────────────────

const META_RE = /<!--easel:meta\s+([^>]+)-->/;
const BIND_RE = /<!--easel:bind\s+([^>]+)-->/;
const READONLY_RE = /<!--easel:readonly\s+([^>]+)-->/;
const LOCK_RE = /<!--easel:lock/;

/** Parse attribute string like: path="foo.bar" type="atom" family="composition_bias" */
function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /(\w+)="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

/** Extract all backtick spans from a string. Returns array of extracted values. */
function extractBackticks(text: string): string[] {
  const results: string[] = [];
  const re = /`([^`]+)`/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    results.push(m[1].trim());
  }
  return results;
}

/** Extract first backtick span from a text block */
function extractFirstBacktick(text: string): string | null {
  const results = extractBackticks(text);
  return results.length > 0 ? results[0] : null;
}

/** Extract bullet lines from a text block → string[] */
function extractBullets(text: string): string[] {
  return text
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.startsWith('- '))
    .map(l => l.slice(2).trim())
    .filter(Boolean);
}

// ─── atom-list body parsing ───────────────────────────────────────

/**
 * Parse an atom-list body.
 * Format: `family: \`value1\`, \`value2\`` bullets or entries.
 * Also handles: `family: value1, value2` and `value` per bullet.
 */
function parseAtomList(text: string): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines) {
    // family: `value1`, `value2`  OR  family: value1 ,value2
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const family = line.slice(0, colonIdx).replace(/^[-*]\s*/, '').trim().replace(/\s+/g, '_').toLowerCase();
      const valuesPart = line.slice(colonIdx + 1);
      const backtickValues = extractBackticks(valuesPart);
      if (backtickValues.length > 0) {
        result[family] = [...(result[family] ?? []), ...backtickValues];
      } else {
        // Try plain comma-separated
        const plain = valuesPart.split(',').map(v => v.trim().replace(/[`'"]/g, '')).filter(Boolean);
        if (plain.length > 0) {
          result[family] = [...(result[family] ?? []), ...plain];
        }
      }
    }
  }
  return result;
}

// ─── deep-set utility ────────────────────────────────────────────

/** Deep-set a value at a dotted path in a plain object */
function deepSet(obj: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) {
      cur[parts[i]] = {};
    }
    cur = cur[parts[i]] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
}

// ─── Public API ─────────────────────────────────────────────────

/**
 * Parse a design.md document into a sparse candidate patch.
 *
 * @param markdown - The raw design.md text
 * @returns ParseResult with patch, errors, warnings, and meta
 */
export function parseDesignMd(markdown: string): ParseResult {
  const errors: ParseFieldError[] = [];
  const warnings: ParseFieldWarning[] = [];
  const patch: Record<string, unknown> = {};
  let meta: DesignMdMeta | undefined;

  const lines = markdown.split('\n');
  let primarySchool: string | null = null;

  // ── 1. Extract easel:meta ─────────────────────────────────────
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const metaMatch = META_RE.exec(line);
    if (metaMatch) {
      const attrs = parseAttributes(metaMatch[1]);
      if (attrs.brandId && attrs.schema && attrs.schemaVersion) {
        meta = {
          schema: attrs.schema,
          schemaVersion: attrs.schemaVersion,
          brandId: attrs.brandId,
          status: (attrs.status as DesignMdMeta['status']) || 'draft',
        };
      } else {
        warnings.push({
          path: '_meta',
          line: i + 1,
          reason: 'easel:meta present but missing required attributes (schema, schemaVersion, brandId)',
        });
      }
      break;
    }
  }

  // ── 2. Walk anchors and collect bind sections ─────────────────
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const lineNum = i + 1;

    // Skip lock block
    if (LOCK_RE.test(line)) {
      // Parse lock block fields as warnings only
      i++;
      continue;
    }

    // Skip readonly anchors — we don't parse their bodies
    if (READONLY_RE.test(line)) {
      i++;
      // Skip ahead past the body (until next anchor or heading)
      while (i < lines.length) {
        const nextLine = lines[i];
        if (
          BIND_RE.test(nextLine) ||
          READONLY_RE.test(nextLine) ||
          LOCK_RE.test(nextLine) ||
          META_RE.test(nextLine) ||
          /^#/.test(nextLine)
        ) {
          break;
        }
        i++;
      }
      continue;
    }

    const bindMatch = BIND_RE.exec(line);
    if (bindMatch) {
      const attrs = parseAttributes(bindMatch[1]);
      const path = attrs.path;
      const bindType = attrs.type as BindType;
      const family = attrs.family;

      if (!path || !bindType) {
        errors.push({ path: '_anchor', line: lineNum, reason: 'Malformed bind anchor: missing path or type' });
        i++;
        continue;
      }

      // Validate path is in steerable allowlist
      if (!isSteerablePath(path)) {
        errors.push({ path, line: lineNum, reason: `Bind path "${path}" is not in the steerable field allowlist` });
        i++;
        continue;
      }

      // Validate family is present for atom/atom-list types
      if ((bindType === 'atom') && !family) {
        errors.push({ path, line: lineNum, reason: `Bind type "atom" requires a "family" attribute on path "${path}"` });
        i++;
        continue;
      }

      // Collect body lines until next anchor or heading
      i++;
      const bodyLines: string[] = [];
      while (i < lines.length) {
        const nextLine = lines[i];
        if (
          BIND_RE.test(nextLine) ||
          READONLY_RE.test(nextLine) ||
          LOCK_RE.test(nextLine) ||
          META_RE.test(nextLine) ||
          /^#/.test(nextLine)
        ) {
          break;
        }
        bodyLines.push(nextLine);
        i++;
      }

      const bodyText = bodyLines.join('\n').trim();
      if (!bodyText) {
        warnings.push({ path, line: lineNum, reason: 'Bind body is empty — skipping' });
        continue;
      }

      // ── Parse by type ─────────────────────────────────────────
      switch (bindType) {
        case 'string': {
          // Trim and store as string
          const val = bodyText.trim();
          if (val) {
            deepSet(patch, path, val);
          }
          break;
        }

        case 'school': {
          // Extract backticked school ID
          const schoolId = extractFirstBacktick(bodyText);
          if (!schoolId) {
            errors.push({ path, line: lineNum, reason: `Could not extract backtick school ID from body: "${bodyText.slice(0, 80)}"` });
            break;
          }
          if (!isCanonicalSchoolId(schoolId)) {
            errors.push({ path, line: lineNum, reason: `Non-canonical school ID: "${schoolId}"` });
            break;
          }
          deepSet(patch, path, schoolId);
          // Track primary for secondary compatibility checks
          if (path === 'artDirectionDna.primaryReferenceSchool') {
            primarySchool = schoolId;
          }
          break;
        }

        case 'school-list': {
          // Extract all backtick spans as school IDs
          const schoolIds = extractBackticks(bodyText);
          const validSchools: string[] = [];
          for (const id of schoolIds) {
            if (!isCanonicalSchoolId(id)) {
              errors.push({ path, line: lineNum, reason: `Non-canonical school ID in list: "${id}"` });
              continue;
            }
            // Check hybrid compatibility with primary
            if (primarySchool && !areSchoolsCompatible(primarySchool, id)) {
              errors.push({
                path,
                line: lineNum,
                reason: `Secondary school "${id}" is not compatible with primary school "${primarySchool}" per hybrid_rules`,
              });
              continue;
            }
            validSchools.push(id);
          }
          if (validSchools.length > 0) {
            deepSet(patch, path, validSchools);
          }
          break;
        }

        case 'atom': {
          if (!family) break; // already errored above
          const atomVal = extractFirstBacktick(bodyText);
          if (!atomVal) {
            errors.push({ path, line: lineNum, reason: `Could not extract backtick atom value from body: "${bodyText.slice(0, 80)}"` });
            break;
          }
          if (!isValidAtomValue(family, atomVal)) {
            errors.push({ path, line: lineNum, reason: `Atom value "${atomVal}" is not valid for family "${family}"` });
            break;
          }
          // Check if value is refused by the primary school
          if (primarySchool && isAtomRefusedBySchool(primarySchool, family, atomVal)) {
            errors.push({
              path,
              line: lineNum,
              reason: `Atom value "${atomVal}" (family: "${family}") is in the refused/anti-rule set for school "${primarySchool}"`,
            });
            break;
          }
          deepSet(patch, path, atomVal);
          break;
        }

        case 'atom-list': {
          // Parse family: `value1`, `value2` structure
          const atomMap = parseAtomList(bodyText);

          // For artDirectionDna.dominantAtoms and artDirectionDna.refusedAtoms —
          // these store { family: value } or { family: [values] }
          const isDominant = path === 'artDirectionDna.dominantAtoms';
          const isRefused = path === 'artDirectionDna.refusedAtoms';

          if (isDominant) {
            const dominantPatch: Record<string, string> = {};
            for (const [fam, vals] of Object.entries(atomMap)) {
              const val = vals[0]; // dominant atom takes first/only value per family
              if (!val) continue;
              if (!isValidAtomValue(fam, val)) {
                errors.push({ path: `${path}.${fam}`, line: lineNum, reason: `Atom value "${val}" is not valid for family "${fam}"` });
                continue;
              }
              if (primarySchool && isAtomRefusedBySchool(primarySchool, fam, val)) {
                errors.push({
                  path: `${path}.${fam}`,
                  line: lineNum,
                  reason: `Atom "${val}" (${fam}) is in the refused set for school "${primarySchool}"`,
                });
                continue;
              }
              dominantPatch[fam] = val;
            }
            if (Object.keys(dominantPatch).length > 0) {
              deepSet(patch, path, dominantPatch);
            }
          } else if (isRefused) {
            const refusedPatch: Record<string, string[]> = {};
            for (const [fam, vals] of Object.entries(atomMap)) {
              const validVals: string[] = [];
              for (const val of vals) {
                if (!isValidAtomValue(fam, val)) {
                  errors.push({ path: `${path}.${fam}`, line: lineNum, reason: `Refused atom "${val}" is not valid for family "${fam}"` });
                  continue;
                }
                validVals.push(val);
              }
              if (validVals.length > 0) {
                refusedPatch[fam] = validVals;
              }
            }
            if (Object.keys(refusedPatch).length > 0) {
              deepSet(patch, path, refusedPatch);
            }
          } else {
            // Generic atom-list: store as flat record
            const generic: Record<string, string[]> = {};
            for (const [fam, vals] of Object.entries(atomMap)) {
              const valid: string[] = [];
              for (const val of vals) {
                if (isValidAtomValue(fam, val)) {
                  valid.push(val);
                } else {
                  errors.push({ path: `${path}.${fam}`, line: lineNum, reason: `"${val}" is not valid for family "${fam}"` });
                }
              }
              if (valid.length > 0) generic[fam] = valid;
            }
            if (Object.keys(generic).length > 0) {
              deepSet(patch, path, generic);
            }
          }
          break;
        }

        case 'prose-list': {
          // Bullets → string array; advisory, no atom validation
          const items = extractBullets(bodyText);
          if (items.length > 0) {
            deepSet(patch, path, items);
          } else if (bodyText.trim()) {
            // Single-line prose
            deepSet(patch, path, bodyText.trim());
          }
          break;
        }

        default: {
          warnings.push({ path, line: lineNum, reason: `Unknown bind type: "${bindType}"` });
          break;
        }
      }

      continue; // don't increment, already advanced
    }

    i++;
  }

  // ── 3. Post-parse: check secondary school compatibility if primary was found in patch ──
  const patchPrimary = getNestedStr(patch, 'artDirectionDna.primaryReferenceSchool');
  const patchSecondaries = getNestedArr(patch, 'artDirectionDna.secondaryReferenceSchools');
  if (patchPrimary && patchSecondaries.length > 0) {
    for (const sec of patchSecondaries) {
      if (!areSchoolsCompatible(patchPrimary, sec)) {
        errors.push({
          path: 'artDirectionDna.secondaryReferenceSchools',
          line: 0,
          reason: `Secondary school "${sec}" is not compatible with primary "${patchPrimary}" per hybrid_rules`,
        });
      }
    }
  }

  return {
    ok: errors.length === 0,
    meta,
    patch,
    errors,
    warnings,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────

function getNestedStr(obj: Record<string, unknown>, path: string): string {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === 'object') {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return '';
    }
  }
  return typeof cur === 'string' ? cur : '';
}

function getNestedArr(obj: Record<string, unknown>, path: string): string[] {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === 'object') {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return [];
    }
  }
  return Array.isArray(cur) ? cur.map(String) : [];
}