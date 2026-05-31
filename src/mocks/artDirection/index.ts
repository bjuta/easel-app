// ═══════════════════════════════════════════════════════════════
// Art Direction System — Mock Data
// Centralized mock data shaped like future API contracts
// ═══════════════════════════════════════════════════════════════

export type BrandDesignSystemStatus = "draft" | "needs_review" | "approved" | "rejected" | "outdated";

export interface BrandSummary {
  name: string;
  industry?: string;
  subIndustry?: string;
  positioning?: string;
  audience: string[];
  trustNeeds: string[];
  riskProfile: string[];
}

export interface ArtDirectionDNA {
  primaryReferenceSchool: string;
  secondaryReferenceSchools: string[];
  forbiddenReferenceSchools: string[];
  rationale: string;
  coreVisualPromise: string;
  risks: string[];
  whenToBreak: string;
  whenNotToBreak: string;
}

export interface DesignTokens {
  color: Record<string, DesignToken>;
  typography: Record<string, DesignToken>;
  spacing: Record<string, DesignToken>;
  grid: Record<string, DesignToken>;
  radius: Record<string, DesignToken>;
  stroke: Record<string, DesignToken>;
  shadow: Record<string, DesignToken>;
  motion: Record<string, DesignToken>;
}

export interface DesignToken {
  value: string;
  usage: string;
  do: string;
  dont: string;
  surfaceExceptions?: string[];
}

export interface CompositionRules {
  layoutPrinciples: string[];
  hierarchyRules: string[];
  negativeSpaceRules: string[];
  logoPlacementRules: string[];
  imageCropRules: string[];
  densityRules: string[];
}

export interface SurfaceRule {
  surfaceId: string;
  purpose: string;
  brandBehavior: string;
  layoutRules: string[];
  typographyRules: string[];
  imageRules: string[];
  ctaRules: string[];
  do: string[];
  dont: string[];
  formats: string[];
}

export interface TemplateBrief {
  id: string;
  name: string;
  surface: string;
  intent: string;
  requiredElements: string[];
  optionalElements: string[];
  forbiddenElements: string[];
  layoutRules: string[];
  tokenDependencies: string[];
  ctaBehavior: string;
  responsiveVariants: string[];
  status: "draft" | "ready" | "generated";
}

export interface QualityGates {
  mustAlways: string[];
  mustNever: string[];
  needsHumanReviewWhen: string[];
  accessibilityRequirements: string[];
  brandRiskChecks: string[];
}

export interface BrandDesignSystem {
  id: string;
  organizationId: string;
  brandId: string;
  name: string;
  version: string;
  status: BrandDesignSystemStatus;
  confidence: number;
  createdAt: string;
  updatedAt: string;
  brandSummary: BrandSummary;
  artDirectionDna: ArtDirectionDNA;
  tokens: DesignTokens;
  compositionRules: CompositionRules;
  surfaceRules: Record<string, SurfaceRule>;
  ctaSystem: Record<string, unknown>;
  qualityGates: QualityGates;
  templateBriefs: TemplateBrief[];
}

export interface ResearchPack {
  id: string;
  organizationId: string;
  name: string;
  version: string;
  status: "uploaded" | "imported" | "mapped" | "reviewed" | "approved" | "activated" | "validation_failed";
  importedBy?: string;
  importedAt?: string;
  reviewStatus: "pending" | "in_review" | "approved" | "rejected";
  numReferenceSchools: number;
  numSpecimens: number;
  numSurfaces: number;
  validationReport?: Record<string, unknown>;
  mappingReport?: Record<string, unknown>;
  filePath?: string;
  createdAt?: string;
  updatedAt?: string;
  // Provenance
  uploadedBy?: string;
  uploadedAt?: string;
  originalFilename?: string;
  fileChecksum?: string;
  fileSizeBytes?: number;
  validationEngineVersion?: string;
}

export interface ReviewQueueItem {
  id: string;
  organizationId: string;
  itemType: "token_change" | "composition_rule" | "surface_rule" | "cta_intent" | "quality_gate" | "template_brief" | "research_pack" | "constitution" | "taxonomy" | "reference_school" | "surface_system" | "specimen" | "schema" | "example";
  itemId: string;
  itemName: string;
  source?: string;
  sourcePath?: string;
  confidence?: number;
  riskLevel?: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "needs_changes";
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  reviewNotes?: string;
  payloadJson?: Record<string, unknown>;
  provenanceJson?: Record<string, unknown>;
  validationWarnings?: Array<{ code: string; message: string }>;
}

export interface CTASystemRule {
  intent: string;
  visualTreatment: string;
  tone: string;
  placement: string;
  riskLevel: string;
  surfaceCompatibility: string[];
}

export interface SurfaceConstraint {
  surfaceId: string;
  label: string;
  constraints: Record<string, string | boolean>;
}

// ─── Mock Brand Design Systems ─────────────────────────────────

