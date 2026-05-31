import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

// ═══════════════════════════════════════════════════════════════
//  Canvas Template Instances API Service
//  v0.9 — Editable canvas instances from promoted template families
// ═══════════════════════════════════════════════════════════════

const USE_MOCK =
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_ART_DIRECTION_MOCK === "true";

// ─── Types ─────────────────────────────────────────────────────

export interface CanvasTemplateInstance {
  id: string;
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  templateFamilyId: string;
  sourceRenderId?: string;
  sourceQaRunId?: string;
  name: string;
  surface: string;
  formatTarget: string;
  status: "draft" | "in_review" | "approved" | "archived";
  canvasDocumentJson: Record<string, unknown>;
  editableDocumentJson: Record<string, unknown>;
  qaSnapshotJson: Record<string, unknown>;
  provenanceJson: Record<string, unknown>;
  createdByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCanvasInstanceInput {
  organizationId: string;
  brandId: string;
  brandDesignSystemId: string;
  formatTarget: string;
  sampleContent?: Record<string, unknown>;
  renderMode?: "wireframe" | "styled_preview";
  requireQaPass?: boolean;
  instanceName?: string;
}

export interface CreateCanvasInstanceResult {
  instanceId: string;
  canvasDocument: Record<string, unknown>;
  qaResults?: Record<string, unknown>;
  warnings?: string[];
}

export interface CanvasInstanceUpdateInput {
  name?: string;
  status?: "draft" | "in_review" | "approved" | "archived";
  editableDocumentJson?: Record<string, unknown>;
  canvasDocumentJson?: Record<string, unknown>;
  qaSnapshotJson?: Record<string, unknown>;
  provenanceJson?: Record<string, unknown>;
}

export interface CanvasInstanceDuplicateResult {
  instanceId: string;
}

export interface CanvasInstanceArchiveResult {
  success: boolean;
}

export interface CanvasInstanceQaResult {
  score: number;
  status: "pass" | "warning" | "fail";
  summary: string;
  checks: Array<Record<string, unknown>>;
  violations: Array<Record<string, unknown>>;
  recommendations: Array<Record<string, unknown>>;
  autoFixSuggestions: Array<Record<string, unknown>>;
  scoreDelta?: number;
  originalScore?: number;
  originalStatus?: string;
  resolvedViolations?: number;
  newViolations?: number;
  provenance: Record<string, unknown>;
}

export interface CanvasInstanceListFilters {
  status?: string;
  brandId?: string;
  templateFamilyId?: string;
  limit?: number;
  offset?: number;
}

// ─── Mock data ─────────────────────────────────────────────────

async function simulateNetworkDelay(ms = 400): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let _mockInstances: CanvasTemplateInstance[] = [];

async function initMockData() {
  if (_mockInstances.length) return;
  _mockInstances = [
    {
      id: "ci_1",
      organizationId: "mock_org",
      brandId: "mock_brand",
      brandDesignSystemId: "bds_1",
      templateFamilyId: "ptf_1",
      name: "Summer Campaign Hero — Instagram Square",
      surface: "social",
      formatTarget: "instagram_square",
      status: "draft",
      canvasDocumentJson: {
        id: "doc_1",
        width: 1080,
        height: 1080,
        layers: [
          { id: "bg", type: "shape", role: "background", x: 0, y: 0, width: 1080, height: 1080, zIndex: 0 },
          { id: "headline", type: "text", role: "headline", x: 40, y: 80, width: 1000, height: 80, zIndex: 10 },
          { id: "image", type: "image", role: "hero", x: 40, y: 180, width: 1000, height: 500, zIndex: 5 },
          { id: "cta", type: "cta", role: "primary_cta", x: 40, y: 960, width: 180, height: 48, zIndex: 20 },
        ],
      },
      editableDocumentJson: {
        id: "doc_1",
        width: 1080,
        height: 1080,
        layers: [
          { id: "bg", type: "shape", role: "background", x: 0, y: 0, width: 1080, height: 1080, zIndex: 0, visible: true, locked: false, userModified: false, sourceBlueprintLayerId: "bg", userOverrides: {} },
          { id: "headline", type: "text", role: "headline", x: 40, y: 80, width: 1000, height: 80, zIndex: 10, visible: true, locked: false, userModified: false, sourceBlueprintLayerId: "headline", userOverrides: {} },
          { id: "image", type: "image", role: "hero", x: 40, y: 180, width: 1000, height: 500, zIndex: 5, visible: true, locked: false, userModified: false, sourceBlueprintLayerId: "image", userOverrides: {} },
          { id: "cta", type: "cta", role: "primary_cta", x: 40, y: 960, width: 180, height: 48, zIndex: 20, visible: true, locked: false, userModified: false, sourceBlueprintLayerId: "cta", userOverrides: {} },
        ],
        editableMetadata: { version: "0.9.0", createdAt: new Date().toISOString(), modifiedLayers: [] },
      },
      qaSnapshotJson: { originalScore: 82, originalStatus: "warning", originalViolations: [] },
      provenanceJson: {
        sourceTemplateFamilyId: "ptf_1",
        sourceBrandDesignSystemId: "bds_1",
        renderEngineVersion: "0.7.0",
        qaEngineVersion: "0.8.0",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

// ─── Service ───────────────────────────────────────────────────

export const CanvasInstanceService = {
  async createCanvasInstance(
    templateFamilyId: string,
    input: CreateCanvasInstanceInput
  ): Promise<ApiResult<CreateCanvasInstanceResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(1200);
      const newInstance: CanvasTemplateInstance = {
        id: `ci_${Date.now()}`,
        organizationId: input.organizationId,
        brandId: input.brandId,
        brandDesignSystemId: input.brandDesignSystemId,
        templateFamilyId,
        name: input.instanceName || `Instance ${Date.now()}`,
        surface: "social",
        formatTarget: input.formatTarget,
        status: "draft",
        canvasDocumentJson: {},
        editableDocumentJson: { editableMetadata: { version: "0.9.0", createdAt: new Date().toISOString(), modifiedLayers: [] } },
        qaSnapshotJson: { originalScore: 82, originalStatus: "warning", originalViolations: [] },
        provenanceJson: {
          sourceTemplateFamilyId: templateFamilyId,
          sourceBrandDesignSystemId: input.brandDesignSystemId,
          renderEngineVersion: "0.7.0",
          qaEngineVersion: "0.8.0",
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      _mockInstances.push(newInstance);
      return {
        data: {
          instanceId: newInstance.id,
          canvasDocument: newInstance.canvasDocumentJson,
          warnings: [],
        },
        error: null,
      };
    }

    try {
      const result = await apiFetch<ApiResult<CreateCanvasInstanceResult>>(
        `/v1/art-direction/template-families/${encodeURIComponent(templateFamilyId)}/create-instance`,
        { method: "POST", body: input, timeoutMs: 60_000 }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async listCanvasInstances(
    organizationId: string,
    filters?: CanvasInstanceListFilters
  ): Promise<ApiListResult<CanvasTemplateInstance>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(300);
      const filtered = _mockInstances.filter(
        (i) => i.organizationId === organizationId
      );
      return { data: filtered, error: null };
    }

    try {
      const qs = new URLSearchParams();
      qs.append("organizationId", organizationId);
      if (filters?.status) qs.append("status", filters.status);
      if (filters?.brandId) qs.append("brandId", filters.brandId);
      if (filters?.templateFamilyId) qs.append("templateFamilyId", filters.templateFamilyId);
      if (filters?.limit) qs.append("limit", String(filters.limit));
      if (filters?.offset) qs.append("offset", String(filters.offset));

      const result = await apiFetch<ApiListResult<CanvasTemplateInstance>>(
        `/v1/art-direction/canvas-instances?${qs.toString()}`
      );
      return result;
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getCanvasInstance(id: string): Promise<ApiResult<CanvasTemplateInstance>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(200);
      const instance = _mockInstances.find((i) => i.id === id);
      return {
        data: instance || null,
        error: instance ? null : "Instance not found",
      };
    }

    try {
      const result = await apiFetch<ApiResult<CanvasTemplateInstance>>(
        `/v1/art-direction/canvas-instances/${encodeURIComponent(id)}`
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateCanvasInstance(
    id: string,
    input: CanvasInstanceUpdateInput
  ): Promise<ApiResult<CanvasTemplateInstance>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockInstances.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Instance not found" };
      _mockInstances[idx] = {
        ..._mockInstances[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      return { data: _mockInstances[idx], error: null };
    }

    try {
      const result = await apiFetch<ApiResult<CanvasTemplateInstance>>(
        `/v1/art-direction/canvas-instances/${encodeURIComponent(id)}`,
        { method: "PATCH", body: input }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async runCanvasInstanceQa(id: string): Promise<ApiResult<CanvasInstanceQaResult>> {
    if (USE_MOCK) {
      await simulateNetworkDelay(800);
      const mock: CanvasInstanceQaResult = {
        score: 85,
        status: "warning",
        summary: "0 errors, 1 warning, 1 info. Score: 85/100.",
        checks: [
          { category: "Brand", passed: true, score: 0.95 },
          { category: "Surface", passed: true, score: 0.9 },
          { category: "Layout", passed: true, score: 0.88 },
          { category: "Accessibility", passed: false, score: 0.75 },
          { category: "Content", passed: true, score: 0.92 },
        ],
        violations: [
          {
            id: "v1",
            severity: "warning",
            category: "accessibility",
            layerId: "headline",
            ruleSource: "accessibility",
            message: "Text layer contrast ratio 4.2:1 is slightly below ideal.",
            whyItMatters: "Low contrast affects readability.",
            suggestedFix: "Increase contrast to 4.5:1.",
            autoFixable: true,
          },
        ],
        recommendations: [
          {
            id: "r1",
            category: "accessibility",
            priority: "medium",
            message: "Contrast ratio below ideal threshold.",
            action: "Increase text color contrast.",
            estimatedEffort: "quick",
          },
        ],
        autoFixSuggestions: [
          {
            id: "af1",
            targetLayerId: "headline",
            description: "Increase contrast ratio",
            category: "accessibility",
            appliesTo: "headline",
            reason: "Contrast near threshold",
          },
        ],
        scoreDelta: 3,
        originalScore: 82,
        originalStatus: "warning",
        resolvedViolations: 1,
        newViolations: 0,
        provenance: {
          checkerVersion: "0.8.0",
          checkedAt: new Date().toISOString(),
        },
      };
      return { data: mock, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<CanvasInstanceQaResult>>(
        `/v1/art-direction/canvas-instances/${encodeURIComponent(id)}/run-qa`,
        { method: "POST", timeoutMs: 30_000 }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async duplicateCanvasInstance(id: string): Promise<ApiResult<CanvasInstanceDuplicateResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(600);
      const idx = _mockInstances.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Instance not found" };
      const original = _mockInstances[idx];
      const copy: CanvasTemplateInstance = {
        ...original,
        id: `ci_${Date.now()}`,
        name: `${original.name} (Copy)`,
        status: "draft",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      _mockInstances.push(copy);
      return { data: { instanceId: copy.id }, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<CanvasInstanceDuplicateResult>>(
        `/v1/art-direction/canvas-instances/${encodeURIComponent(id)}/duplicate`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async archiveCanvasInstance(id: string): Promise<ApiResult<CanvasInstanceArchiveResult>> {
    if (USE_MOCK) {
      await initMockData();
      await simulateNetworkDelay(400);
      const idx = _mockInstances.findIndex((i) => i.id === id);
      if (idx === -1) return { data: null, error: "Instance not found" };
      _mockInstances[idx] = {
        ..._mockInstances[idx],
        status: "archived",
        updatedAt: new Date().toISOString(),
      };
      return { data: { success: true }, error: null };
    }

    try {
      const result = await apiFetch<ApiResult<CanvasInstanceArchiveResult>>(
        `/v1/art-direction/canvas-instances/${encodeURIComponent(id)}/archive`,
        { method: "POST" }
      );
      return result;
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};

export type {
  CanvasTemplateInstance,
  CreateCanvasInstanceInput,
  CreateCanvasInstanceResult,
  CanvasInstanceUpdateInput,
  CanvasInstanceDuplicateResult,
  CanvasInstanceArchiveResult,
  CanvasInstanceQaResult,
  CanvasInstanceListFilters,
};