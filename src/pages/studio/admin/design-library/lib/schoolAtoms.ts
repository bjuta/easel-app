// Atom correlation data distilled from the Easel Design School Reference PDFs
// Each school maps atom categories to weighted values: primary, common, occasional, rare, refused

export type AtomWeight = "primary" | "common" | "occasional" | "rare" | "refused";

export interface SchoolAtoms {
  name: string;
  composition_bias: Record<string, AtomWeight>;
  density: Record<string, AtomWeight>;
  typography: Record<string, AtomWeight>;
  color: Record<string, AtomWeight>;
  imagery: Record<string, AtomWeight>;
  cta: Record<string, AtomWeight>;
  logo: Record<string, AtomWeight>;
  device: Record<string, AtomWeight>;
  palette: string[]; // suggested hex colors for this school
  fonts: { headline: string; body: string; meta: string };
}

const ALL_ATOMS = {
  composition_bias: ["modular_grid", "edge_anchored", "asymmetric", "poster_stack", "grid_broken", "centered_symmetric"],
  density: ["balanced", "sparse", "dense", "maximal"],
  typography: ["restrained_geometric", "loose_small_editorial", "tight_stacked_display", "mixed_weight_aggressive", "utility_monospace"],
  color: ["accent_only", "monochromatic_restraint", "duotone_field", "high_contrast_blocks", "soft_tonal_layers"],
  imagery: ["editorial_crop", "full_bleed_background", "duotone_image", "illustration_system", "abstract_shapes", "no_imagery", "product_cutout", "lifestyle_context", "flat_lay_composition", "model_photography", "macro_detail", "multi_product_group"],
  cta: ["quiet_bottom_rail", "text_link", "edge_tab", "embedded_signature", "prominent_button", "badge_cta"],
  logo: ["small_confident_corner", "header_anchored", "signature_bottom", "large_brand_mark", "stamp_overlay"],
  device: ["editorial_hairline", "column_rule", "numeric_overlay", "oversized_punctuation", "letterform_motif", "negative_third", "text_as_pattern", "stamped_initials", "brand_vector_corner", "corner_frame"],
};

