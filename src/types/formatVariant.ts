export interface FormatVariant {
  id: number;
  parent_asset_id: number;
  format: string;
  composition_type: string | null;
  snapshot: Record<string, unknown>;
  preview_url: string | null;
  created_by: string | null;
  created_at: string;
}