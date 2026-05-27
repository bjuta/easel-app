import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type {
  ExportOptions,
  ApiResult,
  ExportJob,
  CreateExportJobInput,
  ListExportJobsInput,
} from "./types";

type DownloadUrlPayload = { downloadUrl: string; expiresAt?: string };
type ListExportJobsResult = ApiResult<ExportJob[]> & { count?: number };

type ExportJobWire = Record<string, unknown>;

function mapExportJob(job: ExportJobWire): ExportJob {
  return {
    id: String(job.id ?? ""),
    organizationId: (job.organizationId ?? job.organization_id ?? "") as string | number,
    assetId: (job.assetId ?? job.asset_id) as string | number | undefined,
    sourceId: (job.sourceId ?? job.source_id) as string | number | undefined,
    sourceType: (job.sourceType ?? job.source_type) as string | undefined,
    format: String(job.format ?? "unknown") as ExportJob["format"],
    status: String(job.status ?? "queued") as ExportJob["status"],
    progress: Number(job.progress ?? 0),
    message: (job.message ?? undefined) as string | undefined,
    downloadUrl: (job.downloadUrl ?? job.download_url ?? undefined) as string | undefined,
    fileUrl: (job.fileUrl ?? job.file_url ?? undefined) as string | undefined,
    fileSize: (job.fileSize ?? job.file_size ?? undefined) as number | undefined,
    error: (job.error ?? null) as string | null,
    metadata: (job.metadata ?? undefined) as Record<string, unknown> | undefined,
    createdAt: String(job.createdAt ?? job.created_at ?? new Date().toISOString()),
    updatedAt: String(job.updatedAt ?? job.updated_at ?? new Date().toISOString()),
    completedAt: (job.completedAt ?? job.completed_at ?? undefined) as string | undefined,
  };
}

// === Safe zone defaults per format ===
const SAFE_ZONE_DEFAULTS: Record<string, { top: number; bottom: number; left: number; right: number }> = {
  story: { top: 120, bottom: 120, left: 20, right: 20 },
  feed: { top: 40, bottom: 40, left: 20, right: 20 },
  banner: { top: 30, bottom: 30, left: 40, right: 40 },
  portrait: { top: 60, bottom: 60, left: 30, right: 30 },
  carousel: { top: 40, bottom: 40, left: 20, right: 20 },
  square: { top: 30, bottom: 30, left: 20, right: 20 },
};

// === Format dimensions ===
const FORMAT_DIMENSIONS: Record<string, { width: number; height: number }> = {
  feed: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  portrait: { width: 1080, height: 1350 },
  banner: { width: 1500, height: 500 },
  carousel: { width: 1080, height: 1080 },
  square: { width: 1080, height: 1080 },
  video: { width: 1080, height: 1920 },
  email: { width: 600, height: 400 },
  landing: { width: 1440, height: 900 },
};

