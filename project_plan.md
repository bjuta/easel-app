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
- **Studio Tables**: studio_assets, studio_asset_versions, studio_campaigns, studio_organizations, studio_organization_members, studio_organization_invites, studio_brand_configs, studio_notifications, studio_notification_settings, studio_email_digest_queue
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
- **Hook Migration (Phase 25)** — All 6 core hooks now use easel-api services instead of raw Supabase calls. Each hook keeps its exact same public interface — zero UI changes.

## In Progress
- Workspace preset loading from `studio_workspaces` table
- Intent-driven template recommendation engine
- Generic asset pack configuration per workspace
- Stripe payment integration for plan upgrades and billing
- Email digest delivery scheduling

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

## Phase 18 — Brand Autopilot & Atomic Commerce

**Status:** COMPLETE

### Brand Autopilot — Closed-Loop Brand Intelligence
Performance analytics data feeds back into brand rulebook refinements automatically.

### Atomic Commerce — Specimen-to-Marketplace Pipeline
Approved design specimens become purchasable premium templates with dynamic pricing.

## Phase 19 — Imagery Atom Expansion

**Status:** COMPLETE

Expanded the imagery atom category from 6 to 12 atoms including both treatment type and subject type.

## Phase 20 — Campaign Mode: Strategic Brief Engine

**Status:** COMPLETE

Transforms `studio_campaigns` into a persistent strategic container with 13 structured brief fields driving coordinated multi-format output.

## Phase 21 — Belief-Path Model: Campaign Intelligence Core

**Status:** COMPLETE

Directed reasoning subsystem modeling the psychological journey from audience belief to desired action with 8-step chains and CTA logic subsystem.

## Phase 22 — Strategy Graph: Directed Visualization of Campaign Reasoning

**Status:** COMPLETE

Visual directed graph mapping audience needs to positioning, USPs, proof points, and message angles as interconnected reasoning nodes.

## Phase 23 — Message Architecture Layer: Channel-Aware Brand Voice Rules

**Status:** COMPLETE

Per-pillar, per-channel tone adjustments, mandatory phrases, banned words, and style rules ensuring consistent brand voice across all channels.

## Phase 24 — Internal API Abstraction Layer (easel-api)

**Status:** COMPLETE

### The Problem
Before the API layer, components and hooks called Supabase directly. Every piece of UI code knew about database tables, query patterns, and backend implementation details. This meant:
- Switching backends would require touching every component
- No single source of truth for product actions
- Business logic scattered across hooks and components
- Hard to add observability, error handling, or retry logic consistently

### The Solution
`src/lib/easel-api/` — an internal API abstraction layer that sits between components and the data layer. Components call product-action functions (e.g., `BrandService.getBrandRulebook(orgId)`) instead of raw Supabase queries.

### All 11 Services (Complete)
- `src/lib/easel-api/types.ts` — Shared domain types for all services
- `src/lib/easel-api/client.ts` — Base API client wrapping Supabase with CRUD, auth, edge functions
- `src/lib/easel-api/organizations.ts` — **OrganizationService** — org CRUD, members, invites, roles
- `src/lib/easel-api/brands.ts` — **BrandService** — rulebook CRUD, config, performance insights
- `src/lib/easel-api/brand-sources.ts` — **BrandSourceService** — connectors, source packs, DNA suggestions, sync runs, website scraping
- `src/lib/easel-api/campaigns.ts` — **CampaignService** — campaigns, briefs, belief paths, CTAs, strategy graph, message pillars/rules
- `src/lib/easel-api/templates.ts` — **TemplateService** — template families, DNA-matched directory with provenance specimens
- `src/lib/easel-api/design-schools.ts` — **DesignSchoolService** — 20 design schools, atom taxonomy, brand affinity scoring, palette/font queries
- `src/lib/easel-api/specimens.ts` — **SpecimenService** — specimens CRUD, atom management, review workflow, marketplace, batch ops, stats
- `src/lib/easel-api/assets.ts` — **AssetService** — asset CRUD, pipeline stages, approval workflow, folders, notifications
- `src/lib/easel-api/generation.ts` — **GenerationService** — AI copy generation with async job model, analyze copy
- `src/lib/easel-api/review-queue.ts` — **ReviewQueueService** — review queue, approve/reject/revise, comments, stats, 12 rejection reasons
- `src/lib/easel-api/exports.ts` — **ExportService** — export artwork, publish to channels, format dimensions, safe zones for all 9 formats
- `src/lib/easel-api/observability.ts` — **Observability** — Tracks 10 failure categories with batched buffer + auto-flush
- `src/lib/easel-api/index.ts` — Barrel export — single import surface for all 11 services and domain types

### Production Safety Layer

**Error Boundaries & Fallbacks** — `src/components/base/ErrorBoundary.tsx`:
- `ErrorBoundary` — Class component with reset support, error details expandable
- `InlineErrorFallback` — Lightweight retry-able error for small sections
- `FullPageErrorScreen` — Page-level error with retry + go-home
- `NotFoundScreen` — 404 with go-home
- `EmptyStateScreen` — Configurable icon, message, CTA
- `LoadingScreen` — Spinner with configurable message

**Feature Flags** — `src/lib/featureFlags.ts`:
- 14 flags across alpha/beta/ga stages
- `useFeatureFlag(key)` hook with real-time localStorage sync
- `useAllFeatureFlags()` for admin dashboards
- `isFeatureEnabled(key)` for imperative checks
- `enableAllAlphaFlags()` for demo mode

### Design Principle
Components → easel-api → data layer. Individual hooks can be migrated to use services incrementally — no breaking changes required.

