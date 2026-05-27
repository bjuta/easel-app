/* =====================================================================
   HELP CENTER DATA — Categories, articles, and full editorial content.
   Both the help landing page and individual article pages import from here.
   ===================================================================== */

export type HelpBodyBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "tip"; text: string; title?: string }
  | { type: "warning"; text: string; title?: string }
  | { type: "list"; items: string[] }
  | { type: "step"; number: number; title: string; text: string }
  | { type: "code"; text: string; caption?: string }
  | { type: "divider" };

export interface HelpArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  categorySlug: string;
  readTime: string;
  updatedAt: string;
  popular: boolean;
  body: HelpBodyBlock[];
}

export interface HelpCategory {
  slug: string;
  name: string;
  description: string;
  icon: string; // lucide icon name
  articleCount: number;
}

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    slug: "getting-started",
    name: "Getting Started",
    description: "Set up your account, create your first asset, and learn the studio basics in under 10 minutes.",
    icon: "Rocket",
    articleCount: 3,
  },
  {
    slug: "quick-answers",
    name: "Quick Answers",
    description: "Short, direct answers to the most common questions. No fluff — just what you need to know.",
    icon: "Zap",
    articleCount: 12,
  },
  {
    slug: "ai-copy",
    name: "AI & Copy",
    description: "How our editorial AI works, training data, tone settings, and the Strategy Panel.",
    icon: "Zap",
    articleCount: 2,
  },
  {
    slug: "team-collaboration",
    name: "Team & Collaboration",
    description: "Invite members, manage approvals, configure notifications, and handle permissions.",
    icon: "Users",
    articleCount: 2,
  },
  {
    slug: "billing-plans",
    name: "Billing & Plans",
    description: "Upgrading, invoices, seat management, cancellations, refunds, and plan comparisons.",
    icon: "CreditCard",
    articleCount: 2,
  },
  {
    slug: "exports-assets",
    name: "Exports & Assets",
    description: "File formats, export quality, watermarks, version history, smart crops, and troubleshooting.",
    icon: "FileOutput",
    articleCount: 2,
  },
  {
    slug: "troubleshooting",
    name: "Troubleshooting",
    description: "Common errors, export failures, browser issues, and how to escalate to our team.",
    icon: "Wrench",
    articleCount: 2,
  },
];

