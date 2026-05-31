import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════
// Canvas Rule Checker Schemas v0.8
// Structured violation and recommendation schemas for QA.
// ═══════════════════════════════════════════════════════════════

export const CHECKER_VERSION = '0.8.0';

// ── Violation Schema ──────────────────────────────────────────

export const violationSchema = z.object({
  id: z.string(),
  severity: z.enum(['info', 'warning', 'error', 'critical']),
  category: z.enum([
    'brand',
    'surface',
    'layout',
    'accessibility',
    'content',
    'cta',
    'logo',
    'typography',
    'color',
  ]),
  layerId: z.string().optional(),
  ruleSource: z.enum([
    'brand_design_system',
    'template_family',
    'surface_rule',
    'accessibility',
    'content',
  ]),
  message: z.string(),
  whyItMatters: z.string(),
  suggestedFix: z.string(),
  autoFixable: z.boolean(),
});

// ── Check Category Schema ─────────────────────────────────────

export const checkResultSchema = z.object({
  category: z.string(),
  passed: z.boolean(),
  score: z.number().min(0).max(1).optional(),
  violations: z.array(violationSchema).optional(),
});

// ── Recommendation Schema ─────────────────────────────────────

export const recommendationSchema = z.object({
  id: z.string(),
  category: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  message: z.string(),
  action: z.string(),
  estimatedEffort: z.enum(['quick', 'medium', 'substantial']).optional(),
});

// ── Auto-Fix Suggestion Schema ────────────────────────────────

export const autoFixSuggestionSchema = z.object({
  id: z.string(),
  targetLayerId: z.string().optional(),
  description: z.string(),
  category: z.string(),
  appliesTo: z.string(),
  reason: z.string(),
});

// ── QA Input Schema ───────────────────────────────────────────

export const canvasQaInputSchema = z.object({
  organizationId: z.string().min(1),
  brandId: z.string().min(1),
  brandDesignSystemId: z.string().min(1),
  templateFamilyId: z.string().optional(),
  surface: z.string().min(1),
  formatTarget: z.string().min(1),
  canvasDocument: z.record(z.unknown()),
  checkMode: z.enum(['advisory', 'strict']).default('advisory'),
});

// ── QA Output Schema ──────────────────────────────────────────

export const canvasQaOutputSchema = z.object({
  score: z.number().min(0).max(100),
  status: z.enum(['pass', 'warning', 'fail']),
  summary: z.string(),
  checks: z.array(checkResultSchema),
  violations: z.array(violationSchema),
  recommendations: z.array(recommendationSchema),
  autoFixSuggestions: z.array(autoFixSuggestionSchema),
  provenance: z.object({
    checkerVersion: z.string(),
    checkedAt: z.string(),
    brandDesignSystemId: z.string(),
    templateFamilyId: z.string().optional(),
    surface: z.string(),
    formatTarget: z.string(),
    checkMode: z.string(),
  }),
});

// ── Stored QA Run Schema ──────────────────────────────────────

export const qaRunSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  brandId: z.string().uuid(),
  brandDesignSystemId: z.string().uuid(),
  templateFamilyId: z.string().uuid().optional(),
  surface: z.string(),
  formatTarget: z.string(),
  score: z.number(),
  status: z.enum(['pass', 'warning', 'fail']),
  inputJson: z.record(z.unknown()),
  resultJson: z.record(z.unknown()),
  createdByUserId: z.string().uuid().optional(),
  createdAt: z.string(),
});

export type Violation = z.infer<typeof violationSchema>;
export type CheckResult = z.infer<typeof checkResultSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
export type AutoFixSuggestion = z.infer<typeof autoFixSuggestionSchema>;
export type CanvasQaInput = z.infer<typeof canvasQaInputSchema>;
export type CanvasQaOutput = z.infer<typeof canvasQaOutputSchema>;
export type QaRun = z.infer<typeof qaRunSchema>;