export function sampleAtom(category: keyof typeof ALL_ATOMS, weights: Record<string, AtomWeight>): string {
  const pool: string[] = [];
  const atoms = ALL_ATOMS[category];
  atoms.forEach((a) => {
    const w = weights[a] || "occasional";
    if (w === "refused") return;
    const count = w === "primary" ? 8 : w === "common" ? 5 : w === "occasional" ? 2 : 1;
    for (let i = 0; i < count; i++) pool.push(a);
  });
  if (pool.length === 0) return atoms[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getPrimaryAtoms(weights: Record<string, AtomWeight>): string[] {
  return Object.entries(weights).filter(([, v]) => v === "primary").map(([k]) => k);
}

export function getCommonAtoms(weights: Record<string, AtomWeight>): string[] {
  return Object.entries(weights).filter(([, v]) => v === "common").map(([k]) => k);
}

export const SCHOOL_ATOMS: Record<string, SchoolAtoms> = {
  swiss: {
    name: "Swiss International",
    composition_bias: { modular_grid: "primary", edge_anchored: "primary", centered_symmetric: "occasional", asymmetric: "occasional", poster_stack: "rare", grid_broken: "refused" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "refused" },
    typography: { restrained_geometric: "primary", utility_monospace: "common", loose_small_editorial: "occasional", tight_stacked_display: "rare", mixed_weight_aggressive: "refused" },
    color: { monochromatic_restraint: "primary", accent_only: "common", high_contrast_blocks: "common", soft_tonal_layers: "occasional", duotone_field: "rare" },
    imagery: { product_cutout: "common", lifestyle_context: "occasional", flat_lay_composition: "occasional", model_photography: "rare", macro_detail: "rare", multi_product_group: "occasional", editorial_crop: "common", no_imagery: "common", full_bleed_background: "occasional", duotone_image: "rare", illustration_system: "rare", abstract_shapes: "refused" },
    cta: { quiet_bottom_rail: "primary", text_link: "primary", edge_tab: "common", prominent_button: "occasional", embedded_signature: "occasional", badge_cta: "rare" },
    logo: { small_confident_corner: "primary", header_anchored: "common", signature_bottom: "occasional", large_brand_mark: "rare", stamp_overlay: "refused" },
    device: { editorial_hairline: "primary", column_rule: "primary", numeric_overlay: "common", brand_vector_corner: "occasional", negative_third: "occasional", text_as_pattern: "rare", oversized_punctuation: "refused", letterform_motif: "refused", stamped_initials: "refused", corner_frame: "refused" },
    palette: ["#FFFFFF", "#000000", "#CC0000", "#333333", "#E5E5E5", "#FF0000", "#666666", "#F0F0F0"],
    fonts: { headline: "'Helvetica Neue', sans-serif", body: "'Helvetica Neue', sans-serif", meta: "'Helvetica Neue', sans-serif" },
  },
  bauhaus: {
    name: "Bauhaus",
    composition_bias: { modular_grid: "primary", centered_symmetric: "common", edge_anchored: "occasional", asymmetric: "occasional", poster_stack: "occasional", grid_broken: "rare" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "rare" },
    typography: { restrained_geometric: "primary", mixed_weight_aggressive: "occasional", loose_small_editorial: "rare", tight_stacked_display: "rare", utility_monospace: "rare" },
    color: { high_contrast_blocks: "primary", accent_only: "common", monochromatic_restraint: "common", duotone_field: "occasional", soft_tonal_layers: "occasional" },
    imagery: { abstract_shapes: "primary", illustration_system: "primary", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "refused", macro_detail: "rare", multi_product_group: "rare", no_imagery: "common", editorial_crop: "occasional", full_bleed_background: "occasional", duotone_image: "occasional" },
    cta: { text_link: "common", quiet_bottom_rail: "common", embedded_signature: "occasional", prominent_button: "occasional", edge_tab: "occasional", badge_cta: "rare" },
    logo: { small_confident_corner: "primary", large_brand_mark: "common", header_anchored: "occasional", signature_bottom: "occasional", stamp_overlay: "refused" },
    device: { brand_vector_corner: "primary", letterform_motif: "primary", oversized_punctuation: "common", editorial_hairline: "common", column_rule: "occasional", numeric_overlay: "common", negative_third: "occasional", text_as_pattern: "rare", stamped_initials: "occasional", corner_frame: "occasional" },
    palette: ["#E40521", "#F7D511", "#009FE3", "#000000", "#FFFFFF", "#8B4513", "#333333", "#F0F0F0"],
    fonts: { headline: "'Futura', sans-serif", body: "'Helvetica Neue', sans-serif", meta: "'Futura', sans-serif" },
  },
  modernist_poster: {
    name: "Modernist Poster",
    composition_bias: { poster_stack: "primary", asymmetric: "primary", edge_anchored: "common", modular_grid: "common", centered_symmetric: "occasional", grid_broken: "rare" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "rare" },
    typography: { tight_stacked_display: "primary", mixed_weight_aggressive: "common", restrained_geometric: "common", loose_small_editorial: "occasional", utility_monospace: "rare" },
    color: { high_contrast_blocks: "primary", duotone_field: "common", accent_only: "common", monochromatic_restraint: "common", soft_tonal_layers: "occasional" },
    imagery: { editorial_crop: "primary", full_bleed_background: "primary", product_cutout: "common", lifestyle_context: "common", model_photography: "common", flat_lay_composition: "rare", macro_detail: "rare", multi_product_group: "occasional", no_imagery: "common", duotone_image: "common", illustration_system: "occasional", abstract_shapes: "occasional" },
    cta: { text_link: "common", embedded_signature: "common", quiet_bottom_rail: "common", prominent_button: "occasional", edge_tab: "occasional", badge_cta: "occasional" },
    logo: { small_confident_corner: "primary", header_anchored: "occasional", signature_bottom: "occasional", large_brand_mark: "common", stamp_overlay: "occasional" },
    device: { oversized_punctuation: "primary", editorial_hairline: "primary", column_rule: "common", numeric_overlay: "common", letterform_motif: "common", negative_third: "common", text_as_pattern: "occasional", brand_vector_corner: "occasional", corner_frame: "common", stamped_initials: "occasional" },
    palette: ["#1A1A1A", "#FF3333", "#FFD700", "#0066CC", "#F5F5F5", "#E8E8E8", "#333333", "#FFFFFF"],
    fonts: { headline: "'Oswald', sans-serif", body: "'Inter', sans-serif", meta: "'Inter', sans-serif" },
  },
  minimal_product: {
    name: "Minimal Product",
    composition_bias: { centered_symmetric: "primary", modular_grid: "common", edge_anchored: "common", asymmetric: "occasional", poster_stack: "rare", grid_broken: "refused" },
    density: { sparse: "primary", balanced: "common", dense: "occasional", maximal: "refused" },
    typography: { restrained_geometric: "primary", loose_small_editorial: "common", utility_monospace: "occasional", tight_stacked_display: "rare", mixed_weight_aggressive: "refused" },
    color: { monochromatic_restraint: "primary", soft_tonal_layers: "primary", accent_only: "common", high_contrast_blocks: "occasional", duotone_field: "rare" },
    imagery: { product_cutout: "primary", lifestyle_context: "common", flat_lay_composition: "common", macro_detail: "occasional", model_photography: "rare", multi_product_group: "rare", no_imagery: "primary", editorial_crop: "common", full_bleed_background: "occasional", duotone_image: "rare", illustration_system: "rare", abstract_shapes: "refused" },
    cta: { quiet_bottom_rail: "primary", text_link: "primary", prominent_button: "common", embedded_signature: "occasional", edge_tab: "rare", badge_cta: "refused" },
    logo: { small_confident_corner: "primary", header_anchored: "common", signature_bottom: "occasional", large_brand_mark: "rare", stamp_overlay: "refused" },
    device: { editorial_hairline: "primary", negative_third: "primary", column_rule: "occasional", numeric_overlay: "occasional", brand_vector_corner: "occasional", oversized_punctuation: "refused", letterform_motif: "refused", text_as_pattern: "refused", stamped_initials: "refused", corner_frame: "refused" },
    palette: ["#FAFAFA", "#F0F0F0", "#E8E8E8", "#333333", "#666666", "#999999", "#CCCCCC", "#FFFFFF"],
    fonts: { headline: "'Inter', sans-serif", body: "'Inter', sans-serif", meta: "'Inter', sans-serif" },
  },
  luxury_fashion_editorial: {
    name: "Luxury Fashion Editorial",
    composition_bias: { centered_symmetric: "primary", asymmetric: "common", modular_grid: "occasional", edge_anchored: "occasional", poster_stack: "occasional", grid_broken: "rare" },
    density: { sparse: "primary", balanced: "common", dense: "occasional", maximal: "rare" },
    typography: { loose_small_editorial: "primary", restrained_geometric: "common", tight_stacked_display: "occasional", mixed_weight_aggressive: "rare", utility_monospace: "refused" },
    color: { monochromatic_restraint: "primary", soft_tonal_layers: "primary", accent_only: "common", duotone_field: "occasional", high_contrast_blocks: "rare" },
    imagery: { editorial_crop: "primary", full_bleed_background: "primary", lifestyle_context: "primary", model_photography: "primary", product_cutout: "common", flat_lay_composition: "common", macro_detail: "common", multi_product_group: "common", duotone_image: "common", no_imagery: "occasional", illustration_system: "rare", abstract_shapes: "rare" },
    cta: { text_link: "primary", quiet_bottom_rail: "common", embedded_signature: "common", prominent_button: "occasional", edge_tab: "occasional", badge_cta: "rare" },
    logo: { small_confident_corner: "primary", signature_bottom: "common", header_anchored: "occasional", large_brand_mark: "occasional", stamp_overlay: "rare" },
    device: { editorial_hairline: "primary", negative_third: "primary", text_as_pattern: "occasional", oversized_punctuation: "occasional", column_rule: "occasional", numeric_overlay: "occasional", brand_vector_corner: "occasional", letterform_motif: "occasional", corner_frame: "occasional", stamped_initials: "refused" },
    palette: ["#0A0A0A", "#F5F0E8", "#C9A96E", "#2C2C2C", "#E8E0D5", "#8B7355", "#FFFFFF", "#1C1C1C"],
    fonts: { headline: "'Bodoni Moda', serif", body: "'Didot', serif", meta: "'Inter', sans-serif" },
  },
  japanese_minimal: {
    name: "Japanese Minimal",
    composition_bias: { modular_grid: "primary", centered_symmetric: "common", edge_anchored: "common", asymmetric: "occasional", poster_stack: "rare", grid_broken: "refused" },
    density: { sparse: "primary", balanced: "common", dense: "rare", maximal: "refused" },
    typography: { restrained_geometric: "primary", loose_small_editorial: "common", utility_monospace: "occasional", tight_stacked_display: "rare", mixed_weight_aggressive: "refused" },
    color: { monochromatic_restraint: "primary", soft_tonal_layers: "primary", accent_only: "common", high_contrast_blocks: "occasional", duotone_field: "rare" },
    imagery: { product_cutout: "common", macro_detail: "occasional", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "rare", multi_product_group: "rare", no_imagery: "primary", editorial_crop: "common", full_bleed_background: "occasional", abstract_shapes: "occasional", duotone_image: "rare", illustration_system: "rare" },
    cta: { text_link: "primary", quiet_bottom_rail: "primary", embedded_signature: "common", prominent_button: "rare", edge_tab: "rare", badge_cta: "refused" },
    logo: { small_confident_corner: "primary", header_anchored: "common", signature_bottom: "occasional", large_brand_mark: "rare", stamp_overlay: "refused" },
    device: { negative_third: "primary", editorial_hairline: "primary", column_rule: "common", brand_vector_corner: "occasional", text_as_pattern: "occasional", oversized_punctuation: "refused", letterform_motif: "rare", numeric_overlay: "occasional", corner_frame: "rare", stamped_initials: "refused" },
    palette: ["#F7F7F7", "#EAEAEA", "#D5D5D5", "#2B2B2B", "#8C8C8C", "#FF4444", "#FFFFFF", "#1A1A1A"],
    fonts: { headline: "'Noto Sans JP', sans-serif", body: "'Noto Sans JP', sans-serif", meta: "'Noto Sans JP', sans-serif" },
  },
  information_design: {
    name: "Information Design",
    composition_bias: { modular_grid: "primary", edge_anchored: "primary", asymmetric: "occasional", centered_symmetric: "occasional", poster_stack: "rare", grid_broken: "refused" },
    density: { dense: "primary", balanced: "common", sparse: "occasional", maximal: "refused" },
    typography: { utility_monospace: "primary", restrained_geometric: "primary", loose_small_editorial: "common", tight_stacked_display: "rare", mixed_weight_aggressive: "refused" },
    color: { accent_only: "primary", monochromatic_restraint: "common", high_contrast_blocks: "common", duotone_field: "occasional", soft_tonal_layers: "rare" },
    imagery: { no_imagery: "primary", editorial_crop: "common", illustration_system: "common", product_cutout: "occasional", macro_detail: "rare", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "refused", multi_product_group: "rare", abstract_shapes: "occasional", full_bleed_background: "rare", duotone_image: "rare" },
    cta: { text_link: "primary", edge_tab: "primary", quiet_bottom_rail: "common", prominent_button: "occasional", embedded_signature: "occasional", badge_cta: "rare" },
    logo: { small_confident_corner: "primary", header_anchored: "primary", signature_bottom: "occasional", large_brand_mark: "rare", stamp_overlay: "refused" },
    device: { column_rule: "primary", editorial_hairline: "primary", numeric_overlay: "primary", brand_vector_corner: "common", text_as_pattern: "common", oversized_punctuation: "rare", letterform_motif: "rare", negative_third: "occasional", corner_frame: "occasional", stamped_initials: "refused" },
    palette: ["#1A1A2E", "#E0E0E0", "#FF6B35", "#004E89", "#F7F7F7", "#333333", "#CCCCCC", "#FFFFFF"],
    fonts: { headline: "'Inter', sans-serif", body: "'IBM Plex Mono', monospace", meta: "'IBM Plex Mono', monospace" },
  },
  editorial_magazine: {
    name: "Editorial Magazine",
    composition_bias: { asymmetric: "primary", poster_stack: "common", modular_grid: "common", edge_anchored: "occasional", centered_symmetric: "occasional", grid_broken: "rare" },
    density: { balanced: "primary", sparse: "common", dense: "common", maximal: "rare" },
    typography: { loose_small_editorial: "primary", restrained_geometric: "common", mixed_weight_aggressive: "occasional", tight_stacked_display: "common", utility_monospace: "rare" },
    color: { accent_only: "primary", soft_tonal_layers: "common", duotone_field: "common", monochromatic_restraint: "common", high_contrast_blocks: "occasional" },
    imagery: { editorial_crop: "primary", full_bleed_background: "primary", lifestyle_context: "primary", model_photography: "primary", product_cutout: "common", flat_lay_composition: "common", macro_detail: "common", multi_product_group: "common", duotone_image: "common", illustration_system: "occasional", no_imagery: "occasional", abstract_shapes: "occasional" },
    cta: { text_link: "primary", embedded_signature: "common", quiet_bottom_rail: "common", prominent_button: "occasional", edge_tab: "occasional", badge_cta: "rare" },
    logo: { small_confident_corner: "primary", signature_bottom: "common", header_anchored: "occasional", large_brand_mark: "occasional", stamp_overlay: "rare" },
    device: { editorial_hairline: "primary", negative_third: "primary", oversized_punctuation: "common", letterform_motif: "common", text_as_pattern: "common", column_rule: "common", numeric_overlay: "occasional", brand_vector_corner: "occasional", corner_frame: "common", stamped_initials: "occasional" },
    palette: ["#1A1A1A", "#F5F0E8", "#D4A574", "#2C2C2C", "#8B7355", "#E8E0D5", "#FFFFFF", "#3D3D3D"],
    fonts: { headline: "'Tiempos Headline', serif", body: "'Tiempos Text', serif", meta: "'Inter', sans-serif" },
  },
  brutalist_web: {
    name: "Brutalist Web",
    composition_bias: { grid_broken: "primary", edge_anchored: "primary", asymmetric: "common", poster_stack: "common", modular_grid: "occasional", centered_symmetric: "rare" },
    density: { dense: "primary", maximal: "common", balanced: "occasional", sparse: "occasional" },
    typography: { mixed_weight_aggressive: "primary", utility_monospace: "primary", tight_stacked_display: "common", restrained_geometric: "occasional", loose_small_editorial: "rare" },
    color: { high_contrast_blocks: "primary", accent_only: "common", monochromatic_restraint: "common", duotone_field: "occasional", soft_tonal_layers: "rare" },
    imagery: { no_imagery: "common", full_bleed_background: "common", abstract_shapes: "common", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "refused", macro_detail: "rare", multi_product_group: "rare", editorial_crop: "occasional", illustration_system: "occasional", duotone_image: "rare" },
    cta: { text_link: "primary", prominent_button: "common", badge_cta: "common", quiet_bottom_rail: "occasional", edge_tab: "occasional", embedded_signature: "rare" },
    logo: { stamp_overlay: "primary", large_brand_mark: "common", header_anchored: "common", small_confident_corner: "rare", signature_bottom: "occasional" },
    device: { oversized_punctuation: "primary", text_as_pattern: "primary", editorial_hairline: "common", column_rule: "common", numeric_overlay: "common", brand_vector_corner: "common", corner_frame: "common", letterform_motif: "occasional", negative_third: "occasional", stamped_initials: "rare" },
    palette: ["#000000", "#FF0000", "#FFFFFF", "#00FF00", "#0000FF", "#FFFF00", "#FF00FF", "#333333"],
    fonts: { headline: "'Arial Black', sans-serif", body: "'Courier New', monospace", meta: "'Courier New', monospace" },
  },
  anti_design_diy: {
    name: "Anti Design DIY",
    composition_bias: { grid_broken: "primary", dense: "primary", edge_anchored: "common", poster_stack: "occasional", asymmetric: "occasional", centered_symmetric: "occasional" },
    density: { maximal: "primary", dense: "common", balanced: "occasional", sparse: "rare" },
    typography: { mixed_weight_aggressive: "primary", tight_stacked_display: "occasional", loose_small_editorial: "occasional", restrained_geometric: "occasional", utility_monospace: "occasional" },
    color: { duotone_field: "primary", high_contrast_blocks: "primary", soft_tonal_layers: "occasional", accent_only: "occasional", monochromatic_restraint: "occasional" },
    imagery: { illustration_system: "primary", full_bleed_background: "common", editorial_crop: "common", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "occasional", model_photography: "rare", macro_detail: "rare", multi_product_group: "rare", abstract_shapes: "occasional", duotone_image: "occasional", no_imagery: "occasional" },
    cta: { text_link: "primary", badge_cta: "primary", prominent_button: "occasional", embedded_signature: "occasional", edge_tab: "occasional", quiet_bottom_rail: "rare" },
    logo: { stamp_overlay: "primary", large_brand_mark: "common", header_anchored: "occasional", signature_bottom: "occasional", small_confident_corner: "rare" },
    device: { oversized_punctuation: "primary", text_as_pattern: "primary", corner_frame: "common", letterform_motif: "occasional", negative_third: "occasional", numeric_overlay: "occasional", brand_vector_corner: "occasional", editorial_hairline: "occasional", column_rule: "occasional", stamped_initials: "occasional" },
    palette: ["#FF0000", "#000000", "#FFFF00", "#00FF00", "#FF00FF", "#00FFFF", "#FFFFFF", "#333333"],
    fonts: { headline: "'Impact', sans-serif", body: "'Arial Black', sans-serif", meta: "'Courier New', monospace" },
  },
  folk_vernacular: {
    name: "Folk Vernacular",
    composition_bias: { asymmetric: "primary", centered_symmetric: "common", poster_stack: "common", edge_anchored: "occasional", grid_broken: "occasional", modular_grid: "rare" },
    density: { dense: "primary", maximal: "primary", balanced: "common", sparse: "occasional" },
    typography: { mixed_weight_aggressive: "primary", loose_small_editorial: "occasional", tight_stacked_display: "occasional", restrained_geometric: "occasional", utility_monospace: "rare" },
    color: { high_contrast_blocks: "primary", duotone_field: "common", soft_tonal_layers: "common", accent_only: "occasional", monochromatic_restraint: "occasional" },
    imagery: { illustration_system: "primary", abstract_shapes: "common", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "occasional", model_photography: "rare", macro_detail: "rare", multi_product_group: "rare", full_bleed_background: "occasional", editorial_crop: "occasional", duotone_image: "occasional", no_imagery: "occasional" },
    cta: { badge_cta: "primary", text_link: "common", prominent_button: "occasional", embedded_signature: "occasional", edge_tab: "occasional", quiet_bottom_rail: "occasional" },
    logo: { large_brand_mark: "primary", stamp_overlay: "primary", signature_bottom: "common", small_confident_corner: "occasional", header_anchored: "occasional" },
    device: { text_as_pattern: "primary", corner_frame: "primary", stamped_initials: "primary", oversized_punctuation: "common", letterform_motif: "common", negative_third: "occasional", numeric_overlay: "occasional", brand_vector_corner: "occasional", editorial_hairline: "occasional", column_rule: "occasional" },
    palette: ["#D42C2C", "#F5E050", "#228B22", "#4169E1", "#FF8C00", "#8B4513", "#FFF8DC", "#CD853F"],
    fonts: { headline: "'Georgia', serif", body: "'Georgia', serif", meta: "'Courier New', monospace" },
  },
  streetwear_graphic: {
    name: "Streetwear Graphic",
    composition_bias: { poster_stack: "primary", centered_symmetric: "primary", grid_broken: "common", edge_anchored: "common", asymmetric: "occasional", modular_grid: "occasional" },
    density: { dense: "primary", maximal: "primary", balanced: "occasional", sparse: "rare" },
    typography: { tight_stacked_display: "primary", mixed_weight_aggressive: "primary", restrained_geometric: "occasional", loose_small_editorial: "occasional", utility_monospace: "occasional" },
    color: { high_contrast_blocks: "primary", duotone_field: "common", soft_tonal_layers: "occasional", accent_only: "occasional", monochromatic_restraint: "rare" },
    imagery: { lifestyle_context: "primary", model_photography: "primary", product_cutout: "common", flat_lay_composition: "common", macro_detail: "common", multi_product_group: "common", abstract_shapes: "common", illustration_system: "common", full_bleed_background: "common", editorial_crop: "occasional", duotone_image: "occasional", no_imagery: "occasional" },
    cta: { badge_cta: "primary", prominent_button: "common", embedded_signature: "occasional", text_link: "occasional", edge_tab: "occasional", quiet_bottom_rail: "rare" },
    logo: { stamp_overlay: "primary", large_brand_mark: "primary", small_confident_corner: "occasional", header_anchored: "occasional", signature_bottom: "occasional" },
    device: { text_as_pattern: "primary", oversized_punctuation: "common", stamped_initials: "primary", letterform_motif: "occasional", negative_third: "occasional", brand_vector_corner: "common", corner_frame: "common", editorial_hairline: "occasional", column_rule: "occasional", numeric_overlay: "occasional" },
    palette: ["#FF0040", "#000000", "#FFFFFF", "#FFD700", "#00BFFF", "#FF69B4", "#32CD32", "#FFA500"],
    fonts: { headline: "'Anton', sans-serif", body: "'Inter', sans-serif", meta: "'Space Mono', monospace" },
  },
  y2k_futurist: {
    name: "Y2K Futurist",
    composition_bias: { grid_broken: "primary", modular_grid: "occasional", edge_anchored: "common", asymmetric: "occasional", poster_stack: "occasional", centered_symmetric: "occasional" },
    density: { maximal: "primary", dense: "common", balanced: "occasional", sparse: "occasional" },
    typography: { mixed_weight_aggressive: "primary", utility_monospace: "primary", restrained_geometric: "occasional", tight_stacked_display: "occasional", loose_small_editorial: "occasional" },
    color: { duotone_field: "primary", high_contrast_blocks: "primary", soft_tonal_layers: "common", accent_only: "occasional", monochromatic_restraint: "rare" },
    imagery: { abstract_shapes: "primary", full_bleed_background: "primary", illustration_system: "common", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "rare", macro_detail: "rare", multi_product_group: "rare", duotone_image: "occasional", editorial_crop: "occasional", no_imagery: "occasional" },
    cta: { prominent_button: "primary", badge_cta: "common", embedded_signature: "occasional", text_link: "occasional", edge_tab: "occasional", quiet_bottom_rail: "rare" },
    logo: { large_brand_mark: "primary", stamp_overlay: "common", header_anchored: "occasional", signature_bottom: "occasional", small_confident_corner: "rare" },
    device: { brand_vector_corner: "primary", text_as_pattern: "common", numeric_overlay: "common", oversized_punctuation: "occasional", letterform_motif: "occasional", negative_third: "occasional", editorial_hairline: "occasional", column_rule: "occasional", corner_frame: "occasional", stamped_initials: "occasional" },
    palette: ["#C8C8FF", "#00FFFF", "#FF00FF", "#CCFF00", "#FF3366", "#6600FF", "#00FFCC", "#1A1A2E", "#E0E0E0"],
    fonts: { headline: "'Space Grotesk', sans-serif", body: "'JetBrains Mono', monospace", meta: "'Space Mono', monospace" },
  },
  tactical_utility: {
    name: "Tactical Utility",
    composition_bias: { modular_grid: "primary", edge_anchored: "primary", asymmetric: "occasional", poster_stack: "occasional", grid_broken: "occasional", centered_symmetric: "occasional" },
    density: { dense: "primary", balanced: "common", sparse: "occasional", maximal: "refused" },
    typography: { restrained_geometric: "primary", utility_monospace: "primary", loose_small_editorial: "occasional", tight_stacked_display: "occasional", mixed_weight_aggressive: "occasional" },
    color: { accent_only: "primary", monochromatic_restraint: "primary", duotone_field: "common", high_contrast_blocks: "occasional", soft_tonal_layers: "rare" },
    imagery: { no_imagery: "primary", editorial_crop: "common", illustration_system: "common", product_cutout: "common", macro_detail: "occasional", lifestyle_context: "rare", flat_lay_composition: "occasional", model_photography: "refused", multi_product_group: "rare", full_bleed_background: "occasional", duotone_image: "occasional", abstract_shapes: "occasional" },
    cta: { text_link: "primary", edge_tab: "primary", quiet_bottom_rail: "common", prominent_button: "common", badge_cta: "occasional", embedded_signature: "occasional" },
    logo: { small_confident_corner: "primary", header_anchored: "primary", signature_bottom: "occasional", large_brand_mark: "occasional", stamp_overlay: "occasional" },
    device: { column_rule: "primary", numeric_overlay: "primary", brand_vector_corner: "primary", editorial_hairline: "common", oversized_punctuation: "rare", letterform_motif: "occasional", negative_third: "occasional", text_as_pattern: "occasional", stamped_initials: "occasional", corner_frame: "occasional" },
    palette: ["#2A2A2A", "#4A4A4A", "#6B8E23", "#FF4500", "#F5F5F5", "#D4D4D4", "#1C1C1C", "#A9A9A9"],
    fonts: { headline: "'Inter', sans-serif", body: "'IBM Plex Mono', monospace", meta: "'IBM Plex Mono', monospace" },
  },
  corporate_systematic: {
    name: "Corporate Systematic",
    composition_bias: { modular_grid: "primary", centered_symmetric: "primary", edge_anchored: "common", asymmetric: "occasional", poster_stack: "rare", grid_broken: "refused" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "refused" },
    typography: { restrained_geometric: "primary", utility_monospace: "common", loose_small_editorial: "common", tight_stacked_display: "rare", mixed_weight_aggressive: "refused" },
    color: { accent_only: "primary", monochromatic_restraint: "primary", high_contrast_blocks: "common", soft_tonal_layers: "occasional", duotone_field: "rare" },
    imagery: { no_imagery: "primary", editorial_crop: "common", product_cutout: "common", lifestyle_context: "occasional", flat_lay_composition: "rare", model_photography: "rare", macro_detail: "rare", multi_product_group: "rare", full_bleed_background: "rare", abstract_shapes: "rare", illustration_system: "rare", duotone_image: "rare" },
    cta: { quiet_bottom_rail: "primary", text_link: "primary", prominent_button: "common", edge_tab: "common", embedded_signature: "occasional", badge_cta: "rare" },
    logo: { small_confident_corner: "primary", header_anchored: "primary", signature_bottom: "occasional", large_brand_mark: "rare", stamp_overlay: "refused" },
    device: { editorial_hairline: "primary", column_rule: "primary", numeric_overlay: "common", brand_vector_corner: "common", text_as_pattern: "rare", oversized_punctuation: "refused", letterform_motif: "refused", negative_third: "occasional", corner_frame: "occasional", stamped_initials: "refused" },
    palette: ["#003366", "#FFFFFF", "#0066CC", "#E8E8E8", "#333333", "#F0F0F0", "#666666", "#CCCCCC"],
    fonts: { headline: "'Inter', sans-serif", body: "'Inter', sans-serif", meta: "'Inter', sans-serif" },
  },
  organic_expressive: {
    name: "Organic Expressive",
    composition_bias: { asymmetric: "primary", poster_stack: "common", centered_symmetric: "common", edge_anchored: "occasional", modular_grid: "occasional", grid_broken: "occasional" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "rare" },
    typography: { loose_small_editorial: "primary", restrained_geometric: "common", mixed_weight_aggressive: "occasional", tight_stacked_display: "occasional", utility_monospace: "rare" },
    color: { soft_tonal_layers: "primary", accent_only: "common", duotone_field: "common", monochromatic_restraint: "common", high_contrast_blocks: "occasional" },
    imagery: { illustration_system: "primary", editorial_crop: "primary", lifestyle_context: "primary", product_cutout: "common", flat_lay_composition: "common", macro_detail: "occasional", multi_product_group: "common", full_bleed_background: "common", abstract_shapes: "common", duotone_image: "common", model_photography: "common", no_imagery: "occasional" },
    cta: { text_link: "primary", embedded_signature: "common", quiet_bottom_rail: "common", prominent_button: "occasional", edge_tab: "occasional", badge_cta: "rare" },
    logo: { signature_bottom: "primary", small_confident_corner: "common", header_anchored: "occasional", large_brand_mark: "occasional", stamp_overlay: "rare" },
    device: { negative_third: "primary", editorial_hairline: "common", text_as_pattern: "common", oversized_punctuation: "occasional", column_rule: "occasional", letterform_motif: "occasional", numeric_overlay: "occasional", brand_vector_corner: "occasional", corner_frame: "occasional", stamped_initials: "rare" },
    palette: ["#E8D5C4", "#D4704A", "#7BA3A8", "#C8B89A", "#2E5C4F", "#B87333", "#F5F0E8", "#8B7355"],
    fonts: { headline: "'Georgia', serif", body: "'Georgia', serif", meta: "'Inter', sans-serif" },
  },
  craft_artisan: {
    name: "Craft Artisan",
    composition_bias: { centered_symmetric: "primary", asymmetric: "common", poster_stack: "common", edge_anchored: "occasional", modular_grid: "occasional", grid_broken: "rare" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "rare" },
    typography: { loose_small_editorial: "primary", restrained_geometric: "common", mixed_weight_aggressive: "rare", tight_stacked_display: "rare", utility_monospace: "rare" },
    color: { soft_tonal_layers: "primary", monochromatic_restraint: "common", accent_only: "common", duotone_field: "occasional", high_contrast_blocks: "occasional" },
    imagery: { product_cutout: "primary", flat_lay_composition: "primary", editorial_crop: "primary", lifestyle_context: "common", macro_detail: "common", model_photography: "rare", multi_product_group: "occasional", illustration_system: "common", full_bleed_background: "common", no_imagery: "occasional", abstract_shapes: "occasional", duotone_image: "occasional" },
    cta: { text_link: "primary", embedded_signature: "common", quiet_bottom_rail: "common", prominent_button: "occasional", edge_tab: "rare", badge_cta: "rare" },
    logo: { signature_bottom: "primary", small_confident_corner: "common", stamp_overlay: "common", header_anchored: "occasional", large_brand_mark: "rare" },
    device: { editorial_hairline: "primary", corner_frame: "primary", letterform_motif: "common", oversized_punctuation: "occasional", negative_third: "occasional", text_as_pattern: "occasional", brand_vector_corner: "occasional", column_rule: "occasional", numeric_overlay: "occasional", stamped_initials: "common" },
    palette: ["#D4A574", "#8B4513", "#F5F0E8", "#C8B89A", "#6B4226", "#E8DCC8", "#A0522D", "#DEB887"],
    fonts: { headline: "'Playfair Display', serif", body: "'EB Garamond', serif", meta: "'Inter', sans-serif" },
  },
  midcentury_modern: {
    name: "Midcentury Modern",
    composition_bias: { asymmetric: "primary", modular_grid: "common", poster_stack: "common", centered_symmetric: "occasional", edge_anchored: "occasional", grid_broken: "rare" },
    density: { balanced: "primary", sparse: "common", dense: "occasional", maximal: "rare" },
    typography: { restrained_geometric: "primary", loose_small_editorial: "occasional", tight_stacked_display: "occasional", mixed_weight_aggressive: "occasional", utility_monospace: "rare" },
    color: { accent_only: "primary", high_contrast_blocks: "primary", monochromatic_restraint: "common", duotone_field: "common", soft_tonal_layers: "occasional" },
    imagery: { illustration_system: "primary", abstract_shapes: "primary", product_cutout: "common", lifestyle_context: "common", model_photography: "common", flat_lay_composition: "occasional", macro_detail: "rare", multi_product_group: "occasional", editorial_crop: "common", full_bleed_background: "occasional", duotone_image: "occasional", no_imagery: "occasional" },
    cta: { text_link: "common", quiet_bottom_rail: "common", embedded_signature: "occasional", prominent_button: "occasional", edge_tab: "occasional", badge_cta: "occasional" },
    logo: { small_confident_corner: "primary", large_brand_mark: "common", header_anchored: "occasional", signature_bottom: "occasional", stamp_overlay: "occasional" },
    device: { letterform_motif: "primary", negative_third: "primary", editorial_hairline: "common", numeric_overlay: "common", oversized_punctuation: "occasional", text_as_pattern: "occasional", stamped_initials: "occasional", brand_vector_corner: "occasional", column_rule: "occasional", corner_frame: "occasional" },
    palette: ["#E8DCC8", "#D4704A", "#3B6E8F", "#F4A460", "#2E5C4F", "#C8B89A", "#8B4513", "#F5F5DC"],
    fonts: { headline: "'Futura', 'Century Gothic', sans-serif", body: "'Helvetica Neue', sans-serif", meta: "'Helvetica Neue', sans-serif" },
  },
  memphis_postmodern: {
    name: "Memphis Postmodern",
    composition_bias: { centered_symmetric: "common", poster_stack: "common", grid_broken: "common", asymmetric: "occasional", edge_anchored: "occasional", modular_grid: "occasional" },
    density: { maximal: "primary", dense: "common", balanced: "occasional", sparse: "occasional" },
    typography: { mixed_weight_aggressive: "primary", restrained_geometric: "occasional", loose_small_editorial: "occasional", tight_stacked_display: "occasional", utility_monospace: "occasional" },
    color: { high_contrast_blocks: "primary", soft_tonal_layers: "occasional", duotone_field: "occasional", accent_only: "occasional", monochromatic_restraint: "rare" },
    imagery: { abstract_shapes: "primary", full_bleed_background: "common", illustration_system: "common", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "rare", macro_detail: "rare", multi_product_group: "rare", duotone_image: "occasional", editorial_crop: "occasional", no_imagery: "occasional" },
    cta: { badge_cta: "primary", prominent_button: "occasional", embedded_signature: "occasional", text_link: "occasional", edge_tab: "occasional", quiet_bottom_rail: "rare" },
    logo: { stamp_overlay: "primary", large_brand_mark: "common", header_anchored: "occasional", signature_bottom: "occasional", small_confident_corner: "rare" },
    device: { oversized_punctuation: "primary", letterform_motif: "primary", text_as_pattern: "primary", corner_frame: "common", numeric_overlay: "occasional", negative_third: "occasional", brand_vector_corner: "occasional", editorial_hairline: "occasional", column_rule: "occasional", stamped_initials: "occasional" },
    palette: ["#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8", "#F7DC6F", "#BB8FCE", "#2C3E50"],
    fonts: { headline: "'Futura', sans-serif", body: "'Helvetica Neue', sans-serif", meta: "'Futura', sans-serif" },
  },
  letterpress_hand_set: {
    name: "Letterpress Hand Set",
    composition_bias: { poster_stack: "primary", centered_symmetric: "primary", asymmetric: "common", edge_anchored: "common", modular_grid: "occasional", grid_broken: "occasional" },
    density: { dense: "primary", balanced: "common", maximal: "occasional", sparse: "occasional" },
    typography: { tight_stacked_display: "primary", loose_small_editorial: "occasional", restrained_geometric: "occasional", mixed_weight_aggressive: "occasional", utility_monospace: "occasional" },
    color: { monochromatic_restraint: "primary", duotone_field: "primary", accent_only: "common", high_contrast_blocks: "occasional", soft_tonal_layers: "refused" },
    imagery: { no_imagery: "primary", product_cutout: "rare", lifestyle_context: "rare", flat_lay_composition: "rare", model_photography: "refused", macro_detail: "refused", multi_product_group: "rare", editorial_crop: "occasional", full_bleed_background: "rare", duotone_image: "occasional", illustration_system: "occasional", abstract_shapes: "occasional" },
    cta: { badge_cta: "primary", text_link: "common", embedded_signature: "occasional", prominent_button: "occasional", edge_tab: "occasional", quiet_bottom_rail: "occasional" },
    logo: { large_brand_mark: "primary", stamp_overlay: "primary", signature_bottom: "common", small_confident_corner: "occasional", header_anchored: "occasional" },
    device: { letterform_motif: "primary", corner_frame: "primary", stamped_initials: "primary", oversized_punctuation: "common", text_as_pattern: "common", negative_third: "occasional", brand_vector_corner: "primary", editorial_hairline: "common", column_rule: "occasional", numeric_overlay: "occasional" },
    palette: ["#1A1A1A", "#F5F0E8", "#8B0000", "#2F4F4F", "#D4A574", "#708090", "#FFF8DC", "#3D3D3D"],
    fonts: { headline: "'Playfair Display', serif", body: "'EB Garamond', serif", meta: "'Courier New', monospace" },
  },
};

export default SCHOOL_ATOMS;

// ─── School Design Profiles (for Brand DNA affinity scoring) ─────

export interface SchoolDesignProfile {
  layoutDensity: "sparse" | "balanced" | "dense" | "maximal";
  minimalVsMaximal: number; // 1 (minimal) – 5 (maximal)
  whitespace: "generous" | "moderate" | "tight";
  illustrationHeavy: boolean;
  photographyDriven: boolean;
  imageryStyle: string[]; // preferred imagery atom types for this school
  moodTags: string[];
}

export const SCHOOL_DESIGN_PROFILES: Record<string, SchoolDesignProfile> = {
  swiss:               { layoutDensity: "sparse",    minimalVsMaximal: 1, whitespace: "generous", illustrationHeavy: false, photographyDriven: false, imageryStyle: ["product_cutout", "no_imagery", "editorial_crop"], moodTags: ["clean", "precise", "orderly", "grid", "neutral"] },
  bauhaus:             { layoutDensity: "balanced",  minimalVsMaximal: 2, whitespace: "moderate", illustrationHeavy: true,  photographyDriven: false, imageryStyle: ["abstract_shapes", "illustration_system", "no_imagery"], moodTags: ["geometric", "playful", "structured", "primary", "experimental"] },
  modernist_poster:    { layoutDensity: "balanced",  minimalVsMaximal: 3, whitespace: "moderate", illustrationHeavy: false, photographyDriven: true,  imageryStyle: ["editorial_crop", "full_bleed_background", "model_photography", "lifestyle_context"], moodTags: ["bold", "dramatic", "poster", "high-contrast", "editorial"] },
  minimal_product:     { layoutDensity: "sparse",    minimalVsMaximal: 1, whitespace: "generous", illustrationHeavy: false, photographyDriven: false, imageryStyle: ["product_cutout", "flat_lay_composition", "no_imagery"], moodTags: ["clean", "pure", "refined", "white-space", "product"] },
  luxury_fashion_editorial: { layoutDensity: "sparse", minimalVsMaximal: 2, whitespace: "generous", illustrationHeavy: false, photographyDriven: true, imageryStyle: ["model_photography", "lifestyle_context", "editorial_crop", "macro_detail", "flat_lay_composition"], moodTags: ["elegant", "sophisticated", "editorial", "fashion", "premium"] },
  japanese_minimal:    { layoutDensity: "sparse",    minimalVsMaximal: 1, whitespace: "generous", illustrationHeavy: false, photographyDriven: false, imageryStyle: ["product_cutout", "no_imagery", "macro_detail"], moodTags: ["serene", "intentional", "quiet", "zen", "emptiness"] },
  information_design:  { layoutDensity: "dense",     minimalVsMaximal: 3, whitespace: "tight",    illustrationHeavy: false, photographyDriven: false, imageryStyle: ["no_imagery", "illustration_system", "product_cutout"], moodTags: ["functional", "data-driven", "clear", "systematic", "diagrammatic"] },
  editorial_magazine:  { layoutDensity: "balanced",  minimalVsMaximal: 3, whitespace: "moderate", illustrationHeavy: false, photographyDriven: true,  imageryStyle: ["model_photography", "lifestyle_context", "editorial_crop", "flat_lay_composition", "macro_detail"], moodTags: ["storytelling", "warm", "human", "narrative", "periodical"] },
  brutalist_web:       { layoutDensity: "maximal",   minimalVsMaximal: 5, whitespace: "tight",    illustrationHeavy: true,  photographyDriven: false, imageryStyle: ["abstract_shapes", "full_bleed_background", "no_imagery"], moodTags: ["raw", "confrontational", "digital", "anti-design", "grunge"] },
  anti_design_diy:   { layoutDensity: "maximal",   minimalVsMaximal: 5, whitespace: "tight",    illustrationHeavy: true,  photographyDriven: false, imageryStyle: ["illustration_system", "full_bleed_background", "flat_lay_composition"], moodTags: ["chaotic", "authentic", "DIY", "punk", "anti-system"] },
  folk_vernacular:     { layoutDensity: "dense",     minimalVsMaximal: 4, whitespace: "tight",    illustrationHeavy: true,  photographyDriven: false, imageryStyle: ["illustration_system", "abstract_shapes", "flat_lay_composition"], moodTags: ["warm", "handmade", "traditional", "craft", "heritage"] },
  streetwear_graphic:  { layoutDensity: "maximal",   minimalVsMaximal: 5, whitespace: "tight",    illustrationHeavy: true,  photographyDriven: true,  imageryStyle: ["model_photography", "lifestyle_context", "flat_lay_composition", "product_cutout"], moodTags: ["youthful", "rebellious", "graphic", "urban", "bold"] },
  y2k_futurist:        { layoutDensity: "maximal",   minimalVsMaximal: 5, whitespace: "tight",    illustrationHeavy: true,  photographyDriven: false, imageryStyle: ["abstract_shapes", "full_bleed_background", "illustration_system"], moodTags: ["futuristic", "digital", "playful", "chrome", "tech-optimism"] },
  tactical_utility:    { layoutDensity: "dense",     minimalVsMaximal: 3, whitespace: "tight",    illustrationHeavy: false, photographyDriven: false, imageryStyle: ["product_cutout", "no_imagery", "macro_detail"], moodTags: ["functional", "tactical", "precise", "military", "systematic"] },
  corporate_systematic:{ layoutDensity: "balanced",  minimalVsMaximal: 3, whitespace: "moderate", illustrationHeavy: false, photographyDriven: false, imageryStyle: ["product_cutout", "no_imagery", "editorial_crop"], moodTags: ["professional", "trustworthy", "systematic", "corporate", "stable"] },
  organic_expressive:  { layoutDensity: "balanced",  minimalVsMaximal: 2, whitespace: "moderate", illustrationHeavy: true,  photographyDriven: true,  imageryStyle: ["lifestyle_context", "editorial_crop", "flat_lay_composition", "product_cutout"], moodTags: ["warm", "natural", "expressive", "fluid", "hand-drawn"] },
  craft_artisan:       { layoutDensity: "balanced",  minimalVsMaximal: 2, whitespace: "moderate", illustrationHeavy: true,  photographyDriven: true,  imageryStyle: ["product_cutout", "flat_lay_composition", "macro_detail", "editorial_crop"], moodTags: ["handmade", "warm", "authentic", "artisan", "tactile"] },
  midcentury_modern:   { layoutDensity: "balanced",  minimalVsMaximal: 3, whitespace: "moderate", illustrationHeavy: true,  photographyDriven: true,  imageryStyle: ["product_cutout", "lifestyle_context", "model_photography", "illustration_system"], moodTags: ["retro", "optimistic", "geometric", "atomic", "warm"] },
  memphis_postmodern:  { layoutDensity: "maximal",   minimalVsMaximal: 5, whitespace: "tight",    illustrationHeavy: true,  photographyDriven: false, imageryStyle: ["abstract_shapes", "illustration_system", "full_bleed_background"], moodTags: ["playful", "geometric", "bold", "irregular", "pop"] },
  letterpress_hand_set:{ layoutDensity: "dense",     minimalVsMaximal: 3, whitespace: "tight",    illustrationHeavy: false, photographyDriven: false, imageryStyle: ["no_imagery", "editorial_crop"], moodTags: ["vintage", "tactile", "craft", "ink", "typographic"] },
};

// ─── Brand DNA Affinity Scoring ────────────────────────────────────

export interface BrandDesignDNA {
  layout_density?: string;        // sparse | balanced | dense
  minimal_vs_maximal?: number;   // 1–5
  whitespace_usage?: string;     // generous | moderate | tight
  illustration_preference?: string;
  icon_style?: string;
  animation_style?: string;
  photography_style?: string;
  mood_descriptors?: string[];
}

export function scoreSchoolAffinity(dna: BrandDesignDNA | null | undefined, schoolKey: string): number {
  if (!dna) return 0;
  const profile = SCHOOL_DESIGN_PROFILES[schoolKey];
  if (!profile) return 0;

  let score = 0;

  // Layout density match (0–25)
  const brandDensity = dna.layout_density || "balanced";
  if (profile.layoutDensity === brandDensity) score += 25;
  else if (
    (brandDensity === "sparse" && profile.layoutDensity === "balanced") ||
    (brandDensity === "balanced" && (profile.layoutDensity === "sparse" || profile.layoutDensity === "dense")) ||
    (brandDensity === "dense" && (profile.layoutDensity === "balanced" || profile.layoutDensity === "maximal")) ||
    (brandDensity === "maximal" && profile.layoutDensity === "dense")
  ) score += 12;

  // Minimal vs maximal proximity (0–20)
  const brandMinMax = dna.minimal_vs_maximal ?? 3;
  const diff = Math.abs(profile.minimalVsMaximal - brandMinMax);
  if (diff <= 0) score += 20;
  else if (diff <= 1) score += 15;
  else if (diff <= 2) score += 8;

  // Whitespace match (0–15)
  const brandWs = dna.whitespace_usage || "moderate";
  if (profile.whitespace === brandWs) score += 15;
  else if (
    (brandWs === "generous" && profile.whitespace === "moderate") ||
    (brandWs === "moderate" && (profile.whitespace === "generous" || profile.whitespace === "tight")) ||
    (brandWs === "tight" && profile.whitespace === "moderate")
  ) score += 7;

  // Illustration preference (0–15)
  const brandIllust = (dna.illustration_preference || "").toLowerCase();
  const wantsIllust = brandIllust.includes("illustration") || brandIllust.includes("drawn") || brandIllust.includes("hand");
  const avoidsIllust = brandIllust.includes("photo") || brandIllust.includes("none") || brandIllust.includes("minimal");
  if (wantsIllust && profile.illustrationHeavy) score += 15;
  else if (avoidsIllust && !profile.illustrationHeavy) score += 15;
  else if (!wantsIllust && !avoidsIllust) score += 7; // neutral

  // Photography preference (0–10)
  const brandPhoto = (dna.photography_style || "").toLowerCase();
  const wantsPhoto = brandPhoto.includes("photo") || brandPhoto.includes("editorial") || brandPhoto.includes("lifestyle");
  if (wantsPhoto && profile.photographyDriven) score += 10;
  else if (!wantsPhoto && !profile.photographyDriven) score += 5;

  // Mood overlap (0–15 cap)
  const brandMoods = (dna.mood_descriptors || []).map((m) => m.toLowerCase());
  const overlap = profile.moodTags.filter((t) => brandMoods.some((m) => m.includes(t) || t.includes(m)));
  score += Math.min(overlap.length * 5, 15);

  return Math.min(score, 100);
}

export function getAffinityLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "High match", color: "#16a34a" };
  if (score >= 60) return { label: "Good match", color: "#65a30d" };
  if (score >= 40) return { label: "Fair match", color: "#ca8a04" };
  return { label: "Low match", color: "#9ca3af" };
}