export const mockBrandDesignSystems: BrandDesignSystem[] = [
  {
    id: "bds_001",
    organizationId: "org_001",
    brandId: "brand_001",
    name: "Peach Cars Trust Marketplace",
    version: "1.0",
    status: "needs_review",
    confidence: 0.87,
    createdAt: "2026-05-15T10:00:00Z",
    updatedAt: "2026-05-20T14:30:00Z",
    brandSummary: {
      name: "Peach Cars",
      industry: "Automotive / Marketplace",
      subIndustry: "Used car marketplace",
      positioning: "Trust-led marketplace utility",
      audience: [
        "Budget-conscious car buyers",
        "First-time vehicle owners",
        "Skeptical of private sellers",
      ],
      trustNeeds: [
        "Price anxiety",
        "Fear of being scammed",
        "Safety concerns",
      ],
      riskProfile: [
        "High consideration purchase",
        "Financial risk",
        "Regulatory compliance",
      ],
    },
    artDirectionDna: {
      primaryReferenceSchool: "Information Design",
      secondaryReferenceSchools: [
        "Minimal Product",
        "Editorial Magazine",
      ],
      forbiddenReferenceSchools: [
        "Anti Design DIY",
        "Y2K Futurist",
        "Luxury Fashion Editorial",
      ],
      rationale: "The brand depends on trust, comparison, proof points, and clear buyer/seller transaction flows.",
      coreVisualPromise: "Competent clarity under pressure",
      risks: [
        "Over-minimalism may feel cold",
        "Too editorial may slow decision-making",
      ],
      whenToBreak: "When running a brand-awareness campaign targeting younger buyers",
      whenNotToBreak: "During trust-critical flows: checkout, verification, safety content",
    },
    tokens: {
      color: {
        primary: {
          value: "#C45D3A",
          usage: "High-confidence CTA, active states, key highlights",
          do: "Use for primary actions and trust signals",
          dont: "Use as decorative backgrounds",
        },
        paper: {
          value: "#FCFCFA",
          usage: "Default editorial canvas",
          do: "Use for main content areas",
          dont: "Use for dark-mode backgrounds",
        },
        muted: {
          value: "#8A7E72",
          usage: "Captions, metadata, helper copy",
          do: "Use for secondary text hierarchy",
          dont: "Use for primary CTA text",
        },
        signal: {
          value: "#D9453C",
          usage: "Warning, compliance, interruption",
          do: "Use for safety-critical alerts",
          dont: "Use for brand warmth",
          surfaceExceptions: ["warning_content", "compliance"],
        },
        trust: {
          value: "#2E6B5E",
          usage: "Verification, success, trust badges",
          do: "Use for verification states",
          dont: "Use as primary accent",
        },
      },
      typography: {
        display: {
          value: "Inter / 48px / 700 / 1.1",
          usage: "Campaign headlines, hero statements",
          do: "Keep short and punchy",
          dont: "Use for body copy",
        },
        body: {
          value: "Inter / 16px / 400 / 1.6",
          usage: "Primary reading text",
          do: "Use generous line-height",
          dont: "Compress below 1.5",
        },
        cta: {
          value: "Inter / 14px / 600 / 1.0",
          usage: "Button text, links",
          do: "Keep uppercase for urgency",
          dont: "Use decorative fonts",
        },
        legal: {
          value: "Inter / 11px / 400 / 1.4",
          usage: "Disclaimers, terms, compliance",
          do: "Maintain readability",
          dont: "Go below 10px",
        },
      },
      spacing: {
        unit: {
          value: "8px",
          usage: "Base spacing unit",
          do: "Use multiples for consistency",
          dont: "Use arbitrary values",
        },
        section: {
          value: "64px",
          usage: "Major section breaks",
          do: "Use between content blocks",
          dont: "Use for inline gaps",
        },
      },
      grid: {
        base: {
          value: "12-column / 24px gutter",
          usage: "Default layout grid",
          do: "Use for all page layouts",
          dont: "Override without reason",
        },
        ad: {
          value: "Flexible / edge-to-edge",
          usage: "Google Ads, banners",
          do: "Respect platform constraints",
          dont: "Assume fixed widths",
        },
      },
      radius: {
        card: {
          value: "8px",
          usage: "Cards, panels, containers",
          do: "Use for all card surfaces",
          dont: "Use for sharp warning edges",
        },
        button: {
          value: "4px",
          usage: "CTA buttons, action items",
          do: "Keep compact for action feel",
          dont: "Use full-round for CTAs",
        },
      },
      stroke: {
        divider: {
          value: "1px / #E8E6E1",
          usage: "Subtle dividers",
          do: "Use for hierarchy separation",
          dont: "Use for borders",
        },
      },
      shadow: {
        card: {
          value: "0 2px 8px rgba(0,0,0,0.06)",
          usage: "Elevated cards, dropdowns",
          do: "Use sparingly",
          dont: "Stack multiple shadows",
        },
      },
      motion: {
        fade: {
          value: "200ms ease-out",
          usage: "Default transitions",
          do: "Use for all UI changes",
          dont: "Use for warnings",
        },
      },
    },
    compositionRules: {
      layoutPrinciples: [
        "Information-first hierarchy",
        "Proof-point before CTA",
        "Logo visibility in first 3 seconds",
      ],
      hierarchyRules: [
        "Headline > Proof > CTA > Trust badge",
        "Never bury the CTA below the fold",
        "One primary message per surface",
      ],
      negativeSpaceRules: [
        "Use whitespace to signal trust, not emptiness",
        "Dense layouts only for comparison tables",
      ],
      logoPlacementRules: [
        "Always visible in top-left or top-center",
        "Minimum 40px height in digital",
        "Never invert on complex backgrounds",
      ],
      imageCropRules: [
        "Product in context > product isolated",
        "Faces visible, never cropped at joints",
        "Landscape preferred for trust imagery",
      ],
      densityRules: [
        "Sparse for trust moments",
        "Balanced for product browsing",
        "Dense only for data/comparison",
      ],
    },
    surfaceRules: {
      poster: {
        surfaceId: "poster",
        purpose: "Campaign awareness, brand positioning",
        brandBehavior: "Bold proof-led headline, visible CTA, logo prominent",
        layoutRules: [
          "Headline top-third",
          "CTA bottom-right or centered",
          "Logo top-left",
        ],
        typographyRules: [
          "Headline: display font, max 8 words",
          "Body: 14px minimum",
          "CTA: uppercase, bold",
        ],
        imageRules: [
          "Product or lifestyle, never stock",
          "Overlay at 20% max",
        ],
        ctaRules: [
          "Single primary CTA",
          "Color: primary token",
          "Minimum 44px touch target",
        ],
        do: [
          "Use one proof point",
          "Show real product context",
          "Keep legal copy legible",
        ],
        dont: [
          "Use tiny captions",
          "Use poetic headlines without offer",
          "Overload with multiple messages",
        ],
        formats: ["A3", "A4", "24x36", "Digital poster"],
      },
      social: {
        surfaceId: "social",
        purpose: "Engagement, proof, community trust",
        brandBehavior: "Quick-read, visual-first, social proof",
        layoutRules: [
          "Headline in first 20% of frame",
          "Logo visible but not dominant",
          "CTA in caption or bottom",
        ],
        typographyRules: [
          "Headline: max 6 words",
          "Caption: conversational, not legal",
          "Hashtag: muted color",
        ],
        imageRules: [
          "Square or 4:5 crop",
          "Bright, real-world context",
          "No heavy text overlays",
        ],
        ctaRules: [
          "Soft CTA: 'Learn more', 'Swipe up'",
          "Hard CTA only in Stories",
        ],
        do: [
          "Use real customer stories",
          "Show behind-the-scenes",
          "Respond to comments quickly",
        ],
        dont: [
          "Use generic stock imagery",
          "Post without proof",
          "Ignore negative comments",
        ],
        formats: ["Feed square", "Feed portrait", "Story", "Reel cover"],
      },
      google_ad: {
        surfaceId: "google_ad",
        purpose: "Fast recognition, proof, and action in low-attention",
        brandBehavior: "Use high-contrast hierarchy, short claims, direct CTA, visible brand",
        layoutRules: [
          "One message, one CTA",
          "Logo visible in first read",
          "Safe zone: 10px from edges",
        ],
        typographyRules: [
          "Headline: 5 words max",
          "Body: 10 words max",
          "CTA: 2 words max",
        ],
        imageRules: [
          "Product-centric, no lifestyle",
          "Clean background",
          "No text overlay on image",
        ],
        ctaRules: [
          "Explicit: 'Buy Now', 'Get Quote'",
          "Color: primary or signal",
          "Button shape: sharp rectangle",
        ],
        do: [
          "Use one proof point",
          "Keep CTA explicit",
          "Preserve logo visibility",
        ],
        dont: [
          "Use tiny captions",
          "Use poetic headlines without clear offer",
          "Overload with multiple messages",
        ],
        formats: ["300x250", "728x90", "160x600", "320x50", "Responsive"],
      },
      brochure: {
        surfaceId: "brochure",
        purpose: "Detailed product information, trust building",
        brandBehavior: "Structured, comparison-friendly, evidence-rich",
        layoutRules: [
          "Grid-based, modular",
          "Comparison tables encouraged",
          "Progressive disclosure: summary > detail",
        ],
        typographyRules: [
          "Headline: 24px max",
          "Body: 11pt minimum",
          "Legal: 8pt minimum",
        ],
        imageRules: [
          "Product detail shots",
          "Infographic-style diagrams",
          "White background preferred",
        ],
        ctaRules: [
          "Multiple CTAs allowed: phone, web, visit",
          "QR code as secondary CTA",
        ],
        do: [
          "Use comparison tables",
          "Include spec sheets",
          "Add trust badges",
        ],
        dont: [
          "Use lifestyle photography as primary",
          "Omit pricing",
          "Use small legal text",
        ],
        formats: ["A4 tri-fold", "A4 bi-fold", "Digital PDF", "US Letter"],
      },
      warning: {
        surfaceId: "warning",
        purpose: "Safety, compliance, critical information",
        brandBehavior: "Clarity overrides brand expression. Signal colors. No decoration.",
        layoutRules: [
          "Icon + headline + body + action",
          "Maximum contrast",
          "No brand colors in background",
        ],
        typographyRules: [
          "Headline: bold, uppercase allowed",
          "Body: readable, no jargon",
          "Legal: 10px minimum",
        ],
        imageRules: [
          "Iconography only, no photography",
          "Signal colors only",
        ],
        ctaRules: [
          "Single action: 'Acknowledge', 'Proceed'",
          "High contrast, no brand CTA styling",
        ],
        do: [
          "Use plain language",
          "Make actions obvious",
          "Test readability at distance",
        ],
        dont: [
          "Use brand colors for warnings",
          "Add decorative elements",
          "Use playful language",
        ],
        formats: ["In-app modal", "Email banner", "Print notice", "SMS"],
      },
    },
    ctaSystem: {
      intents: [
        {
          intent: "Learn more",
          visualTreatment: "Text link with underline",
          tone: "Curious, inviting",
          placement: "Inline, secondary",
          riskLevel: "low",
          surfaceCompatibility: ["social", "brochure", "landing_page"],
        },
        {
          intent: "Buy now",
          visualTreatment: "Solid primary button",
          tone: "Direct, confident",
          placement: "Primary, above fold",
          riskLevel: "high",
          surfaceCompatibility: ["google_ad", "landing_page", "product_release"],
        },
        {
          intent: "Book demo",
          visualTreatment: "Outline button, secondary",
          tone: "Professional, helpful",
          placement: "Secondary, form-driven",
          riskLevel: "medium",
          surfaceCompatibility: ["landing_page", "brochure", "email"],
        },
        {
          intent: "Get quote",
          visualTreatment: "Solid button, signal color",
          tone: "Urgent, transparent",
          placement: "Primary, form-driven",
          riskLevel: "medium",
          surfaceCompatibility: ["google_ad", "landing_page", "brochure"],
        },
        {
          intent: "Visit branch",
          visualTreatment: "Map-led CTA or prominent button",
          tone: "Local, accessible",
          placement: "Primary for local surfaces",
          riskLevel: "low",
          surfaceCompatibility: ["local_ads", "flyers", "signage", "social"],
        },
      ],
    },
    qualityGates: {
      mustAlways: [
        "Preserve readable CTA contrast",
        "Keep legal disclaimers legible",
        "Use approved logo version for background mode",
        "Respect surface safe zones",
        "Maintain brand voice in all copy",
      ],
      mustNever: [
        "Use decorative warning labels",
        "Use off-brand stock photography",
        "Apply playful motion to compliance messages",
        "Generate cultural motifs without source validation",
        "Use competitor color palettes",
      ],
      needsHumanReviewWhen: [
        "The system uses cultural references",
        "The output makes legal, medical, financial, or safety claims",
        "The brand direction conflicts with industry expectations",
        "The engine proposes a new visual school",
        "The CTA risk level is high",
      ],
      accessibilityRequirements: [
        "WCAG 2.1 AA contrast minimum",
        "Screen reader labels for all CTAs",
        "Reduced motion fallback",
        "Minimum 44px touch targets",
      ],
      brandRiskChecks: [
        "Logo usage compliance",
        "Color palette validation",
        "Typography license check",
        "Stock photo rights verification",
        "Cultural sensitivity review",
      ],
    },
    templateBriefs: [
      {
        id: "tb_001",
        name: "Campaign Poster",
        surface: "poster",
        intent: "Announce",
        requiredElements: ["Headline", "Proof point", "CTA", "Logo"],
        optionalElements: ["Social proof", "QR code"],
        forbiddenElements: ["Decorative patterns", "Multiple CTAs"],
        layoutRules: ["Headline top-third", "CTA bottom-right", "Logo top-left"],
        tokenDependencies: ["color.primary", "typography.display", "spacing.section"],
        ctaBehavior: "Single primary CTA, bold, primary color",
        responsiveVariants: ["A3", "A4", "Digital"],
        status: "draft",
      },
      {
        id: "tb_002",
        name: "Social Proof Card",
        surface: "social",
        intent: "Signal",
        requiredElements: ["Customer quote", "Name", "Product image"],
        optionalElements: ["Rating stars", "Date"],
        forbiddenElements: ["Fake testimonials", "Stock faces"],
        layoutRules: ["Quote prominent", "Attribution below", "Image background"],
        tokenDependencies: ["color.paper", "typography.body", "spacing.unit"],
        ctaBehavior: "Soft CTA: 'Read more' or 'Swipe up'",
        responsiveVariants: ["Feed square", "Feed portrait", "Story"],
        status: "draft",
      },
      {
        id: "tb_003",
        name: "Google Ad Variant",
        surface: "google_ad",
        intent: "Invite",
        requiredElements: ["Headline", "Description", "Display URL", "Logo"],
        optionalElements: ["Image", "Sitelinks"],
        forbiddenElements: ["Multiple offers", "Exclamation marks"],
        layoutRules: ["Headline 5 words max", "CTA 2 words max", "Logo visible"],
        tokenDependencies: ["color.primary", "typography.cta", "grid.ad"],
        ctaBehavior: "Direct: 'Buy Now', 'Get Quote'",
        responsiveVariants: ["300x250", "728x90", "Responsive"],
        status: "draft",
      },
      {
        id: "tb_004",
        name: "Product Launch Hero",
        surface: "landing_page",
        intent: "Celebrate",
        requiredElements: ["Product image", "Headline", "Value prop", "CTA", "Trust badge"],
        optionalElements: ["Feature list", "Video"],
        forbiddenElements: ["Cluttered layout", "Multiple CTAs above fold"],
        layoutRules: ["Hero 60% of viewport", "CTA above fold", "Trust badge below CTA"],
        tokenDependencies: ["color.primary", "color.trust", "typography.display", "spacing.section"],
        ctaBehavior: "Primary CTA + secondary 'Learn more'",
        responsiveVariants: ["Desktop", "Tablet", "Mobile"],
        status: "draft",
      },
      {
        id: "tb_005",
        name: "Warning Notice",
        surface: "warning",
        intent: "Signal",
        requiredElements: ["Warning icon", "Headline", "Explanation", "Action"],
        optionalElements: ["Additional details link"],
        forbiddenElements: ["Brand colors", "Decorative elements", "Multiple CTAs"],
        layoutRules: ["Icon + headline stacked", "Body below", "CTA at bottom"],
        tokenDependencies: ["color.signal", "typography.legal", "spacing.unit"],
        ctaBehavior: "Single action: 'Acknowledge' or 'Proceed'",
        responsiveVariants: ["Modal", "Banner", "SMS"],
        status: "draft",
      },
      {
        id: "tb_006",
        name: "Brochure Cover",
        surface: "brochure",
        intent: "Introduce",
        requiredElements: ["Headline", "Subheadline", "Product image", "Logo"],
        optionalElements: ["Tagline", "Trust badge"],
        forbiddenElements: ["Cluttered hero", "Tiny legal text"],
        layoutRules: ["Headline top-third", "Product centered", "Logo bottom-right"],
        tokenDependencies: ["color.paper", "typography.display", "spacing.section"],
        ctaBehavior: "Secondary CTA: 'Download PDF' or 'Visit website'",
        responsiveVariants: ["A4", "US Letter", "Digital"],
        status: "draft",
      },
    ],
  },
  {
    id: "bds_002",
    organizationId: "org_001",
    brandId: "brand_002",
    name: "Nova Studio Editorial",
    version: "1.0",
    status: "approved",
    confidence: 0.92,
    createdAt: "2026-04-01T09:00:00Z",
    updatedAt: "2026-05-10T16:00:00Z",
    brandSummary: {
      name: "Nova Studio",
      industry: "Media / Publishing",
      subIndustry: "Independent editorial platform",
      positioning: "Editorial authority for creative culture",
      audience: [
        "Creative professionals",
        "Design enthusiasts",
        "Cultural tastemakers",
      ],
      trustNeeds: [
        "Editorial credibility",
        "Cultural relevance",
        "Aesthetic consistency",
      ],
      riskProfile: [
        "Reputation risk",
        "Trend-chasing",
        "Over-commercialization",
      ],
    },
    artDirectionDna: {
      primaryReferenceSchool: "Editorial Magazine",
      secondaryReferenceSchools: [
        "Swiss International",
        "Minimal Product",
      ],
      forbiddenReferenceSchools: [
        "Anti Design DIY",
        "Corporate Memphis",
        "Brutalist Web",
      ],
      rationale: "The brand is built on editorial authority and cultural credibility. Visual expression must feel intentional, refined, and timeless.",
      coreVisualPromise: "Refined editorial confidence with cultural warmth",
      risks: [
        "Over-refinement may feel unapproachable",
        "Cultural references may date quickly",
      ],
      whenToBreak: "When covering emerging subcultures or experimental formats",
      whenNotToBreak: "During brand identity campaigns or sponsor content",
    },
    tokens: {
      color: {
        primary: {
          value: "#1A1A1A",
          usage: "Headlines, editorial emphasis, key UI",
          do: "Use for weight and authority",
          dont: "Use as decorative background",
        },
        paper: {
          value: "#F8F7F4",
          usage: "Editorial canvas, warm backgrounds",
          do: "Use for reading environments",
          dont: "Use for cold digital-only contexts",
        },
        accent: {
          value: "#C45D3A",
          usage: "Editorial highlights, pull quotes, feature markers",
          do: "Use sparingly for emphasis",
          dont: "Use as primary text color",
        },
        muted: {
          value: "#9B948B",
          usage: "Captions, metadata, secondary text",
          do: "Use for hierarchy differentiation",
          dont: "Use for primary headlines",
        },
      },
      typography: {
        display: {
          value: "EB Garamond / 56px / 400 / 1.1",
          usage: "Editorial headlines, cover titles",
          do: "Use generous line-height",
          dont: "Use below 32px",
        },
        body: {
          value: "Inter / 17px / 400 / 1.7",
          usage: "Long-form editorial content",
          do: "Use for reading-heavy surfaces",
          dont: "Compress below 1.6",
        },
        caption: {
          value: "Inter / 12px / 400 / 1.4",
          usage: "Image captions, metadata",
          do: "Use italic for editorial feel",
          dont: "Use for body text",
        },
      },
      spacing: {
        unit: {
          value: "4px",
          usage: "Fine editorial grid",
          do: "Use multiples for precise control",
          dont: "Use arbitrary spacing",
        },
        section: {
          value: "96px",
          usage: "Major editorial breaks",
          do: "Use between feature sections",
          dont: "Use for inline gaps",
        },
      },
      grid: {
        base: {
          value: "6-column / 32px gutter",
          usage: "Editorial layout grid",
          do: "Use for magazine-style layouts",
          dont: "Use for dense data grids",
        },
      },
      radius: {
        card: {
          value: "0px",
          usage: "Editorial surfaces",
          do: "Use sharp edges for print feel",
          dont: "Use rounded corners",
        },
      },
      stroke: {
        rule: {
          value: "1px / #1A1A1A",
          usage: "Editorial rules, dividers",
          do: "Use for classic editorial feel",
          dont: "Use for decorative borders",
        },
      },
      shadow: {
        none: {
          value: "none",
          usage: "All editorial surfaces",
          do: "Keep flat for print authenticity",
          dont: "Use any shadow",
        },
      },
      motion: {
        subtle: {
          value: "400ms ease-in-out",
          usage: "Editorial transitions",
          do: "Use slow, deliberate motion",
          dont: "Use fast or bouncy motion",
        },
      },
    },
    compositionRules: {
      layoutPrinciples: [
        "Asymmetric balance",
        "Generous whitespace",
        "Typography as image",
      ],
      hierarchyRules: [
        "Display > Body > Caption > Metadata",
        "Allow text to dominate image",
        "One focal point per spread",
      ],
      negativeSpaceRules: [
        "Whitespace is content, not absence",
        "Use breathing room for editorial pacing",
      ],
      logoPlacementRules: [
        "Bottom-left or top-right, never center",
        "Minimum 24px height in digital",
        "Monochrome only on editorial layouts",
      ],
      imageCropRules: [
        "Full-bleed for impact",
        "Partial bleed for editorial tension",
        "Never crop faces at joints",
      ],
      densityRules: [
        "Sparse for feature content",
        "Balanced for index pages",
        "Dense only for data journalism",
      ],
    },
    surfaceRules: {
      editorial_cover: {
        surfaceId: "editorial_cover",
        purpose: "Magazine cover, feature opener",
        brandBehavior: "Typography-led, image-as-background, logo subtle",
        layoutRules: [
          "Headline dominates 60% of frame",
          "Image as texture, not subject",
          "Logo bottom-right, monochrome",
        ],
        typographyRules: [
          "Display font at maximum scale",
          "Body text: 0px (no body on cover)",
          "Metadata: 10px, muted",
        ],
        imageRules: [
          "Full bleed, low contrast",
          "Text overlay with 30% dark",
          "No product photography",
        ],
        ctaRules: [
          "No CTA on cover",
          "Inside spread: 'Read more' as text link",
        ],
        do: [
          "Use one bold headline",
          "Let image breathe behind text",
          "Keep logo minimal",
        ],
        dont: [
          "Use multiple headlines",
          "Place text over busy image areas",
          "Add promotional badges",
        ],
        formats: ["A4 cover", "Digital cover", "Social cover"],
      },
      article_spread: {
        surfaceId: "article_spread",
        purpose: "Long-form editorial content",
        brandBehavior: "Reading-first, image as punctuation, generous margins",
        layoutRules: [
          "Text column: 60% width",
          "Image: 40% width, full height",
          "Pull quote: 100% width, centered",
        ],
        typographyRules: [
          "Body: 17px, 1.7 line-height",
          "Subhead: 20px, bold",
          "Caption: 12px, italic",
        ],
        imageRules: [
          "One large image per spread",
          "Caption below, not overlay",
          "Credits in 9px muted",
        ],
        ctaRules: [
          "End of article: 'Related stories'",
          "No hard CTA in editorial body",
        ],
        do: [
          "Use generous margins",
          "Break up text with image every 800 words",
          "Credit all images",
        ],
        dont: [
          "Use stock imagery without context",
          "Crowd text near images",
          "Add promotional CTAs in body",
        ],
        formats: ["A4 spread", "Digital article", "Tablet reading"],
      },
    },
    ctaSystem: {
      intents: [
        {
          intent: "Read more",
          visualTreatment: "Text link, underline",
          tone: "Editorial, inviting",
          placement: "End of article, inline",
          riskLevel: "low",
          surfaceCompatibility: ["article", "editorial", "newsletter"],
        },
        {
          intent: "Subscribe",
          visualTreatment: "Outline button, secondary",
          tone: "Exclusive, insider",
          placement: "Footer, modal",
          riskLevel: "low",
          surfaceCompatibility: ["landing_page", "article", "email"],
        },
        {
          intent: "Share",
          visualTreatment: "Icon button, minimal",
          tone: "Social, effortless",
          placement: "Floating, sidebar",
          riskLevel: "low",
          surfaceCompatibility: ["article", "social", "email"],
        },
      ],
    },
    qualityGates: {
      mustAlways: [
        "Maintain editorial credibility",
        "Credit all sources and images",
        "Use licensed typography",
        "Preserve reading comfort",
        "Respect cultural context",
      ],
      mustNever: [
        "Use clickbait headlines",
        "Publish unverified claims",
        "Use low-resolution images",
        "Add promotional content without label",
        "Appropriate cultural content without context",
      ],
      needsHumanReviewWhen: [
        "The content covers sensitive topics",
        "The output references living individuals",
        "The brand voice conflicts with editorial standards",
        "The image selection may be culturally sensitive",
      ],
      accessibilityRequirements: [
        "WCAG 2.1 AA for all text",
        "Alt text for all images",
        "Skip links for screen readers",
        "Minimum 44px touch targets",
      ],
      brandRiskChecks: [
        "Editorial fact-check",
        "Image rights verification",
        "Typography license check",
        "Cultural sensitivity review",
        "Sponsor content disclosure",
      ],
    },
    templateBriefs: [
      {
        id: "tb_007",
        name: "Editorial Cover",
        surface: "editorial_cover",
        intent: "Signal",
        requiredElements: ["Headline", "Image", "Issue number", "Logo"],
        optionalElements: ["Tagline", "Date"],
        forbiddenElements: ["CTA", "Promotional badges", "Multiple headlines"],
        layoutRules: ["Headline 60% of frame", "Logo bottom-right", "Image full bleed"],
        tokenDependencies: ["color.primary", "typography.display", "spacing.section"],
        ctaBehavior: "No CTA on cover",
        responsiveVariants: ["A4", "Digital", "Social"],
        status: "ready",
      },
      {
        id: "tb_008",
        name: "Article Spread",
        surface: "article_spread",
        intent: "Explain",
        requiredElements: ["Body text", "Headline", "Image", "Caption"],
        optionalElements: ["Pull quote", "Author bio", "Related links"],
        forbiddenElements: ["Hard CTA in body", "Stock imagery without context", "Promotional content"],
        layoutRules: ["Text 60%", "Image 40%", "Pull quote 100% width"],
        tokenDependencies: ["color.paper", "typography.body", "typography.display"],
        ctaBehavior: "Soft CTA: 'Related stories' at end",
        responsiveVariants: ["A4 spread", "Digital", "Tablet"],
        status: "ready",
      },
    ],
  },
];

