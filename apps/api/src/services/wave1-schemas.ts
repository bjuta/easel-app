import { z } from "zod";
export const listQuerySchema = z.object({
  organizationId: z.string().optional(),
  limit: z.coerce.number().int().positive().optional(),
  offset: z.coerce.number().int().min(0).optional(),
  search: z.string().optional(),
  designSchoolId: z.string().optional(),
  templateFamilyId: z.string().optional(),
  status: z.string().optional(),
  key: z.string().optional(),
  keys: z.string().optional(),
  slug: z.string().optional(),
  article_type: z.string().optional(),
  articleType: z.string().optional(),
  category_id: z.string().optional(),
  categoryId: z.string().optional(),
  categorySlug: z.string().optional(),
  is_published: z.coerce.boolean().optional(),
  isPublished: z.coerce.boolean().optional(),
});
export const idParamSchema = z.object({ id: z.string().min(1) });
export const orgBodySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  slug: z.string().optional(),
  plan: z.string().optional(),
  status: z.enum(["active", "inactive", "archived"]).optional(),
  metadata: z.record(z.unknown()).optional(),
});
export const brandBodySchema = z.object({
  id: z.string().optional(),
  organizationId: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().optional(),
  description: z.string().optional(),
  logoUrl: z.string().optional(),
  colors: z.unknown().optional(),
  typography: z.unknown().optional(),
  voice: z.unknown().optional(),
  status: z.enum(["active", "draft", "archived"]).optional(),
  metadata: z.record(z.unknown()).optional(),
});
export const basicBodySchema = z
  .object({
    id: z.string().optional(),
    organizationId: z.string().optional(),
    organization_id: z.string().optional(),
    key: z.string().optional(),
    value: z.unknown().optional(),
  })
  .catchall(z.unknown());
export const assetUploadUrlSchema = z.object({
  organizationId: z.string().uuid(),
  filename: z.string().min(1),
  contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
  folderId: z.string().uuid().optional(),
  brandId: z.string().uuid().optional(),
});

export const assetCompleteSchema = z.object({
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  metadata: z.record(z.unknown()).optional().default({}),
});
