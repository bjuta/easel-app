// ═══════════════════════════════════════════════════════════════
// Atom Taxonomy — Canonical atom values and reference school data
// Loaded from the Easel design school knowledge base.
// ═══════════════════════════════════════════════════════════════

import type { AtomTaxonomy, ReferenceSchoolEntry } from './types.js';

// ─── Atom Families ───────────────────────────────────────────────
// Derived from schoolAtoms.ts + brandDesignSystemSchemas.ts

export const ATOM_TAXONOMY: AtomTaxonomy = {
  families: {
    composition_bias: {
      key: 'composition_bias',
      values: ['modular_grid', 'edge_anchored', 'asymmetric', 'poster_stack', 'grid_broken', 'centered_symmetric', 'centered_axial', 'diagonal_tension'],
      description: 'How content elements are arranged on the surface',
    },
    density: {
      key: 'density',
      values: ['balanced', 'sparse', 'information_dense', 'dense', 'maximal', 'spacious'],
      description: 'Information density and whitespace usage',
    },
    typographic_temperament: {
      key: 'typographic_temperament',
      values: ['grotesque_neutral', 'restrained_geometric', 'loose_small_editorial', 'tight_stacked_display', 'mixed_weight_aggressive', 'utility_monospace', 'serif_editorial', 'humanist_sans'],
      description: 'The personality and weight distribution of type across the system',
    },
    color_application_strategy: {
      key: 'color_application_strategy',
      values: ['accent_only', 'monochromatic_restraint', 'duotone_field', 'high_contrast_blocks', 'soft_tonal_layers', 'saturated_expressive'],
      description: 'How color is applied across surfaces',
    },
    imagery_mode: {
      key: 'imagery_mode',
      values: ['documentary', 'editorial_crop', 'full_bleed_background', 'duotone_image', 'illustration_system', 'abstract_shapes', 'no_imagery', 'product_cutout', 'lifestyle_context', 'flat_lay_composition', 'model_photography', 'macro_detail', 'multi_product_group', 'abstract_graphic'],
      description: 'The primary mode for imagery treatment across the system',
    },
    motion_behavior: {
      key: 'motion_behavior',
      values: ['subtle_fade', 'purposeful_transition', 'no_motion', 'kinetic_expressive', 'ambient_loop', 'snap_cut'],
      description: 'The animation and transition personality of the system',
    },
    cta_behavior: {
      key: 'cta_behavior',
      values: ['direct_button', 'quiet_bottom_rail', 'text_link', 'edge_tab', 'embedded_signature', 'prominent_button', 'badge_cta'],
      description: 'How calls-to-action are presented and prioritized',
    },
    logo_placement: {
      key: 'logo_placement',
      values: ['small_confident_corner', 'header_anchored', 'signature_bottom', 'large_brand_mark', 'stamp_overlay'],
      description: 'Where the logo is placed on surfaces',
    },
    decorative_device: {
      key: 'decorative_device',
      values: ['editorial_hairline', 'column_rule', 'numeric_overlay', 'oversized_punctuation', 'letterform_motif', 'negative_third', 'text_as_pattern', 'stamped_initials', 'brand_vector_corner', 'corner_frame'],
      description: 'Recurring non-content design elements',
    },
  },
};

/** Check if a value is valid for a given atom family */
export function isValidAtomValue(family: string, value: string): boolean {
  const f = ATOM_TAXONOMY.families[family];
  if (!f) return false;
  return f.values.includes(value);
}

/** Get all valid values for an atom family */
export function getAtomValues(family: string): string[] {
  return ATOM_TAXONOMY.families[family]?.values ?? [];
}

/** Get atom family keys */
export function getAtomFamilyKeys(): string[] {
  return Object.keys(ATOM_TAXONOMY.families);
}

// ─── Reference School Registry ───────────────────────────────────
// Each school declares its refused atoms and hybrid compatibility.
// Derived from SCHOOL_ATOMS in schoolAtoms.ts.

