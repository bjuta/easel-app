import { randomUUID } from "node:crypto";
import { createHash } from "node:crypto";
import { renderTemplateFamilyPreview } from "./canvasBlueprintRenderer.js";
import { checkCanvasDocument } from "./canvasRuleChecker.js";

// ═══════════════════════════════════════════════════════════════
// Canvas Template Instance Service v1.0
// Creates editable canvas instances from active promoted template families.
// Every saved state is versioned. Restores do not delete later versions.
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

export interface CreateVersionInput {
  canvasInstanceId: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyId: string;
  versionNumber: number;
  versionLabel?: string;
  changeSummary?: string;
  editableDocumentJson: Record<string, unknown>;
  qaSnapshotJson?: Record<string, unknown>;
  modifiedLayersJson?: string[];
  provenanceJson?: Record<string, unknown>;
  createdByUserId?: string;
}

export interface VersionComparison {
  addedLayers: string[];
  removedLayers: string[];
  modifiedLayers: Array<{ layerId: string; changes: string[] }>;
  textChanges: Array<{ layerId: string; before: string; after: string }>;
  positionChanges: Array<{ layerId: string; before: { x?: number; y?: number; width?: number; height?: number }; after: { x?: number; y?: number; width?: number; height?: number } }>;
  styleChanges: Array<{ layerId: string; property: string; before: string; after: string }>;
  visibilityChanges: Array<{ layerId: string; before: boolean; after: boolean }>;
  qaScoreDelta?: number;
  qaScoreBefore?: number;
  qaScoreAfter?: number;
  summary: string;
}

