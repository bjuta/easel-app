import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type { ExportOptions, ApiResult, CreateExportJobInput, ExportJob } from "./types";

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
  async createExportJob(input: CreateExportJobInput): Promise<ApiResult<ExportJob>> {
    try {
      const data = await apiFetch<ExportJob>("/v1/exports", {
        method: "POST",
        body: input,
      });
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Could not create export job." };
    }
  },

  async getExportJob(id: string): Promise<ApiResult<ExportJob>> {
    try {
      const data = await apiFetch<ExportJob>(`/v1/exports/${id}`);
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Could not load export status." };
    }
  },

  async getExportDownloadUrl(id: string): Promise<ApiResult<{ url: string }>> {
    try {
      const data = await apiFetch<{ url: string }>(`/v1/exports/${id}/download`);
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Could not load download URL." };
    }
  },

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

  canUseHttpExportRendering(): boolean {
    return easelApiConfig.isExportRenderingHttp;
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
};
