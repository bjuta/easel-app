# Option C 10-Phase Roadmap

1. Monorepo spine (workspace + app move)
2. API foundation
3. Worker foundation
4. Shared schema contracts
5. Design engine extraction
6. Corpus ingestion pipeline
7. UI package adoption
8. WordPress bridge hardening
9. Infra automation and release process
10. Full production rollout and observability

## Phase 05 validation status (dependency/build fix)

- **Dependency convention:** keep toolchain/runtime dev dependencies in each owning workspace (`apps/web`, `apps/api`, `apps/worker`) instead of hoisting to root, while root only owns cross-workspace orchestration scripts.
- Added missing web dependency: `@vitejs/plugin-react` in `apps/web` devDependencies to match `vite.config.ts` import.
- Confirmed API/worker runtime dependency: `tsx` remains in both `apps/api` and `apps/worker` devDependencies.
- Added `pnpm-workspace.yaml` so pnpm resolves `apps/*` and `packages/*` as a monorepo workspace.
- Updated root scripts to pnpm workspace filters so one root command can orchestrate all workspace builds/dev runs.

### Command validation (2026-05-26 UTC)

- `pnpm install` → **blocked in this environment** due to registry/proxy 403 when Corepack attempts to fetch pnpm tarball.
- `pnpm run build` → **blocked for same reason**.
- `pnpm run dev:web` → **blocked for same reason**.
- `pnpm --workspace @easel/api run dev` → **blocked for same reason**.
- `pnpm --workspace @easel/worker run dev` → **blocked for same reason**.

Because the environment cannot execute pnpm at all, **Phase 05 is not marked complete here**. Re-run the above commands in a network-enabled/local dev setup to record passing results.