export const HELP_ARTICLES: HelpArticle[] = [
  /* ── QUICK ANSWERS ───────────────────────────────────────────── */
  {
    slug: "how-do-i-reset-my-password",
    title: "How do I reset my password?",
    excerpt:
      "Forgot your password? Here is the fastest way back into your account, and what to do if the reset email does not arrive.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Go to the Sign In page and click Forgot password? below the password field. Enter the email address associated with your account and click Send reset link. The email arrives within two minutes in most cases.",
      },
      {
        type: "tip",
        title: "Did not receive it?",
        text:
          "Check your spam or promotions folder first. If it is not there after five minutes, try again — and make sure you are using the exact email you signed up with. Password reset links expire after 24 hours for security.",
      },
      {
        type: "warning",
        title: "Still locked out?",
        text:
          "If you no longer have access to the email on your account, contact support with proof of ownership (billing email, last four digits of card if applicable) and we will verify and restore access manually.",
      },
    ],
  },

  {
    slug: "how-do-i-cancel-my-subscription",
    title: "How do I cancel my subscription?",
    excerpt:
      "Cancel anytime from your billing settings. Your access continues until the end of your current billing period.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Go to Studio &rarr; Profile &rarr; Billing and click Change plan. Select the free Starter tier and confirm. Your subscription will not renew, and you keep full access until the current period ends.",
      },
      {
        type: "tip",
        title: "Want a refund instead?",
        text:
          "If you are within 14 days of your first payment and have not generated more than 10 assets, contact support for a full refund. After 14 days or heavy usage, we do not offer partial refunds but you can cancel immediately.",
      },
      {
        type: "warning",
        title: "What happens after canceling",
        text:
          "Your assets are not deleted. They stay in read-only mode. You can view, download, and share them but cannot create or edit new assets until you resubscribe. Brand configs beyond the Starter limit are archived after a 14-day grace period.",
      },
    ],
  },

  {
    slug: "how-do-i-remove-the-watermark",
    title: "How do I remove the watermark?",
    excerpt:
      "Easel adds a small watermark to Starter plan exports. Upgrade to any paid plan to remove it permanently.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "1 min",
    updatedAt: "May 22, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "The watermark is removed automatically when you upgrade to Creator, Team, or Enterprise. You do not need to re-export old assets — simply make any edit (even a dummy change) and export again.",
      },
      {
        type: "tip",
        title: "Upgraded but still seeing it?",
        text:
          "Clear your browser cache and re-export. Some cached exports retain the old watermark flag. If the issue persists, force a fresh export by toggling a color, saving, and downloading again.",
      },
      {
        type: "warning",
        title: "Starter plan only",
        text:
          "Watermark-free exports are a paid feature. There is no setting to disable the watermark on a free account. Upgrading is the only way to remove it.",
      },
    ],
  },

  {
    slug: "how-do-i-change-my-email-address",
    title: "How do I change my email address?",
    excerpt:
      "Update your email from Profile settings. A verification link is sent to the new address before the change takes effect.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Go to Studio &rarr; Profile &rarr; Account settings. Click Edit next to your email, enter the new address, and save. We send a verification link to the new email. You must click it within 24 hours or the change is cancelled.",
      },
      {
        type: "tip",
        title: "Using a company email?",
        text:
          "If you are switching from a personal Gmail to a company domain, make sure your organization admin has whitelisted easelmode.com so the verification email does not get filtered.",
      },
      {
        type: "warning",
        title: "Email already in use",
        text:
          "If you see an error saying the email is taken, that address already has an Easel account. You will need to either close the other account or use a different email.",
      },
    ],
  },

  {
    slug: "how-do-i-delete-an-asset",
    title: "How do I delete an asset?",
    excerpt:
      "Archive or permanently delete assets from the Library. Archived assets can be restored within 30 days.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Open the Library, hover over the asset card, and click the three-dot menu. Choose Archive to soft-delete it, or Delete to remove it permanently. Archived assets are hidden from the main grid but can be found under Filters &rarr; Archived and restored with one click.",
      },
      {
        type: "tip",
        title: "Bulk delete",
        text:
          "Hold Shift and click to select multiple assets, then use the bulk action bar at the top to archive or delete them all at once. This is useful for cleaning up old campaign drafts.",
      },
      {
        type: "warning",
        title: "Permanent deletion is irreversible",
        text:
          "Assets deleted permanently (not archived) cannot be recovered. They are removed from our servers including all version history. If you are unsure, archive instead.",
      },
    ],
  },

  {
    slug: "how-do-i-invite-someone-to-my-team",
    title: "How do I invite someone to my team?",
    excerpt:
      "Send an invite from the Organizations page. They get an email link and join with the role you assign.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Go to Studio &rarr; Organizations, click Invite member, enter their email, and pick a role: Owner, Admin, Editor, or Viewer. The invite expires after 7 days if not accepted. You can resend it anytime.",
      },
      {
        type: "tip",
        title: "Invite not arriving?",
        text:
          "Ask your teammate to check spam and promotions folders. If their company firewall blocks external invites, send them the direct join link from the Pending invites tab instead.",
      },
      {
        type: "warning",
        title: "Seat limits",
        text:
          "Team plans include 5 seats. Enterprise includes 20. You cannot invite beyond your plan's seat cap without purchasing additional seats first. Additional seats are billed pro-rata.",
      },
    ],
  },

  {
    slug: "how-do-i-export-in-higher-resolution",
    title: "How do I export in higher resolution?",
    excerpt:
      "Paid plans unlock High and Max quality exports. Starter is limited to Standard quality only.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "1 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "In the editor, click Export in the bottom bar. Choose your format, then select the quality tier: Standard (72 DPI, web-optimized), High (150 DPI, sharp for retina displays), or Max (300 DPI, print-ready). High and Max require a paid plan.",
      },
      {
        type: "tip",
        title: "Best format for each quality",
        text:
          "Standard: JPG for social. High: PNG for crisp UI elements. Max: PDF for print and large-format display. WebP works well at any tier for web-native content.",
      },
      {
        type: "warning",
        title: "File size grows quickly",
        text:
          "A Max quality PNG can be 10-20x larger than Standard JPG. If you are uploading to a platform with file size limits (e.g., email attachments under 25MB), check the previewed file size before downloading.",
      },
    ],
  },

  {
    slug: "how-do-i-enable-two-factor-authentication",
    title: "How do I enable two-factor authentication?",
    excerpt:
      "Add an extra layer of security to your account with TOTP-based 2FA using any authenticator app.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Go to Studio &rarr; Profile &rarr; Security and click Enable 2FA. Scan the QR code with your authenticator app (Google Authenticator, Authy, 1Password, or Microsoft Authenticator all work). Enter the 6-digit code to confirm. A set of backup codes is shown — save them somewhere safe.",
      },
      {
        type: "tip",
        title: "Lost your authenticator app?",
        text:
          "Use one of your backup codes to log in, then disable and re-enable 2FA to generate a new QR code. If you lost both the app and the backup codes, contact support with proof of identity to regain access.",
      },
      {
        type: "warning",
        title: "Backup codes are one-time use",
        text:
          "Each backup code works exactly once. After using one, it is invalidated. We recommend saving them in a password manager or printing them and storing them physically. Do not store them only on the same phone as your authenticator app.",
      },
    ],
  },

  {
    slug: "how-do-i-change-my-brand-colors",
    title: "How do I change my brand colors?",
    excerpt:
      "Update your color palette in Brand Config. The change applies to all new assets instantly.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "1 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Navigate to Studio &rarr; Brand Config, open the color palette section, and edit any swatch. You can enter hex codes directly or use the color picker. Click Save config and the new palette is immediately active for all future assets.",
      },
      {
        type: "tip",
        title: "Existing assets are not changed",
        text:
          "Brand config updates only affect new assets. Published or draft assets keep their original colors to prevent accidental visual drift across live campaigns. Duplicate an old asset if you want it to use the new palette.",
      },
      {
        type: "warning",
        title: "Color contrast check",
        text:
          "Easel automatically checks contrast ratios between your primary text color and background. If the ratio falls below WCAG AA standards, a warning appears. You can override it, but we recommend fixing it for accessibility compliance.",
      },
    ],
  },

  {
    slug: "how-do-i-duplicate-an-asset",
    title: "How do I duplicate an asset?",
    excerpt:
      "Make a copy of any asset in seconds. The duplicate is independent — edits to one do not affect the other.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "1 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "In the Library, hover over the asset card and click the three-dot menu, then select Duplicate. You can also open the asset in the editor and use the keyboard shortcut Cmd/Ctrl + Shift + D. The duplicate appears in your Library with the same name plus '(copy)'.",
      },
      {
        type: "tip",
        title: "Use duplicates for A/B testing",
        text:
          "Duplicating is the fastest way to create variant versions of the same asset for A/B testing or platform-specific crops. Duplicate, tweak one element (headline, color, or image), and export both.",
      },
      {
        type: "warning",
        title: "Shared comments are not copied",
        text:
          "Approval comments and review threads are not duplicated. The new asset starts with a clean review state. If you need to preserve feedback history, keep the original asset in an archive folder.",
      },
    ],
  },

  {
    slug: "how-do-i-download-my-data",
    title: "How do I download my data?",
    excerpt:
      "Request a full data export including assets, brand configs, and account history. Delivered within 24 hours.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Go to Studio &rarr; Profile &rarr; Privacy and click Request data export. Choose what to include: assets (all exports), brand configs, campaign metadata, or everything. We compile your archive and email a secure download link within 24 hours. The link expires after 7 days.",
      },
      {
        type: "tip",
        title: "GDPR / CCPA requests",
        text:
          "For full account deletion or data portability requests under GDPR or CCPA, use the same Privacy panel. Select the regulatory request option and we will process it within 30 days as required by law. You will receive a confirmation case number.",
      },
      {
        type: "warning",
        title: "Export size limits",
        text:
          "If your asset library exceeds 10GB, the export is split into multiple ZIP files. Each file is capped at 2GB for reliable download. You receive a manifest JSON that maps each asset to its file location in the archive.",
      },
    ],
  },

  {
    slug: "keyboard-shortcuts",
    title: "Keyboard shortcuts",
    excerpt:
      "Speed up your workflow with these essential keyboard shortcuts for the Easel editor and studio.",
    category: "Quick Answers",
    categorySlug: "quick-answers",
    readTime: "2 min",
    updatedAt: "May 22, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Easel supports a full set of keyboard shortcuts for power users. Press ? anywhere in the studio to open the shortcuts reference panel.",
      },
      {
        type: "list",
        items: [
          "Cmd/Ctrl + S — Save current asset",
          "Cmd/Ctrl + Shift + D — Duplicate asset",
          "V — Open version history",
          "C — Enter compare mode",
          "Cmd/Ctrl + E — Quick export",
          "Cmd/Ctrl + Z / Cmd/Ctrl + Shift + Z — Undo / Redo",
          "Space + drag — Pan canvas",
          "Shift + click — Multi-select assets in Library",
          "Esc — Close any panel or modal",
          "Cmd/Ctrl + / — Toggle AI Strategy Panel",
        ],
      },
      {
        type: "tip",
        title: "Custom shortcuts coming soon",
        text:
          "We are working on customizable keyboard shortcuts for Enterprise plans. If your team uses non-standard layouts or accessibility tools, contact support to join the early access program.",
      },
    ],
  },

  /* ── GETTING STARTED ──────────────────────────────────────────── */
  {
    slug: "creating-your-first-brand-config",
    title: "Creating your first brand config",
    excerpt:
      "Your brand config is the foundation of everything you create in Easel. Learn how to set up colors, typography, and tone in under five minutes.",
    category: "Getting Started",
    categorySlug: "getting-started",
    readTime: "5 min",
    updatedAt: "May 20, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Every asset you create in Easel — whether it is a social post, a campaign banner, or an artist profile — draws from your brand configuration. Think of it as the DNA of your visual identity. Colors, typefaces, spacing rules, and voice tone all live here. Setting it up correctly the first time means less manual adjustment later and more consistency across every piece of work your team produces.",
      },
      {
        type: "heading",
        text: "Where to find it",
      },
      {
        type: "paragraph",
        text:
          "After signing in, navigate to Studio &rarr; Brand Config from the left sidebar. If this is your first time, you will see an empty state with a prominent Create brand config button. Click it to begin.",
      },
      {
        type: "step",
        number: 1,
        title: "Name your config",
        text:
          "Give your brand config a recognizable name — usually your brand or project name. You can create multiple configs if you manage several brands or clients. Each config is independent, so settings in one do not leak into another.",
      },
      {
        type: "step",
        number: 2,
        title: "Set your color palette",
        text:
          "Add your primary, secondary, and accent colors. You can enter hex codes directly or use the color picker. We recommend choosing at least one dark tone, one light tone, and one accent that contrasts well. The AI copy engine uses these colors to infer mood and tone for generated copy.",
      },
      {
        type: "step",
        number: 3,
        title: "Choose your typography",
        text:
          "Select heading and body typefaces from our curated library. Each font is tagged by personality — editorial, geometric, expressive, minimal — so you can match type to brand voice. You can also upload custom web fonts if you have a license.",
      },
      {
        type: "step",
        number: 4,
        title: "Define voice tone",
        text:
          "This is the most important step. Choose from preset tones — Poetic, Direct, Warm, Technical, Playful — or write a custom tone description. The AI copy engine uses this to generate headlines, sublines, and CTAs that sound like your brand, not generic marketing speak.",
      },
      {
        type: "tip",
        title: "Pro tip",
        text:
          "If you are unsure about tone, start with Warm and iterate after generating a few samples. It is easier to tighten a warm draft than to warm up a cold one.",
      },
      {
        type: "heading",
        text: "Saving and applying",
      },
      {
        type: "paragraph",
        text:
          "Click Save config. The changes propagate immediately to all templates and the AI engine. If you edit a config later, existing assets are not retroactively changed — but new assets will use the updated settings. This protects published work from accidental drift.",
      },
      {
        type: "warning",
        title: "Important",
        text:
          "Free Starter plans are limited to one brand config. Upgrade to Creator or Team to create unlimited configs for multiple brands.",
      },
    ],
  },

  {
    slug: "your-first-asset-in-10-minutes",
    title: "Your first asset in 10 minutes",
    excerpt:
      "A step-by-step walkthrough of creating, editing, and exporting your first social asset from scratch. No prior design experience required.",
    category: "Getting Started",
    categorySlug: "getting-started",
    readTime: "7 min",
    updatedAt: "May 18, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "You do not need to be a designer to create beautiful assets in Easel. The studio is built around structured templates that handle composition, spacing, and responsive scaling automatically. Your job is to bring the idea — the platform handles the craft. This walkthrough will take you from a blank studio to an exported asset in ten minutes.",
      },
      {
        type: "heading",
        text: "Step 1: Pick a composition",
      },
      {
        type: "paragraph",
        text:
          "From the Studio dashboard, click New asset. You will see a grid of composition templates: Feed (1:1), Story (9:16), Banner (16:9), and Profile (4:5). Each composition is pre-built with grid logic, safe zones for text, and aspect-ratio-locked export settings. Choose Feed for Instagram posts, Story for Instagram Stories or TikTok frames, Banner for website headers, or Profile for artist bios.",
      },
      {
        type: "tip",
        text:
          "Not sure which to pick? Feed is the safest default. It works across Instagram, Twitter, LinkedIn, and most web embeds.",
      },
      {
        type: "heading",
        text: "Step 2: Add an image",
      },
      {
        type: "paragraph",
        text:
          "Click the image placeholder to upload a photo from your device or select from your asset library. Easel supports JPG, PNG, WebP, and HEIC. The built-in crop tool offers smart presets — face-aware centering for portraits, rule-of-thirds for landscapes, and square-safe for product shots. You can also drag to reposition and pinch to zoom.",
      },
      {
        type: "heading",
        text: "Step 3: Generate or write copy",
      },
      {
        type: "paragraph",
        text:
          "Click any text layer to edit manually, or open the AI Strategy Panel to generate options. Enter a topic — for example, 'Spring product launch for a lifestyle brand' — and the engine returns five headline and subline options tailored to your brand voice. You can cycle through alternatives, adjust length, or lock a favorite and generate sublines that match it.",
      },
      {
        type: "heading",
        text: "Step 4: Refine and preview",
      },
      {
        type: "paragraph",
        text:
          "Use the right panel to adjust colors, type size, spacing, and layer order. Every change updates the live preview in real time. Switch between desktop, tablet, and mobile views to check how your asset reads across devices. The safe-zone overlay shows where text may be cropped on different platforms.",
      },
      {
        type: "heading",
        text: "Step 5: Export",
      },
      {
        type: "paragraph",
        text:
          "Click Export in the bottom bar. Choose your format — PNG for social, JPG for web, PDF for print — and quality level. On paid plans, exports are watermark-free and available in high resolution. Starter plan exports include a small Easel watermark in the corner. Click Download and your asset is ready to publish.",
      },
      {
        type: "list",
        items: [
          "PNG: Best for social media, supports transparency",
          "JPG: Smaller file size, ideal for web banners",
          "PDF: Vector-quality for print and large-format display",
          "WebP: Modern format with best compression, ideal for fast-loading web pages",
        ],
      },
    ],
  },

  {
    slug: "understanding-the-studio-dashboard",
    title: "Understanding the Studio dashboard",
    excerpt:
      "A tour of the Studio dashboard: navigation, asset library, campaign overview, approval status, and notification center.",
    category: "Getting Started",
    categorySlug: "getting-started",
    readTime: "4 min",
    updatedAt: "May 15, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "The Studio dashboard is your mission control. It is designed to give you an instant read on what needs attention, what is shipping, and what your team is working on — without requiring you to open a single asset unless you want to. This guide walks through every section of the dashboard and how to customize it for your workflow.",
      },
      {
        type: "heading",
        text: "Left sidebar navigation",
      },
      {
        type: "paragraph",
        text:
          "The sidebar contains five primary sections: Dashboard (this page), Editor, Library, Campaigns, and Approvals. Below those are settings for Brand Config, Organizations, Notifications, and Profile. Each section remembers your last filter state, so returning to the Library shows the same search and sort you had before.",
      },
      {
        type: "heading",
        text: "Activity cards",
      },
      {
        type: "paragraph",
        text:
          "The top row of the dashboard displays four activity cards: Assets this month, Campaigns active, Approvals pending, and Notifications unread. These are live counts that update in real time. Click any card to jump to the corresponding section. You can hide cards you do not use by clicking the gear icon in the top right of the dashboard.",
      },
      {
        type: "heading",
        text: "Recent assets",
      },
      {
        type: "paragraph",
        text:
          "The Recent assets grid shows your last twelve edited or created assets, sorted by most recently modified. Each card displays a thumbnail, composition type, last editor, and current status — Draft, In Review, or Published. Hover to reveal quick actions: Edit, Duplicate, or Archive.",
      },
      {
        type: "heading",
        text: "Approval pipeline",
      },
      {
        type: "paragraph",
        text:
          "The approval pipeline section shows a horizontal swimlane of all assets currently in review. Each lane represents a reviewer, with cards showing the asset name, time in review, and number of comments. This gives creative directors an at-a-glance view of bottlenecks. Cards stuck in a lane for more than 24 hours turn amber. More than 48 hours, they turn rust.",
      },
      {
        type: "tip",
        title: "Customization",
        text:
          "Drag and drop sections to reorder the dashboard. Your layout is saved per user and syncs across devices. Team admins can set a default layout for new team members.",
      },
    ],
  },

  /* ── AI & COPY ──────────────────────────────────────────────── */
  {
    slug: "how-the-ai-strategy-panel-works",
    title: "How the AI Strategy Panel works",
    excerpt:
      "Deep dive into the Strategy Panel: prompt engineering, brand-voice integration, output length controls, and how to iterate toward copy that feels human.",
    category: "AI & Copy",
    categorySlug: "ai-copy",
    readTime: "8 min",
    updatedAt: "May 19, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "The AI Strategy Panel is not a chatbot. It is a structured generation interface designed to produce copy that matches your brand voice, composition context, and campaign goals — all without requiring you to write a single prompt. This guide explains how the panel works under the hood and how to get the best results from it.",
      },
      {
        type: "heading",
        text: "Inputs the panel uses",
      },
      {
        type: "paragraph",
        text:
          "When you open the Strategy Panel, it already knows several things about your asset: the composition type (Feed, Story, Banner, or Profile), your brand config colors and typeface, the current image content (via alt-text generation), and your brand voice tone. You add two more pieces: a topic or brief, and an optional mood modifier.",
      },
      {
        type: "list",
        items: [
          "Topic / brief: the subject you are writing about — e.g., 'Album release party in Accra'",
          "Mood modifier: an emotional direction — e.g., 'intimate and nostalgic' or 'energetic and declarative'",
          "Brand voice: pulled automatically from your config — poetic, direct, warm, technical, or custom",
          "Composition context: the panel knows a Story needs shorter lines than a Banner",
        ],
      },
      {
        type: "heading",
        text: "The generation flow",
      },
      {
        type: "paragraph",
        text:
          "When you click Generate, the panel sends your inputs to our editorial engine. The engine does not simply ask a large language model for text. It retrieves voice examples from the Editorial Corpus — our curated library of magazine features, longform essays, and brand writing — weighted by your brand tone and composition type. It then composes a headline, subline, and optional CTA that match both the semantic content of your topic and the stylistic signature of your voice.",
      },
      {
        type: "tip",
        title: "Behind the scenes",
        text:
          "The engine uses a hybrid approach: retrieval-augmented generation for voice matching, plus structured templates for composition constraints. This is why the output feels consistent across generations, not random.",
      },
      {
        type: "heading",
        text: "Iterating with the panel",
      },
      {
        type: "paragraph",
        text:
          "The first generation is rarely the final one. The panel is designed for iteration. After each generation, you have four actions: Regenerate (same inputs, new random seed), Adjust length (shorter or longer lines), Shift tone (move one step along the warm-to-direct spectrum), and Lock + Match (lock a favorite headline and generate sublines that stylistically match it).",
      },
      {
        type: "paragraph",
        text:
          "Most users find their final copy within three to five generations. The key is to treat the panel as a collaborative writer, not a vending machine. Give it feedback through the controls, and it learns your preferences within a single session.",
      },
      {
        type: "warning",
        title: "Limitations",
        text:
          "The AI does not fact-check. It will generate plausible-sounding venue names, dates, and quotes that may be fictional. Always verify factual claims before publishing. The engine is a stylist, not a journalist.",
      },
    ],
  },

  {
    slug: "training-data-and-why-it-matters",
    title: "Training data and why it matters",
    excerpt:
      "A transparent look at the Editorial Corpus: what we trained on, why we chose it, and how it shapes the voice of everything Easel generates.",
    category: "AI & Copy",
    categorySlug: "ai-copy",
    readTime: "6 min",
    updatedAt: "May 12, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Most AI writing tools sound the same because they were trained on the same internet. Marketing blogs, press releases, SEO farms, product descriptions — a diet of content engineered for clicks, not for craft. The result is prose that is grammatically correct and creatively lifeless. Easel's AI took a different path. We trained it on editorial-grade writing — magazine features, longform essays, brand copy that actually sounds like it was written by a human being. This article explains why training data is everything.",
      },
      {
        type: "heading",
        text: "The Editorial Corpus",
      },
      {
        type: "paragraph",
        text:
          "We spent over a year curating what we call the Editorial Corpus — a hand-picked collection of more than twelve thousand pieces of writing that represent the kind of voice great brands deserve. Longform essays from celebrated writers. Independent magazine features. Copy from brands like Patagonia and Rapha that proves commercial writing can have soul. Editorial language that respects the reader's intelligence instead of underestimating it.",
      },
      {
        type: "heading",
        text: "Why not marketing copy?",
      },
      {
        type: "paragraph",
        text:
          "Marketing copy is optimized for conversion, not for craft. It values clarity over surprise, repetition over variation, and compression over rhythm. There is nothing wrong with these priorities — they are appropriate for their context. But creative brands need something different. They need writing that respects the reader's intelligence, that creates mood as well as message, and that sounds like it came from a person rather than a playbook.",
      },
      {
        type: "list",
        items: [
          "Marketing corpus: 87% of training data in typical AI writing tools",
          "Editorial corpus: 12% of typical tools, 100% of Easel's curated set",
          "Result: Easel generates copy that reads like a magazine feature, not a landing page",
        ],
      },
      {
        type: "heading",
        text: "How it shapes your output",
      },
      {
        type: "paragraph",
        text:
          "When you generate a headline in Easel, the engine is not predicting the most likely next word based on internet averages. It is retrieving voice patterns from the Corpus and composing a new piece of language that matches your brand tone, composition constraints, and topic. The result is copy that feels authored — specific, rhythmic, culturally aware — rather than generated.",
      },
      {
        type: "tip",
        text:
          "If you want more direct, conversion-oriented copy, set your brand voice to Direct in the Brand Config. The engine will shift its retrieval weights toward more declarative, action-oriented samples while keeping the editorial quality baseline.",
      },
    ],
  },

  /* ── TEAM & COLLABORATION ───────────────────────────────────── */
  {
    slug: "inviting-team-members-and-managing-permissions",
    title: "Inviting team members and managing permissions",
    excerpt:
      "How to add collaborators, assign roles, and control who can edit, review, or publish assets in your organization.",
    category: "Team & Collaboration",
    categorySlug: "team-collaboration",
    readTime: "6 min",
    updatedAt: "May 16, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Creative work is rarely solo. Even when one person designs, someone else approves, someone else publishes, and someone else measures. Easel's organization system is built around this reality. It lets you invite team members, assign precise permissions, and ensure that the right people have the right access at the right time — without sharing passwords or losing track of who did what.",
      },
      {
        type: "heading",
        text: "Organization roles",
      },
      {
        type: "paragraph",
        text:
          "Every organization has three built-in roles. You can create custom roles on Team and Enterprise plans, but most teams find the defaults sufficient.",
      },
      {
        type: "list",
        items: [
          "Owner: Full control. Can manage billing, delete the organization, and change all settings. There must always be at least one owner.",
          "Admin: Can invite members, manage brand configs, create campaigns, and approve assets. Cannot delete the organization or change billing.",
          "Editor: Can create and edit assets, submit them for approval, and comment on reviews. Cannot invite members, manage billing, or publish without approval.",
          "Viewer (Team+ only): Can view assets, leave comments, and download approved exports. Cannot create, edit, or approve.",
        ],
      },
      {
        type: "heading",
        text: "Inviting a member",
      },
      {
        type: "step",
        number: 1,
        title: "Go to Organizations",
        text:
          "From the Studio sidebar, click Organizations. You will see a list of your organizations and the current member roster.",
      },
      {
        type: "step",
        number: 2,
        title: "Send an invite",
        text:
          "Click Invite member, enter their email address, and select a role. You can add an optional personal message. The invite expires after seven days if not accepted.",
      },
      {
        type: "step",
        number: 3,
        title: "They accept and join",
        text:
          "The invitee receives an email with a secure link. Clicking it creates their account (if they do not have one) and adds them to your organization in the assigned role. They land directly in the Studio dashboard with appropriate permissions already applied.",
      },
      {
        type: "warning",
        title: "Seat limits",
        text:
          "Team plans include up to five seats. Enterprise plans include up to twenty. Additional seats can be purchased at $12/seat/month on Team and $8/seat/month on Enterprise. You will be billed prorated for mid-cycle additions.",
      },
      {
        type: "heading",
        text: "Managing permissions over time",
      },
      {
        type: "paragraph",
        text:
          "People change roles. A freelancer becomes a full-timer. An intern becomes a junior designer. In Organizations, you can change any member's role at any time. The change takes effect immediately — no logout required. Previous actions (edits, comments, approvals) retain their original attribution, so your audit trail stays accurate.",
      },
    ],
  },

  {
    slug: "setting-up-approval-workflows",
    title: "Setting up approval workflows",
    excerpt:
      "Design review chains, escalation rules, comment threading, and how to ship campaigns faster without sacrificing quality control.",
    category: "Team & Collaboration",
    categorySlug: "team-collaboration",
    readTime: "7 min",
    updatedAt: "May 14, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Approval workflows are where creative work becomes ready-to-ship work. Without them, assets sit in drafts indefinitely, or worse, get published without review. With them, every piece of creative gets the right eyes at the right time, feedback is tracked and actionable, and nothing ships by accident. This guide walks through building your first workflow.",
      },
      {
        type: "heading",
        text: "The anatomy of a workflow",
      },
      {
        type: "paragraph",
        text:
          "A workflow in Easel consists of three parts: reviewers (who looks), sequence (in what order), and gates (what stops progress). You can build simple workflows — one reviewer, one approval — or complex chains with multiple stages, conditional routing, and auto-escalation.",
      },
      {
        type: "heading",
        text: "Creating a workflow",
      },
      {
        type: "step",
        number: 1,
        title: "Open the Approvals section",
        text:
          "From the Studio sidebar, click Approvals. If this is your first workflow, you will see a prompt to create one. Otherwise, click New workflow.",
      },
      {
        type: "step",
        number: 2,
        title: "Name and scope",
        text:
          "Give your workflow a descriptive name — for example, 'Social campaign review' or 'Print publication sign-off.' Choose which asset types and campaigns it applies to. You can create multiple workflows with different scopes, and Easel will automatically route each asset to the correct one.",
      },
      {
        type: "step",
        number: 3,
        title: "Add reviewers",
        text:
          "Add reviewers by name or email. For each reviewer, set their stage (1st review, 2nd review, final sign-off) and their authority — can they request changes, approve outright, or only comment? At least one reviewer must have approval authority for the workflow to be valid.",
      },
      {
        type: "step",
        number: 4,
        title: "Set deadlines and escalation",
        text:
          "Set a review deadline per stage. If a reviewer does not respond by the deadline, the asset auto-escalates to the next reviewer or sends a reminder, depending on your preference. Escalation prevents assets from getting stuck in review limbo.",
      },
      {
        type: "heading",
        text: "Commenting and feedback",
      },
      {
        type: "paragraph",
        text:
          "When a reviewer opens an asset, they see the full preview with a commenting layer. Comments can be pinned to specific regions of the image or attached to text layers. Each comment thread shows the author's name, timestamp, and resolution status — Open, Resolved, or Won't Fix. Reviewers can also leave a global verdict: Approve, Request Changes, or Reject.",
      },
      {
        type: "tip",
        title: "Best practice",
        text:
          "Encourage reviewers to use Request Changes rather than Reject unless the asset is fundamentally wrong. Reject resets the workflow to stage one. Request Changes returns it to the editor for revision while preserving the current stage.",
      },
      {
        type: "heading",
        text: "Shipping",
      },
      {
        type: "paragraph",
        text:
          "Once the final sign-off is given, the asset status changes to Approved. The editor receives a notification and can export the final version. On Team and Enterprise plans, approved assets are automatically added to the shared campaign pack, and a publish-ready ZIP can be generated with a single click.",
      },
    ],
  },

  /* ── BILLING & PLANS ────────────────────────────────────────── */
  {
    slug: "upgrading-downgrading-and-cancelling",
    title: "Upgrading, downgrading, and cancelling",
    excerpt:
      "How to change your plan, what happens to your assets and team seats, and how billing proration works when you switch tiers.",
    category: "Billing & Plans",
    categorySlug: "billing-plans",
    readTime: "5 min",
    updatedAt: "May 17, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Your needs change. A solo creator becomes a team. A team scales down after a campaign ends. Easel's billing system is designed to accommodate these transitions without punishing you for changing your mind. This guide explains how to move between plans, what happens to your work, and how proration keeps things fair.",
      },
      {
        type: "heading",
        text: "How to upgrade",
      },
      {
        type: "paragraph",
        text:
          "Upgrading happens instantly. Go to Profile &rarr; Billing and click Change plan. Select your new tier, confirm the payment method, and the change takes effect immediately. You are charged the prorated difference for the remainder of your current billing cycle. For example, if you are on Starter (free) and upgrade to Creator ($29/month) on the 15th of a 30-day cycle, you are charged $14.50 for the remaining 15 days, then $29 on the next cycle date.",
      },
      {
        type: "tip",
        title: "Annual billing",
        text:
          "Switching to annual billing saves 20% and is available on Creator and Team plans. You can switch at any time; the remaining monthly value is credited toward the annual charge.",
      },
      {
        type: "heading",
        text: "What happens when you upgrade",
      },
      {
        type: "list",
        items: [
          "Watermarks are removed from all future exports immediately. Existing exported files are not modified.",
          "Brand config limits expand. If you had one config on Starter, you can create unlimited configs on Creator.",
          "AI generation limits are removed. Starter plans are capped at 50 generations per month.",
          "Version history becomes available retroactively. All previous saves are now visible in the timeline.",
          "Team seat limits increase. You can invite members up to your new plan's cap immediately.",
        ],
      },
      {
        type: "heading",
        text: "How to downgrade",
      },
      {
        type: "paragraph",
        text:
          "Downgrading takes effect at the end of your current billing cycle. This gives you time to adjust your workflow to the new limits. Go to Profile &rarr; Billing, click Change plan, and select a lower tier. You will not be charged again until the new cycle starts, at which point the new rate applies.",
      },
      {
        type: "warning",
        title: "Downgrade impact",
        text:
          "If you exceed the new plan's limits at the time of downgrade — for example, having three brand configs on a Starter plan that allows one — you will have a 14-day grace period to consolidate. After that, excess configs are archived (not deleted) and can be restored by upgrading again.",
      },
      {
        type: "heading",
        text: "How to cancel",
      },
      {
        type: "paragraph",
        text:
          "Cancellation is available at any time from Profile &rarr; Billing. Your access continues until the end of the current billing period. After that, your account reverts to the free Starter plan with its associated limits. Your assets are not deleted. They remain in your library in read-only mode. You can view, download, and share them, but you cannot edit or create new assets until you resubscribe.",
      },
      {
        type: "paragraph",
        text:
          "We do not offer refunds for partial months, but if you cancel within 14 days of your first paid subscription and have not substantially used the service, contact our support team and we will review your case.",
      },
    ],
  },

  {
    slug: "understanding-your-invoice",
    title: "Understanding your invoice",
    excerpt:
      "A line-by-line guide to reading your Easel invoice: base plan, additional seats, proration, tax, and how to update billing details.",
    category: "Billing & Plans",
    categorySlug: "billing-plans",
    readTime: "4 min",
    updatedAt: "May 10, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Invoices can be confusing. Proration, tax, seat additions, and plan changes all show up as separate line items, and it is not always obvious what you are paying for. This guide breaks down a typical Easel invoice line by line so you know exactly where your money is going.",
      },
      {
        type: "heading",
        text: "The standard invoice structure",
      },
      {
        type: "paragraph",
        text:
          "Every Easel invoice contains four possible sections: Base plan, Additional seats, Proration adjustments, and Tax. Not every invoice includes all four — a stable monthly plan with no changes will show only Base plan and Tax.",
      },
      {
        type: "list",
        items: [
          "Base plan: Your monthly or annual subscription fee for the selected tier (Starter, Creator, Team, or Enterprise).",
          "Additional seats: Extra team members beyond your plan's included seats. Billed at $12/seat on Team, $8/seat on Enterprise.",
          "Proration adjustments: Credits or charges for mid-cycle plan changes, seat additions, or downgrades. Calculated to the day.",
          "Tax: Sales tax or VAT applied based on your billing address. Tax-exempt organizations see $0 here with a note.",
        ],
      },
      {
        type: "heading",
        text: "Reading proration",
      },
      {
        type: "paragraph",
        text:
          "Proration is the most common source of invoice confusion. When you upgrade mid-cycle, you receive a credit for the unused portion of your old plan and are charged for the remaining portion of the new plan. These appear as separate line items: Proration credit (negative) and Proration charge (positive). The net difference is what you actually pay.",
      },
      {
        type: "tip",
        text:
          "If your invoice total is lower than expected, check for a large proration credit from a downgrade or annual switch. If it is higher, look for seat additions or an upgrade proration charge.",
      },
      {
        type: "heading",
        text: "Updating billing details",
      },
      {
        type: "paragraph",
        text:
          "Go to Profile &rarr; Billing &rarr; Payment method to update your card, billing address, or company details. Changes take effect on the next invoice. For tax-exempt status or PO-based billing (Enterprise only), contact our billing team at billing@easelmode.com.",
      },
    ],
  },

  /* ── EXPORTS & ASSETS ─────────────────────────────────────────── */
  {
    slug: "export-formats-and-quality-settings",
    title: "Export formats and quality settings",
    excerpt:
      "PNG, JPG, WebP, PDF — which format to choose, how quality settings affect file size, and when to use each for social, web, or print.",
    category: "Exports & Assets",
    categorySlug: "exports-assets",
    readTime: "6 min",
    updatedAt: "May 13, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Choosing the right export format is the difference between a crisp social post and a blurry mess. Easel supports four export formats across three quality tiers, and the right combination depends on where your asset is going, not just what it looks like on screen. This guide breaks down every option and when to use it.",
      },
      {
        type: "heading",
        text: "PNG",
      },
      {
        type: "paragraph",
        text:
          "PNG is a lossless format, meaning every pixel is preserved exactly. It supports transparency, making it ideal for logos, overlays, and any asset that needs to sit on variable backgrounds. The tradeoff is file size — PNGs are typically 3-5x larger than JPGs at the same dimensions. Use PNG for social posts with transparent elements, branding assets, and anything where edge sharpness matters more than download speed.",
      },
      {
        type: "heading",
        text: "JPG",
      },
      {
        type: "paragraph",
        text:
          "JPG uses lossy compression, discarding imperceptible detail to achieve smaller files. It does not support transparency. JPG is the default for web banners, photo-heavy social posts, and any context where fast loading matters. At Easel's High quality setting, JPG artifacts are virtually invisible for photographic content. Only use Max quality for print or large-format display where every detail counts.",
      },
      {
        type: "heading",
        text: "WebP",
      },
      {
        type: "paragraph",
        text:
          "WebP offers the best of both worlds: transparency support like PNG, compression efficiency like JPG, and typically 25-35% smaller file sizes than either. The only limitation is platform support. All modern browsers support WebP, but some older social media management tools and email clients do not. Use WebP for web-native content, fast-loading landing pages, and modern social platforms.",
      },
      {
        type: "heading",
        text: "PDF",
      },
      {
        type: "paragraph",
        text:
          "PDF exports are vector-quality, resolution-independent files suitable for print, large-format display, and archival. They include embedded fonts and color profiles, ensuring that what you see on screen matches what comes out of the printer. PDF exports are only available on Creator, Team, and Enterprise plans. Starter plans can export PNG and JPG only.",
      },
      {
        type: "list",
        items: [
          "Social media: PNG or JPG, High quality, dimensions match platform specs",
          "Website banners: WebP or JPG, High quality, optimized for fast loading",
          "Email headers: JPG, Standard quality, keep under 200KB for deliverability",
          "Print / large format: PDF, Max quality, CMYK color profile if available",
          "Archive / backup: PNG or PDF, Max quality, preserve all layers and metadata",
        ],
      },
    ],
  },

  {
    slug: "version-history-and-compare-mode",
    title: "Version history and compare mode",
    excerpt:
      "Every save is a recoverable moment. Learn how to browse your timeline, compare versions side by side, and branch from an older design.",
    category: "Exports & Assets",
    categorySlug: "exports-assets",
    readTime: "5 min",
    updatedAt: "May 11, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Version history is not just a safety net. It is a creative tool. The ability to see every iteration of an asset, compare them side by side, and branch from an earlier direction gives you the freedom to experiment without fear. This guide covers everything you can do with Easel's version system.",
      },
      {
        type: "heading",
        text: "How versions are created",
      },
      {
        type: "paragraph",
        text:
          "Versions are created automatically every time you save an asset. You can also create a named version manually by clicking Save version and adding a label — for example, 'Client review round 1' or 'Final before typography change.' Named versions are pinned to the timeline and never auto-deleted. Auto-saves rotate on a FIFO basis, keeping the last fifty per asset.",
      },
      {
        type: "heading",
        text: "Browsing the timeline",
      },
      {
        type: "paragraph",
        text:
          "Open the Version History panel from the bottom bar of the editor. The timeline shows every save as a thumbnail strip, with named versions highlighted. Hover any thumbnail for a larger preview. Click to load that version in read-only mode. From there, you can restore it (overwrite current), duplicate it (create a new asset from this version), or branch it (continue editing from this point while preserving the current version).",
      },
      {
        type: "heading",
        text: "Compare mode",
      },
      {
        type: "paragraph",
        text:
          "Click Compare to enter side-by-side mode. Select any two versions — they do not need to be adjacent — and the panel highlights differences using a custom diffing algorithm. Changes are color-coded: green for added elements, amber for modified properties (color, type, position), and red for removed elements. You can toggle overlays on and off to see the raw versions underneath.",
      },
      {
        type: "tip",
        title: "Keyboard shortcuts",
        text:
          "Press V to open version history, Left/Right arrows to navigate the timeline, and C to enter compare mode. Press Escape to exit any panel.",
      },
      {
        type: "heading",
        text: "Storage and limits",
      },
      {
        type: "paragraph",
        text:
          "Version history is available on Creator, Team, and Enterprise plans. Starter plans keep the last five auto-saves only, with no named versions or compare mode. Versions are stored as diffs, not full copies, so even complex campaigns with hundreds of assets use minimal storage. There is no explicit storage cap on paid plans.",
      },
    ],
  },

  /* ── TROUBLESHOOTING ──────────────────────────────────────────── */
  {
    slug: "common-export-errors-and-how-to-fix-them",
    title: "Common export errors and how to fix them",
    excerpt:
      "Export failed? Here are the most common causes — oversized images, unsupported formats, browser memory limits — and exactly what to do about each.",
    category: "Troubleshooting",
    categorySlug: "troubleshooting",
    readTime: "5 min",
    updatedAt: "May 20, 2026",
    popular: true,
    body: [
      {
        type: "paragraph",
        text:
          "Export failures are rare, but when they happen they usually happen at the worst possible moment — five minutes before a campaign deadline, or during a client presentation. The good news is that most export errors have straightforward causes and even simpler fixes. This guide covers the top five and exactly how to resolve them.",
      },
      {
        type: "heading",
        text: "Error: Export timed out",
      },
      {
        type: "paragraph",
        text:
          "This is the most common error and almost always indicates that your source image is too large. Easel processes images in-browser using canvas APIs, and very large files — especially high-resolution RAW or uncompressed PNG — can exceed the browser's memory allocation. The threshold varies by device, but images over 20MB or dimensions over 8000px on either axis are risky.",
      },
      {
        type: "list",
        items: [
          "Reduce the source image size before uploading. Aim for under 10MB and 4000px on the longest edge.",
          "Use JPG instead of PNG for photographic content. The visual difference is negligible at screen resolutions.",
          "Close other browser tabs to free up RAM. Export processing is memory-intensive.",
          "Try a different browser. Chrome and Edge generally handle large canvas operations better than Safari.",
        ],
      },
      {
        type: "heading",
        text: "Error: Unsupported file type",
      },
      {
        type: "paragraph",
        text:
          "Easel supports JPG, PNG, WebP, and HEIC for uploads. GIF, TIFF, BMP, and RAW files are not supported. If you receive an unsupported file type error, convert the image to JPG or PNG using any image converter, your camera's export settings, or Preview on macOS. HEIC files from iPhones are supported natively.",
      },
      {
        type: "heading",
        text: "Error: Text overflow on export",
      },
      {
        type: "paragraph",
        text:
          "This happens when your text layers exceed the safe zone or composition boundaries. The studio preview shows a warning overlay when this occurs, but it is possible to miss it. Before exporting, check the safe-zone indicator in the preview panel. If any text layer extends beyond the red dotted line, shorten the copy or reduce the font size.",
      },
      {
        type: "heading",
        text: "Error: Watermark still appears on paid plan",
      },
      {
        type: "paragraph",
        text:
          "If you have upgraded but exports still show a watermark, the most likely cause is that you are exporting an asset created before the upgrade. Watermark status is determined at export time based on your current plan, but some cached assets may retain the old flag. Force a fresh export by making a small edit — change a color, then change it back — and re-export.",
      },
      {
        type: "heading",
        text: "Still stuck?",
      },
      {
        type: "paragraph",
        text:
          "If none of these fixes resolve your issue, contact our support team via the Support Center. Include the asset name, export format, and a screenshot of the error message. For urgent issues affecting a live campaign, mark your message as Technical issue and we will escalate within four hours.",
      },
    ],
  },

  {
    slug: "browser-compatibility-and-performance",
    title: "Browser compatibility and performance",
    excerpt:
      "Easel runs best on modern Chromium-based browsers. Learn about supported browsers, performance tips, and how to report rendering issues.",
    category: "Troubleshooting",
    categorySlug: "troubleshooting",
    readTime: "4 min",
    updatedAt: "May 8, 2026",
    popular: false,
    body: [
      {
        type: "paragraph",
        text:
          "Easel is a browser-based creative tool, which means your experience depends significantly on your browser and hardware. We optimize for modern standards, but not all browsers implement those standards equally. This guide covers what we support, what we recommend, and how to get the best performance regardless of your setup.",
      },
      {
        type: "heading",
        text: "Supported browsers",
      },
      {
        type: "list",
        items: [
          "Google Chrome 110+ — fully supported, best performance",
          "Microsoft Edge 110+ — fully supported, best performance",
          "Mozilla Firefox 115+ — fully supported, good performance",
          "Apple Safari 16+ — supported, occasional canvas rendering quirks",
          "Opera 95+ — supported, not regularly tested",
        ],
      },
      {
        type: "warning",
        title: "Not supported",
        text:
          "Internet Explorer is not supported. Mobile browsers are supported for viewing and commenting only; the full editor requires a desktop or tablet with minimum 1024px width.",
      },
      {
        type: "heading",
        text: "Performance tips",
      },
      {
        type: "paragraph",
        text:
          "The editor is memory-intensive, especially when working with large images or complex multi-layer compositions. Here is how to keep things smooth:",
      },
      {
        type: "list",
        items: [
          "Close unnecessary browser tabs. Each tab consumes RAM that the editor could use.",
          "Disable browser extensions that modify page content, especially ad blockers and dark-mode extensions. These can interfere with canvas rendering.",
          "Use a machine with at least 8GB RAM. 16GB is recommended for large campaigns.",
          "Keep your browser updated. Newer versions include significant WebGL and canvas performance improvements.",
          "If the editor feels sluggish, try reducing the preview resolution in Settings &rarr; Editor &rarr; Preview quality.",
        ],
      },
      {
        type: "heading",
        text: "Reporting rendering issues",
      },
      {
        type: "paragraph",
        text:
          "If you see visual glitches — colors rendering incorrectly, text layers disappearing, or images failing to load — please report them via the Support Center. Include your browser version, operating system, and a screenshot. For reproducible bugs, a screen recording is even better. Our engineering team reviews every report and typically responds within one business day.",
      },
    ],
  },
];