// ─── Composition Mapping ───────────────────────────────────────────

export function getCompositionForSchool(schoolKey: string): string {
  const map: Record<string, string> = {
    swiss: "numbered_list",
    bauhaus: "object_grid",
    modernist_poster: "announcement_banner",
    minimal_product: "centered_minimal",
    luxury_fashion_editorial: "editorial_split",
    japanese_minimal: "centered_minimal",
    information_design: "numbered_list",
    editorial_magazine: "editorial_split",
    brutalist_web: "announcement_banner",
    anti_design_diy: "text_overlay",
    folk_vernacular: "object_grid",
    streetwear_graphic: "playlist_cover",
    y2k_futurist: "playlist_cover",
    tactical_utility: "report_summary",
    corporate_systematic: "brief_highlight",
    organic_expressive: "hero_text_bottom",
    craft_artisan: "product_showcase",
    midcentury_modern: "editorial_split",
    memphis_postmodern: "object_grid",
    letterpress_hand_set: "editorial_essay",
  };
  return map[schoolKey] || "editorial_split";
}

// ─── Image-Type → Composition Auto-Detection ────────────────────────

const FASHION_LIFESTYLE_SCHOOLS = new Set([
  "luxury_fashion_editorial",
  "editorial_magazine",
  "streetwear_graphic",
  "organic_expressive",
]);

