// ═══════════════════════════════════════════════════════════════
// design.md Integration — Barrel Export
// ═══════════════════════════════════════════════════════════════

// Types
export * from './types.js';

// Atom Taxonomy (includes contrast utilities)
export {
  ATOM_TAXONOMY,
  REFERENCE_SCHOOL_REGISTRY,
  isValidAtomValue,
  getAtomValues,
  getAtomFamilyKeys,
  getSchoolIds,
  isCanonicalSchoolId,
  getSchoolEntry,
  areSchoolsCompatible,
  isAtomRefusedBySchool,
  contrastRatio,
  meetsWcagAA,
  KNOWN_CONTRAST_ISSUES,
} from './atomTaxonomy.js';

// Projector
export { projectDesignMd } from './projector.js';

// Parser
export { parseDesignMd } from './parser.js';

// Recompiler
export { recompile, applyPatch } from './recompiler.js';

// Lock Engine
export {
  computeSystemHash,
  attemptLock,
  forkLockedSystem,
  serializeLockBlock,
  parseLockBlock,
} from './lockEngine.js';

// Consequence Engine
export { computeConsequences } from './consequenceEngine.js';

// Campaign Overlay
export { resolveCampaignOverlay } from './campaignOverlay.js';