export const REFERENCE_SCHOOL_REGISTRY: Record<string, ReferenceSchoolEntry> = {
  swiss: {
    id: 'swiss',
    name: 'Swiss International',
    refusedAtoms: {
      composition_bias: ['grid_broken'],
      density: ['maximal'],
      typographic_temperament: ['mixed_weight_aggressive'],
      color_application_strategy: ['saturated_expressive'],
      imagery_mode: ['abstract_shapes'],
    },
    antiRules: {
      composition_bias: ['diagonal_tension', 'centered_axial'],
    },
    hybridRules: {
      compatible: ['information_design', 'corporate_systematic', 'minimal_product', 'japanese_minimal', 'tactical_utility'],
    },
  },
  bauhaus: {
    id: 'bauhaus',
    name: 'Bauhaus',
    refusedAtoms: {
      imagery_mode: ['model_photography'],
      logo_placement: ['stamp_overlay'],
      typographic_temperament: ['mixed_weight_aggressive'],
    },
    hybridRules: {
      compatible: ['modernist_poster', 'midcentury_modern', 'memphis_postmodern', 'swiss'],
    },
  },
  modernist_poster: {
    id: 'modernist_poster',
    name: 'Modernist Poster',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['bauhaus', 'streetwear_graphic', 'editorial_magazine', 'letterpress_hand_set'],
    },
  },
  minimal_product: {
    id: 'minimal_product',
    name: 'Minimal Product',
    refusedAtoms: {
      composition_bias: ['grid_broken'],
      density: ['maximal'],
      typographic_temperament: ['mixed_weight_aggressive'],
      color_application_strategy: ['saturated_expressive'],
      imagery_mode: ['abstract_shapes', 'abstract_graphic'],
      cta_behavior: ['badge_cta'],
      logo_placement: ['stamp_overlay'],
    },
    antiRules: {
      composition_bias: ['diagonal_tension'],
    },
    hybridRules: {
      compatible: ['japanese_minimal', 'luxury_fashion_editorial', 'craft_artisan', 'swiss'],
    },
  },
  luxury_fashion_editorial: {
    id: 'luxury_fashion_editorial',
    name: 'Luxury Fashion Editorial',
    refusedAtoms: {
      typographic_temperament: ['utility_monospace'],
      logo_placement: [],
    },
    hybridRules: {
      compatible: ['editorial_magazine', 'minimal_product', 'japanese_minimal'],
    },
  },
  japanese_minimal: {
    id: 'japanese_minimal',
    name: 'Japanese Minimal',
    refusedAtoms: {
      density: ['maximal'],
      typographic_temperament: ['mixed_weight_aggressive'],
      color_application_strategy: ['saturated_expressive'],
      cta_behavior: ['badge_cta'],
      logo_placement: ['stamp_overlay'],
    },
    hybridRules: {
      compatible: ['minimal_product', 'swiss', 'information_design'],
    },
  },
  information_design: {
    id: 'information_design',
    name: 'Information Design',
    refusedAtoms: {
      density: ['maximal'],
      typographic_temperament: ['mixed_weight_aggressive'],
      imagery_mode: ['model_photography', 'abstract_graphic'],
      logo_placement: ['stamp_overlay'],
    },
    antiRules: {
      composition_bias: ['diagonal_tension', 'centered_axial'],
    },
    hybridRules: {
      compatible: ['swiss', 'corporate_systematic', 'tactical_utility'],
    },
  },
  editorial_magazine: {
    id: 'editorial_magazine',
    name: 'Editorial Magazine',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['luxury_fashion_editorial', 'modernist_poster', 'organic_expressive'],
    },
  },
  brutalist_web: {
    id: 'brutalist_web',
    name: 'Brutalist Web',
    refusedAtoms: {
      imagery_mode: ['model_photography'],
    },
    hybridRules: {
      compatible: ['anti_design_diy', 'y2k_futurist'],
    },
  },
  anti_design_diy: {
    id: 'anti_design_diy',
    name: 'Anti Design DIY',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['brutalist_web', 'folk_vernacular', 'streetwear_graphic'],
    },
  },
  folk_vernacular: {
    id: 'folk_vernacular',
    name: 'Folk Vernacular',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['craft_artisan', 'organic_expressive', 'letterpress_hand_set'],
    },
  },
  streetwear_graphic: {
    id: 'streetwear_graphic',
    name: 'Streetwear Graphic',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['modernist_poster', 'anti_design_diy', 'y2k_futurist'],
    },
  },
  y2k_futurist: {
    id: 'y2k_futurist',
    name: 'Y2K Futurist',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['brutalist_web', 'streetwear_graphic'],
    },
  },
  tactical_utility: {
    id: 'tactical_utility',
    name: 'Tactical Utility',
    refusedAtoms: {
      density: [],
      imagery_mode: ['model_photography'],
      typographic_temperament: [],
    },
    hybridRules: {
      compatible: ['information_design', 'corporate_systematic', 'swiss'],
    },
  },
  corporate_systematic: {
    id: 'corporate_systematic',
    name: 'Corporate Systematic',
    refusedAtoms: {
      composition_bias: ['grid_broken'],
      density: ['maximal'],
      typographic_temperament: ['mixed_weight_aggressive'],
      logo_placement: ['stamp_overlay'],
    },
    hybridRules: {
      compatible: ['information_design', 'tactical_utility', 'swiss'],
    },
  },
  organic_expressive: {
    id: 'organic_expressive',
    name: 'Organic Expressive',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['editorial_magazine', 'craft_artisan', 'folk_vernacular'],
    },
  },
  craft_artisan: {
    id: 'craft_artisan',
    name: 'Craft Artisan',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['folk_vernacular', 'organic_expressive', 'letterpress_hand_set'],
    },
  },
  midcentury_modern: {
    id: 'midcentury_modern',
    name: 'Midcentury Modern',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['bauhaus', 'organic_expressive', 'editorial_magazine'],
    },
  },
  memphis_postmodern: {
    id: 'memphis_postmodern',
    name: 'Memphis Postmodern',
    refusedAtoms: {},
    hybridRules: {
      compatible: ['bauhaus', 'anti_design_diy', 'y2k_futurist'],
    },
  },
  letterpress_hand_set: {
    id: 'letterpress_hand_set',
    name: 'Letterpress Hand Set',
    refusedAtoms: {
      color_application_strategy: ['soft_tonal_layers'],
      imagery_mode: ['model_photography', 'macro_detail'],
    },
    hybridRules: {
      compatible: ['craft_artisan', 'folk_vernacular', 'modernist_poster'],
    },
  },
};

