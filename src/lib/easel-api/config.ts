export const easelApiConfig = {
  appUrl: import.meta.env.VITE_EASEL_APP_URL || "http://localhost:3000",
  apiBaseUrl: import.meta.env.VITE_EASEL_API_BASE_URL || "http://localhost:4000",
  transport: "http",
  isHttpTransport: true,
  isSupabaseTransport: false,

  // Per-service transport flags — "http" to route to external API, default "supabase"
  organizationsTransport:
    import.meta.env.VITE_EASEL_ORGANIZATIONS_TRANSPORT ||
    import.meta.env.VITE_EASEL_API_TRANSPORT ||
    "supabase",
  isOrganizationsHttp: true, // FORCED: Organizations must always use HTTP API, never Supabase
  brandsTransport: "http",
  isBrandsHttp: true,
  brandSourcesTransport: "http",
  isBrandSourcesHttp: true,
  assetsTransport: "http",
  isAssetsHttp: true,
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
  campaignsTransport: "http",
  isCampaignsHttp: true,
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