## Next Steps
1. Wire marketplace purchase button to Stripe checkout for real transactions
2. Add "Purchased Templates" section to Template Directory for buyers
3. Build image-native composition types (Floating Product, Lookbook Spread, Campaign Hero, etc.)

## Phase 25 — Art Direction System

**Status:** COMPLETE

### Overview
Build the first UI/UX layer for Easel's Art Direction Engine before the research data arrives.
The goal is to make Easel brand-system-first, not template-first.

### Routes
- `/studio/art-direction` — Overview page showing all brand design systems
- `/studio/art-direction/new` — 6-step Create Brand Design System wizard
- `/studio/art-direction/:id` — Detail page with 13 tabs
- `/studio/art-direction/research-packs` — Upload, validate, manage research packs
- `/studio/art-direction/review` — Review queue for imported research and generated systems

### Key Features
- **Brand Design System overview** with status badges, surface counts, confidence scores
- **Create wizard** (6 steps): brand, business context, audience & trust, brand perception, surfaces, preview
- **Detail page tabs**: Overview, DNA, Tokens, Typography, Color, Layout, Imagery, Motion, CTA, Surfaces, Templates, Quality Gates, Review
- **Research Pack** upload & validation UI
- **Review Queue** with approve/reject/request-changes per item type
- **Canvas Art Direction Panel** — read-only panel in editor/AI Strategy tab
- **Sidebar navigation** — Art Direction item between Brand and Sources

### Data Architecture
- `studio_brand_design_systems` — Supabase table for persisting design systems
- `studio_research_packs` — Supabase table for research pack metadata
- `studio_art_direction_reviews` — Supabase table for review queue
- `src/mocks/artDirection/index.ts` — Mock data shaped like future API contracts
- `src/lib/easel-api/artDirection.ts` — API service layer (currently returns mock data)

### UX Principles Applied
1. System comes before template (Brand → Design System → Surface Rules → Template Briefs → Assets)
2. Industry is context, not style
3. Every recommendation explains why (direction, rationale, risk, surface impact)
4. No dead buttons — disabled with clear reason

## Phase 26 — Design.md Integration

**Status:** In Progress

### Overview
Build the human-readable, human-editable contract layer (`design.md`) over the structured brand design system. The engine generates it; the user edits prose; edits recompile into a validated `brandDesignSystem`. The JSON stays machine truth; `design.md` is the steering wheel and audit trail.

### Hard Invariant
`design.md` must never carry a value that cannot be represented in, and validated against, the existing schemas and taxonomies/atoms.json. An edit that does not resolve to a valid atom or schema field is rejected with a field-scoped error.

### Components
1. **Projector** — Deterministic `brandDesignSystem` JSON → `design.md` emitter. Byte-stable output.
2. **Parser** — `design.md` → sparse candidate patch (steerable fields only). Backtick extraction for atom/school values. Field-scoped error reporting.
3. **Recompiler / Validator** — Apply patch → validate against `brand_design_system.schema.json` → run constitution gates (§2, §3, §4) and contrast gate → return `{valid, errors[], warnings[]}`.
4. **Lock / Approval Engine** — `draft → locked` transition only when valid + zero blocking errors + approver set + hash match. Locked systems immutable; new edit forks draft with `parentHash`.
5. **Consequence Engine** — On every valid recompile, diff candidate vs last-validated and report downstream template/surface/gate impact before user commits.
6. **Campaign Overlay Resolver** — `resolve(brandSystem, campaignOverlay)` deep-merges campaign-scoped overrides, validates against both `campaign_system.schema.json` and brand blocking gates. Rejects if any overlay relaxes a brand blocking gate.

### Steerable Fields
- `artDirectionDna.coreVisualPromise`, `artDirectionDna.rationale`
- `artDirectionDna.primaryReferenceSchool`, `artDirectionDna.secondaryReferenceSchools`
- `artDirectionDna.dominantAtoms`, `artDirectionDna.refusedAtoms`
- `typographySystem.temperament`, `colorSystem.applicationStrategy`
- `layoutSystem.compositionBias`, `layoutSystem.density`
- `colorSystem.roles`, `imagerySystem.mode`, `motionSystem.behavior`
- `ctaSystem.intent`, `ctaSystem.rules`, `surfaceRules.*`

### Constitution Gates (Blocking)
- DNA retains `coreVisualPromise` (non-empty, minLength 12) and ≥1 `distinctiveDecisions`, else `needs_review` (§4).
- ≥2 drivers with ≥2 non-industry (§2).
- On high-risk surfaces (financing/insurance/NTSA-transfer), accessibility and clarity gates are blocking; distinctiveness is advisory (§3).
- No chosen atom may appear in the active school's refused/anti-rule set.
- Contrast gate: white-on-peach small text on high-risk surfaces fails (Peach Cars example).

### Data Model Changes
- `studio_brand_design_systems` gets `design_md`, `lock_status`, `lock_approver_id`, `lock_approved_at`, `parent_hash`, `system_hash` columns.
- `studio_campaigns` gets `design_md`, `resolved_design_system` columns for campaign overlay storage.

### API Routes
- `POST /v1/art-direction/brand-design-systems/:id/project` — Generate design.md
- `POST /v1/art-direction/brand-design-systems/:id/parse` — Parse design.md
- `POST /v1/art-direction/brand-design-systems/:id/recompile` — Recompile
- `POST /v1/art-direction/brand-design-systems/:id/lock` — Lock transition
- `POST /v1/art-direction/brand-design-systems/:id/consequences` — Consequence report
- `POST /v1/art-direction/campaign-overlays/resolve` — Campaign overlay resolution

### Milestone End
"Validated, locked brandDesignSystem ready for the existing surface generation pipeline."