/** Get all canonical school IDs */
export function getSchoolIds(): string[] {
  return Object.keys(REFERENCE_SCHOOL_REGISTRY);
}

/** Check if a school ID is canonical */
export function isCanonicalSchoolId(id: string): boolean {
  return id in REFERENCE_SCHOOL_REGISTRY;
}

/** Get the school entry or null */
export function getSchoolEntry(id: string): ReferenceSchoolEntry | null {
  return REFERENCE_SCHOOL_REGISTRY[id] ?? null;
}

/** Check whether a secondary school is compatible with the primary */
export function areSchoolsCompatible(primaryId: string, secondaryId: string): boolean {
  const primary = getSchoolEntry(primaryId);
  if (!primary) return false;
  const compatibles = (primary.hybridRules?.['compatible'] ?? []) as string[];
  return compatibles.includes(secondaryId);
}

/** Check whether a given atom value is in the refused set for the school+family */
export function isAtomRefusedBySchool(schoolId: string, family: string, value: string): boolean {
  const school = getSchoolEntry(schoolId);
  if (!school) return false;
  const refused = school.refusedAtoms?.[family] ?? [];
  const anti = school.antiRules?.[family] ?? [];
  return refused.includes(value) || anti.includes(value);
}

// ─── Contrast utilities ───────────────────────────────────────────

/** Parse a hex color to RGB components */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

/** Compute relative luminance (WCAG 2.1) */
function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const toLinear = (c: number): number => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/** Compute WCAG 2.1 contrast ratio between two hex colors */
export function contrastRatio(hex1: string, hex2: string): number | null {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  if (l1 === null || l2 === null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check WCAG AA contrast compliance.
 * @param foreground - hex color for text
 * @param background - hex color for background
 * @param isLargeText - large text has a lower threshold (3:1 vs 4.5:1)
 */
export function meetsWcagAA(foreground: string, background: string, isLargeText: boolean): boolean {
  const ratio = contrastRatio(foreground, background);
  if (ratio === null) return true; // can't verify, don't block
  const threshold = isLargeText ? 3.0 : 4.5;
  return ratio >= threshold;
}

/** Known problematic color combinations from the Peach Cars spec */
export const KNOWN_CONTRAST_ISSUES: Array<{ foreground: string; background: string; role: string; passAlternative: string }> = [
  {
    foreground: '#FFFFFF',
    background: '#FE3176',
    role: 'white-on-peach',
    passAlternative: '#D81B5F',
  },
];