// ─── Mock Research Packs ───────────────────────────────────────

export const mockResearchPacks: ResearchPack[] = [
  {
    id: "rp_001",
    organizationId: "org_001",
    name: "Global Automotive Research Pack",
    version: "2.3",
    status: "approved",
    importedBy: "Sarah Chen",
    importedAt: "2026-04-15T09:00:00Z",
    reviewStatus: "approved",
    numReferenceSchools: 17,
    numSpecimens: 412,
    numSurfaces: 12,
    uploadedBy: "sarah.chen@example.com",
    uploadedAt: "2026-04-15T08:30:00Z",
    fileChecksum: "a1b2c3d4e5f6...",
    fileSizeBytes: 12_345_678,
    validationEngineVersion: "0.1.0",
  },
  {
    id: "rp_002",
    organizationId: "org_001",
    name: "Editorial Media Research Pack",
    version: "1.8",
    status: "reviewed",
    importedBy: "Marcus Webb",
    importedAt: "2026-05-20T14:00:00Z",
    reviewStatus: "pending",
    numReferenceSchools: 9,
    numSpecimens: 203,
    numSurfaces: 8,
    uploadedBy: "marcus.webb@example.com",
    uploadedAt: "2026-05-20T13:45:00Z",
    fileChecksum: "b2c3d4e5f6a7...",
    fileSizeBytes: 8_765_432,
    validationEngineVersion: "0.1.0",
  },
  {
    id: "rp_003",
    organizationId: "org_001",
    name: "E-commerce Conversion Pack",
    version: "1.0",
    status: "uploaded",
    importedBy: "Alex Rivera",
    importedAt: "2026-05-28T11:00:00Z",
    reviewStatus: "pending",
    numReferenceSchools: 0,
    numSpecimens: 0,
    numSurfaces: 0,
    uploadedBy: "alex.rivera@example.com",
    uploadedAt: "2026-05-28T10:50:00Z",
    fileChecksum: "c3d4e5f6a7b8...",
    fileSizeBytes: 1_234_567,
    validationEngineVersion: "0.1.0",
  },
];

