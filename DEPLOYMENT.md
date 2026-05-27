# Easel Deployment Guide: HTTP Cutover + AWS Staging

## Scope
This phase is deployment/configuration/rollback readiness for staging and productionization. It does **not** remove Supabase/local/legacy fallbacks.

## Local development
- Install dependencies: `pnpm install`
- Run dev server: `pnpm run dev`
- Type-check: `pnpm run type-check`
- Build: `pnpm run build`

Build output remains `out/`.

## Staging target architecture
- Frontend: `https://app.easelmode.com` (static Vite output from `out/`)
- API: `https://api.easelmode.com` (`/v1/*` HTTP endpoints)
- Workers: generation, exports, source sync, DNA suggestions, specimen batch jobs
- Storage: private object storage with signed URLs only
- Auth: frontend sends user context; API validates authorization
- Security: no service-role keys or private infrastructure secrets in frontend

## Environment variables

### Required base environment
```env
VITE_EASEL_API_BASE_URL=https://api.easelmode.com
VITE_EASEL_API_TRANSPORT=supabase
```

### Transport flag matrix

| Service | Flag | Allowed modes | Default | Staging wave 1 | Wave 2 | Wave 3 |
|---|---|---|---|---|---|---|
| Organizations | `VITE_EASEL_ORGANIZATIONS_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Brands | `VITE_EASEL_BRANDS_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Brand Sources | `VITE_EASEL_BRAND_SOURCES_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Assets | `VITE_EASEL_ASSETS_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Design Schools | `VITE_EASEL_DESIGN_SCHOOLS_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Templates | `VITE_EASEL_TEMPLATES_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Specimens | `VITE_EASEL_SPECIMENS_TRANSPORT` | `supabase/http` | `supabase` | `http` | `http` | `http` |
| Campaigns | `VITE_EASEL_CAMPAIGNS_TRANSPORT` | `supabase/http` | `supabase` | `supabase` | `http` | `http` |
| Generation Jobs | `VITE_EASEL_GENERATION_JOBS_TRANSPORT` | `supabase/http` | `supabase` | `supabase` | `http` | `http` |
| Review Queue | `VITE_EASEL_REVIEW_QUEUE_TRANSPORT` | `supabase/http` | `supabase` | `supabase` | `http` | `http` |
| Exports | `VITE_EASEL_EXPORTS_TRANSPORT` | `supabase/http` | `supabase` | `supabase` | `http` | `http` |
| Export Rendering | `VITE_EASEL_EXPORT_RENDERING_TRANSPORT` | `local/http` | `local` | `local` | `local` | `http` |
| Source Sync Jobs | `VITE_EASEL_SOURCE_SYNC_JOBS_TRANSPORT` | `legacy/http` | `legacy` | `legacy` | `legacy` | `http` |
| DNA Jobs | `VITE_EASEL_DNA_JOBS_TRANSPORT` | `legacy/http` | `legacy` | `legacy` | `legacy` | `http` |
| Specimen Batch Jobs | `VITE_EASEL_SPECIMEN_BATCH_JOBS_TRANSPORT` | `legacy/http` | `legacy` | `legacy` | `legacy` | `http` |
| Campaign Generation Jobs | `VITE_EASEL_CAMPAIGN_GENERATION_JOBS_TRANSPORT` | `legacy/http` | `legacy` | `legacy` | `legacy` | `legacy` |
| Artwork Generation Jobs | `VITE_EASEL_ARTWORK_GENERATION_JOBS_TRANSPORT` | `legacy/http` | `legacy` | `legacy` | `legacy` | `legacy` |

## Staging rollout waves

### Wave 1 (low-risk HTTP services)
Enable only:
- organizations, brands, brand-sources, assets, design-schools, templates, specimens

Keep workflow/job transports on fallback defaults.

### Wave 2 (workflow services)
Enable:
- campaigns, review queue, generation jobs, exports

Keep export rendering local.

### Wave 3 (job-backed actions)
Enable:
- export rendering, source sync jobs, DNA jobs, specimen batch jobs

Keep campaign/artwork generation jobs legacy until top-level wrappers are implemented.