const PRODUCT_FOCUSED_SCHOOLS = new Set([
  "minimal_product",
  "craft_artisan",
  "midcentury_modern",
  "tactical_utility",
  "corporate_systematic",
  "japanese_minimal",
]);

/**
 * Given a list of imagery atoms detected in a specimen and the design school,
 * returns the best image-native composition override, or null to fall back to
 * the school default.
 *
 * Detection priority (first match wins):
 *   product_cutout       → floating_product
 *   flat_lay_composition → product_showcase (or before_after_split for product schools)
 *   macro_detail         → product_detail_callouts
 *   multi_product_group  → object_grid
 *   model_photography    → campaign_hero (fashion schools) / lookbook_spread (others)
 *   lifestyle_context    → campaign_hero (fashion schools) / lookbook_spread (others)
 *   editorial_crop       → editorial_split (portrait) / otherwise no override
 *   illustration_system  → object_grid
 *   abstract_shapes      → no override (school default)
 */
export function getCompositionFromImageryAtoms(
  imageryAtoms: string[] | null | undefined,
  schoolKey: string,
): string | null {
  if (!imageryAtoms || imageryAtoms.length === 0) return null;

  const atoms = new Set(imageryAtoms);

  // 1) Product cutout → Floating Product is the gold standard for product shots
  if (atoms.has("product_cutout")) {
    // If macro_detail is also present, product_detail_callouts takes priority
    // — the primary intent is zooming into product features, not showcasing the whole product
    if (atoms.has("macro_detail")) {
      return "product_detail_callouts";
    }
    // For craft/artisan schools, keep product_showcase unless specimen has
    // explicit model or lifestyle context suggesting otherwise
    if (PRODUCT_FOCUSED_SCHOOLS.has(schoolKey)) {
      // If combined with model or lifestyle, suggest campaign_hero instead
      if (atoms.has("model_photography") || atoms.has("lifestyle_context")) {
        return FASHION_LIFESTYLE_SCHOOLS.has(schoolKey) ? "campaign_hero" : "lookbook_spread";
      }
      return "floating_product";
    }
    return "floating_product";
  }

  // 2) Flat lay composition → Product Showcase or Before & After
  if (atoms.has("flat_lay_composition")) {
    // Product-focused schools: use before_after_split for comparison storytelling
    if (PRODUCT_FOCUSED_SCHOOLS.has(schoolKey)) {
      return "before_after_split";
    }
    return "product_showcase";
  }

  // 3) Macro detail → Product Detail Callouts (the tech zoom-circle comp)
  if (atoms.has("macro_detail")) {
    return "product_detail_callouts";
  }

  // 4) Multi-product group → Object Grid
  if (atoms.has("multi_product_group")) {
    return "object_grid";
  }

  // 5) Model photography → Campaign Hero or Lookbook Spread
  if (atoms.has("model_photography")) {
    if (FASHION_LIFESTYLE_SCHOOLS.has(schoolKey)) {
      return "campaign_hero";
    }
    return "lookbook_spread";
  }

  // 6) Lifestyle context → same tier as model photography
  if (atoms.has("lifestyle_context")) {
    if (FASHION_LIFESTYLE_SCHOOLS.has(schoolKey)) {
      return "campaign_hero";
    }
    return "lookbook_spread";
  }

  // 7) Illustration system → Object Grid for illustration-heavy schools
  if (atoms.has("illustration_system")) {
    return "object_grid";
  }

  // 8) Editorial crop on portrait-oriented schools → split_screen_editorial
  if (atoms.has("editorial_crop")) {
    if (FASHION_LIFESTYLE_SCHOOLS.has(schoolKey)) {
      return "split_screen_editorial";
    }
    return null; // use school default for non-fashion schools
  }

  // 9) Duotone image → Layer Cake (layered editorial)
  if (atoms.has("duotone_image")) {
    return "layer_cake";
  }

  // 10) Abstract shapes → Layer Cake for illustration-heavy schools
  if (atoms.has("abstract_shapes")) {
    if (atoms.has("illustration_system") || atoms.has("duotone_image")) {
      return "layer_cake";
    }
    return null; // use school default
  }

  // 11) Full-bleed background → Full-Width Image Banner
  if (atoms.has("full_bleed_background")) {
    return "full_width_image_banner";
  }

  // Everything else: fall back to school default
  return null;
}

export function getSchoolColor(schoolKey: string): string {
  const palette = SCHOOL_ATOMS[schoolKey]?.palette;
  if (palette && palette.length > 2) return palette[2];
  return "#666666";
}