// ─── Mock Review Queue Items ───────────────────────────────────

export const mockReviewQueueItems: ReviewQueueItem[] = [
  {
    id: "rq_001",
    organizationId: "org_001",
    itemType: "template_brief",
    itemId: "tb_info_design",
    itemName: "Information Design Template",
    source: "Global Automotive Research Pack v2.3",
    confidence: 0.94,
    riskLevel: "low",
    status: "pending",
    createdBy: "Auto-generated",
  },
  {
    id: "rq_002",
    organizationId: "org_001",
    itemType: "composition_rule",
    itemId: "cr_trust_table",
    itemName: "Trust-led Comparison Table",
    source: "Global Automotive Research Pack v2.3",
    confidence: 0.89,
    riskLevel: "medium",
    status: "pending",
    createdBy: "Auto-generated",
  },
  {
    id: "rq_003",
    organizationId: "org_001",
    itemType: "quality_gate",
    itemId: "qg_peach_cars",
    itemName: "Peach Cars Quality Gate",
    source: "Brand: Peach Cars",
    confidence: 0.87,
    riskLevel: "medium",
    status: "pending",
    createdBy: "Sarah Chen",
  },
  {
    id: "rq_004",
    organizationId: "org_001",
    itemType: "surface_rule",
    itemId: "sr_google_ad",
    itemName: "Google Display Ad System",
    source: "E-commerce Conversion Pack v1.0",
    confidence: 0.82,
    riskLevel: "high",
    status: "needs_changes",
    createdBy: "Auto-generated",
  },
  {
    id: "rq_005",
    organizationId: "org_001",
    itemType: "token_change",
    itemId: "tc_safety_first",
    itemName: "Add 'Safety First' direction",
    source: "Brand: Peach Cars",
    confidence: 0.76,
    riskLevel: "medium",
    status: "pending",
    createdBy: "Alex Rivera",
  },
  {
    id: "rq_006",
    organizationId: "org_001",
    itemType: "template_brief",
    itemId: "tb_warning_card",
    itemName: "Warning Notice Card",
    source: "Peach Cars Trust Marketplace v1.0",
    confidence: 0.91,
    riskLevel: "low",
    status: "approved",
    createdBy: "Auto-generated",
  },
];

