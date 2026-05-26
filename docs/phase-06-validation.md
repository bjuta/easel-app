# Phase 06 Validation

1. Start API.
2. Start worker.
3. Start web.
4. Open Pick Hero Image.
5. Upload PNG/JPG/WebP.
6. Confirm `POST /api/media/upload` returns 200.
7. Confirm `GET /api/media` returns asset.
8. Confirm thumbnail/preview renders.
9. Select asset.
10. Refresh page.
11. Open picker again.
12. Confirm asset persists.
13. Confirm no WordPress media UI appears.
14. Confirm no Supabase media source-of-truth is used.