/* ── UTILITIES ──────────────────────────────────────────────────── */

export function getHelpArticleBySlug(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.slug === slug);
}

export function getHelpArticlesByCategory(
  categorySlug: string
): HelpArticle[] {
  return HELP_ARTICLES.filter((a) => a.categorySlug === categorySlug);
}

export function getRelatedHelpArticles(
  currentSlug: string,
  count = 3
): HelpArticle[] {
  const current = getHelpArticleBySlug(currentSlug);
  if (!current) return HELP_ARTICLES.slice(0, count);
  return HELP_ARTICLES.filter(
    (a) => a.slug !== currentSlug && a.categorySlug === current.categorySlug
  )
    .concat(
      HELP_ARTICLES.filter(
        (a) => a.slug !== currentSlug && a.categorySlug !== current.categorySlug
      )
    )
    .slice(0, count);
}

export function searchHelpArticles(query: string): HelpArticle[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return HELP_ARTICLES.filter((a) => {
    const inTitle = a.title.toLowerCase().includes(q);
    const inExcerpt = a.excerpt.toLowerCase().includes(q);
    const inCategory = a.category.toLowerCase().includes(q);
    const inBody = a.body.some((block) => {
      if (block.type === "paragraph" || block.type === "heading")
        return block.text.toLowerCase().includes(q);
      if (block.type === "list")
        return block.items.some((item) => item.toLowerCase().includes(q));
      if (block.type === "step")
        return (
          block.title.toLowerCase().includes(q) ||
          block.text.toLowerCase().includes(q)
        );
      if (block.type === "tip" || block.type === "warning")
        return block.text.toLowerCase().includes(q);
      return false;
    });
    return inTitle || inExcerpt || inCategory || inBody;
  });
}

export function getPopularHelpArticles(count = 6): HelpArticle[] {
  return HELP_ARTICLES.filter((a) => a.popular).slice(0, count);
}