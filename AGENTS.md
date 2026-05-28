# AGENTS.md — Easel Engineering Instructions

## Product state

Easel is live/staging with real auth, Postgres, S3, and organization-scoped data. Treat all changes as production-impacting.

## Non-negotiables

- Do not bypass auth.
- Do not reintroduce “Skip auth for QA.”
- Do not use Supabase product tables as source of truth.
- Supabase is auth-only.
- Easel API/Postgres is product-data source of truth.
- Do not create database schema at runtime.
- All schema changes require migrations.
- Do not expose product admin UI to non-product-admin users.
- Do not trust organizationId from the frontend without backend authorization.
- Do not commit UI/runtime changes without browser proof.
- If a rule blocks progress, stop and ask before breaking or revising it.

## Required checks before commit

Always run:

```bash
pnpm install
pnpm -s tsc --noEmit
pnpm run build
```

For API changes, also run:

```bash
pnpm --filter @easel/api type-check
pnpm --filter @easel/api build
```

For DB changes, add migrations under:

```txt
apps/api/src/db/migrations/
```

and verify migration status where DATABASE_URL is configured.

## Browser proof required

For changes touching UI, auth, routing, SessionProvider, StudioLayout, Organizations, Admin, API client, Supabase usage, or data loading:

1. Run production preview:

   ```bash
   pnpm run build
   pnpm run preview -- --host 0.0.0.0
   ```

2. Test affected routes in a browser.

3. Capture screenshots for:

   - 1440 desktop
   - 1024 tablet
   - 740 width
   - 390 mobile
   - 360 mobile

4. Inspect Console and Network.

5. Confirm no infinite fetch loops or console floods.

6. Confirm no legacy Supabase product-table calls are required in Studio shell or Organizations page.

## Supabase rule

Allowed Supabase usage:

- auth session
- login/signup
- token retrieval

Banned as product-data source:

- profiles
- studio_organization_members
- studio_organization_invites
- studio_onboarding_checklists
- studio_brand_configs
- studio_asset_packs
- studio_assets
- admin tables

Product data must go through Easel API services.

## Role model

Global product role comes from `/v1/me`:

- product_owner
- product_admin
- support_admin
- null

Organization role comes from `/v1/me.memberships`:

- owner
- admin
- designer
- editor
- reviewer
- viewer

Plan label is billing only and must not control authorization.

Admin UI is visible only when `/v1/me.isProductAdmin === true`.

## PR evidence

Every PR touching runtime/UI must include:

```txt
Commands run:
Routes tested:
Viewports tested:
Screenshots attached:
Console result:
Network result:
Supabase product-table calls remaining: yes/no
Known limitations:
```

If you cannot complete browser proof in Codex, do not commit. Ask for help or clarification first.
