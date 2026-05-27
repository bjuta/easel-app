
const env = import.meta.env;

const normalizeTransport = (value: string | undefined, fallback: "supabase" | "http" | "legacy" | "local" = "supabase") => {
  if (!value) return fallback;
  const normalized = value.toLowerCase();
  if (["http", "supabase", "legacy", "local"].includes(normalized)) {
    return normalized;
  }
  return fallback;
};

const globalTransport = normalizeTransport(
  env.VITE_EASEL_API_TRANSPORT || env.VITE_EASEL_TRANSPORT,
  "supabase"
);
const organizationsTransport = normalizeTransport(
  env.VITE_EASEL_ORGANIZATIONS_TRANSPORT || env.VITE_EASEL_ORG_TRANSPORT || globalTransport,
  "supabase"
);

export const easelApiConfig = {
  appUrl: env.VITE_EASEL_APP_URL || "http://localhost:3000",
  apiBaseUrl: env.VITE_EASEL_API_BASE_URL || "https://api.easelmode.com",
  transport: globalTransport,
  isHttpTransport: globalTransport === "http",
  isSupabaseTransport: globalTransport === "supabase",

  authRequiredFrontend:
    env.VITE_EASEL_AUTH_REQUIRED_FRONTEND === "true",

  // Per-service transport flags — "http" to route to external API, default "supabase"
  organizationsTransport,
  isOrganizationsHttp: organizationsTransport === "http",
  brandsTransport:
    import.meta.env.VITE_EASEL_BRANDS_TRANSPORT || "supabase",
  isBrandsHttp:
    import.meta.env.VITE_EASEL_BRANDS_TRANSPORT === "http",
  brandSourcesTransport:
    import.meta.env.VITE_EASEL_BRAND_SOURCES_TRANSPORT || "supabase",
  isBrandSourcesHttp:
    import.meta.env.VITE_EASEL_BRAND_SOURCES_TRANSPORT === "http",
  assetsTransport: import.meta.env.VITE_EASEL_ASSETS_TRANSPORT || "supabase",
  isAssetsHttp: import.meta.env.VITE_EASEL_ASSETS_TRANSPORT === "http",
  designSchoolsTransport:
    import.meta.env.VITE_EASEL_DESIGN_SCHOOLS_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isDesignSchoolsHttp:
    (import.meta.env.VITE_EASEL_DESIGN_SCHOOLS_TRANSPORT ||
      import.meta.env.VITE_EASEL_API_TRANSPORT ||
      "supabase") === "http",
  templatesTransport:
    import.meta.env.VITE_EASEL_TEMPLATES_TRANSPORT || "supabase",
  isTemplatesHttp:
    import.meta.env.VITE_EASEL_TEMPLATES_TRANSPORT === "http",
  specimensTransport:
    import.meta.env.VITE_EASEL_SPECIMENS_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isSpecimensHttp:
    (import.meta.env.VITE_EASEL_SPECIMENS_TRANSPORT ||
      import.meta.env.VITE_EASEL_API_TRANSPORT ||
      "supabase") === "http",
  campaignsTransport:
    import.meta.env.VITE_EASEL_CAMPAIGNS_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isCampaignsHttp:
    (import.meta.env.VITE_EASEL_CAMPAIGNS_TRANSPORT ||
      import.meta.env.VITE_EASEL_API_TRANSPORT ||
      "supabase") === "http",
  generationJobsTransport:
    import.meta.env.VITE_EASEL_GENERATION_JOBS_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isGenerationJobsHttp:
    (import.meta.env.VITE_EASEL_GENERATION_JOBS_TRANSPORT ||
      import.meta.env.VITE_EASEL_API_TRANSPORT ||
      "supabase") === "http",
  reviewQueueTransport:
    import.meta.env.VITE_EASEL_REVIEW_QUEUE_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isReviewQueueHttp:
    (import.meta.env.VITE_EASEL_REVIEW_QUEUE_TRANSPORT ||
      import.meta.env.VITE_EASEL_API_TRANSPORT ||
      "supabase") === "http",
  exportsTransport:
    import.meta.env.VITE_EASEL_EXPORTS_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isExportsHttp:
    (import.meta.env.VITE_EASEL_EXPORTS_TRANSPORT ||
      import.meta.env.VITE_EASEL_API_TRANSPORT ||
      "supabase") === "http",
  exportRenderingTransport:
    import.meta.env.VITE_EASEL_EXPORT_RENDERING_TRANSPORT || "local",
  isExportRenderingHttp:
    (import.meta.env.VITE_EASEL_EXPORT_RENDERING_TRANSPORT || "local") === "http",
  sourceSyncJobsTransport:
    import.meta.env.VITE_EASEL_SOURCE_SYNC_JOBS_TRANSPORT || "legacy",
  isSourceSyncJobsHttp:
    (import.meta.env.VITE_EASEL_SOURCE_SYNC_JOBS_TRANSPORT || "legacy") === "http",
  dnaJobsTransport:
    import.meta.env.VITE_EASEL_DNA_JOBS_TRANSPORT || "legacy",
  isDnaJobsHttp:
    (import.meta.env.VITE_EASEL_DNA_JOBS_TRANSPORT || "legacy") === "http",
  specimenBatchJobsTransport:
    import.meta.env.VITE_EASEL_SPECIMEN_BATCH_JOBS_TRANSPORT || "legacy",
  isSpecimenBatchJobsHttp:
    (import.meta.env.VITE_EASEL_SPECIMEN_BATCH_JOBS_TRANSPORT || "legacy") === "http",
  campaignGenerationJobsTransport:
    import.meta.env.VITE_EASEL_CAMPAIGN_GENERATION_JOBS_TRANSPORT || "legacy",
  isCampaignGenerationJobsHttp:
    (import.meta.env.VITE_EASEL_CAMPAIGN_GENERATION_JOBS_TRANSPORT || "legacy") === "http",
  artworkGenerationJobsTransport:
    import.meta.env.VITE_EASEL_ARTWORK_GENERATION_JOBS_TRANSPORT || "legacy",
  isArtworkGenerationJobsHttp:
    (import.meta.env.VITE_EASEL_ARTWORK_GENERATION_JOBS_TRANSPORT || "legacy") === "http",
};
