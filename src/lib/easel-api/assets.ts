import { easelClient } from "./client";
import { easelApiConfig } from "./config";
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

const HTTP_ENABLED = easelApiConfig.isAssetsHttp;

export const AssetService = {
  // === Assets ===

  async getAssets(
    orgId: number,
    options: {
      limit?: number;
      pipelineStage?: PipelineStage;
      campaignId?: number;
      folderId?: number;
    } = {}
  ): Promise<ApiListResult<EaselAsset>> {
    const result = await getAssetsHttp(orgId);
    let data = result.data || [];
    if (options.pipelineStage) data = data.filter((asset) => asset.pipeline_stage === options.pipelineStage);
    if (options.campaignId) data = data.filter((asset) => asset.campaign_id === options.campaignId);
    if (options.limit) data = data.slice(0, options.limit);
    return { ...result, data };
  },

  async getAsset(assetId: number): Promise<ApiResult<EaselAsset>> {
    return getAssetHttp(assetId);
  },

  async createAsset(data: {
    organization_id: number;
    title: string;
    format?: string;
    campaign_id?: number;
    template_family?: string;
    pipeline_stage?: PipelineStage;
  }): Promise<ApiResult<EaselAsset>> {
    return createAssetHttp(data);
  },

  async updateAsset(
    assetId: number,
    data: Partial<EaselAsset>
  ): Promise<ApiResult<EaselAsset>> {
    return updateAssetHttp(assetId, data);
  },

  async deleteAsset(assetId: number): Promise<ApiResult<null>> {
    return deleteAssetHttp(assetId);
  },

  async moveToPipelineStage(
    assetId: number,
    stage: PipelineStage
  ): Promise<ApiResult<EaselAsset>> {
    return this.updateAsset(assetId, { pipeline_stage: stage } as Partial<EaselAsset>);
  },

  async updateApprovalStatus(
    assetId: number,
    status: ApprovalStatus,
    reason?: string
  ): Promise<ApiResult<EaselAsset>> {
    const payload: Record<string, unknown> = { approval_status: status };
    if (status === "rejected" && reason) payload.rejection_reason = reason;
    if (status === "approved") {
      payload.pipeline_stage = "approved";
    }
    return this.updateAsset(assetId, payload as Partial<EaselAsset>);
  },

  // === Asset Versions ===

  async getVersions(
    assetId: number
  ): Promise<ApiListResult<EaselAssetVersion>> {
    return easelClient.list<EaselAssetVersion>("studio_asset_versions", {
      eq: { asset_id: assetId },
      orderColumn: "version_number",
      orderAscending: false,
    });
  },

  async createVersion(
    assetId: number,
    snapshot: Record<string, unknown>,
    createdBy?: string
  ): Promise<ApiResult<EaselAssetVersion>> {
    return easelClient.create<EaselAssetVersion>("studio_asset_versions", {
      asset_id: assetId,
      snapshot,
      created_by: createdBy || null,
    });
  },

  // === Folders ===

  async getFolders(
    orgId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    if (HTTP_ENABLED) {
      return getAssetFoldersHttp(orgId);
    }

    return easelClient.list("studio_folders", {
      eq: { organization_id: orgId },
      orderColumn: "name",
      orderAscending: true,
    });
  },

  async createFolder(data: {
    organization_id: number;
    name: string;
    parent_id?: number;
  }): Promise<ApiResult<Record<string, unknown>>> {
    if (HTTP_ENABLED) {
      return createAssetFolderHttp(data);
    }

    return easelClient.create("studio_folders", data as Record<string, unknown>);
  },

  async updateFolder(
    folderId: number,
    data: Record<string, unknown>
  ): Promise<ApiResult<Record<string, unknown>>> {
    if (HTTP_ENABLED) {
      return updateAssetFolderHttp(folderId, data);
    }

    return easelClient.update("studio_folders", folderId, data);
  },

  async deleteFolder(folderId: number): Promise<ApiResult<null>> {
    if (HTTP_ENABLED) {
      return deleteAssetFolderHttp(folderId);
    }

    return easelClient.delete("studio_folders", folderId);
  },

  async createUploadUrl(data: {
    organizationId: number;
    fileName: string;
    contentType: string;
    folderId?: number | null;
  }): Promise<
    ApiResult<{
      uploadUrl: string;
      assetKey: string;
      publicUrl?: string;
      expiresAt?: string;
    }>
  > {
    if (HTTP_ENABLED) {
      return createUploadUrlHttp(data);
    }

    return {
      data: null,
      error:
        "Upload URL generation is only available via HTTP transport in this phase.",
    };
  },

  // Alias safe names for API-transport migration parity.
  async getAssetFolders(orgId: number) {
    return this.getFolders(orgId);
  },
  async createAssetFolder(data: {
    organization_id: number;
    name: string;
    parent_id?: number;
  }) {
    return this.createFolder(data);
  },
  async updateAssetFolder(folderId: number, data: Record<string, unknown>) {
    return this.updateFolder(folderId, data);
  },
  async deleteAssetFolder(folderId: number) {
    return this.deleteFolder(folderId);
  },
  async getUploadUrl(data: {
    organizationId: number;
    fileName: string;
    contentType: string;
    folderId?: number | null;
  }) {
    return this.createUploadUrl(data);
  },

  // === Approval Requests ===

  async getApprovalRequests(
    orgId: number,
    status?: string
  ): Promise<ApiListResult<EaselApprovalRequest>> {
    const eq: Record<string, string | number | boolean | null> = {
      organization_id: orgId,
    };
    if (status) eq.status = status;

    return easelClient.list<EaselApprovalRequest>("studio_approval_requests", {
      eq,
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async submitForApproval(
    orgId: number,
    assetId: number,
    requesterId: string,
    notes?: string
  ): Promise<ApiResult<EaselApprovalRequest>> {
    await this.updateAsset(assetId, {
      pipeline_stage: "review",
      approval_status: "in_review",
    } as Partial<EaselAsset>);

    void orgId;
    void requesterId;
    void notes;
    return {
      data: null,
      error: "Approval-request persistence is unavailable until an Easel API endpoint is ready.",
    };
  },

  async approveAsset(
    requestId: number,
    assetId: number
  ): Promise<ApiResult<EaselAsset>> {
    void requestId;
    return this.updateAsset(assetId, {
      pipeline_stage: "approved",
      approval_status: "approved",
    } as Partial<EaselAsset>);
  },

  async rejectAsset(
    requestId: number,
    assetId: number,
    reason: string
  ): Promise<ApiResult<EaselAsset>> {
    void requestId;
    return this.updateAsset(assetId, {
      approval_status: "rejected",
      rejection_reason: reason,
    } as Partial<EaselAsset>);
  },

  // === Notification ===

  async getNotifications(
    orgId: number,
    userId: string
  ): Promise<ApiListResult<Record<string, unknown>>> {
    void orgId;
    void userId;
    return { data: [], error: null, count: 0 };
  },

  async markNotificationRead(
    notificationId: number
  ): Promise<ApiResult<Record<string, unknown>>> {
    void notificationId;
    return {
      data: null,
      error: "Notification persistence is unavailable until an Easel API endpoint is ready.",
    };
  },
};

async function getAssetsHttp(orgId: number): Promise<ApiListResult<EaselAsset>> {
  try {
    return await apiFetch<ApiListResult<EaselAsset>>(
      `/v1/assets?organizationId=${orgId}`
    );
  } catch (err) {
    return { data: [], error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function getAssetHttp(assetId: number): Promise<ApiResult<EaselAsset>> {
  try {
    return await apiFetch<ApiResult<EaselAsset>>(`/v1/assets/${assetId}`);
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function createAssetHttp(data: {
  organization_id: number;
  title: string;
  format?: string;
  campaign_id?: number;
  template_family?: string;
  pipeline_stage?: PipelineStage;
}): Promise<ApiResult<EaselAsset>> {
  try {
    return await apiFetch<ApiResult<EaselAsset>>("/v1/assets", { method: "POST", body: data });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function updateAssetHttp(
  assetId: number,
  data: Partial<EaselAsset>
): Promise<ApiResult<EaselAsset>> {
  try {
    return await apiFetch<ApiResult<EaselAsset>>(`/v1/assets/${assetId}`, {
      method: "PATCH",
      body: data,
    });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function deleteAssetHttp(assetId: number): Promise<ApiResult<null>> {
  try {
    return await apiFetch<ApiResult<null>>(`/v1/assets/${assetId}`, { method: "DELETE" });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function getAssetFoldersHttp(
  orgId: number
): Promise<ApiListResult<Record<string, unknown>>> {
  try {
    return await apiFetch<ApiListResult<Record<string, unknown>>>(
      `/v1/assets/folders?organizationId=${orgId}`
    );
  } catch (err) {
    return { data: [], error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function createAssetFolderHttp(
  data: Record<string, unknown>
): Promise<ApiResult<Record<string, unknown>>> {
  try {
    return await apiFetch<ApiResult<Record<string, unknown>>>("/v1/assets/folders", {
      method: "POST",
      body: data,
    });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function updateAssetFolderHttp(
  folderId: number,
  data: Record<string, unknown>
): Promise<ApiResult<Record<string, unknown>>> {
  try {
    return await apiFetch<ApiResult<Record<string, unknown>>>(`/v1/assets/folders/${folderId}`, {
      method: "PATCH",
      body: data,
    });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function deleteAssetFolderHttp(folderId: number): Promise<ApiResult<null>> {
  try {
    return await apiFetch<ApiResult<null>>(`/v1/assets/folders/${folderId}`, {
      method: "DELETE",
    });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}

async function createUploadUrlHttp(data: {
  organizationId: number;
  fileName: string;
  contentType: string;
  folderId?: number | null;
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
      body: data,
    });
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Network request failed" };
  }
}
