// ─── Atomic Commerce Pricing Engine ─────────────────────────────
// Dynamic pricing based on: rarity score × atom uniqueness × curator reputation × school demand

export interface PricingFactors {
  rarity_score: number;        // 0-100: how rare is this specimen's atom combination?
  atom_uniqueness: number;     // 0-100: how unique are the atoms compared to other specimens?
  curator_reputation: number;  // 0-100: aggregated curator quality score
  school_demand: number;       // 0-100: how in-demand is this design school?
  specimen_count: number;      // total specimens in this school/style for scarcity calculation
}

export interface MarketplaceListing {
  specimenId: string;
  title: string;
  primaryDiscipline: string;
  format: string;
  previewUrl: string | null;
  pricingFactors: PricingFactors;
  basePrice: number;
  finalPrice: number;
  priceLabel: string; // e.g. "Premium" | "Standard" | "Rare" | "Common"
  curatorCount: number;
  approvalConfidence: number;
}

// ─── Constants ─────────────────────────────────────────────────────

const BASE_PRICE = 49; // USD base for any template

const SCHOOL_BASE_MULTIPLIERS: Record<string, number> = {
  luxury_fashion_editorial: 1.4,
  editorial_magazine: 1.3,
  swiss: 1.1,
  bauhaus: 1.2,
  japanese_minimal: 1.25,
  modernist_poster: 1.15,
  brutalist_web: 0.9,
  anti_design_diy: 0.85,
  craft_artisan: 1.2,
  letterpress_hand_set: 1.15,
  midcentury_modern: 1.1,
  memphis_postmodern: 0.95,
  minimal_product: 1.0,
  information_design: 1.05,
  tactical_utility: 0.9,
  corporate_systematic: 0.85,
  organic_expressive: 1.1,
  folk_vernacular: 0.95,
  streetwear_graphic: 1.05,
  y2k_futurist: 1.0,
};

const PRICE_TIERS = [
  { max: 49, label: "Standard", color: "#6b7280" },
  { max: 79, label: "Premium", color: "#d97706" },
  { max: 129, label: "Rare", color: "#c45d3a" },
  { max: 199, label: "Collector", color: "#b91c1c" },
  { max: Infinity, label: "Museum Grade", color: "#1a1a1a" },
];

// ─── Core pricing function ─────────────────────────────────────────

export function computeMarketplacePrice(
  specimen: {
    id: string;
    primary_discipline: string;
    corrected_atoms?: { axis: string; value: string }[];
    extracted_atoms?: { axis: string; value: string }[];
    preflight_scores?: { overall?: number; atom_usefulness?: number };
    curator_notes?: string;
    generation_batch?: string;
  },
  allSpecimens: { id: string; primary_discipline: string; extracted_atoms?: { axis: string; value: string }[] }[],
): MarketplaceListing {
  const atoms = specimen.corrected_atoms?.length
    ? specimen.corrected_atoms
    : specimen.extracted_atoms || [];

  // ── Rarity score: how many other specimens share this school? ──
  const school = specimen.primary_discipline;
  const sameSchoolCount = allSpecimens.filter((s) => s.primary_discipline === school).length;
  const rarityScore = Math.min(100, Math.max(10, 100 - sameSchoolCount * 3));

  // ── Atom uniqueness: how unique are the atom combinations? ──
  let uniquenessScore = 50;
  if (atoms.length > 0) {
    const atomKeys = atoms.map((a) => `${a.axis}:${a.value}`);
    let sharedCount = 0;
    for (const other of allSpecimens) {
      if (other.id === specimen.id) continue;
      const otherAtoms = other.extracted_atoms || [];
      const otherKeys = otherAtoms.map((a: { axis: string; value: string }) => `${a.axis}:${a.value}`);
      const overlap = atomKeys.filter((k) => otherKeys.includes(k)).length;
      if (overlap > atomKeys.length * 0.6) sharedCount++;
    }
    uniquenessScore = Math.min(100, Math.max(10, 100 - sharedCount * 5));
  }

  // ── Curator reputation: based on preflight scores ──
  const overallScore = specimen.preflight_scores?.overall || 0.7;
  const atomUsefulness = specimen.preflight_scores?.atom_usefulness || 0.7;
  const curatorRep = Math.round((overallScore + atomUsefulness) / 2 * 100);

  // ── School demand: some schools are trendier ──
  const schoolMultiplier = SCHOOL_BASE_MULTIPLIERS[school] || 1.0;

  // ── Weighted composite ──
  const compositeScore =
    rarityScore * 0.30 +
    uniquenessScore * 0.35 +
    curatorRep * 0.20 +
    50 * 0.15; // base demand component

  const pricingFactors: PricingFactors = {
    rarity_score: rarityScore,
    atom_uniqueness: uniquenessScore,
    curator_reputation: curatorRep,
    school_demand: Math.round(schoolMultiplier * 100),
    specimen_count: allSpecimens.length,
  };

  // ── Final price: base × school multiplier × composite factor ──
  const priceMultiplier = 0.5 + (compositeScore / 100) * 1.5; // 0.5x to 2.0x
  const rawPrice = BASE_PRICE * schoolMultiplier * priceMultiplier;
  const finalPrice = Math.round(rawPrice);

  // ── Tier label ──
  const tier = PRICE_TIERS.find((t) => finalPrice <= t.max) || PRICE_TIERS[PRICE_TIERS.length - 1];

  return {
    specimenId: specimen.id,
    title: "", // filled by caller
    primaryDiscipline: school,
    format: "", // filled by caller
    previewUrl: null,
    pricingFactors,
    basePrice: BASE_PRICE,
    finalPrice,
    priceLabel: tier.label,
    curatorCount: Math.max(1, Math.round(curatorRep / 20)),
    approvalConfidence: Math.round(overallScore * 100),
  };
}

export function getPriceTierColor(price: number): string {
  for (const tier of PRICE_TIERS) {
    if (price <= tier.max) return tier.color;
  }
  return PRICE_TIERS[PRICE_TIERS.length - 1].color;
}

export function getPriceTierLabel(price: number): string {
  for (const tier of PRICE_TIERS) {
    if (price <= tier.max) return tier.label;
  }
  return PRICE_TIERS[PRICE_TIERS.length - 1].label;
}

export function formatPriceFactors(factors: PricingFactors): string[] {
  const parts: string[] = [];
  if (factors.rarity_score >= 70) parts.push("Rare composition");
  if (factors.atom_uniqueness >= 70) parts.push("Unique atom signature");
  if (factors.curator_reputation >= 80) parts.push("Top curator approved");
  if (factors.school_demand >= 120) parts.push("High-demand school");
  if (parts.length === 0) parts.push("Standard listing");
  return parts;
}