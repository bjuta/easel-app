# Dev Job System (shared API + worker state)

This provides a local durable job store shared by API and worker processes.

## Endpoints

- `POST /api/specimen-batches/:id/run` -> creates queued job and dispatches to worker.
- `GET /api/specimen-batches/:id/jobs` -> returns latest job state for the batch.

Job responses include:
- `id`
- `batchId`
- `type`
- `status` (`queued | running | completed | failed`)
- `progress` (0-100)
- `message`
- `createdAt`
- `updatedAt`
- `result`
- `error`

All job endpoints send:
- `Cache-Control: no-store`
- `Pragma: no-cache`
- `Expires: 0`

## Start

Terminal 1:
`pnpm dev:api`

Terminal 2:
`pnpm dev:worker`

Shared state file:
`apps/api-dev/.job-store.json`
