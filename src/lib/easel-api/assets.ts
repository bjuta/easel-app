import { apiFetch } from "./http";
import type {
  EaselAsset,
  EaselAssetVersion,
  EaselApprovalRequest,
  ApiResult,
  ApiListResult,
  PipelineStage,
  ApprovalStatus,
} from "./types";

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const AssetService = {
  // === Assets ===

  async getAssets(
    orgId: number | string,
    options: {
      limit?: number;
      pipelineStage?: PipelineStage;
      campaignId?: number | string | null;
      folderId?: number | string;
      unassigned?: boolean;
    } = {}
  ): Promise<ApiListResult<EaselAsset>> {
    try {
      const qs = new URLSearchParams();
      qs.append("organizationId", String(orgId));
      if (options.limit) qs.append("limit", String(options.limit));
      if (options.campaignId) qs.append("campaignId", String(options.campaignId));
      const result = await apiFetch<ApiListResult<EaselAsset>>(
        `/v1/assets?${qs.toString()}`
      );
      let data = result.data || [];
      if (options.pipelineStage) data = data.filter((asset) => asset.pipeline_stage === options.pipelineStage);
      if (options.campaignId) data = data.filter((asset) => String(asset.campaign_id) === String(options.campaignId));
      if (options.unassigned) data = data.filter((asset) => asset.campaign_id == null);
      if (options.folderId) data = data.filter((asset) => (asset as EaselAsset & { folder_id?: number }).folder_id === options.folderId);
      if (options.limit) data = data.slice(0, options.limit);
      return { ...result, data };
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getAsset(assetId: number | string): Promise<ApiResult<EaselAsset>> {
    try {
      return await apiFetch<ApiResult<EaselAsset>>(`/v1/assets/${encodeURIComponent(String(assetId))}`);
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createAsset(data: Partial<EaselAsset> & {
    organization_id: number | string;
    title: string;
  }): Promise<ApiResult<EaselAsset>> {
    try {
      return await apiFetch<ApiResult<EaselAsset>>("/v1/assets", { method: "POST", body: data });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateAsset(
    assetId: number | string,
    data: Partial<EaselAsset>
  ): Promise<ApiResult<EaselAsset>> {
    try {
      return await apiFetch<ApiResult<EaselAsset>>(`/v1/assets/${encodeURIComponent(String(assetId))}`, {
        method: "PATCH",
        body: data,
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteAsset(assetId: number | string): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(`/v1/assets/${encodeURIComponent(String(assetId))}`, { method: "DELETE" });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateAssetStatus(
    assetId: number | string,
    data: { approval_status?: ApprovalStatus | string; pipeline_stage?: PipelineStage | string; quality_status?: string; status?: string }
  ): Promise<ApiResult<EaselAsset>> {
    try {
      return await apiFetch<ApiResult<EaselAsset>>(`/v1/assets/${encodeURIComponent(String(assetId))}/status`, {
        method: "PATCH",
        body: data,
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async incrementVersion(assetId: number | string): Promise<ApiResult<EaselAsset>> {
    try {
      return await apiFetch<ApiResult<EaselAsset>>(`/v1/assets/${encodeURIComponent(String(assetId))}/version`, {
        method: "POST",
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async moveToPipelineStage(
    assetId: number | string,
    stage: PipelineStage
  ): Promise<ApiResult<EaselAsset>> {
    return this.updateAsset(assetId, { pipeline_stage: stage } as Partial<EaselAsset>);
  },

  async updateApprovalStatus(
    assetId: number | string,
    status: ApprovalStatus,
    reason?: string
  ): Promise<ApiResult<EaselAsset>> {
    const payload: Record<string, unknown> = { approval_status: status };
    if (status === "rejected" && reason) payload.rejection_reason = reason;
    if (status === "approved") {
      payload.pipeline_stage = "approved";
    }
    return this.updateAssetStatus(assetId, payload as { approval_status: ApprovalStatus; pipeline_stage?: PipelineStage });
  },

  // === Asset Versions ===

  async getVersions(
    assetId: number | string
  ): Promise<ApiListResult<EaselAssetVersion>> {
    try {
      return await apiFetch<ApiListResult<EaselAssetVersion>>(
        `/v1/assets/versions?assetId=${encodeURIComponent(String(assetId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createVersion(
    assetId: number | string,
    snapshot: Record<string, unknown>,
    createdBy?: string
  ): Promise<ApiResult<EaselAssetVersion>> {
    try {
      return await apiFetch<ApiResult<EaselAssetVersion>>("/v1/assets/versions", {
        method: "POST",
        body: { asset_id: assetId, snapshot, created_by: createdBy || null },
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Folders ===

  async getFolders(
    orgId: number | string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/assets/folders?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createFolder(data: {
    organization_id: number | string;
    name: string;
    parent_id?: number | string;
  }): Promise<ApiResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiResult<Record<string, unknown>>>("/v1/assets/folders", {
        method: "POST",
        body: data,
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateFolder(
    folderId: number | string,
    data: Record<string, unknown>
  ): Promise<ApiResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiResult<Record<string, unknown>>>(
        `/v1/assets/folders/${encodeURIComponent(String(folderId))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteFolder(folderId: number | string): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/assets/folders/${encodeURIComponent(String(folderId))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createUploadUrl(data: {
    organizationId: number | string;
    fileName: string;
    contentType: string;
    folderId?: number | string | null;
  }): Promise<
    ApiResult<{
      uploadUrl: string;
      assetKey: string;
      publicUrl?: string;
      expiresAt?: string;
    }>
  > {
    try {
      return await apiFetch<
        ApiResult<{
          uploadUrl: string;
          assetKey: string;
          publicUrl?: string;
          expiresAt?: string;
        }>
      >("/v1/assets/upload-url", {
        method: "POST",
        body: {
          organizationId: data.organizationId,
          filename: data.fileName,
          contentType: data.contentType,
          folderId: data.folderId,
        },
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // Alias safe names for API-transport migration parity.
  async getAssetFolders(orgId: number | string) {
    return this.getFolders(orgId);
  },
  async createAssetFolder(data: {
    organization_id: number | string;
    name: string;
    parent_id?: number | string;
  }) {
    return this.createFolder(data);
  },
  async updateAssetFolder(folderId: number | string, data: Record<string, unknown>) {
    return this.updateFolder(folderId, data);
  },
  async deleteAssetFolder(folderId: number | string) {
    return this.deleteFolder(folderId);
  },
  async getUploadUrl(data: {
    organizationId: number | string;
    fileName: string;
    contentType: string;
    folderId?: number | string | null;
  }) {
    return this.createUploadUrl(data);
  },

  // === Approval Requests ===

  async getApprovalRequests(
    orgId: number | string,
    status?: string
  ): Promise<ApiListResult<EaselApprovalRequest>> {
    try {
      const qs = new URLSearchParams();
      qs.append("organizationId", String(orgId));
      if (status) qs.append("status", status);
      return await apiFetch<ApiListResult<EaselApprovalRequest>>(
        `/v1/approval-requests?${qs.toString()}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async submitForApproval(
    orgId: number | string,
    assetId: number | string,
    requesterId: string,
    notes?: string
  ): Promise<ApiResult<EaselApprovalRequest>> {
    try {
      await this.updateAsset(assetId, {
        pipeline_stage: "review",
        approval_status: "in_review",
      } as Partial<EaselAsset>);
      return await apiFetch<ApiResult<EaselApprovalRequest>>("/v1/approval-requests", {
        method: "POST",
        body: {
          organization_id: orgId,
          asset_id: assetId,
          requester_id: requesterId,
          notes: notes || null,
          status: "pending",
        },
      });
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async approveAsset(
    requestId: number | string,
    assetId: number | string
  ): Promise<ApiResult<EaselAsset>> {
    try {
      await apiFetch<ApiResult<null>>(`/v1/approval-requests/${encodeURIComponent(String(requestId))}`, {
        method: "PATCH",
        body: { status: "approved" },
      });
    } catch {
      // ignore
    }
    return this.updateAsset(assetId, {
      pipeline_stage: "approved",
      approval_status: "approved",
    } as Partial<EaselAsset>);
  },

  async rejectAsset(
    requestId: number | string,
    assetId: number | string,
    reason: string
  ): Promise<ApiResult<EaselAsset>> {
    try {
      await apiFetch<ApiResult<null>>(`/v1/approval-requests/${encodeURIComponent(String(requestId))}`, {
        method: "PATCH",
        body: { status: "rejected" },
      });
    } catch {
      // ignore
    }
    return this.updateAsset(assetId, {
      approval_status: "rejected",
      rejection_reason: reason,
    } as Partial<EaselAsset>);
  },

  // === Notification ===

  async getNotifications(
    orgId: number | string,
    userId: string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    try {
      const qs = new URLSearchParams();
      qs.append("organizationId", String(orgId));
      qs.append("user_id", userId);
      return await apiFetch<ApiListResult<Record<string, unknown>>>(
        `/v1/notifications?${qs.toString()}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async markNotificationRead(
    notificationId: number | string
  ): Promise<ApiResult<Record<string, unknown>>> {
    try {
      return await apiFetch<ApiResult<Record<string, unknown>>>(
        `/v1/notifications/${encodeURIComponent(String(notificationId))}`,
        { method: "PATCH", body: { read: true } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};