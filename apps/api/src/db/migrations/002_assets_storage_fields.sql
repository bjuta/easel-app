alter table assets add column if not exists status text not null default 'pending_upload';
alter table assets add column if not exists deleted_at timestamptz;
create index if not exists idx_assets_status on assets(status);
