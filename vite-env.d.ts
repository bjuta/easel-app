/// <reference types="vite/client" />

declare const __BASE_PATH__: string;
declare const __IS_PREVIEW__: boolean;
declare const __READDY_PROJECT_ID__: string;
declare const __READDY_VERSION_ID__: string;
declare const __READDY_AI_DOMAIN__: string;

interface ImportMetaEnv {
  readonly VITE_EASEL_APP_URL?: string;
  readonly VITE_EASEL_API_BASE_URL?: string;
  readonly VITE_EASEL_API_TRANSPORT?: string;
  readonly VITE_EASEL_ORGANIZATIONS_TRANSPORT?: string;
  readonly VITE_EASEL_BRANDS_TRANSPORT?: string;
  readonly VITE_EASEL_BRAND_SOURCES_TRANSPORT?: string;
  readonly VITE_EASEL_ASSETS_TRANSPORT?: string;
  readonly VITE_EASEL_DESIGN_SCHOOLS_TRANSPORT?: string;
  readonly VITE_EASEL_SPECIMENS_TRANSPORT?: string;
  readonly VITE_EASEL_CAMPAIGNS_TRANSPORT?: string;
  readonly VITE_EASEL_GENERATION_JOBS_TRANSPORT?: string;
  readonly VITE_EASEL_REVIEW_QUEUE_TRANSPORT?: string;
  readonly VITE_EASEL_EXPORTS_TRANSPORT?: string;
  readonly VITE_EASEL_EXPORT_RENDERING_TRANSPORT?: string;
  readonly VITE_EASEL_SOURCE_SYNC_JOBS_TRANSPORT?: string;
  readonly VITE_EASEL_DNA_JOBS_TRANSPORT?: string;
  readonly VITE_EASEL_SPECIMEN_BATCH_JOBS_TRANSPORT?: string;
  readonly VITE_EASEL_CAMPAIGN_GENERATION_JOBS_TRANSPORT?: string;
  readonly VITE_EASEL_ARTWORK_GENERATION_JOBS_TRANSPORT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
