create table if not exists ai_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  created_by_user_id uuid not null,
  job_type text not null,
  status text not null default 'queued',
  provider_key text,
  model_key text,
  input_json jsonb not null default '{}'::jsonb,
  output_json jsonb,
  error_json jsonb,
  source_pack_id uuid null,
  specimen_id uuid null,
  asset_id uuid null,
  brand_id uuid null,
  created_at timestamptz not null default now(),
  started_at timestamptz null,
  finished_at timestamptz null
);

create index if not exists idx_ai_jobs_org on ai_jobs(organization_id);
create index if not exists idx_ai_jobs_status on ai_jobs(status);
create index if not exists idx_ai_jobs_type on ai_jobs(job_type);

create table if not exists ai_artifacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  ai_job_id uuid not null references ai_jobs(id) on delete cascade,
  artifact_type text not null,
  payload_json jsonb not null default '{}'::jsonb,
  review_status text not null default 'needs_review',
  provenance_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_artifacts_job on ai_artifacts(ai_job_id);
create index if not exists idx_ai_artifacts_org on ai_artifacts(organization_id);

create table if not exists ai_provider_audit (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid null,
  ai_job_id uuid null references ai_jobs(id) on delete set null,
  provider_key text not null,
  model_key text not null,
  operation text not null,
  input_token_count integer null,
  output_token_count integer null,
  latency_ms integer null,
  success boolean not null,
  error_code text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_provider_audit_job on ai_provider_audit(ai_job_id);
create index if not exists idx_ai_provider_audit_org on ai_provider_audit(organization_id);

insert into schema_migrations (version, applied_at) values ('006_ai_gateway', now()) on conflict do nothing;