// ─── Mock Surface Constraints ────────────────────────────────────

export const mockSurfaceConstraints: SurfaceConstraint[] = [
  {
    surfaceId: "google_ad",
    label: "Google Display Ad",
    constraints: {
      primary_goal: "Click-through",
      common_sizes: "300x250, 728x90, 160x600, 320x50",
      cta_aggressiveness: "High",
      proof_point_required: true,
      logo_size_tolerance: "Minimum 40px width",
    },
  },
  {
    surfaceId: "warning",
    label: "Warning Content",
    constraints: {
      safety_critical: true,
      compliance_critical: true,
      interrupt_design_system: true,
      must_remain_plain: "All safety text",
    },
  },
  {
    surfaceId: "social",
    label: "Social Media Post",
    constraints: {
      primary_goal: "Engagement",
      common_sizes: "1080x1080, 1080x1350, 1080x1920",
      cta_aggressiveness: "Low to Medium",
      proof_point_required: false,
      logo_size_tolerance: "Minimum 32px width",
    },
  },
  {
    surfaceId: "brochure",
    label: "Brochure",
    constraints: {
      primary_goal: "Information + Trust",
      common_sizes: "A4, US Letter",
      cta_aggressiveness: "Medium",
      proof_point_required: true,
      logo_size_tolerance: "Minimum 20mm width",
    },
  },
  {
    surfaceId: "poster",
    label: "Campaign Poster",
    constraints: {
      primary_goal: "Awareness",
      common_sizes: "A3, A4, 24x36",
      cta_aggressiveness: "High",
      proof_point_required: true,
      logo_size_tolerance: "Minimum 50mm width",
    },
  },
];