## API endpoint readiness checklist
Only flip a flag after corresponding `/v1/*` endpoints are available for that service (organizations, brands, brand sources, assets incl. upload URL, design schools, templates, specimens, campaigns incl. brief patch, generation jobs, review queue incl. transitions/comments, exports incl. download/cancel/retry, heavy jobs).

## CORS and auth assumptions
- Allow `https://app.easelmode.com` origin
- Support OPTIONS preflight
- Allow headers: `Content-Type`, `Authorization`, `X-Organization-ID`, `X-Request-ID`
- Frontend never ships service-role keys or private infra credentials

## Rollback plan
Rollback is per-service through env flags. Examples:
```env
VITE_EASEL_ASSETS_TRANSPORT=supabase
VITE_EASEL_CAMPAIGNS_TRANSPORT=supabase
VITE_EASEL_EXPORT_RENDERING_TRANSPORT=local
VITE_EASEL_SPECIMEN_BATCH_JOBS_TRANSPORT=legacy
```

## Smoke test checklist (staging)
1. App loads at `app.easelmode.com`
2. User can enter app
3. Admin API diagnostics panel loads
4. Base URL resolves to `api.easelmode.com`
5. Organizations list/read works
6. Brand config/rulebook works
7. Brand Sources list/read works
8. Assets list/read works
9. Design schools load
10. Template families load
11. Specimens load
12. Campaigns list/read/brief save works
13. Review queue list/read works
14. Export local mode works
15. Export HTTP mode creates job only when enabled
16. No service secrets in source/storage/network/env output

## Observability expectations
Request diagnostics should capture:
- request id
- service name
- transport mode
- endpoint
- status code
- duration
- error message
- organization id (if safe)

Never log auth tokens, private payloads, secrets, or file contents.

## Known deferred work
- Campaign generation jobs remain legacy until concrete top-level methods exist.
- Artwork generation jobs remain legacy until concrete top-level methods exist.
- Supabase fallback removal is deferred.

## Phase 4 staging API shell deployment (Wave 1 only)

This section deploys only the API shell + Wave 1 list endpoints to `https://api.easelmode.com`.

### Recommended first host: Render (Node 22 web service)
1. Create a **Web Service** from this repo.
2. Runtime: **Node 22**.
3. Build command:
   ```bash
   pnpm install && pnpm --filter @easel/api build
   ```
4. Start command:
   ```bash
   pnpm --filter @easel/api start
   ```
5. Environment variables:
   ```env
   NODE_ENV=staging
   API_PORT=8787
   API_BASE_URL=https://api.easelmode.com
   API_ALLOWED_ORIGINS=https://app.easelmode.com,<staging frontend URL>
   AUTH_REQUIRED=false
   DATABASE_URL=
   STORAGE_BUCKET=
   STORAGE_REGION=
   STORAGE_ENDPOINT=
   QUEUE_URL=
   ```
6. Domain mapping: attach `api.easelmode.com` to the service and point DNS CNAME to the Render target.

### Required API validation
Use the smoke script:
```bash
./scripts/staging-api-smoke.sh https://api.easelmode.com
```

Or run manually:
```bash
curl -i https://api.easelmode.com/health
curl -i https://api.easelmode.com/v1/health
curl -i https://api.easelmode.com/v1/diagnostics
curl -i https://api.easelmode.com/v1/organizations
curl -i "https://api.easelmode.com/v1/brands?organizationId=test-org"
curl -i "https://api.easelmode.com/v1/assets?organizationId=test-org"
curl -i "https://api.easelmode.com/v1/design-schools"
curl -i "https://api.easelmode.com/v1/templates/families?organizationId=test-org"
curl -i "https://api.easelmode.com/v1/specimens?organizationId=test-org"
```

### Frontend staging config for Wave 1
```env
VITE_EASEL_API_BASE_URL=https://api.easelmode.com
VITE_EASEL_ORGANIZATIONS_TRANSPORT=http
VITE_EASEL_BRANDS_TRANSPORT=http
VITE_EASEL_BRAND_SOURCES_TRANSPORT=http
VITE_EASEL_ASSETS_TRANSPORT=http
VITE_EASEL_DESIGN_SCHOOLS_TRANSPORT=http
VITE_EASEL_TEMPLATES_TRANSPORT=http
VITE_EASEL_SPECIMENS_TRANSPORT=http
```
Keep Wave 2/3 transports on fallback defaults.