export interface CanvasInstanceRepos {
  canvasTemplateInstances: {
    create: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
    get: (id: string) => Promise<Record<string, unknown> | null>;
    update: (id: string, patch: Record<string, unknown>) => Promise<Record<string, unknown> | null>;
    list: (filters?: Record<string, unknown>) => Promise<{ data: Record<string, unknown>[]; count: number }>;
  };
  canvasInstanceVersions?: {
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


function requireVersionRepo(repos: CanvasInstanceRepos): NonNullable<CanvasInstanceRepos["canvasInstanceVersions"]> {
  if (!repos.canvasInstanceVersions) {
    throw new Error("canvasInstanceVersions repository is required for version operations.");
  }
  return repos.canvasInstanceVersions;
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

  // Build QA-safe provenance helper
  const qaProvenance =
    qaOutput?.provenance &&
    typeof qaOutput.provenance === 'object' &&
    !Array.isArray(qaOutput.provenance)
      ? qaOutput.provenance as Record<string, unknown>
      : {};

  const qaEngineVersion =
    typeof qaProvenance.checkerVersion === 'string'
      ? qaProvenance.checkerVersion
      : '0.8.0';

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
    qaEngineVersion,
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

  // Create version 1 automatically — "Generated baseline"
  const instanceId = instance.id as string;
  await repos.canvasInstanceVersions?.create({
    organization_id: input.organizationId,
    canvas_instance_id: instanceId,
    brand_id: input.brandId,
    brand_design_system_id: input.brandDesignSystemId,
    template_family_id: input.templateFamilyId,
    version_number: 1,
    version_label: "Generated baseline",
    change_summary: "Initial version from rendered template family",
    editable_document_json: editableDocument,
    qa_snapshot_json: qaSnapshot,
    modified_layers_json: [],
    provenance_json: {
      ...provenance,
      versionCreatedAt: new Date().toISOString(),
      versionCreatedBy: input.userId,
    },
    created_by_user_id: input.userId,
  });

  return {
    success: true,
    instanceId: instanceId,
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
  repos: CanvasInstanceRepos,
  options?: { saveVersion?: boolean; versionLabel?: string; changeSummary?: string; createdByUserId?: string }
): Promise<{ success: boolean; instance?: Record<string, unknown>; versionId?: string; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(id);
  if (!instance) return { success: false, error: "Canvas instance not found." };
  if (instance.status === "archived") return { success: false, error: "Cannot edit archived instance." };

  const updated = await repos.canvasTemplateInstances.update(id, {
    ...patch,
    updated_at: new Date().toISOString(),
  });
  if (!updated) return { success: false, error: "Update failed." };

  let versionId: string | undefined;
  if (options?.saveVersion) {
    const editableDoc = updated.editable_document_json as Record<string, unknown>;
    const editableMeta = (editableDoc?.editableMetadata as Record<string, unknown>) || {};
    const modifiedLayers = (editableMeta?.modifiedLayers as string[]) || [];

    // Get next version number
    const versionRepo = requireVersionRepo(repos);
    const versionList = await versionRepo.list({ canvasInstanceId: id, limit: 1, sortBy: "version_number", sortDesc: true });
    const nextVersion = ((versionList?.count ?? 0) > 0 ? (versionList?.data?.[0]?.version_number as number) || 0 : 0) + 1;

    const version = await versionRepo.create({
      organization_id: instance.organization_id,
      canvas_instance_id: id,
      brand_id: instance.brand_id,
      brand_design_system_id: instance.brand_design_system_id,
      template_family_id: instance.template_family_id,
      version_number: nextVersion,
      version_label: options.versionLabel || undefined,
      change_summary: options.changeSummary || undefined,
      editable_document_json: editableDoc,
      qa_snapshot_json: (updated.qa_snapshot_json as Record<string, unknown>) || {},
      modified_layers_json: modifiedLayers,
      provenance_json: {
        ...((instance.provenance_json as Record<string, unknown>) || {}),
        versionCreatedAt: new Date().toISOString(),
        versionCreatedBy: options.createdByUserId,
      },
      created_by_user_id: options.createdByUserId,
    });
    versionId = version.id as string;
  }

  return { success: true, instance: updated, versionId };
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

// ═══════════════════════════════════════════════════════════════
// Version Management
// ═══════════════════════════════════════════════════════════════

export async function listCanvasInstanceVersions(
  instanceId: string,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; versions?: Record<string, unknown>[]; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(instanceId);
  if (!instance) return { success: false, error: "Canvas instance not found." };

  const versionRepo = requireVersionRepo(repos);
  const versionList = await versionRepo.list({
    canvasInstanceId: instanceId,
    sortBy: "version_number",
    sortDesc: false,
  });

  return { success: true, versions: versionList.data ?? [] };
}

export async function getCanvasInstanceVersion(
  instanceId: string,
  versionId: string,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; version?: Record<string, unknown>; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(instanceId);
  if (!instance) return { success: false, error: "Canvas instance not found." };

  const version = await repos.canvasInstanceVersions?.get(versionId);
  if (!version) return { success: false, error: "Version not found." };
  if (version.canvas_instance_id !== instanceId) return { success: false, error: "Version does not belong to this instance." };

  return { success: true, version };
}

export async function restoreCanvasInstanceVersion(
  instanceId: string,
  versionId: string,
  repos: CanvasInstanceRepos,
  userId?: string
): Promise<{ success: boolean; instance?: Record<string, unknown>; versionId?: string; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(instanceId);
  if (!instance) return { success: false, error: "Canvas instance not found." };
  if (instance.status === "archived") return { success: false, error: "Cannot restore archived instance." };

  const version = await repos.canvasInstanceVersions?.get(versionId);
  if (!version) return { success: false, error: "Version not found." };
  if (version.canvas_instance_id !== instanceId) return { success: false, error: "Version does not belong to this instance." };

  if (!version) return { success: false, error: "Version not found." };
  const restoredDocument = version.editable_document_json as Record<string, unknown>;
  const restoredSnapshot = version.qa_snapshot_json as Record<string, unknown>;
  const restoredModifiedLayers = version.modified_layers_json as string[];

  // Update current instance with restored document
  const updated = await repos.canvasTemplateInstances.update(instanceId, {
    editable_document_json: restoredDocument,
    updated_at: new Date().toISOString(),
  });
  if (!updated) return { success: false, error: "Restore failed." };

  // Get next version number for the restore record
  const versionRepo = requireVersionRepo(repos);
    const versionList = await versionRepo.list({
    canvasInstanceId: instanceId,
    limit: 1,
    sortBy: "version_number",
    sortDesc: true,
  });
  const nextVersion = ((versionList?.count ?? 0) > 0 ? (versionList?.data?.[0]?.version_number as number) || 0 : 0) + 1;

  // Create a new version indicating the restore
  const restoredVersion = await repos.canvasInstanceVersions?.create({
    organization_id: instance.organization_id,
    canvas_instance_id: instanceId,
    brand_id: instance.brand_id,
    brand_design_system_id: instance.brand_design_system_id,
    template_family_id: instance.template_family_id,
    version_number: nextVersion,
    version_label: `Restored from v${version.version_number}`,
    change_summary: `Restored from version ${version.version_number} (id: ${versionId}). Later versions remain intact.`,
    editable_document_json: restoredDocument,
    qa_snapshot_json: restoredSnapshot,
    modified_layers_json: restoredModifiedLayers,
    provenance_json: {
      ...((instance.provenance_json as Record<string, unknown>) || {}),
      restoredFromVersionId: versionId,
      restoredFromVersionNumber: version.version_number,
      restoredAt: new Date().toISOString(),
      restoredByUserId: userId,
    },
    created_by_user_id: userId,
  });

  return { success: true, instance: updated, versionId: restoredVersion ? (restoredVersion.id as string) : undefined };
}

export async function compareCanvasInstanceVersions(
  instanceId: string,
  fromVersionId: string,
  toVersionId: string,
  repos: CanvasInstanceRepos
): Promise<{ success: boolean; comparison?: VersionComparison; error?: string }> {
  const instance = await repos.canvasTemplateInstances.get(instanceId);
  if (!instance) return { success: false, error: "Canvas instance not found." };

  const fromVersion = await repos.canvasInstanceVersions?.get(fromVersionId);
  const toVersion = await repos.canvasInstanceVersions?.get(toVersionId);
  if (!fromVersion || !toVersion) return { success: false, error: "One or both versions not found." };
  if (fromVersion.canvas_instance_id !== instanceId || toVersion.canvas_instance_id !== instanceId) {
    return { success: false, error: "Versions must belong to this instance." };
  }

  const fromDoc = (fromVersion.editable_document_json || {}) as Record<string, unknown>;
  const toDoc = (toVersion.editable_document_json || {}) as Record<string, unknown>;
  const fromLayers = (fromDoc.layers as Array<Record<string, unknown>>) || [];
  const toLayers = (toDoc.layers as Array<Record<string, unknown>>) || [];

  const fromLayerMap = new Map(fromLayers.map((l) => [String(l.id), l]));
  const toLayerMap = new Map(toLayers.map((l) => [String(l.id), l]));

  const addedLayers: string[] = [];
  const removedLayers: string[] = [];
  const modifiedLayers: Array<{ layerId: string; changes: string[] }> = [];
  const textChanges: Array<{ layerId: string; before: string; after: string }> = [];
  const positionChanges: Array<{ layerId: string; before: { x?: number; y?: number; width?: number; height?: number }; after: { x?: number; y?: number; width?: number; height?: number } }> = [];
  const styleChanges: Array<{ layerId: string; property: string; before: string; after: string }> = [];
  const visibilityChanges: Array<{ layerId: string; before: boolean; after: boolean }> = [];

  // Added layers
  for (const id of toLayerMap.keys()) {
    if (!fromLayerMap.has(id)) addedLayers.push(id);
  }

  // Removed layers
  for (const id of fromLayerMap.keys()) {
    if (!toLayerMap.has(id)) removedLayers.push(id);
  }

  // Modified layers
  for (const [id, toLayer] of toLayerMap) {
    const fromLayer = fromLayerMap.get(id);
    if (!fromLayer) continue;

    const changes: string[] = [];

    const beforeText = String(fromLayer.content || fromLayer.text || "");
    const afterText = String(toLayer.content || toLayer.text || "");
    if (beforeText !== afterText) {
      changes.push("text");
      textChanges.push({ layerId: id, before: beforeText, after: afterText });
    }

    const beforeX = Number(fromLayer.x ?? 0);
    const beforeY = Number(fromLayer.y ?? 0);
    const beforeW = Number(fromLayer.width ?? 0);
    const beforeH = Number(fromLayer.height ?? 0);
    const afterX = Number(toLayer.x ?? 0);
    const afterY = Number(toLayer.y ?? 0);
    const afterW = Number(toLayer.width ?? 0);
    const afterH = Number(toLayer.height ?? 0);
    if (beforeX !== afterX || beforeY !== afterY || beforeW !== afterW || beforeH !== afterH) {
      changes.push("position");
      positionChanges.push({
        layerId: id,
        before: { x: beforeX, y: beforeY, width: beforeW, height: beforeH },
        after: { x: afterX, y: afterY, width: afterW, height: afterH },
      });
    }

    const beforeStyles = JSON.stringify(fromLayer.styles || {});
    const afterStyles = JSON.stringify(toLayer.styles || {});
    if (beforeStyles !== afterStyles) {
      changes.push("style");
      // Deep diff styles
      const fromStyles = (fromLayer.styles || {}) as Record<string, unknown>;
      const toStyles = (toLayer.styles || {}) as Record<string, unknown>;
      const allKeys = new Set([...Object.keys(fromStyles), ...Object.keys(toStyles)]);
      for (const key of allKeys) {
        if (fromStyles[key] !== toStyles[key]) {
          styleChanges.push({
            layerId: id,
            property: key,
            before: JSON.stringify(fromStyles[key]),
            after: JSON.stringify(toStyles[key]),
          });
        }
      }
    }

    const beforeVisible = fromLayer.visible !== false;
    const afterVisible = toLayer.visible !== false;
    if (beforeVisible !== afterVisible) {
      changes.push("visibility");
      visibilityChanges.push({ layerId: id, before: beforeVisible, after: afterVisible });
    }

    if (changes.length > 0) {
      modifiedLayers.push({ layerId: id, changes });
    }
  }

  // QA score delta
  const fromQa = (fromVersion.qa_snapshot_json as Record<string, unknown> || {});
  const toQa = (toVersion.qa_snapshot_json as Record<string, unknown> || {});
  const fromScore = (fromQa.originalScore as number) ?? 0;
  const toScore = (toQa.originalScore as number) ?? 0;
  const qaScoreDelta = toScore - fromScore;

  const totalChanges = addedLayers.length + removedLayers.length + modifiedLayers.length + textChanges.length + positionChanges.length + styleChanges.length + visibilityChanges.length;
  const summary = totalChanges === 0
    ? "No changes between these versions."
    : `${addedLayers.length} added, ${removedLayers.length} removed, ${modifiedLayers.length} modified, ${textChanges.length} text changes, ${positionChanges.length} position changes, ${styleChanges.length} style changes, ${visibilityChanges.length} visibility changes. QA score delta: ${qaScoreDelta >= 0 ? "+" : ""}${qaScoreDelta}.`;

  return {
    success: true,
    comparison: {
      addedLayers,
      removedLayers,
      modifiedLayers,
      textChanges,
      positionChanges,
      styleChanges,
      visibilityChanges,
      qaScoreDelta,
      qaScoreBefore: fromScore,
      qaScoreAfter: toScore,
      summary,
    },
  };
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