// ─── Available Surfaces List ───────────────────────────────────

export const availableSurfaces = [
  { id: "social", label: "Social media posts", icon: "ri-image-line" },
  { id: "stories", label: "Stories / Reels covers", icon: "ri-smartphone-line" },
  { id: "poster", label: "Campaign posters", icon: "ri-file-paper-line" },
  { id: "google_ad", label: "Google display ads", icon: "ri-bar-chart-box-line" },
  { id: "brochure", label: "Brochures", icon: "ri-book-open-line" },
  { id: "landing", label: "Landing pages", icon: "ri-window-line" },
  { id: "video", label: "Video frames", icon: "ri-video-line" },
  { id: "presentation", label: "Presentation slides", icon: "ri-slideshow-line" },
  { id: "email", label: "Email headers", icon: "ri-mail-line" },
  { id: "signage", label: "Signage", icon: "ri-store-line" },
  { id: "warning", label: "Warning / safety content", icon: "ri-alert-line" },
  { id: "legal", label: "Legal / compliance content", icon: "ri-shield-check-line" },
  { id: "app_ui", label: "App / product UI", icon: "ri-smartphone-line" },
  { id: "ooh", label: "Outdoor / OOH", icon: "ri-building-line" },
  { id: "merchandise", label: "Merchandise", icon: "ri-t-shirt-line" },
];

