# Phase 06 Media Audit

- Pick Hero Image modal (`apps/web/src/pages/studio/editor/components/AssetPickerModal.tsx`): **migrate now**.
- Brand Config logo/light/dark URL inputs (`apps/web/src/pages/studio/brand-config/page.tsx`): **migrate now** (one field in this phase, full replacement later).
- Source asset selection in source packs (`apps/web/src/pages/studio/source-packs/builder/components/AssetPicker.tsx`): **legacy temporary**.
- Editor image replacement / hero image (`apps/web/src/pages/studio/editor/components/RightPanel.tsx`): **migrate now**.
- Specimen preview rendering via `preview_url` from API (`apps/api/src/index.ts`, `packages/design-engine/src/specimen.ts`): **later phase**.
- Template thumbnail rendering (`apps/web/src/hooks/useTemplateDirectory.ts`): **later phase**.
- Supabase media source (`studio_source_assets` in AssetPickerModal): **remove now**.
- WordPress media assumptions: no direct modal invocation found, keep prohibited for Phase 06: **remove now**.
- Blob-only previews: not primary path for hero picker after migration: **remove now**.
