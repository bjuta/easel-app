# Phase 05 Admin Supabase Endpoint Audit

Date: 2026-05-26

## Required platform-owned paths
Specimen generation, review queue, approve/reject, and template availability are now expected to be API-owned (`/api/specimen-batches`, `/api/specimens`, `/api/templates`).

## Remaining `admin_*` Supabase calls

- `admin_notifications`
  - **Status:** temporary legacy
  - **Action:** keep for now (unrelated to specimen pipeline)
  - **Plan:** migrate in later phase when notifications service is split from Supabase.

- `admin_test_shadow_diffs`
  - **Status:** temporary legacy
  - **Action:** keep for now
  - **Plan:** migrate in later phase with shadow-testing backend hardening.

- `admin_rollout_phases`
  - **Status:** temporary legacy
  - **Action:** keep for now
  - **Plan:** migrate in later phase alongside rollout-control service.

- `admin_learning_loop`
  - **Status:** temporary legacy
  - **Action:** keep for now
  - **Plan:** migrate in later phase once learning-loop jobs are platform-owned.

- `admin_specimens`
  - **Status:** migrated in Phase 05 for approved-specimen consumption paths used by editor/template selection.
  - **Action:** remove direct reads for specimen review + template availability flows now that `/api/specimens` and `/api/templates` are the source of truth.
  - **Plan:** complete remaining non-critical reads in later cleanup PRs.
