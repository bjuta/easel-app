# Easel API Shell (`@easel/api`)

Production-shaped backend API shell for `api.easelmode.com`.

## Local setup

1. Install dependencies:
   - `pnpm install`
2. Create environment variables (via shell or `.env`).
3. Run API locally:
   - `pnpm dev:api`
4. API listens on `http://localhost:8787` by default.

## Environment variables

Required baseline:

- `NODE_ENV=development|staging|production`
- `API_PORT=8787`
- `API_BASE_URL=https://api.easelmode.com`
- `API_ALLOWED_ORIGINS=http://localhost:3000,https://app.easelmode.com`
- `DATABASE_URL=`
- `STORAGE_BUCKET=`
- `STORAGE_REGION=`
- `STORAGE_ENDPOINT=`
- `QUEUE_URL=`
- `AUTH_REQUIRED=true`
- `SUPABASE_URL=`
- `SUPABASE_ANON_KEY=`
- `SUPABASE_JWT_SECRET=`

Validation rules:
- Non-development environments fail fast if required config is missing.
- Secret values are never emitted by diagnostics endpoints.

## Health endpoints

- `GET /health`
- `GET /v1/health`
- `GET /v1/diagnostics`

`/health` is liveness-only and does not depend on DB.
`/v1/diagnostics` reports safe readiness states (`configured/missing/unreachable`) for platform dependencies.

## CORS requirements

Allowed origins are read from `API_ALLOWED_ORIGINS`.
Credentialed browser requests (`credentials: 'include'`) are supported for allowlisted origins.

For allowed origins, API responses include:
- `Access-Control-Allow-Origin: <request-origin>`
- `Access-Control-Allow-Credentials: true`
- `Access-Control-Expose-Headers: X-Request-ID`

Preflight (`OPTIONS`) responses include:
- `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type, Authorization, X-Request-ID, X-Organization-ID`
- `Access-Control-Allow-Credentials: true`

Requests without an `Origin` header are allowed for server-side checks such as `/health` and `/v1/health`.

When deploying behind Nginx or another reverse proxy, prefer a single CORS source of truth (API or proxy) to avoid duplicate/competing CORS headers.

Required headers:
- `Content-Type`
- `Authorization`
- `X-Request-ID`
- `X-Organization-ID`

Preflight (`OPTIONS`) is enabled.

## Auth assumptions

- Public routes: `/health`, `/v1/health`
- `/v1/*` routes require bearer auth unless `AUTH_REQUIRED=false` in local development.
- Supabase verifier is currently a placeholder scaffold and must be replaced before production auth rollout.

## Run, build, deploy

- Run dev: `pnpm dev:api`
- Type-check: `pnpm --filter @easel/api type-check`
- Build: `pnpm --filter @easel/api build`
- Start built app: `pnpm --filter @easel/api start`

## AWS-compatible target shape

- API: ECS Fargate, App Runner, Elastic Beanstalk, or Lambda/API Gateway
- Database: RDS Postgres (or managed Postgres)
- Storage: S3 bucket for assets/exports
- Queue: SQS for job ingestion
- Workers: separate worker service consuming SQS
- Secrets: AWS Secrets Manager or SSM Parameter Store
- Domain: `api.easelmode.com` via Route 53 + ALB/API Gateway/CloudFront as selected infra

## Known deferred work

- Replace placeholder Supabase JWT verification.
- Implement concrete S3 signed URL generation with AWS SDK.
- Implement concrete SQS queue adapter and worker integration.
- Add product endpoint families under `/v1/*` in Wave 1.
