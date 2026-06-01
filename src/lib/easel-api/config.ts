const DEFAULT_PROD_APP_URL = "https://app.easelmode.com";
const DEFAULT_PROD_API_URL = "https://api.easelmode.com";
const DEFAULT_LOCAL_APP_URL = "http://localhost:3000";
const DEFAULT_LOCAL_API_URL = "http://localhost:4000";

function isLocalHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0";
}

function defaultAppUrl(): string {
  if (typeof window === "undefined") return DEFAULT_LOCAL_APP_URL;
  return isLocalHostname(window.location.hostname) ? DEFAULT_LOCAL_APP_URL : DEFAULT_PROD_APP_URL;
}

function defaultApiUrl(): string {
  if (typeof window === "undefined") return DEFAULT_LOCAL_API_URL;
  return isLocalHostname(window.location.hostname) ? DEFAULT_LOCAL_API_URL : DEFAULT_PROD_API_URL;
}

export const easelApiConfig = {
  appUrl: import.meta.env.VITE_EASEL_APP_URL || defaultAppUrl(),
  apiBaseUrl: import.meta.env.VITE_EASEL_API_BASE_URL || defaultApiUrl(),
  transport: "http",
  isHttpTransport: true,
  isSupabaseTransport: false,

  // All services are forced to HTTP — no Supabase product-table access.
  organizationsTransport: "http",
  isOrganizationsHttp: true,
  brandsTransport: "http",
  isBrandsHttp: true,
  brandSourcesTransport: "http",
  isBrandSourcesHttp: true,
  assetsTransport: "http",
  isAssetsHttp: true,
  designSchoolsTransport: "http",
  isDesignSchoolsHttp: true,
  templatesTransport: "http",
  isTemplatesHttp: true,
  enableOfflineTemplateFallback: false,
  specimensTransport: "http",
  isSpecimensHttp: true,
  campaignsTransport: "http",
  isCampaignsHttp: true,
  generationJobsTransport: "http",
  isGenerationJobsHttp: true,
  reviewQueueTransport: "http",
  isReviewQueueHttp: true,
  exportsTransport: "http",
  isExportsHttp: true,
  exportRenderingTransport: "http",
  isExportRenderingHttp: true,
  sourceSyncJobsTransport: "http",
  isSourceSyncJobsHttp: true,
  dnaJobsTransport: "http",
  isDnaJobsHttp: true,
  specimenBatchJobsTransport: "http",
  isSpecimenBatchJobsHttp: true,
  campaignGenerationJobsTransport: "http",
  isCampaignGenerationJobsHttp: true,
  artworkGenerationJobsTransport: "http",
  isArtworkGenerationJobsHttp: true,
  artDirectionTransport: "http",
  isArtDirectionHttp: true,
};
