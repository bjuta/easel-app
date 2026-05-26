# Local Validation Guide (Phase 05)

Phase 05 dependency structure is implemented, but validation is environment-dependent.
If package registries are blocked (proxy/firewall), treat Phase 05 as:

**Implemented, pending external validation in a network-enabled environment.**

## Path A (Preferred): pnpm workspace validation

Use this path when `pnpm` bootstrap is allowed.

```bash
corepack enable
corepack prepare pnpm@9.12.3 --activate
pnpm install
pnpm run build
pnpm run dev:web
pnpm --workspace @easel/api run dev
pnpm --workspace @easel/worker run dev
```

## Path B (Fallback): npm/manual workspace validation

Use this path only when `pnpm` bootstrap/install is blocked in your environment.

```bash
npm install
npm run build:web
npm run dev:web
npm run dev:api
npm run dev:worker
```

Notes:
- The fallback validates app-level scripts and workspace wiring via npm workspaces.
- Full pnpm workspace parity still requires Path A once network and registry access are available.
