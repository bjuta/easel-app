# Easel Studio — Project Plan

## Project Overview
A horizontal brand production studio for modern marketing teams. Features include:
- Public landing page, features, pricing, support, and blog
- Workspace-based studio dashboard with asset library, campaigns, approvals, notifications, and brand configuration
- Studio editor with live preview canvas, AI copy generation, version history, compare mode, and export
- Organizations with team roles, invites, and art-direction auto-generation
- AI copy generation powered by OpenAI and Anthropic via Supabase Edge Functions
- Review and approval workflow with email notifications via email digests
- **Brand Rulebook engine** — structured brand identity export/import, rich onboarding wizard, template matching from brand DNA
- **Generic workspace system** — content types (article, event, report, launch, brief) with configurable metadata schemas per workspace
- **Template Directory** — browse all production templates by use case, format, intent, industry, and style

## Philosophy
Easel is a horizontal brand production platform. Any cultural or industry-specific content (e.g. WAKILISHA music culture) exists as a **workspace preset**, not as hardcoded product logic. The core system is generic: workspaces, content sources, intent-driven generation, configurable asset packs, and template matching.

## Technical Stack
- React 19 + Vite + TailwindCSS + TypeScript
- Supabase (auth, database, storage, edge functions, realtime)
- shadcn/ui components

## Database Schema
- **Auth**: Supabase Auth (profiles, sessions)
- **Product Tables**: product_categories, product_items, product_variants, product_skus, product_custom_fields, product_custom_values
- **Order Tables**: order_headers, order_items
- **Studio Tables**: studio_assets, studio_asset_versions, studio_campaigns, studio_organizations, studio_organization_members, studio_organization_invites, studio_approval_requests, studio_approval_comments, studio_brand_configs, studio_notifications, studio_notification_settings, studio_email_digest_queue
- **NEW**: studio_brand_rulebooks (structured brand DNA for template matching and AI context)
- **NEW**: studio_workspaces (workspace presets: default content types, asset packs, template filters per workspace)

## Content Types (Generic)
The editor supports the following **generic content source types**, each with distinct metadata fields and AI prompt behaviors:
- **Article** — long-form or short-form editorial content, byline, category tags
- **Event** — time-based content with date/venue metadata, RSVP CTAs
- **Report** — data-driven content with findings, key metrics, methodology
- **Launch** — product/service announcement with feature highlights, availability
- **Brief** — concise directional content with goals, target audience, deliverables

Intent is **first-class**: the primary intent (Introduce, Signal, Explain, Invite, Celebrate, Archive) directly shapes AI generation prompts, template recommendations, and CTA suggestions.

## Pages & Components
### Public Pages
- `/` — Landing page with identity, content source selector, AI strategy, features, CTA, footer
- `/features` — Feature showcase with benefits, testimonials, FAQ
- `/pricing` — Pricing tiers (Starter, Creator, Team) with plan-aware badges and upgrade prompts
- `/support` — Support center with help categories, contact form, and live chat
- `/blog` — Blog landing with search, categories, newsletter
- `/blog/:slug` — Blog post detail with reading time, tags, related articles

### Auth Pages
- `/auth` — Login/signup with role selector and demo account seeding

### Studio Pages
- `/studio` — Dashboard with stats, quick actions, generic asset packs, recent assets, campaigns
- `/studio/editor` — Editor with generic left panel (content type + intent), live canvas, right panel controls, bottom action bar
- `/studio/templates` — **Template Directory**: browse all templates by use case, format, intent, industry, style
- `/studio/library` — Asset library with search, filters, bulk actions, quick export
- `/studio/campaigns` — Campaign management with asset grouping
- `/studio/approvals` — Approval requests list (Team plan only)
- `/studio/approvals/:id` — Approval request detail with comments
- `/studio/organizations` — Organization management with invites and settings
- `/studio/brand-config` — Brand configuration with art direction + rulebook editor, export/import
- `/studio/notifications` — Notification settings
- `/studio/invite` — Public invite acceptance page
- `/studio/upgrade` — In-studio plan upgrade page with comparison
- `/studio/onboarding/brand` — Rich brand DNA wizard (workspace basics → visual identity → voice & tone → audience → content pillars → review)

### Workspace Presets (Example: WAKILISHA)
Vertical presets configure default content types, asset packs, and template filters for a specific industry:
- Content types: artist, chart, guide, label, genre, release (content-source mapping)
- Asset packs: culture-specific imagery, charts, artist spotlights
- Templates: music editorial compositions, chart layouts, artist spotlights

The product does **not** hardcode these — they are loaded from `studio_workspaces` configuration.

