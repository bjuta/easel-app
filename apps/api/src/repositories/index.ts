import { BasicEntity, Brand, Organization } from './wave1-types.js';
import { createRepository, memoryStore, Repo } from './repository-provider.js';

export type Wave1Repositories = {
  organizations: Repo<Organization>;
  brands: Repo<Brand>;
  assets: Repo<BasicEntity>;
  assetFolders: Repo<BasicEntity>;
  connectors: Repo<BasicEntity>;
  sourcePacks: Repo<BasicEntity>;
  designSchools: Repo<BasicEntity>;
  templateFamilies: Repo<BasicEntity>;
  templates: Repo<BasicEntity>;
  specimens: Repo<BasicEntity>;
  // Studio entities
  brandConfigs: Repo<BasicEntity>;
  brandRulebooks: Repo<BasicEntity>;
  brandAssetPacks: Repo<BasicEntity>;
  assetVersions: Repo<BasicEntity>;
  mediaAssets: Repo<BasicEntity>;
  assetPacks: Repo<BasicEntity>;
  campaigns: Repo<BasicEntity>;
  campaignBeliefPaths: Repo<BasicEntity>;
  campaignCTAs: Repo<BasicEntity>;
  campaignStrategyNodes: Repo<BasicEntity>;
  campaignStrategyEdges: Repo<BasicEntity>;
  campaignMessagePillars: Repo<BasicEntity>;
  campaignMessageRules: Repo<BasicEntity>;
  studioConnectors: Repo<BasicEntity>;
  studioSourcePacks: Repo<BasicEntity>;
  sourceAssets: Repo<BasicEntity>;
  sourceEntities: Repo<BasicEntity>;
  sourceClaims: Repo<BasicEntity>;
  dnaSuggestions: Repo<BasicEntity>;
  syncRuns: Repo<BasicEntity>;
  readinessDimensions: Repo<BasicEntity>;
  notifications: Repo<BasicEntity>;
  notificationSettings: Repo<BasicEntity>;
  notificationCampaignFilters: Repo<BasicEntity>;
  emailDigestQueue: Repo<BasicEntity>;
  workflowRules: Repo<BasicEntity>;
  workflowExecutions: Repo<BasicEntity>;
  scheduledJobs: Repo<BasicEntity>;
  contentCalendarEvents: Repo<BasicEntity>;
  briefRequests: Repo<BasicEntity>;
  formatVariants: Repo<BasicEntity>;
  plugins: Repo<BasicEntity>;
  orgPolicies: Repo<BasicEntity>;
  auditLog: Repo<BasicEntity>;
  approvalRequests: Repo<BasicEntity>;
  approvalComments: Repo<BasicEntity>;
  canvasComments: Repo<BasicEntity>;
  performanceMetrics: Repo<BasicEntity>;
  publishConnectors: Repo<BasicEntity>;
  publishLogs: Repo<BasicEntity>;
  analyticsEvents: Repo<BasicEntity>;
  // Art Direction
  brandDesignSystems: Repo<BasicEntity>;
  researchPacks: Repo<BasicEntity>;
  artDirectionReviews: Repo<BasicEntity>;
  // Activation Knowledge
  activationLogs: Repo<BasicEntity>;
  artDirectionRefSchools: Repo<BasicEntity>;
  artDirectionSurfaceSystems: Repo<BasicEntity>;
  artDirectionTaxonomies: Repo<BasicEntity>;
  artDirectionSpecimens: Repo<BasicEntity>;
  artDirectionConstitutions: Repo<BasicEntity>;
  artDirectionSchemas: Repo<BasicEntity>;
  artDirectionExamples: Repo<BasicEntity>;
  // Template Family Drafts
  templateFamilyDrafts: Repo<BasicEntity>;
  // Promoted Template Families
  promotedTemplateFamilies: Repo<BasicEntity>;
  // Admin Console
  adminSettings: Repo<BasicEntity>;
  adminSettingsAudit: Repo<BasicEntity>;
  adminNotifications: Repo<BasicEntity>;
  adminLearningLoop: Repo<BasicEntity>;
  adminRolloutPhases: Repo<BasicEntity>;
  adminLibraryVersions: Repo<BasicEntity>;
  adminSpecimens: Repo<BasicEntity>;
  adminTestHarness: Repo<BasicEntity>;
  adminTestReviews: Repo<BasicEntity>;
  adminTestShadowDiffs: Repo<BasicEntity>;
  adminDisciplines: Repo<BasicEntity>;
  adminMatrixRows: Repo<BasicEntity>;
  adminLibraryAtoms: Repo<BasicEntity>;
  adminGoldenSetRuns: Repo<BasicEntity>;
  // CMS
  cmsSiteSettings: Repo<BasicEntity>;
  cmsPages: Repo<BasicEntity>;
  cmsArticles: Repo<BasicEntity>;
  cmsArticleCategories: Repo<BasicEntity>;
  // Support
  supportTickets: Repo<BasicEntity>;
  supportAvoidedTickets: Repo<BasicEntity>;
  // Payments
  paymentProviders: Repo<BasicEntity>;
  // Profiles
  profiles: Repo<BasicEntity>;
  // Invites / Onboarding
  orgInvites: Repo<BasicEntity>;
  onboardingChecklists: Repo<BasicEntity>;
  // QA
  canvasQaRuns: Repo<BasicEntity>;
  // Canvas Template Instances
  canvasTemplateInstances: Repo<BasicEntity>;
  // Canvas Instance Versions
  canvasInstanceVersions: Repo<BasicEntity>;
};

