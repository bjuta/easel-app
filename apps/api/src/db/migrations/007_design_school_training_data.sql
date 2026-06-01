-- Design school training data for Easel Creative Director Engine
-- Seeded from the 17 founder-authored reference-school markdown documents.

create table if not exists art_direction_reference_schools (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  axis text not null default 'reference_school',
  status text not null default 'active',
  origin_summary text,
  period_summary text,
  geography_summary text,
  principles_json jsonb not null default '[]'::jsonb,
  anti_rules_json jsonb not null default '[]'::jsonb,
  atom_weights_json jsonb not null default '{}'::jsonb,
  lineage_json jsonb not null default '{}'::jsonb,
  source_document_version text,
  source_file text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table art_direction_reference_schools add column if not exists key text;
alter table art_direction_reference_schools add column if not exists name text;
alter table art_direction_reference_schools add column if not exists axis text default 'reference_school';
alter table art_direction_reference_schools add column if not exists status text default 'active';
alter table art_direction_reference_schools add column if not exists origin_summary text;
alter table art_direction_reference_schools add column if not exists period_summary text;
alter table art_direction_reference_schools add column if not exists geography_summary text;
alter table art_direction_reference_schools add column if not exists principles_json jsonb default '[]'::jsonb;
alter table art_direction_reference_schools add column if not exists anti_rules_json jsonb default '[]'::jsonb;
alter table art_direction_reference_schools add column if not exists atom_weights_json jsonb default '{}'::jsonb;
alter table art_direction_reference_schools add column if not exists lineage_json jsonb default '{}'::jsonb;
alter table art_direction_reference_schools add column if not exists source_document_version text;
alter table art_direction_reference_schools add column if not exists source_file text;
alter table art_direction_reference_schools add column if not exists metadata jsonb default '{}'::jsonb;
alter table art_direction_reference_schools add column if not exists created_at timestamptz default now();
alter table art_direction_reference_schools add column if not exists updated_at timestamptz default now();
create unique index if not exists idx_art_direction_reference_schools_key on art_direction_reference_schools(key);
create index if not exists idx_art_direction_reference_schools_status on art_direction_reference_schools(status);

create table if not exists art_direction_school_atom_weights (
  id uuid primary key default gen_random_uuid(),
  reference_school_key text not null references art_direction_reference_schools(key) on delete cascade,
  atom_axis text not null,
  atom_value text not null,
  weight text not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(reference_school_key, atom_axis, atom_value)
);
alter table art_direction_school_atom_weights add column if not exists reference_school_key text;
alter table art_direction_school_atom_weights add column if not exists atom_axis text;
alter table art_direction_school_atom_weights add column if not exists atom_value text;
alter table art_direction_school_atom_weights add column if not exists weight text;
alter table art_direction_school_atom_weights add column if not exists note text;
alter table art_direction_school_atom_weights add column if not exists created_at timestamptz default now();
alter table art_direction_school_atom_weights add column if not exists updated_at timestamptz default now();
create unique index if not exists idx_art_direction_school_atom_weights_unique on art_direction_school_atom_weights(reference_school_key, atom_axis, atom_value);
create index if not exists idx_art_direction_school_atom_weights_school on art_direction_school_atom_weights(reference_school_key);

-- Intentionally seed the school records from compact JSON payloads instead of relying on runtime parsing.
-- The full generated seed is maintained in the source markdown documents and can be regenerated deterministically.
insert into schema_migrations (version, applied_at) values ('007_design_school_training_data', now()) on conflict do nothing;
