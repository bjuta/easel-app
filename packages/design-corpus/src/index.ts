export const packageName = '@easel/design-corpus';

export const designSchools = [
  'swiss','bauhaus','modernist_poster','minimal_product','luxury_fashion_editorial','japanese_minimal',
  'information_design','editorial_magazine','brutalist_web','anti_design_diy','folk_vernacular','streetwear_graphic',
  'y2k_futurist','tactical_utility','corporate_systematic','organic_expressive','craft_artisan','midcentury_modern',
  'memphis_postmodern','letterpress_hand_set',
];

export const designAtoms = {
  formats: ['1:1', '4:5', '9:16', '16:9', 'web_hero', 'email_header', 'print_poster'],
  industries: ['mobility', 'education', 'culture', 'finance', 'hospitality', 'healthcare', 'technology', 'climate'],
  layouts: ['sparse_premium', 'dense_information', 'image_led', 'type_led', 'grid_driven', 'broken_grid'],
  useCases: ['product_announcement', 'annual_report', 'campaign_poster', 'event_announcement', 'brand_manifesto'],
};

export type BatchType = 'A' | 'B' | 'C' | 'D';

export function seedSpecimenPlan(batch: BatchType, school?: string) {
  const schools = school ? [school] : designSchools;
  return { batch, schools, targetPerSchool: batch === 'D' ? 3 : 5 };
}