export const ExportService = {
  // === Export Configuration ===

  getFormatDimensions(format: string): { width: number; height: number } {
    return FORMAT_DIMENSIONS[format] || { width: 1080, height: 1080 };
  },

  getSafeZones(format: string): { top: number; bottom: number; left: number; right: number } {
    return SAFE_ZONE_DEFAULTS[format] || { top: 40, bottom: 40, left: 20, right: 20 };
  },

  getDefaultExportOptions(format: string, plan: string = "starter"): ExportOptions {
    const dimensions = this.getFormatDimensions(format);
    return {
      format: format as ExportOptions["format"],
      quality: plan === "starter" ? "draft" : "high",
      includeSafeZones: false,
      watermark: plan === "starter",
      dimensions,
    };
  },

  // === Export Operations ===

  async exportArtwork(
    assetId: number,
    orgId: number,
    options: ExportOptions
  ): Promise<ApiResult<{ downloadUrl: string; format: string }>> {
    // Verify asset exists
    const { data: asset, error: assetError } = await easelClient.get<Record<string, unknown>>(
      "studio_assets",
      assetId
    );

    if (assetError || !asset) {
      return { data: null, error: "Asset not found" };
    }

    // Call the render edge function for SVG-based exports
    try {
      const { data: renderResult, error: renderError } =
        await easelClient.invokeFunction<{ url?: string }>("render-asset-svg", {
          asset_id: assetId,
          organization_id: orgId,
          format: options.format,
          quality: options.quality,
          width: options.dimensions.width,
          height: options.dimensions.height,
          watermark: options.watermark,
        });

      if (renderError || !renderResult?.url) {
        // Fallback: return a client-side export indicator
        return {
          data: {
            downloadUrl: "",
            format: options.format,
          },
          error: null,
        };
      }

      // Mark asset as exported
      await easelClient.update("studio_assets", assetId, {
        pipeline_stage: "exported",
      });

      return {
        data: {
          downloadUrl: renderResult.url,
          format: options.format,
        },
        error: null,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Export failed";
      return { data: null, error: msg };
    }
  },

  async exportMultipleArtworks(
    assetIds: number[],
    orgId: number,
    options: ExportOptions
  ): Promise<ApiResult<{ downloadUrls: string[]; format: string }>> {
    const results: string[] = [];
    const errors: string[] = [];

    for (const assetId of assetIds) {
      const result = await this.exportArtwork(assetId, orgId, options);
      if (result.data?.downloadUrl) {
        results.push(result.data.downloadUrl);
      }
      if (result.error) {
        errors.push(`Asset ${assetId}: ${result.error}`);
      }
    }

    if (errors.length > 0 && results.length === 0) {
      return { data: null, error: errors.join("; ") };
    }

    return {
      data: { downloadUrls: results, format: options.format },
      error: errors.length > 0 ? errors.join("; ") : null,
    };
  },

  // === Export Validation ===

  validateExportOptions(options: ExportOptions): string[] {
    const errors: string[] = [];

    if (!options.format) errors.push("Format is required");
    if (!options.dimensions?.width || !options.dimensions?.height) {
      errors.push("Dimensions are required");
    }
    if (options.dimensions?.width < 100 || options.dimensions?.height < 100) {
      errors.push("Minimum dimension is 100px");
    }

    return errors;
  },

  // === Publish to Channel ===

  async publishToChannel(
    assetId: number,
    orgId: number,
    channelType: string,
    channelConfig: Record<string, unknown>
  ): Promise<ApiResult<{ publishId: number }>> {
    // Call publish-asset edge function
    return easelClient.invokeFunction("publish-asset", {
      asset_id: assetId,
      organization_id: orgId,
      channel_type: channelType,
      channel_config: channelConfig,
    });
  },

  // === Export Log ===

  async getExportLogs(
    orgId: number,
    limit?: number
  ): Promise<ApiResult<Record<string, unknown>[]>> {
    const { data } = await easelClient.list<Record<string, unknown>>("studio_publish_logs", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
      limit,
    });
    return { data: data || [], error: null };
  },

  async createExportJob(input: CreateExportJobInput): Promise<ApiResult<ExportJob>> {
    if (easelApiConfig.isExportRenderingHttp) {
      try {
        const response = await apiFetch<{ data: ExportJobWire | null; error: string | null }>("/v1/exports", {
          method: "POST",
          body: input,
        });
        return response.data ? { data: mapExportJob(response.data), error: response.error } : { data: null, error: response.error || "Could not create export job." };
      } catch {
        return { data: null, error: "Could not create export job." };
      }
    }
    return { data: null, error: "Could not create export job." };
  },

  async getExportJob(id: string): Promise<ApiResult<ExportJob>> {
    if (easelApiConfig.isExportRenderingHttp) {
      try {
        const response = await apiFetch<{ data: ExportJobWire | null; error: string | null }>(`/v1/exports/${id}`);
        return response.data ? { data: mapExportJob(response.data), error: response.error } : { data: null, error: response.error || "Could not load export job." };
      } catch {
        return { data: null, error: "Could not load export job." };
      }
    }
    return { data: null, error: "Could not load export job." };
  },

  async listExportJobs(input: ListExportJobsInput = {}): Promise<ListExportJobsResult> {
    if (easelApiConfig.isExportRenderingHttp) {
      const params = new URLSearchParams();
      if (input.organizationId !== undefined) params.set("organizationId", String(input.organizationId));
      if (input.assetId !== undefined) params.set("assetId", String(input.assetId));
      if (input.status) params.set("status", input.status);
      if (input.type) params.set("type", input.type);
      if (input.limit !== undefined) params.set("limit", String(input.limit));
      if (input.offset !== undefined) params.set("offset", String(input.offset));

      try {
        const qs = params.toString();
        const response = await apiFetch<{ data: ExportJobWire[]; error: string | null; count?: number }>(
          `/v1/exports${qs ? `?${qs}` : ""}`
        );
        return {
          data: (response.data || []).map(mapExportJob),
          error: response.error,
          count: response.count,
        };
      } catch {
        return { data: [], error: "Could not load export jobs.", count: 0 };
      }
    }
    return { data: [], error: null, count: 0 };
  },

  async cancelExportJob(id: string): Promise<ApiResult<{ success: boolean }>> {
    if (easelApiConfig.isExportRenderingHttp) {
      try {
        return await apiFetch<{ data: { success: boolean } | null; error: string | null }>(`/v1/exports/${id}/cancel`, {
          method: "POST",
        });
      } catch {
        return { data: null, error: "Could not cancel export job." };
      }
    }
    return { data: { success: false }, error: null };
  },

  async retryExportJob(id: string): Promise<ApiResult<{ success: boolean }>> {
    if (easelApiConfig.isExportRenderingHttp) {
      try {
        return await apiFetch<{ data: { success: boolean } | null; error: string | null }>(`/v1/exports/${id}/retry`, {
          method: "POST",
        });
      } catch {
        return { data: null, error: "Could not retry export job." };
      }
    }
    return { data: { success: false }, error: null };
  },

  async getExportDownloadUrl(id: string): Promise<ApiResult<DownloadUrlPayload>> {
    if (easelApiConfig.isExportRenderingHttp) {
      try {
        return await apiFetch<{ data: DownloadUrlPayload | null; error: string | null }>(`/v1/exports/${id}/download`);
      } catch {
        return { data: null, error: "Could not load export download URL." };
      }
    }
    return { data: null, error: "Could not load export download URL." };
  },

  async getExportMetadata(id: string): Promise<ApiResult<ExportJob>> {
    return this.getExportJob(id);
  },
};