let cached: Wave1Repositories | null = null;

export async function getWave1Repositories(): Promise<Wave1Repositories> {
  if (cached) return cached;

  const repos: Wave1Repositories = {
    organizations: await createRepository<Organization>('organizations', memoryStore.organizations),
    brands: await createRepository<Brand>('brands', memoryStore.brands),
    assets: await createRepository<BasicEntity>('assets', memoryStore.assets),
    assetFolders: await createRepository<BasicEntity>('asset_folders', memoryStore.assetFolders),
    connectors: await createRepository<BasicEntity>('brand_sources', memoryStore.connectors),
    sourcePacks: await createRepository<BasicEntity>('brand_sources', memoryStore.sourcePacks),
    designSchools: await createRepository<BasicEntity>('design_schools', memoryStore.designSchools),
    templateFamilies: await createRepository<BasicEntity>('template_families', memoryStore.templateFamilies),
    templates: await createRepository<BasicEntity>('templates', new Map()),
    specimens: await createRepository<BasicEntity>('specimens', memoryStore.specimens),
    // Studio
    brandConfigs: await createRepository<BasicEntity>('studio_brand_configs', new Map()),
    brandRulebooks: await createRepository<BasicEntity>('studio_brand_rulebooks', new Map()),
    brandAssetPacks: await createRepository<BasicEntity>('studio_brand_asset_packs', new Map()),
    assetVersions: await createRepository<BasicEntity>('studio_asset_versions', new Map()),
    mediaAssets: await createRepository<BasicEntity>('studio_media_assets', new Map()),
    assetPacks: await createRepository<BasicEntity>('studio_asset_packs', new Map()),
    campaigns: await createRepository<BasicEntity>('studio_campaigns', new Map()),
    campaignBeliefPaths: await createRepository<BasicEntity>('studio_campaign_belief_paths', new Map()),
    campaignCTAs: await createRepository<BasicEntity>('studio_campaign_ctas', new Map()),
    campaignStrategyNodes: await createRepository<BasicEntity>('studio_campaign_strategy_nodes', new Map()),
    campaignStrategyEdges: await createRepository<BasicEntity>('studio_campaign_strategy_edges', new Map()),
    campaignMessagePillars: await createRepository<BasicEntity>('studio_campaign_message_pillars', new Map()),
    campaignMessageRules: await createRepository<BasicEntity>('studio_campaign_message_rules', new Map()),
    studioConnectors: await createRepository<BasicEntity>('studio_connectors', new Map()),
    studioSourcePacks: await createRepository<BasicEntity>('studio_source_packs', new Map()),
    sourceAssets: await createRepository<BasicEntity>('studio_source_assets', new Map()),
    sourceEntities: await createRepository<BasicEntity>('studio_source_entities', new Map()),
    sourceClaims: await createRepository<BasicEntity>('studio_source_claims', new Map()),
    dnaSuggestions: await createRepository<BasicEntity>('studio_dna_suggestions', new Map()),
    syncRuns: await createRepository<BasicEntity>('studio_sync_runs', new Map()),
    readinessDimensions: await createRepository<BasicEntity>('studio_readiness_dimensions', new Map()),
    notifications: await createRepository<BasicEntity>('studio_notifications', new Map()),
    notificationSettings: await createRepository<BasicEntity>('studio_notification_settings', new Map()),
    notificationCampaignFilters: await createRepository<BasicEntity>('studio_notification_campaign_filters', new Map()),
    emailDigestQueue: await createRepository<BasicEntity>('studio_email_digest_queue', new Map()),
    workflowRules: await createRepository<BasicEntity>('studio_workflow_rules', new Map()),
    workflowExecutions: await createRepository<BasicEntity>('studio_workflow_executions', new Map()),
    scheduledJobs: await createRepository<BasicEntity>('studio_scheduled_jobs', new Map()),
    contentCalendarEvents: await createRepository<BasicEntity>('studio_content_calendar_events', new Map()),
    briefRequests: await createRepository<BasicEntity>('studio_brief_requests', new Map()),
    formatVariants: await createRepository<BasicEntity>('studio_format_variants', new Map()),
    plugins: await createRepository<BasicEntity>('studio_plugins', new Map()),
    orgPolicies: await createRepository<BasicEntity>('studio_org_policies', new Map()),
    auditLog: await createRepository<BasicEntity>('studio_audit_log', new Map()),
    approvalRequests: await createRepository<BasicEntity>('studio_approval_requests', new Map()),
    approvalComments: await createRepository<BasicEntity>('studio_approval_comments', new Map()),
    canvasComments: await createRepository<BasicEntity>('studio_canvas_comments', new Map()),
    performanceMetrics: await createRepository<BasicEntity>('studio_performance_metrics', new Map()),
    publishConnectors: await createRepository<BasicEntity>('studio_publish_connectors', new Map()),
    publishLogs: await createRepository<BasicEntity>('studio_publish_logs', new Map()),
    analyticsEvents: await createRepository<BasicEntity>('studio_analytics_events', new Map()),
    // Art Direction
    brandDesignSystems: await createRepository<BasicEntity>('studio_brand_design_systems', new Map()),
    researchPacks: await createRepository<BasicEntity>('studio_research_packs', new Map()),
    artDirectionReviews: await createRepository<BasicEntity>('studio_art_direction_reviews', new Map()),
    // Activation Knowledge
    activationLogs: await createRepository<BasicEntity>('art_direction_activation_logs', new Map()),
    artDirectionRefSchools: await createRepository<BasicEntity>('art_direction_reference_schools', new Map()),
    artDirectionSurfaceSystems: await createRepository<BasicEntity>('art_direction_surface_systems', new Map()),
    artDirectionTaxonomies: await createRepository<BasicEntity>('art_direction_taxonomies', new Map()),
    artDirectionSpecimens: await createRepository<BasicEntity>('art_direction_specimens', new Map()),
    artDirectionConstitutions: await createRepository<BasicEntity>('art_direction_constitutions', new Map()),
    artDirectionSchemas: await createRepository<BasicEntity>('art_direction_schemas', new Map()),
    artDirectionExamples: await createRepository<BasicEntity>('art_direction_examples', new Map()),
    // Template Family Drafts
    templateFamilyDrafts: await createRepository<BasicEntity>('studio_template_family_drafts', new Map()),
    // Promoted Template Families
    promotedTemplateFamilies: await createRepository<BasicEntity>('studio_promoted_template_families', new Map()),
    // Admin
    adminSettings: await createRepository<BasicEntity>('admin_settings', new Map()),
    adminSettingsAudit: await createRepository<BasicEntity>('admin_settings_audit', new Map()),
    adminNotifications: await createRepository<BasicEntity>('admin_notifications', new Map()),
    adminLearningLoop: await createRepository<BasicEntity>('admin_learning_loop', new Map()),
    adminRolloutPhases: await createRepository<BasicEntity>('admin_rollout_phases', new Map()),
    adminLibraryVersions: await createRepository<BasicEntity>('admin_library_versions', new Map()),
    adminSpecimens: await createRepository<BasicEntity>('admin_specimens', new Map()),
    adminTestHarness: await createRepository<BasicEntity>('admin_test_harness', new Map()),
    adminTestReviews: await createRepository<BasicEntity>('admin_test_reviews', new Map()),
    adminTestShadowDiffs: await createRepository<BasicEntity>('admin_test_shadow_diffs', new Map()),
    adminDisciplines: await createRepository<BasicEntity>('admin_disciplines', new Map()),
    adminMatrixRows: await createRepository<BasicEntity>('admin_matrix_rows', new Map()),
    adminLibraryAtoms: await createRepository<BasicEntity>('admin_library_atoms', new Map()),
    adminGoldenSetRuns: await createRepository<BasicEntity>('admin_golden_set_runs', new Map()),
    // CMS
    cmsSiteSettings: await createRepository<BasicEntity>('cms_site_settings', new Map()),
    cmsPages: await createRepository<BasicEntity>('cms_pages', new Map()),
    cmsArticles: await createRepository<BasicEntity>('cms_articles', new Map()),
    cmsArticleCategories: await createRepository<BasicEntity>('cms_article_categories', new Map()),
    // Support
    supportTickets: await createRepository<BasicEntity>('support_tickets', new Map()),
    supportAvoidedTickets: await createRepository<BasicEntity>('support_avoided_tickets', new Map()),
    // Payments
    paymentProviders: await createRepository<BasicEntity>('payment_providers', new Map()),
    // Profiles
    profiles: await createRepository<BasicEntity>('profiles', new Map()),
    // Invites / Onboarding
    orgInvites: await createRepository<BasicEntity>('studio_organization_invites', new Map()),
    onboardingChecklists: await createRepository<BasicEntity>('studio_onboarding_checklists', new Map()),
    // QA
    canvasQaRuns: await createRepository<BasicEntity>('studio_canvas_qa_runs', new Map()),
    // Canvas Template Instances
    canvasTemplateInstances: await createRepository<BasicEntity>('studio_canvas_template_instances', new Map()),
    // Canvas Instance Versions
    canvasInstanceVersions: await createRepository<BasicEntity>('studio_canvas_instance_versions', new Map()),
  };

  cached = repos;
  return cached;
}