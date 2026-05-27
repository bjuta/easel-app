# Phase 8 Action Wiring Audit (Targeted pass)

## Inventory

| Surface | Action | Before | Expected | Endpoint | Status | Fix |
|---|---|---|---|---|---|---|
| Organizations page | Create Organization | Modal submitted via direct Supabase insert path | Must use Wave 1 org API path | `POST /v1/organizations` | Fixed | Switched create flow to `OrganizationService.createOrganization` (HTTP when enabled). |
| Organizations page | List Organizations | Loaded via direct Supabase membership/org joins | Must load through org service transport | `GET /v1/organizations` | Fixed | Switched list load to `OrganizationService.getOrganizations` then hydrated members/invites. |
| Organization drawer | Save settings | Direct Supabase update | Persist through org service | `PATCH /v1/organizations/:id` | Fixed | Switched to `OrganizationService.updateOrganization`. |
| Organization drawer | Delete organization | Soft-delete via direct Supabase update | Call API delete / service delete | `DELETE /v1/organizations/:id` | Fixed | Added `OrganizationService.deleteOrganization` and wired drawer delete. |

## Intentionally not changed in this patch

- Invite/member admin actions remain on existing transport pending dedicated Wave 1 membership endpoints.
- Non-organization surfaces (brands/assets/templates/specimens/etc.) require a broader follow-up pass.