// ─── Trust Barriers List ───────────────────────────────────────

export const trustBarriers = [
  "Price anxiety",
  "Fear of being scammed",
  "Low attention",
  "Regulatory risk",
  "Technical complexity",
  "Status signaling",
  "Cultural belonging",
  "Safety concerns",
];

// ─── Industry List ─────────────────────────────────────────────

export const industries = [
  { value: "automotive", label: "Automotive" },
  { value: "media", label: "Media & Publishing" },
  { value: "retail", label: "Retail & E-commerce" },
  { value: "finance", label: "Finance & Insurance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "technology", label: "Technology" },
  { value: "education", label: "Education" },
  { value: "hospitality", label: "Hospitality" },
  { value: "real_estate", label: "Real Estate" },
  { value: "food", label: "Food & Beverage" },
  { value: "fashion", label: "Fashion & Apparel" },
  { value: "other", label: "Other" },
];

// ─── Business Models ───────────────────────────────────────────

export const businessModels = [
  { value: "b2c", label: "B2C — Direct to consumer" },
  { value: "b2b", label: "B2B — Business to business" },
  { value: "marketplace", label: "Marketplace — Platform" },
  { value: "saas", label: "SaaS — Subscription software" },
  { value: "d2c", label: "D2C — Direct to consumer (owned)" },
  { value: "nonprofit", label: "Non-profit / NGO" },
  { value: "media", label: "Media / Publisher" },
  { value: "other", label: "Other" },
];

// ─── Audience Sophistication ───────────────────────────────────

export const audienceSophistication = [
  { value: "novice", label: "Novice — Needs education" },
  { value: "informed", label: "Informed — Basic understanding" },
  { value: "sophisticated", label: "Sophisticated — Expert comparison" },
  { value: "expert", label: "Expert — Minimal explanation needed" },
];

// ─── Emotional States ──────────────────────────────────────────

export const emotionalStates = [
  { value: "anxious", label: "Anxious — Needs reassurance" },
  { value: "excited", label: "Excited — Ready to engage" },
  { value: "skeptical", label: "Skeptical — Needs proof" },
  { value: "bored", label: "Bored — Needs surprise" },
  { value: "confident", label: "Confident — Ready to act" },
  { value: "curious", label: "Curious — Wants to learn" },
];

// ─── Decision Urgency ──────────────────────────────────────────

export const decisionUrgency = [
  { value: "immediate", label: "Immediate — Act now" },
  { value: "short", label: "Short — Within days" },
  { value: "medium", label: "Medium — Within weeks" },
  { value: "long", label: "Long — Months or ongoing" },
];

// ─── CTA Intents ─────────────────────────────────────────────

export const ctaIntents = [
  "Learn more",
  "Buy now",
  "Book demo",
  "Get quote",
  "Download",
  "Join waitlist",
  "Read more",
  "Apply now",
  "Contact sales",
  "Visit branch",
  "Call now",
  "WhatsApp",
];