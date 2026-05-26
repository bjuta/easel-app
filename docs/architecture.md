# Easel Option C Architecture

## Monorepo layout (current)

- `apps/web`: React + Vite frontend application (all active app source is here).
- `apps/api`: TypeScript Express API service with `/health` endpoint.
- `apps/worker`: TypeScript worker process skeleton (idle heartbeat only; no production jobs).
- `apps/wordpress-bridge`: WordPress bridge/plugin scaffold.
- `packages/*`: shared libraries (`shared`, `schemas`, `design-engine`, `design-corpus`, `ui`).
- `supabase/functions/*`: legacy Supabase Edge Functions pending migration/deprecation planning.
- `docs/*`: architecture, migration, deployment, and phase planning documentation.

## Root-level ownership policy

Keep files at repository root only when they are monorepo-wide:

- `package.json`: workspace declarations and cross-workspace scripts.
- `.gitignore`: repository-wide ignores and secret-protection defaults.
- `.env.example`: shared template for local env setup.
- `tsconfig.json`: monorepo TypeScript project references.

No active React app source remains at root; web source-of-truth is `apps/web`.

## Supabase function migration audit

| Function | Recommended target | Rationale |
|---|---|---|
| `ai-proxy` | `apps/api` | Request/response HTTP proxy behavior should live in API gateway service. |
| `check-connector-health` | `apps/worker` | Background health checks and polling workflows fit worker cadence. |
| `create-lemon-squeezy-checkout` | `apps/api` | Checkout session creation is synchronous API business logic. |
| `create-stripe-checkout` | `apps/api` | Checkout initiation should remain an API endpoint. |
| `fetch-wakilisha` | `apps/worker` | External ingestion/fetch jobs are worker-oriented. |
| `generate-invoice` | `apps/worker` | Potentially long-running document generation is best async. |
| `get-review-request` | `apps/api` | Read/query endpoint behavior maps to API service. |
| `manage-ai-settings` | `apps/api` | Settings CRUD belongs to API surface. |
| `process-brand-files` | `apps/worker` | File processing pipeline should run off the request path. |
| `process-csv` | `apps/worker` | Batch parsing/processing jobs are worker tasks. |
| `process-email-digest` | `apps/worker` | Scheduled digest generation/sending is async background work. |
| `publish-asset` | `apps/worker` | Publication workflows often involve retries and async side effects. |
| `render-asset-svg` | `apps/worker` | Rendering/transcoding workloads are asynchronous compute tasks. |
| `run-golden-set` | `apps/worker` | Batch evaluation/quality runs are worker jobs. |
| `scrape-website` | `apps/worker` | Scraping should be isolated as background processing. |
| `scrape-wordpress` | `apps/worker` | Integration scraping/sync pipeline is worker-owned. |
| `send-webhook` | `apps/worker` | Reliable outbound delivery with retry semantics fits worker. |
| `submit-review` | `apps/api` | User-triggered submission flow should be API endpoint logic. |

> Note: This audit is intentionally non-destructive. Supabase functions should be removed only after equivalent API/worker flows are implemented and validated.