## Subscription Tiers & Gating
- **Starter** (free): 5 assets/month, Feed + Story formats only, watermark on exports, no AI, no version history, no approval workflows, 1 member
- **Creator** ($29/mo): Unlimited assets, all formats, AI generation, version history + compare, no watermark, high quality export, 1 member, 1 brand config
- **Team** ($79/mo): Everything in Creator + up to 5 team members, approval workflows, real-time notifications, multiple brand configs, campaign packs, dedicated support

All gating enforced via `useSubscription` hook checking `profiles.plan` (user-level) and `studio_organizations.plan` (org-level). Org plan takes precedence when an organization is active.

## Edge Functions
- `generate-copy` — AI copy generation (OpenAI / Anthropic), intent-aware and brand-voice-aware
- `analyze-copy` — AI copy quality scoring against brand voice
- `submit-review` — Public approval submission
- `get-review-request` — Public review request fetch
- `process-email-digest` — Batched email notification delivery

## Brand Rulebook Engine

### Phase 1: Data Model
Extend brand identity storage beyond colors/fonts into a structured "Brand DNA" format:
- Brand basics (name, tagline, mission, origin story, industry category)
- Visual identity (colors, fonts, logo, mood descriptors, photography style)
- Voice & tone (personality traits, do/don't say lists, formality level, humor level)
- Audience (primary personas, demographics, psychographics, platforms)
- Content pillars (topics, formats, posting cadence)
- Competitive positioning (market category, differentiators, reference brands)
- Design preferences (layout density, minimal vs maximal, icon style, illustration preference)

### Phase 2: Export / Import
- Export brand rulebook as structured JSON (self-contained, portable)
- Import brand rulebook via file upload with validation
- Import wizard that walks through each section with live preview
- Available from brand-config page as "Export Rulebook" / "Import Rulebook"

### Phase 3: Rich Onboarding
- Replace simple 3-step onboarding with brand DNA discovery wizard
- 5-7 steps: Workspace basics → Visual identity → Voice & tone → Audience → Content pillars → Review
- Each step builds the brand rulebook progressively
- AI-assisted suggestions based on inputs (e.g., suggest color palettes from mood, suggest content pillars from mission)

### Phase 4: Template Matching
- Templates tagged with brand characteristics (minimal/maximal, warm/cool, formal/casual, etc.)
- Onboarding completion triggers template suggestion based on brand DNA match score
- AI context injection: brand rulebook passed to `generate-copy` edge function for contextually aware copy

## Generic Workspace System

### Content Source Abstraction
The editor left panel is built around **generic production concepts** rather than culture-specific entities:
- Content types: Article, Event, Report, Launch, Brief (with extensible schema)
- Primary Intent: Introduce, Signal, Explain, Invite, Celebrate, Archive (affects AI generation + template filtering)
- Output Formats: Feed Post, Story, Portrait, Banner, Carousel

### Intent-Driven Generation
Primary intent directly shapes:
- **AI prompts**: generation instructions include intent context (e.g., "The intent is to Introduce — write welcoming, discovery-oriented copy")
- **Template filtering**: templates declare compatible intents; only matching templates are surfaced
- **CTA suggestions**: each intent has a default CTA vocabulary (e.g., Invite → "RSVP", "Register", "Join"; Celebrate → "Share", "Cheers", "Congrats")
- **Tone calibration**: intent influences brand voice calibration (Introduce → warmer, Archive → more reflective)

### Asset Packs (Generic)
Asset packs are **general business/content packs** instead of culture-heavy defaults:
- Starter Pack: product shots, team portraits, office scenes
- Event Pack: venue photography, crowd shots, speaker portraits
- Editorial Pack: flat lays, reading scenes, desk setups
- Launch Pack: unboxing, product in use, announcement graphics
- Report Pack: data visualization backdrops, professional headshots, office environments

### Template Directory
A dedicated `/studio/templates` page where users browse all templates with rich filtering:
- **By use case**: Announcement, Editorial, Ranked List, Product Showcase, Quote/Testimonial, Profile Spotlight
- **By format**: Feed, Story, Portrait, Banner, Carousel
- **By intent**: Introduce, Signal, Explain, Invite, Celebrate, Archive
- **By industry/style**: Minimal, Maximal, Warm, Cool, Corporate, Lifestyle, Editorial
- Templates declare compatible intents, formats, and content types in metadata

## Completed Tasks
- Landing page
- Features page
- Pricing page with plan awareness
- Support page with FAQ accordion, contact form, live chat
- Blog landing and detail pages
- Auth flow with roles
- Dashboard with stats, quick actions, asset packs
- Studio editor with canvas, controls, export, version history, compare
- Asset library with filters, bulk actions
- Campaigns management
- Approval requests and review workflow
- Organizations with invites and roles
- Brand config with auto art direction generation
- Real-time notifications with toast delivery
- Notification settings and preferences
- AI copy generation with OpenAI + Anthropic
- AI copy quality scoring and feedback
- Image crop studio
- Asset pack system with defaults
- Subscription gating across all studio features
- Usage meters and upgrade banners
- In-studio upgrade page with plan comparison
- **Brand Rulebook engine** — data model, Supabase schema, export/import, brand config integration
- **AI brand voice injection** — `ai_context_summary` from `studio_brand_rulebooks` wired into `generate-copy` edge function
- **5-step Brand DNA Wizard** — progressive onboarding (Identity → Voice → Audience → Content & Positioning → Design)
- **Brand voice toggle in editor** — A/B generic vs brand-aware copy
- `generate-copy` injects `ai_context_summary` when brand voice is ON
- `analyze-copy` strips brand voice when toggle is OFF
- **Generic workspace abstraction** — content types (article, event, report, launch, brief) with intent-driven generation
- **Template Directory** — browse all templates by use case, format, intent, industry, style
- **De-WAKILISHA-fied product model** — core system is horizontal, cultural verticals exist as workspace presets
- **Workflow Rules Engine** — `studio_workflow_rules` and `studio_workflow_executions` tables, trigger/action evaluation engine, real-time execution history
- **Workflow UI** — `/studio/workflows` page with rule list (enable/disable/delete/edit), visual rule editor with trigger/action picker, execution history tab with status badges
- **5 trigger types**: `asset_approved`, `asset_created`, `asset_exported`, `approval_requested`, `comment_added`
- **4 action types**: `auto_export_variants`, `notify_team`, `move_to_folder`, `create_audit_log`
- **Auto-export on approval** — wired into `handleApprove` (editor) and `updateStatus` (approval detail) to fire `workflowTriggers.assetApproved()`
- **Plan gating** — Workflow Rules are Team-plan only, with upgrade banner for Starter/Creator
- **Audit logging** — every workflow execution is logged to `studio_audit_log` with rule name, trigger, and result
- **Real-time execution feed** — Supabase Realtime subscription on `studio_workflow_executions` updates the history tab instantly
- **Campaign Mode** — Strategic brief engine with 13 structured fields (objective, audience, positioning, proof points, tone, CTA, offers, required formats, design schools, brand rules, source material, brief approval, output families), Brief tab editor with completeness meter, output family management, and 'Generate Campaign Assets' for coordinated batch output

## In Progress
- Workspace preset loading from `studio_workspaces` table
- Intent-driven template recommendation engine
- Generic asset pack configuration per workspace
- Stripe payment integration for plan upgrades and billing
- Email digest delivery scheduling

## Next Steps
1. Connect workspace presets to `studio_workspaces` database table
2. Build intent-driven template recommendation engine
3. Connect Stripe for automated plan upgrades and billing
4. Add blog content and seed articles
5. Add public studio asset marketplace

## 15. Publish Connectors
**Status:** Complete. Publish connectors that push approved assets to external channels.
- Database tables: `studio_publish_connectors`, `studio_publish_logs`
- Edge Function: `publish-asset` with platform-specific handlers
- Page: `/studio/publish-connectors` with channel grid, setup drawer, test connectivity, publish logs
- Reusable `PublishDrawer` component for pipeline and manual publishing
- Workflow action: `publish_to_channel` for auto-publish on approval
- Pipeline integration: Rocket button on approved cards opens publish drawer
- Sidebar nav: "Publish" with Share2 icon

## Phase 16 — Content Intake, Performance Analytics, Content Calendar

### Status: COMPLETE

**Content Intake / Brief System**
- `studio_brief_requests` table stores creative brief submissions with requester info, format, priority, due date, status
- `/studio/briefs` page with filterable grid, status tabs (All/Submitted/In Progress/Approved/Rejected/Completed)
- New Brief modal with full intake form (name, email, team, title, description, format, priority, due date)
- Brief detail modal with timeline, status transitions, approve/reject with reason
- **Auto-asset-creation**: Approving a brief creates a draft asset in `studio_assets` with pipeline_stage='draft', then fires `brief_approved` workflow trigger
- `brief_approved` trigger added to workflow engine (triggers rules like auto-export variants, notify team, etc.)
- Real-time sync via Supabase Realtime

**Performance Analytics Loop**
- `studio_performance_metrics` table stores daily metrics per asset per channel: impressions, clicks, engagements, conversions, spend, revenue, reach, video_views, avg_watch_time, CTR, CPC, ROAS
- New **Performance** tab added to existing `/studio/analytics` page
- Summary cards: Total Impressions, Clicks, Engagements, Revenue, Avg CTR, Avg ROAS
- Asset Performance table with sortable columns, trend indicators (up/down/flat), asset click-through to editor
- Channel Breakdown with animated bar charts comparing revenue/impressions/engagements/CTR across channels
- `simulateMetricsForAsset()` function generates realistic demo data for 30 days across all connected channels
- Per-asset ROI visible with ROAS multiplier and revenue attribution

**Content Calendar**
- `studio_content_calendar_events` table for manual calendar entries
- `/studio/calendar` page with Month / Week / Day view toggle
- Aggregates three data sources into unified calendar:
  1. `studio_scheduled_jobs` — pending workflow executions
  2. `studio_publish_logs` — actual publish events
  3. `studio_content_calendar_events` — manual entries
- **Drag-to-reschedule**: Drag any event card to a different date → updates `scheduled_at` on the underlying record
- Color-coded events by type (purple for scheduled jobs, green for published, amber for manual)
- Add Event modal for creating manual calendar entries
- Click any event to open its linked asset in the editor

**Navigation**
- Sidebar: **Briefs** (FileText icon) between Pipeline and Calendar
- Sidebar: **Calendar** (CalendarDays icon) between Briefs and Publish
- Analytics page: new **Performance** tab alongside Overview/Production/Team/AI/Exports

**Plan Gating**
All three features (Briefs, Performance Analytics, Content Calendar) are gated to **Team** plan and above.

## Phase 17 — CMS / Content Management System

**Status:** In Progress

### Admin-only CMS
Built a complete content management system for platform operators to control the public marketing site without touching code.

**Database Tables:**
- `cms_site_settings` — key/value store for global site config (brand name, tagline, contact email, social links, SEO defaults)
- `cms_pages` — structured page content with JSONB sections (home, about, support)
- `cms_article_categories` — categories for blog and help articles
- `cms_articles` — unified editorial content (blog posts + help articles) with publish workflow, featured flag, view counts

**Admin Console — `/studio/admin/cms`:**
- **Site Settings tab** — Edit brand name, tagline, contact email, social URLs, default SEO title/description. Auto-saves on blur.
- **Landing Page tab** — JSON editor for structured page sections (hero, stats, features, testimonials, FAQ, CTA). Meta title/description editable.
- **About Page tab** — Same JSON editor pattern for about page content.
- **Blog Articles tab** — Full article manager: create, edit, delete, publish/unpublish. Searchable list with cover images, categories, status badges, view counts. Inline editor with title, slug, category, author, excerpt, cover image URL, featured toggle, and publish controls. Preview links open article in new tab.
- **Help Articles tab** — Same article manager pattern for help center content.
- **Media Library tab** — Upload images to Supabase Storage (`cms-media` bucket). Grid view with hover actions: copy URL, delete. Auto-creates bucket on first upload if missing. Used for hero backgrounds, article covers, and page imagery.

**Public Hooks — `src/hooks/useCMS.ts`:**
- `useCMSSettings()` — Admin settings fetcher/mutator
- `useCMSPage(slug)` — Admin page editor fetcher/mutator
- `useCMSArticles(type)` — Admin article CRUD with categories
- `usePublicCMSPage(slug)` — Public page reader (published only)
- `usePublicArticles(type)` — Public article list with featured article separation
- `usePublicArticle(slug, type)` — Single public article reader
- `usePublicCategories(type)` — Public category list

**Plan Gating:**
CMS admin access uses existing `view_system_readiness` capability check (same as admin overview). No new capability required.

**Routing:**
- Route: `/studio/admin/cms`
- Nav item added to admin sidebar between Overview and Training

### Next
Wire public pages (home, about, blog, help) to read from CMS tables with graceful fallback to existing hardcoded content when no CMS data exists. This ensures zero breaking changes and a smooth migration path.

## Phase 3: Remaining infrastructure
### Content Intake / Brief System
- Public/internal brief submission form
- Brief auto-creates draft asset in right workspace preset
- Shareable tracking link for requesters

### Performance Analytics Loop
- Engagement per asset per channel (impressions, CTR, shares)
- Campaign ROI view
- Top performing creative recommendations
- A/B test results between format variants

## Phase 18 — Brand Autopilot & Atomic Commerce

**Status:** COMPLETE

### Brand Autopilot — Closed-Loop Brand Intelligence
Performance analytics data feeds back into brand rulebook refinements automatically.

**How It Works:**
- `useBrandAutopilot` hook analyzes `studio_performance_metrics` against the current `studio_brand_rulebooks`
- Detects actionable patterns: which channels outperform, which tonal styles drive engagement, which design densities convert
- Generates structured `AutopilotInsight` objects with evidence, confidence scores, current vs suggested values, and rulebook paths
- UI panel on `/studio/brand-config` shows insights with expandable evidence, metric breakdowns, and one-click "Apply Suggestion"
- When applied, the rulebook field is updated directly in Supabase
- Insights auto-refresh on page load; "Re-analyze" button for manual refresh

**Files Created:**
- `src/hooks/useBrandAutopilot.ts` — analysis engine + hook
- `src/pages/studio/brand-config/components/BrandAutopilotPanel.tsx` — UI panel

**Modified:**
- `src/pages/studio/brand-config/page.tsx` — integrated AutopilotPanel below RulebookEditor

### Atomic Commerce — Specimen-to-Marketplace Pipeline
Approved design specimens become purchasable premium templates with dynamic pricing.

**Database:**
- Added marketplace columns to `admin_specimens`: `marketplace_status`, `marketplace_price`, `marketplace_pricing_factors`, `marketplace_listed_at`, `marketplace_purchaser_org_id`

**Pricing Engine (`src/lib/marketplacePricing.ts`):**
- Dynamic pricing formula: BASE_PRICE × school multiplier × composite score
- Composite score weights: rarity (30%) + atom uniqueness (35%) + curator reputation (20%) + school demand (15%)
- Price tiers: Standard (≤$49), Premium (≤$79), Rare (≤$129), Collector (≤$199), Museum Grade ($200+)
- Factors display: rarity score, uniqueness, curator reputation, school demand, specimen count

**Admin — Publish Action:**
- "Publish to Marketplace" button in the speciment review drawer (admin design library)
- Only available for approved specimens not yet listed
- Computes price on publish, stores pricing factors, shows "Listed — $X" badge after publishing
- Button hidden for already-listed specimens

**Marketplace Page (`/studio/marketplace`):**
- Browse all listed specimens as purchasable templates
- Filter by design school, search by title/industry
- Sort by newest, price (asc/desc), curator score
- Cards show: preview image, "Verified Specimen" badge, price tag, school tag, format, price tier, pricing factors, curated atoms (expandable)
- Purchase button triggers checkout flow (Stripe integration ready)
- Route added to `src/router/config.tsx`
- Sidebar nav link added with ShoppingBag icon

**Files Created:**
- `src/lib/marketplacePricing.ts` — pricing engine
- `src/pages/studio/marketplace/page.tsx` — marketplace browsing page

**Modified:**
- `src/lib/easelAdminApi.ts` — added marketplace fields to Specimen interface
- `src/pages/studio/admin/design-library/page.tsx` — publish button + handler
- `src/router/config.tsx` — marketplace route
- `src/components/feature/StudioSidebar.tsx` — marketplace nav link

## Phase 19 — Imagery Atom Expansion

**Status:** COMPLETE

### What Changed
Expanded the imagery atom category from 6 treatment-based atoms to 12 atoms that include both treatment and subject type. This enables the specimen generation system to distinguish *what kind* of image is being used, not just how it's treated visually.

### Before (6 atoms)
`editorial_crop`, `full_bleed_background`, `duotone_image`, `illustration_system`, `abstract_shapes`, `no_imagery`

### After (12 atoms)
Added: `product_cutout`, `lifestyle_context`, `flat_lay_composition`, `model_photography`, `macro_detail`, `multi_product_group`

### Distribution Philosophy
New atoms were weighted across all 20 design schools based on each school's aesthetic identity:

- **Photography-heavy schools** (Luxury Fashion Editorial, Editorial Magazine, Streetwear Graphic) got `model_photography` and `lifestyle_context` as primary — these schools live on human-centered visual storytelling
- **Product-focused schools** (Minimal Product, Craft Artisan, Tactical Utility) got `product_cutout` and `flat_lay_composition` as primary — built for e-comm and DTC brands
- **Abstract/illustration schools** (Bauhaus, Memphis Postmodern, Y2K Futurist) got new atoms as rare/refused — they correctly stay in their lane
- **Mid-tier schools** got moderate weights — `lifestyle_context` as common on Modernist Poster, `product_cutout` as common on Swiss International

### Design Profiles Updated
Added `imageryStyle: string[]` to `SchoolDesignProfile` — declares which imagery atom types each school actually favors. This feeds the Brand DNA affinity scoring so brands with specific photography preferences get matched to schools that excel at those image types.

### Downstream Impact
- **`sampleAtom()`** — automatically includes new atoms in its weighted pool per school
- **`specimenSVG.ts`** — new atoms gracefully fall through the rendering switch (no special SVG treatment yet; compositions built in Phase 20+ will handle these)
- **`DesignSchoolPicker.tsx`** — no changes needed; atom taxonomy is transparent to the picker UI
- **`SpecimenCanvas.tsx`** — no changes needed; atoms flow through to compositions

### Files Changed
- `src/pages/studio/admin/design-library/lib/schoolAtoms.ts` — ALL_ATOMS imagery expansion, all 20 school imagery distributions, SchoolDesignProfile interface + 20 profile objects

### Next: Phase 20 — Image-Native Composition Types
New compositions designed around specific imagery atoms: Floating Product, Lookbook Spread, Before & After, Product + Detail Callouts, Layered Depth, Campaign Hero.

## Phase 20 — Campaign Mode: Strategic Brief Engine

**Status:** COMPLETE

### The Problem
Before Campaign Mode, `studio_campaigns` was just a name + style defaults — a loose folder for assets. Creating a campaign meant manually generating assets one at a time, and the output looked like disconnected posters, not a coordinated brand system.

### The Solution
Campaign Mode transforms `studio_campaigns` into a **persistent strategic container** — a full creative brief that drives coordinated multi-format output.

### Campaign Brief Object (13 new fields on `studio_campaigns`)

| Field | Type | Purpose |
|---|---|---|
| `objective` | TEXT | What are we trying to accomplish? |
| `target_audience` | TEXT | Who are we speaking to? Demographics, psychographics, behaviors |
| `positioning` | TEXT | How should the brand/product be perceived? |
| `proof_points` | TEXT | Evidence — features, specs, testimonials, awards |
| `tone` | TEXT | Emotional register for all campaign copy |
| `campaign_cta` | TEXT | Primary action for the audience |
| `offers` | TEXT | Discounts, bundles, limited editions, events |
| `required_formats` | JSONB | Deliverable formats (Feed Post, Story, Banner, Carousel, etc.) |
| `design_schools` | JSONB | Design directions to explore (from 20-school taxonomy) |
| `brand_rules` | TEXT | Mandatory guidelines and constraints |
| `source_material` | TEXT | Reference links, mood boards, competitor examples |
| `brief_approval_status` | TEXT | Brief-level approval: draft / in_review / approved / needs_revision |
| `output_families` | JSONB | Grouped asset families (e.g., Launch Day Pack: Hero + 3 social posts) |

### Campaign Brief Editor
A dedicated **Brief** tab in `/studio/campaigns/:id` with:
- **Strategy section** — Objective, Target Audience, Positioning, Proof Points
- **Voice & execution section** — Tone (chip selector + custom input), CTA, Offers
- **Format selection** — Multi-select from 10 output formats
- **Design school picker** — Multi-select from all 20 design schools
- **Brand rules + Source material** — Text areas for guidelines and references
- **Output families** — Define named groupings of coordinated assets with description and count
- **Brief approval workflow** — Draft → In Review → Approved → Needs Revision
- **Completeness meter** — Visual progress bar showing how filled-in the brief is
- **Generate Campaign Assets** button — Kicks off batch generation from the brief

### Key Files
- `src/pages/studio/campaigns/components/CampaignBriefEditor.tsx` — Full brief editor component
- `src/pages/studio/campaigns/detail/page.tsx` — Added Brief tab with editor integration

### Why This Matters
Without this, the self-launch becomes a manual workaround — using Easel asset-by-asset instead of proving that Easel understands campaigns. Campaign Mode ensures one brief generates many coordinated outputs that feel like a system, not disconnected posters.

## Phase 21 — Belief-Path Model: Campaign Intelligence Core

**Status:** COMPLETE

### The Problem
The strategic brief (Phase 20) is a flat container — it holds the campaign's strategic intent but doesn't model the reasoning that connects audience to action. Without a reasoning model, campaign generation is surface-level: it knows *what* to say but not *why* it works.

### The Solution
The Belief-Path Model is a directed reasoning subsystem that models the psychological journey from current audience belief to desired action. Each campaign can have multiple belief paths — one per audience segment — each containing the full reasoning chain.

### The Belief-Path Reasoning Chain
Each path models eight linked steps:

| Step | Question | Example |
|------|----------|---------|
| **Audience** | Who is this path for? | Urban professionals 25-40, design-conscious |
| **Current Belief** | What do they believe right now? | "Sustainable products are expensive and compromise on quality" |
| **Barrier** | What's stopping the belief shift? | Past experience with eco-products that fell apart |
| **Desired Belief** | What must they believe instead? | "Premium sustainability exists — it costs more upfront but outperforms" |
| **Proof Strategy** | What evidence bridges the gap? | Lifetime warranty + 4.8★ reviews + carbon-neutral cert |
| **Message Strategy** | How do we deliver the proof? | "Built to last a lifetime. Backed by science. Proven by thousands." |
| **Emotional Shift** | From what emotion → to what? | Skepticism/doubt → confidence/inspired |
| **CTA Intent** | What action follows naturally? | "Shop the Collection" — low-friction browse, not hard-sell |

### CTA Logic Subsystem
Each belief path owns its own CTAs, each with:
- **Label & copy text** — What the user sees
- **Action type** — Shop Now, Pre-Order, Sign Up, Learn More, Book Demo, etc. (14 preset types)
- **Funnel stage** — Awareness / Consideration / Decision / Retention
- **Required pre-click belief** — What the audience must believe before this CTA makes sense
- **Risk level** — Low / Medium / High friction (rules like "high-friction CTAs should not appear in cold-awareness assets")
- **Supporting proof** — What evidence backs this specific CTA
- **Primary designation** — One primary CTA per path, others are alternatives

### UI — Belief Paths Tab
A new **Belief Paths** tab in `/studio/campaigns/:id` (between Brief and Settings):
- Visual reasoning chain displayed as connected pipeline cards (Audience → Current Belief → Barrier → Desired Belief → Proof → Message → Emotional Shift → CTA Intent)
- Expandable path cards with completeness tracking per step
- Inline editing for each reasoning step
- CTA sub-panel per path with primary star, funnel stage badges, risk level badges
- Add/delete CTAs inline

### Key Files
- `src/pages/studio/campaigns/components/BeliefPathEditor.tsx` — Full belief path editor + CTA manager
- `src/pages/studio/campaigns/detail/page.tsx` — Added Belief Paths tab integration

### Database Tables
- `studio_campaign_belief_paths` — 16 columns: id, campaign_id, organization_id, label, audience_description, current_belief, desired_belief, barrier, message_strategy, proof_strategy, emotional_shift, cta_intent, status, sort_order, created_at, updated_at
- `studio_campaign_ctas` — 15 columns: id, campaign_id, belief_path_id, organization_id, label, copy_text, action_type, funnel_stage, required_pre_click_belief, risk_level, alternatives (JSONB), supporting_proof, is_primary, created_at, updated_at

### Why This Matters
Before the Belief-Path Model, the campaign knew *what* to produce but not *why* any asset should work. Now every generated asset can trace its rationale through the chain: "This asset targets the Skeptical Professional path — they currently believe X, we need them to believe Y, so we're using proof Z delivered through message W, leading to CTA V." This is the intelligence sentence the entire system builds around.

## Phase 22 — Strategy Graph: Directed Visualization of Campaign Reasoning

**Status:** COMPLETE

### The Problem
The Belief-Path Model (Phase 21) models the reasoning chain linearly — one path, one audience segment, one sequential flow. But real strategy is a network: multiple audience nodes feed into shared positioning, USPs connect to multiple proof points, and proof points rebut multiple barriers. The linear model can't capture cross-connections.

### The Solution
The Strategy Graph is a visual directed graph (nodes + edges) that maps how audience needs connect to positioning, USPs, proof points, and message angles as interconnected reasoning. Think of it as the "strategy visualization" that reveals the full campaign intelligence architecture.

### Node Types (7)
| Node Type | Purpose | Example |
|-----------|---------|---------|
| `audience_node` | Who we're speaking to | Urban Professionals 25-40 |
| `problem_node` | What problem they face | Can't find quality sustainable products |
| `positioning_node` | How we position against it | Premium sustainability that outperforms |
| `usp_node` | What makes us unique | Lifetime warranty + carbon-neutral + 4.8★ |
| `proof_point_node` | Evidence supporting the USP | 10,000+ verified reviews, B-Corp certified |
| `message_angle_node` | How we deliver the message | "Built to last. Proven by thousands." |
| `cta_node` | What action follows | "Shop the Collection" — browse, not hard-sell |

### Edge Relationship Types (7)
| Relationship | Direction Meaning |
|-------------|-------------------|
| `leads_to` | A naturally flows into B |
| `motivates` | A creates the need for B |
| `proves` | A provides evidence for B |
| `supports` | A reinforces B |
| `requires` | A is a prerequisite for B |
| `rebuts` | A counters B |
| `contradicts` | A conflicts with B (dashed line) |

### UI — Strategy Map Page (`/studio/campaigns/:id/strategy-map`)
- **Full-canvas directed graph visualization** with draggable, color-coded node cards and SVG curved arrows
- **Right-side inspector panel** — edit node type/label/description, edit edge relationship type, see connected edges, delete node/edge
- **Add Node modal** — 7-type grid selector, label, description fields
- **Add Edge modal** — source/target dropdown selectors, relationship type picker, optional label
- **Canvas panning** — click and drag empty canvas to pan
- **Node drag-to-reposition** — drag handle on each node; position saved to database
- **Empty state** — prompts to add first node with CTA button
- **Grid dot background** for spatial reference
- **Connection counts** on nodes show inbound/outbound edge totals

### Database Tables
- `studio_campaign_strategy_nodes` — id, campaign_id, organization_id, belief_path_id, node_type, label, description, position_x, position_y, status, sort_order, created_at, updated_at
- `studio_campaign_strategy_edges` — id, campaign_id, organization_id, source_node_id, target_node_id (with different_nodes constraint), relationship_type, label, description, created_at, updated_at

### Key Files
- `src/pages/studio/campaigns/strategy-map/page.tsx` — Full strategy graph page with canvas, panels, modals
- `src/pages/studio/campaigns/detail/page.tsx` — Added Strategy Map tab linking to graph page
- `src/router/config.tsx` — Added route `/studio/campaigns/:id/strategy-map`

### Why This Matters
The Belief-Path Model gave us the reasoning skeleton. The Strategy Graph makes it visible, explorable, and connected. An audience node can feed into multiple positioning nodes; a USP can be supported by multiple proof points and rebut multiple barriers. This graph becomes the visual "why this campaign works" that strategists, clients, and AI generators can all reference.

## Phase 23 — Message Architecture Layer: Channel-Aware Brand Voice Rules

**Status:** COMPLETE

### The Problem
The Strategy Graph (Phase 22) defines *what* to say — the nodes and edges that connect audience needs to message angles and CTAs. The Belief Paths (Phase 21) model *why* the reasoning works. But neither defines *how* to say it — the channel-specific tone adjustments, mandatory phrases, banned words, and style constraints that ensure brand voice stays consistent whether the copy appears on Instagram, LinkedIn, email, or a landing page.

Without the Message Architecture, every generated asset across every channel sounds identical — same tone on TikTok as on a corporate landing page. The Strategy Graph gives you the message, but the Message Architecture gives you the voice.

### The Solution
The Message Architecture Layer sits between the Strategy Graph (what to say) and creative output (the actual copy). It provides two constructs:

**Message Pillars** — Core message themes organized by hierarchy (Primary, Secondary, Tertiary). Each pillar can be linked to a specific belief path (segment) or remain global. Pillars define what the campaign communicates at each priority level.

**Channel Rules** — Per-pillar, per-channel rules in four categories:
- **Tone Adjustments** — How the voice shifts for each channel (e.g., LinkedIn: "Thoughtful, authoritative, data-backed")
- **Mandatory Phrases** — Words or phrases that MUST appear in copy for a given pillar+channel combination (tag-style input)
- **Banned Words** — Words or phrases that must NEVER appear (hard_block severity enforced)
- **Style Rules** — Constraints like "Numbers under 10 spelled out" or "Product names always Capitalized"

### Supported Channels
Instagram, LinkedIn, Email, Facebook, TikTok, Twitter/X, Web/Landing, plus an "All Channels" global override. Channel rules cascade: rules on "All Channels" apply to every channel unless overridden by a channel-specific rule.

### UI — Messages Tab
A new **Messages** tab in `/studio/campaigns/:id` (between Belief Paths and Settings):

- **Left panel** — Pillar list with hierarchy-level badges (Primary/Secondary/Tertiary), linked belief path indicators, inline rename on double-click, quick delete
- **Right panel** — Channel rule editor with horizontal channel tabs:
  - Each channel tab shows four rule sections: Tone Adjustment (textarea), Mandatory Phrases (tag input), Banned Words (tag input), Style Rules (textarea)
  - Tag inputs support Enter/comma to add, X to remove
  - Rule count badges on channel tabs show at a glance which channels have rules
  - "All Channels" tab shows global rules that cascade to every channel

### AI Context Injection
The `useMessageArchitecture` hook formats the message architecture into a structured text context block, which is injected into the `ai-proxy` edge function's system prompt alongside strategy graph context. When the user toggles "Brand Voice" in the editor, AI generation receives:
1. Strategy Graph context (what to say)
2. Message Architecture context (how to say it per channel)
3. Brand Rulebook context (overall brand DNA)

### Database Tables
- `studio_campaign_message_pillars` — id, campaign_id, organization_id, belief_path_id (nullable), name, description, hierarchy_level (1-3), sort_order, created_at, updated_at
- `studio_campaign_message_rules` — id, campaign_id, organization_id, pillar_id (nullable = global), channel, rule_type (mandatory_phrase/banned_word/tone_adjustment/style_rule), content, severity (warning/hard_block), created_at, updated_at

### Key Files
- `src/pages/studio/campaigns/components/MessageArchitectureEditor.tsx` — Full message architecture editor with pillar management and channel rule tabs
- `src/hooks/useMessageArchitecture.ts` — Hook that formats message architecture context for AI injection
- `src/hooks/useAIGeneration.ts` — Updated to accept `message_architecture_context` and merge into system prompt
- `src/pages/studio/campaigns/detail/page.tsx` — Added Messages tab with MessageArchitectureEditor integration
- `src/pages/studio/campaigns/page.tsx` — Added `seedDemoMessageArchitecture` with 3 demo pillars and 17 demo rules

### Why This Matters
Without the Message Architecture, AI-generated copy is generic — it knows the strategy but not the voice. With it, every generated asset carries channel-appropriate tone, includes mandatory brand phrases, avoids banned language, and follows style constraints. The Strategy Graph says *what to say*. The Message Architecture says *how to say it across every channel*.

## Next Steps
1. Wire marketplace purchase button to Stripe checkout for real transactions
2. Add "Purchased Templates" section to Template Directory for buyers
3. Build image-native composition types (Floating Product, Lookbook Spread, Campaign Hero, etc.)
4. Build Multi-Brand Intelligence Fabric (cross-organization anonymous benchmarking)