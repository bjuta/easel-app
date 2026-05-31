import { randomUUID } from "node:crypto";
import { createHash } from "node:crypto";
import { renderTemplateFamilyPreview } from "./canvasBlueprintRenderer.js";
import { checkCanvasDocument } from "./canvasRuleChecker.js";

// ═══════════════════════════════════════════════════════════════
// Canvas Template Instance Service v0.9
// Creates editable canvas instances from active promoted template families.
// Never mutates the source template family.
// ═══════════════════════════════════════════════════════════════

export interface CreateInstanceInput {
  templateFamilyId: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  formatTarget: string;
  sampleContent?: Record<string, unknown>;
  renderMode?: "wireframe" | "styled_preview";
  requireQaPass?: boolean;
  instanceName?: string;
  userId?: string;
}

export interface CanvasInstanceRepos {
  canvasTemplateInstances: {
    create: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
    get: (id: string) => Promise<Record<string, unknown> | null>;
    update: (id: string, patch: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
    list: (filters?: Record<string, unknown>) => Promise<{ data: Record<string, unknown>[]; count: number }>;
  };
  promotedTemplateFamilies: {
    get: (id: string) => Promise<Record<string, unknown> | null>;
  };
  brandDesignSystems: {
    get: (id: string) => Promise<Record<string, unknown> | null>;
  };
  templateFamilyDrafts: {
    get: (id: string) => Promise<Record<string, unknown> | null>;
  };
  canvasQaRuns: {
    create: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  };
}

export async function createCanvasInstance(
  input: CreateInstanceInput,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; instanceId?: string; canvasDocument?: Record<string, unknown>; qaResults?: Record<string, unknown>; error?: string; warnings?: string[] }> {
  // Load and verify template family
  const family = await repos.promotedTemplateFamilies.get(input.templateFamilyId);
  if (!family) return { success: false, error: "Promoted template family not found." };
  if (family.status !== "active") return { success: false, error: "Template family must be active to create an instance." };

  // Verify source brand design system is approved
  const bds = await repos.brandDesignSystems.get(input.brandDesignSystemId);
  if (!bds) return { success: false, error: "Brand design system not found." };
  if (bds.status !== "approved") return { success: false, error: "Source brand design system must be approved." };

  // Verify source draft is approved
  const draftId = family.templateFamilyDraftId as string;
  if (draftId) {
    const draft = await repos.templateFamilyDrafts.get(draftId);
    if (!draft) return { success: false, error: "Source template family draft not found." };
    if (draft.status !== "approved") return { success: false, error: "Source draft must be approved." };
  }

  // Render canvas document
  const renderResult = await renderTemplateFamilyPreview(
    input.templateFamilyId,
    {
      formatTarget: input.formatTarget,
      sampleContent: input.sampleContent,
      renderMode: input.renderMode || "styled_preview",
    },
    {
      promotedTemplateFamilies: repos.promotedTemplateFamilies,
      brandDesignSystems: repos.brandDesignSystems,
    }
  );

  if (!renderResult.success || !renderResult.output) {
    return { success: false, error: renderResult.error || "Render failed." };
  }

  const canvasDocument = renderResult.output.canvasDocument as Record<string, unknown>;
  const warnings = renderResult.output.warnings as string[] || [];

  // Run QA check
  const qaResult = await checkCanvasDocument(
    {
      organizationId: input.organizationId,
      brandId: input.brandId,
      brandDesignSystemId: input.brandDesignSystemId,
      templateFamilyId: input.templateFamilyId,
      surface: String(family.surface || ""),
      formatTarget: input.formatTarget,
      canvasDocument,
      checkMode: "advisory",
    },
    {
      brandDesignSystems: repos.brandDesignSystems,
      promotedTemplateFamilies: repos.promotedTemplateFamilies,
      canvasQaRuns: repos.canvasQaRuns,
    },
    input.userId || ""
  );

  const qaOutput = qaResult.success ? (qaResult.output as Record<string, unknown>) : null;
  const qaStatus = qaOutput?.status as string;
  const qaScore = (qaOutput?.score as number) ?? 0;

  // If requireQaPass=true and QA failed, block creation
  if (input.requireQaPass && qaStatus === "fail") {
    return {
      success: false,
      error: `QA check failed with score ${qaScore}. Instance creation blocked because requireQaPass is enabled.`,
      qaResults: qaOutput || undefined,
    };
  }

  // Build editable document from rendered canvas (mirrors canvasDocument but allows edits)
  const editableDocument = buildEditableDocument(canvasDocument);

  // Build provenance
  const provenance = {
    sourceTemplateFamilyId: input.templateFamilyId,
    sourceTemplateFamilyKey: family.familyKey || "",
    sourceBrandDesignSystemId: input.brandDesignSystemId,
    sourceBrandDesignSystemVersion: bds.version || "",
    sourceDraftId: draftId,
    sourceResearchPackIds: family.sourceResearchPackIds || [],
    sourceKnowledgeIds: family.sourceKnowledgeIds || [],
    renderEngineVersion: renderResult.output.provenance?.rendererVersion || "0.7.0",
    qaEngineVersion: qaOutput?.provenance?.checkerVersion || "0.8.0",
    createdByUserId: input.userId,
    createdAt: new Date().toISOString(),
  };

  // Build QA snapshot
  const qaSnapshot = {
    originalScore: qaScore,
    originalStatus: qaStatus,
    originalViolations: (qaOutput?.violations as unknown[]) || [],
    runAt: new Date().toISOString(),
  };

  // Create instance
  const instanceName = input.instanceName || `${family.displayName || family.familyKey} — ${input.formatTarget}`;
  const instance = await repos.canvasTemplateInstances.create({
    organization_id: input.organizationId,
    brand_id: input.brandId,
    brand_design_system_id: input.brandDesignSystemId,
    template_family_id: input.templateFamilyId,
    name: instanceName,
    surface: String(family.surface || ""),
    format_target: input.formatTarget,
    status: "draft",
    canvas_document_json: canvasDocument,
    editable_document_json: editableDocument,
    qa_snapshot_json: qaSnapshot,
    provenance_json: provenance,
    created_by_user_id: input.userId,
  });

  return {
    success: true,
    instanceId: instance.id as string,
    canvasDocument,
    qaResults: qaOutput || undefined,
    warnings,
  };
}

export async function getCanvasInstance(
  id: string,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; instance?: Record<string, unknown>; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(id);
  if (!instance) return { success: false, error: "Canvas instance not found." };
  return { success: true, instance };
}

export async function listCanvasInstances(
  organizationId: string,
  repos: CanvasInstanceRepos,
  options?: { status?: string; brandId?: string; templateFamilyId?: string; limit?: number; offset?: number }
): Promise<{ data: Record<string, unknown>[]; count: number }> {
  const filters: Record<string, unknown> = { organizationId };
  if (options?.status) filters.status = options.status;
  if (options?.brandId) filters.brandId = options.brandId;
  if (options?.templateFamilyId) filters.templateFamilyId = options.templateFamilyId;
  if (options?.limit) filters.limit = options.limit;
  if (options?.offset) filters.offset = options.offset;

  return await repos.canvasTemplateInstances.list(filters);
}

export async function updateCanvasInstance(
  id: string,
  patch: Record<string, unknown>,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; instance?: Record<string, unknown>; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(id);
  if (!instance) return { success: false, error: "Canvas instance not found." };
  if (instance.status === "archived") return { success: false, error: "Cannot edit archived instance." };

  const updated = await repos.canvasTemplateInstances.update(id, {
    ...patch,
    updated_at: new Date().toISOString(),
  });
  if (!updated) return { success: false, error: "Update failed." };
  return { success: true, instance: updated };
}

export async function runCanvasInstanceQa(
  id: string,
  repos: CanvasInstanceRepos,
  userId: string
): Promise<{ success: boolean; qaResults?: Record<string, unknown>; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(id);
  if (!instance) return { success: false, error: "Canvas instance not found." };

  const editableDocument = (instance.editable_document_json || {}) as Record<string, unknown>;
  const canvasDocument = (instance.canvas_document_json || {}) as Record<string, unknown>;
  const provenance = (instance.provenance_json || {}) as Record<string, unknown>;

  const bdsId = String(instance.brand_design_system_id || provenance.sourceBrandDesignSystemId || "");
  const orgId = String(instance.organization_id || "");
  const brandId = String(instance.brand_id || "");
  const familyId = String(instance.template_family_id || provenance.sourceTemplateFamilyId || "");
  const surface = String(instance.surface || "");
  const formatTarget = String(instance.format_target || "");

  const qaResult = await checkCanvasDocument(
    {
      organizationId: orgId,
      brandId,
      brandDesignSystemId: bdsId,
      templateFamilyId: familyId,
      surface,
      formatTarget,
      canvasDocument: editableDocument,
      checkMode: "advisory",
    },
    {
      brandDesignSystems: repos.brandDesignSystems,
      promotedTemplateFamilies: repos.promotedTemplateFamilies,
      canvasQaRuns: repos.canvasQaRuns,
    },
    userId
  );

  if (!qaResult.success) {
    return { success: false, error: qaResult.error || "QA check failed." };
  }

  const qaOutput = qaResult.output as Record<string, unknown>;
  const currentScore = (qaOutput.score as number) ?? 0;
  const originalScore = ((instance.qa_snapshot_json as Record<string, unknown>)?.originalScore as number) ?? 0;
  const originalStatus = ((instance.qa_snapshot_json as Record<string, unknown>)?.originalStatus as string) ?? "unknown";
  const originalViolations = ((instance.qa_snapshot_json as Record<string, unknown>)?.originalViolations as unknown[]) || [];
  const currentViolations = (qaOutput.violations as unknown[]) || [];

  // Calculate deltas
  const originalViolationIds = new Set((originalViolations as Array<Record<string, unknown>>).map((v) => String(v.id)));
  const currentViolationIds = new Set((currentViolations as Array<Record<string, unknown>>).map((v) => String(v.id)));
  const resolvedViolationIds = [...originalViolationIds].filter((id) => !currentViolationIds.has(id));
  const newViolationIds = [...currentViolationIds].filter((id) => !originalViolationIds.has(id));

  const enrichedQaOutput = {
    ...qaOutput,
    scoreDelta: currentScore - originalScore,
    originalScore,
    originalStatus,
    resolvedViolations: resolvedViolationIds.length,
    newViolations: newViolationIds.length,
  };

  return { success: true, qaResults: enrichedQaOutput };
}

export async function duplicateCanvasInstance(
  id: string,
  repos: CanvasInstanceRepos,
  userId: string
): Promise<{ success: boolean; instanceId?: string; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(id);
  if (!instance) return { success: false, error: "Canvas instance not found." };

  const name = `${instance.name || "Instance"} (Copy)`;
  const newInstance = await repos.canvasTemplateInstances.create({
    organization_id: instance.organization_id,
    brand_id: instance.brand_id,
    brand_design_system_id: instance.brand_design_system_id,
    template_family_id: instance.template_family_id,
    name,
    surface: instance.surface,
    format_target: instance.format_target,
    status: "draft",
    canvas_document_json: instance.canvas_document_json,
    editable_document_json: instance.editable_document_json,
    qa_snapshot_json: instance.qa_snapshot_json,
    provenance_json: {
      ...(instance.provenance_json as Record<string, unknown> || {}),
      duplicatedFrom: id,
      duplicatedAt: new Date().toISOString(),
      duplicatedByUserId: userId,
    },
    created_by_user_id: userId,
  });

  return { success: true, instanceId: newInstance.id as string };
}

export async function archiveCanvasInstance(
  id: string,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(id);
  if (!instance) return { success: false, error: "Canvas instance not found." };

  const updated = await repos.canvasTemplateInstances.update(id, {
    status: "archived",
    updated_at: new Date().toISOString(),
  });
  if (!updated) return { success: false, error: "Archive failed." };
  return { success: true };
}

// ─── Helpers ─────────────────────────────────────────────────

function buildEditableDocument(canvasDocument: Record<string, unknown>): Record<string, unknown> {
  const layers = ((canvasDocument.layers || []) as Array<Record<string, unknown>>).map((layer) => ({
    ...layer,
    // Editable flags
    visible: true,
    locked: false,
    userModified: false,
    // Preserve source info
    sourceBlueprintLayerId: layer.id,
    sourceTokenBindings: layer.tokenBindings || {},
    // User overrides (initially empty)
    userOverrides: {
      content: {},
      position: {},
      dimensions: {},
      styles: {},
    },
  }));

  return {
    ...canvasDocument,
    layers,
    editableMetadata: {
      version: "0.9.0",
      createdAt: new Date().toISOString(),
      modifiedLayers: [] as string[],
    },
  };
}

function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}