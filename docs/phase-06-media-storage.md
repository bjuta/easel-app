# Phase 06 Media Storage

Current provider is local filesystem-backed storage in API:
- `MEDIA_STORAGE_PROVIDER=local`
- `MEDIA_LOCAL_DIR=apps/api/.data/media`
- metadata file `apps/api/.data/media-assets.json`

Public URL strategy:
- Client receives relative URLs only: `/api/media/files/<storage_key>`.
- API serves files via route handler and blocks path traversal.

Future S3/Lightsail path (not fully implemented in Phase 06):
- `MEDIA_STORAGE_PROVIDER=local | s3`
- `S3_ENDPOINT=`
- `S3_REGION=`
- `S3_BUCKET=`
- `S3_ACCESS_KEY_ID=`
- `S3_SECRET_ACCESS_KEY=`
- `S3_PUBLIC_BASE_URL=`

Asset visibility decision:
- Phase 06 defaults to publicly retrievable dev URLs.
- Later phases can switch to signed/private URL model.

Migration path:
1. Keep `storage_key` stable abstraction in DB.
2. Add `s3-compatible-storage-provider` behind same interface.
3. Backfill existing local assets into bucket and update `storage_provider`/`public_url`.
