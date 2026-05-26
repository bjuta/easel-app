# Easel — Brand Production Studio

Easel is an AI-powered horizontal brand production studio for modern marketing teams. It transforms content into beautiful, brand-consistent assets across every channel — social media, email, landing pages, and more.

Built for teams who need to ship fast without sacrificing craft.

## Tech Stack

- **Frontend:** React 19, Vite, TailwindCSS, TypeScript
- **Backend:** Supabase (Auth, Database, Storage, Edge Functions, Realtime)
- **AI:** OpenAI + Anthropic via Supabase Edge Functions
- **Icons:** Remix Icon, Font Awesome, Lucide React

## Features

- **AI-Powered Editor** — Live preview canvas with AI copy generation, version history, compare mode, and multi-format export
- **Campaign Mode** — Strategic brief engine with Belief-Path reasoning model, Strategy Graph visualization, and Message Architecture for channel-aware brand voice
- **Brand Rulebook** — Structured brand DNA export/import, rich onboarding wizard, AI context injection for brand-aware generation
- **Template Directory** — Browse 20+ design school templates by use case, format, intent, and style
- **Asset Library** — Full media management with folders, tags, bulk actions, and crop studio
- **Workflow Rules** — Trigger/action automation engine (approve → auto-export, notify team, etc.)
- **Content Intake** — Brief submission system with approval workflow and auto-asset-creation
- **Performance Analytics** — Per-asset, per-channel metrics with ROAS, CTR, and trend analysis
- **Content Calendar** — Unified calendar with drag-to-reschedule across scheduled jobs, publish logs, and manual events
- **Publish Connectors** — Push assets to external channels with test connectivity and publish logs
- **Organizations** — Team management with roles, invites, and plan-aware gating
- **Approval Workflows** — Review requests with comments and real-time notifications
- **CMS** — Full content management for public marketing pages (landing, blog, help, about)

## Getting Started

### Prerequisites

- Node.js 18+
- Corepack (bundled with modern Node.js)
- A Supabase project (free tier works)

### Installation

```bash
# Clone the repo
git clone https://github.com/your-org/easel-app.git
cd easel-app

# Enable pnpm via corepack
corepack enable
corepack prepare pnpm@9.12.3 --activate

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env
# Edit .env with your Supabase project URL and anon key

# Start the web dev server
pnpm run dev:web
```

### Commands

| Command | Description |
|---------|-------------|
| `pnpm run dev:web` | Start web development server (preferred) |
| `pnpm --workspace @easel/api run dev` | Start API workspace in dev mode |
| `pnpm --workspace @easel/worker run dev` | Start worker workspace in dev mode |
| `pnpm run build` | Build all apps/packages |
| `npm run build:web` | npm-compatible fallback to build web workspace |
| `npm run dev:web` | npm-compatible fallback to run web workspace |
| `npm run dev:api` | npm-compatible fallback to run API workspace |
| `npm run dev:worker` | npm-compatible fallback to run worker workspace |

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `VITE_PUBLIC_SUPABASE_ANON_KEY` | Yes | Your Supabase anonymous key |

## Project Structure

```
src/
├── components/           # Shared React components
│   ├── base/             # Base components (skeletons, charts)
│   └── feature/          # Feature components (nav, footer, logo)
├── contexts/             # React context providers
│   ├── BrandConfigContext.tsx   # Brand color/font configuration
│   └── ThemeContext.tsx         # Dark/light theme
├── hooks/                # Custom React hooks
│   ├── useCMS.ts               # CMS data fetching
│   ├── useSubscription.ts      # Plan/subscription gating
│   └── useAIGeneration.ts      # AI copy generation
├── i18n/                 # Internationalization
├── lib/                  # Utility libraries
│   ├── supabase.ts             # Supabase client singleton
│   ├── marketplacePricing.ts   # Template marketplace pricing
│   └── workflowEngine.ts       # Workflow automation engine
├── pages/                # Page components
│   ├── home/             # Public landing page
│   ├── pricing/          # Pricing page
│   ├── blog/             # Blog listing + detail
│   ├── studio/           # Studio workspace
│   │   ├── editor/       # Asset editor with canvas
│   │   ├── campaigns/    # Campaign management + strategy
│   │   ├── admin/        # Admin console (CMS, design library)
│   │   └── ...
│   └── ...
├── router/               # React Router configuration
├── types/                # TypeScript type definitions
└── main.tsx              # App entry point

supabase/
└── functions/            # Edge Functions
    ├── generate-copy/    # AI copy generation
    ├── analyze-copy/     # Copy quality analysis
    ├── publish-asset/    # Asset publishing to channels
    └── ...
```

## Architecture

### Content Production Pipeline

1. **Intake** — Briefs submitted, reviewed, and approved
2. **Strategy** — Campaign briefs with Belief-Path reasoning and Strategy Graph
3. **Message Architecture** — Channel-specific tone, mandatory phrases, banned words, style rules
4. **Generation** — AI-powered copy + brand-aware templates in the editor
5. **Approval** — Review workflow with comments and real-time notifications
6. **Publishing** — Push to connected channels via publish connectors
7. **Analytics** — Performance metrics feed back into brand rulebook refinements

### Subscription Tiers

| Feature | Starter (Free) | Creator | Team |
|---------|---------------|---------|------|
| Assets/month | 5 | Unlimited | Unlimited |
| Formats | Feed + Story | All formats | All formats |
| AI Generation | — | ✓ | ✓ |
| Version History | — | ✓ | ✓ |
| Approval Workflows | — | — | ✓ |
| Team Members | 1 | 1 | Up to 5 |
| Brand Configs | 1 | 1 | Multiple |
| Publish Connectors | — | — | ✓ |
| Workflow Rules | — | — | ✓ |

See `docs/local-validation.md` for validation paths in restricted environments and AWS.

## Contributing

We welcome contributions! Please open an issue or submit a pull request.

## License

MIT © Easel Mode