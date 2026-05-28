## Summary

- 

## Required Codex Verification (UI/Auth/Routing/API client/data fetching changes)

> If this PR touches UI, auth, routing, session, organizations, studio shell, admin gating, API client, or data fetching, complete this section before merge.

### Commands run:
- [ ] `pnpm install`
- [ ] `pnpm -s tsc --noEmit`
- [ ] `pnpm run build`
- [ ] `pnpm run preview -- --host 0.0.0.0`

### Routes tested:
- [ ] `/auth` (or login route)
- [ ] `/studio`
- [ ] `/studio/organizations`
- [ ] `/studio/assets` (if touched)
- [ ] `/studio/admin` (if touched)
- [ ] Additional PR routes:

### Viewports tested:
- [ ] 1440
- [ ] 1024
- [ ] 740
- [ ] 390
- [ ] 360

### Screenshots attached:
- [ ] /auth @ 1440, 1024, 740, 390, 360
- [ ] /studio @ 1440, 1024, 740, 390, 360
- [ ] /studio/organizations @ 1440, 1024, 740, 390, 360
- [ ] /studio/assets @ 1440, 1024, 740, 390, 360 (if touched)
- [ ] /studio/admin @ 1440, 1024, 740, 390, 360 (if touched)
- [ ] Extra route screenshots:

### Console result:
- [ ] No flood
- [ ] No render loop
- [ ] No unhandled promise errors
- Notes:

### Network result:
- [ ] Supabase used only for auth/session
- [ ] No repeated Supabase product-table calls
- [ ] `GET /v1/me` used for app state
- [ ] `GET /v1/organizations` used for app state
- Notes:

### Role smoke:
- [ ] Product owner/admin session shows Admin and Product Owner/Product Admin label
- [ ] Normal org user hides Admin and blocks `/studio/admin`
- Notes:

### Supabase product-table calls remaining:
- [ ] No
- [ ] Yes (explain)

### Known limitations:
- 
