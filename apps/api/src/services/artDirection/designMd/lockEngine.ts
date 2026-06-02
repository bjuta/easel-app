// ═══════════════════════════════════════════════════════════════
// Lock / Approval Engine
//
// draft → locked is allowed only when:
//   - recompile is valid with zero blocking errors
//   - an approver is set
//   - systemHash matches the candidate
//
// Locked systems are immutable.
// A new edit forks a new draft with parentHash set to the parent.
//
// The lock block plus its edit history is the defensible review record.
// ═══════════════════════════════════════════════════════════════

import { createHash } from 'node:crypto';
import type { LockResult } from './types.js';
import { recompile } from './recompiler.js';

// ─── Hash Utility ─────────────────────────────────────────────────

/**
 * Compute a deterministic SHA-256 hash of the brand design system JSON.
 * Uses canonical key ordering (alphabetical) for stability.
 */
export function computeSystemHash(system: Record<string, unknown>): string {
  const canonical = JSON.stringify(sortKeys(system));
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

/** Deep-sort object keys for stable serialization */
function sortKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(sortKeys);
  }
  if (obj !== null && typeof obj === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj as Record<string, unknown>).sort()) {
      sorted[key] = sortKeys((obj as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return obj;
}

// ─── Lock Transition ──────────────────────────────────────────────

export interface LockInput {
  /** Current system JSON (the candidate to lock) */
  candidate: Record<string, unknown>;
  /** Current lock_status of the system record */
  currentLockStatus: string;
  /** Who is approving */
  approverId: string;
  /** Parent system hash (from the last locked parent, null if first lock) */
  parentHash: string | null;
  /** The system hash the approver is signing — must match candidate */
  claimedSystemHash: string;
}

/**
 * Attempt to transition a brand design system from draft to locked.
 *
 * @param input - Lock attempt parameters
 * @param patch - The pending patch that has been parsed (may be empty for re-lock)
 * @param lastValidated - The last validated base system
 * @returns LockResult
 */
export async function attemptLock(
  input: LockInput,
  patch: Record<string, unknown>,
  lastValidated: Record<string, unknown>
): Promise<LockResult> {
  // 1. Must be in draft or needs_review to lock
  if (input.currentLockStatus === 'locked') {
    return {
      ok: false,
      error: 'System is already locked. Fork a new draft to make changes.',
    };
  }

  // 2. Approver must be set
  if (!input.approverId || !input.approverId.trim()) {
    return {
      ok: false,
      error: 'An approver must be set before locking.',
    };
  }

  // 3. Run recompile to verify zero blocking errors
  const recompileResult = recompile(lastValidated, patch);
  if (!recompileResult.valid) {
    const blockingMessages = recompileResult.errors.map(e => e.message).join('; ');
    return {
      ok: false,
      error: `Recompile has blocking errors — cannot lock: ${blockingMessages}`,
    };
  }

  // 4. Compute the actual system hash from the candidate
  const actualHash = computeSystemHash(recompileResult.candidate);

  // 5. Verify claimed hash matches actual
  if (input.claimedSystemHash && input.claimedSystemHash !== actualHash) {
    return {
      ok: false,
      error: `System hash mismatch. Claimed: ${input.claimedSystemHash.slice(0, 16)}… Actual: ${actualHash.slice(0, 16)}… Recompile and refresh before locking.`,
    };
  }

  // 6. All checks passed — return lock parameters
  return {
    ok: true,
    locked: true,
    systemHash: actualHash,
    parentHash: input.parentHash,
    lockedAt: new Date().toISOString(),
  };
}

// ─── Fork ─────────────────────────────────────────────────────────

export interface ForkResult {
  ok: boolean;
  forkedSystem?: Record<string, unknown>;
  parentHash?: string;
  error?: string;
}

/**
 * Fork a locked system into a new draft.
 * Sets lock_status = 'draft' and records parentHash = current systemHash.
 *
 * @param lockedSystem - The locked system to fork from
 * @param currentSystemHash - The hash of the locked system (becomes the parentHash)
 * @returns The forked draft system fields to apply
 */
export function forkLockedSystem(
  lockedSystem: Record<string, unknown>,
  currentSystemHash: string
): ForkResult {
  if (lockedSystem.lockStatus !== 'locked') {
    return { ok: false, error: 'Only locked systems can be forked.' };
  }

  return {
    ok: true,
    forkedSystem: {
      ...lockedSystem,
      lockStatus: 'draft',
      parentHash: currentSystemHash,
      systemHash: null,
      lockApproverId: null,
      lockApprovedAt: null,
    },
    parentHash: currentSystemHash,
  };
}

// ─── Design.md Lock Block Serialization ──────────────────────────

export interface LockBlockData {
  confidence: number;
  requiresHumanApproval: true;
  approver: string | null;
  approvedAt: string | null;
  parentHash: string | null;
  systemHash: string | null;
}

/**
 * Serialize lock block data into the design.md lock section.
 * Placeholder tokens are used for unset values.
 */
export function serializeLockBlock(data: LockBlockData): string {
  const approver = data.approver ?? '<unset>';
  const approvedAt = data.approvedAt ?? '<unset>';
  const parentHash = data.parentHash ?? '<none>';
  const systemHash = data.systemHash ?? '<computed-on-recompile>';

  return [
    '<!--easel:lock-->',
    '',
    '# Lock',
    '',
    `confidence: ${data.confidence.toFixed(2)}`,
    'requiresHumanApproval: true',
    `approver: ${approver}`,
    `approvedAt: ${approvedAt}`,
    `parentHash: ${parentHash}`,
    `systemHash: ${systemHash}`,
  ].join('\n');
}

/**
 * Parse the lock block from a design.md document.
 * Returns placeholders as null.
 */
export function parseLockBlock(markdown: string): LockBlockData | null {
  const lockIdx = markdown.indexOf('<!--easel:lock-->');
  if (lockIdx === -1) return null;

  const lockSection = markdown.slice(lockIdx);
  const getValue = (key: string): string | null => {
    const re = new RegExp(`^${key}:\\s*(.+)$`, 'm');
    const m = re.exec(lockSection);
    if (!m) return null;
    const val = m[1].trim();
    return (val === '<unset>' || val === '<none>' || val === '<computed-on-recompile>') ? null : val;
  };

  const confidenceStr = getValue('confidence');
  return {
    confidence: confidenceStr ? parseFloat(confidenceStr) : 0,
    requiresHumanApproval: true,
    approver: getValue('approver'),
    approvedAt: getValue('approvedAt'),
    parentHash: getValue('parentHash'),
    systemHash: getValue('systemHash'),
  };
}