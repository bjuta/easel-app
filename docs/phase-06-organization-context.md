# Phase 06 Organization Context Audit

## Current organization context sources
- `apps/web/src/contexts/BrandConfigContext.tsx`: active organization context and persistence now API-backed via `/api/organizations` with localStorage key `easel.activeOrganizationId`.
- `apps/web/src/hooks/useAdminOrg.ts`: admin organization lookup now API-backed and persistent via `easel.activeOrganizationId`.
- `apps/web/src/pages/studio/organizations/components/CreateOrgModal.tsx`: create action now POSTs to `/api/organizations` and sets active org storage keys.

## Hardcoded/default assumptions found

### replace now
- `apps/api/src/media.ts`: fallback `organization_id='1'` on upload (removed; `organization_id` is required).
- `apps/web/src/contexts/BrandConfigContext.tsx`: default `brand_name: "Acme"` remains UI theme default only, not org identity.
- `apps/web/src/hooks/useAdminOrg.ts`: prior bypass stub `{ id: 1, name: "Easel Demo Studio" }` removed in favor of API orgs.

### temporary dev fallback
- `apps/web/src/contexts/BrandConfigContext.tsx`: visual brand defaults remain for rendering when no org-specific brand config exists.
- `localStorage` keys (`easel.activeOrganizationId`, `easel_latest_org_id`) are used for dev persistence of active org choice.

### remove later
- Supabase-dependent org listing paths still exist in legacy organizations page data loaders and should be migrated to platform API as a follow-up.
