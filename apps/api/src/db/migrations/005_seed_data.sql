-- 005_seed_data.sql
-- Realistic seed data for the Easel Studio production experience.

-- Seed organizations
insert into organizations (id, name, slug, plan, status, created_by, industry, art_direction_vibe, website_url, team_size, creative_tone, logo_url, description, metadata)
values
  ('11111111-1111-1111-1111-111111111111', 'Acme Creative', 'acme-creative', 'team', 'active', 'auth-user-1', 'Technology', 'Modern Minimal', 'https://acme.example.com', '5-10', 'Professional', 'https://placehold.co/100x100?text=AC', 'A creative technology studio.', '{}'),
  ('22222222-2222-2222-2222-222222222222', 'Bloom Agency', 'bloom-agency', 'creator', 'active', 'auth-user-2', 'Fashion', 'Warm Editorial', 'https://bloom.example.com', '1-5', 'Friendly', 'https://placehold.co/100x100?text=BA', 'A boutique fashion agency.', '{}')
on conflict do nothing;

-- Seed organization memberships
insert into organization_memberships (user_id, user_email, organization_id, role, status, metadata)
values
  ('auth-user-1', 'admin@acme.example.com', '11111111-1111-1111-1111-111111111111', 'owner', 'active', '{}'),
  ('auth-user-2', 'lead@bloom.example.com', '22222222-2222-2222-2222-222222222222', 'owner', 'active', '{}')
on conflict do nothing;

-- Seed brand configs
insert into studio_brand_configs (id, organization_id, palette, fonts, logo_url, mood_descriptors, photography_style, status, metadata)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '{"primary": "#1a1a1a", "secondary": "#f5f5f5", "accent": "#ff6b35"}'::jsonb, '{"heading": "Inter", "body": "Inter"}'::jsonb, 'https://placehold.co/200x80?text=Logo', '["clean", "modern", "minimal"]'::jsonb, 'Natural light, shallow depth of field', 'active', '{}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', '{"primary": "#d4a574", "secondary": "#fff8f0", "accent": "#8b4513"}'::jsonb, '{"heading": "Playfair Display", "body": "Inter"}'::jsonb, 'https://placehold.co/200x80?text=Bloom', '["warm", "editorial", "artisanal"]'::jsonb, 'Soft studio lighting, textured backgrounds', 'active', '{}')
on conflict do nothing;

-- Seed brand rulebooks
insert into studio_brand_rulebooks (id, organization_id, brand_name, tagline, mission_statement, origin_story, industry_category, visual_identity, voice_tone, audience, content_pillars, competitive_positioning, design_preferences, ai_context_summary, status, metadata)
values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'Acme Creative', 'Design that works', 'We make technology beautiful', 'Founded in 2020 by a team of designers and engineers', 'Technology', '{"colors": ["#1a1a1a", "#f5f5f5", "#ff6b35"], "fonts": ["Inter"], "photography": "Clean product shots"}'::jsonb, '{"personality": "Professional, precise, friendly", "formality": "Semi-formal", "humor": "Subtle"}'::jsonb, '{"primary": "Tech-savvy professionals", "demographics": "25-45, urban"}'::jsonb, '[{"topic": "Product launches", "formats": ["Feed", "Story"]}, {"topic": "Behind the scenes", "formats": ["Story"]}]'::jsonb, '{"category": "Creative SaaS", "differentiators": ["AI-powered", "Fast turnaround"]}'::jsonb, '{"density": "medium", "minimal_vs_maximal": "minimal", "icon_style": "line"}'::jsonb, 'A professional tech-creative brand. Clean minimal aesthetic with warm orange accents. Voice is precise, friendly, and semi-formal. Audience is tech-savvy professionals aged 25-45.', 'active', '{}')
on conflict do nothing;

-- Seed design schools
insert into design_schools (id, key, name, description, principles, visual_language, metadata)
values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'swiss', 'Swiss International', 'Grid-based, clean typography, objective clarity', '["Grid systems", "Sans-serif typography", "Objective clarity", "Asymmetric balance"]'::jsonb, '{"typography": "Helvetica, Akzidenz-Grotesk", "color": "Limited palette, high contrast", "layout": "Grid-based, asymmetric"}'::jsonb, '{}'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'bauhaus', 'Bauhaus', 'Form follows function, geometric abstraction', '["Form follows function", "Geometric abstraction", "Primary colors", "Typography as image"]'::jsonb, '{"typography": "Futura, Bauhaus", "color": "Primary colors with black", "layout": "Geometric, modular"}'::jsonb, '{}')
on conflict do nothing;

-- Seed template families
insert into template_families (id, organization_id, design_school_id, key, name, display_name, description, status, family_key, composition_type, format, entity_type, color_mode, typography_mode, composition_rules, typography_rules, sort_order, metadata)
values
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', null, 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'feed-announcement', 'Feed Announcement', 'Feed Announcement', 'Clean feed post for product announcements', 'active', 'feed-announcement', 'announcement', 'feed', 'product', 'Clean Editorial White', 'Swiss', '{"layout": "centered", "padding": "24px"}'::jsonb, '{"heading": "bold", "body": "regular"}'::jsonb, 1, '{"useCase": "Announcement", "industryTags": ["Tech", "SaaS"], "styleTags": ["Minimal", "Clean"]}'::jsonb),
  ('00000000-0000-0000-0000-000000000001', null, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'story-launch', 'Story Launch', 'Story Launch', 'Vertical story format for product launches', 'active', 'story-launch', 'launch', 'story', 'product', 'Warm Editorial', 'Mixed', '{"layout": "full-bleed", "padding": "16px"}'::jsonb, '{"heading": "bold", "body": "regular"}'::jsonb, 2, '{"useCase": "Launch", "industryTags": ["Fashion", "Lifestyle"], "styleTags": ["Warm", "Editorial"]}'::jsonb),
  ('00000000-0000-0000-0000-000000000002', null, 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'banner-event', 'Banner Event', 'Banner Event', 'Wide banner for event promotion', 'active', 'banner-event', 'invite', 'banner', 'event', 'Clean Editorial White', 'Swiss', '{"layout": "split", "padding": "32px"}'::jsonb, '{"heading": "bold", "body": "regular"}'::jsonb, 3, '{"useCase": "Event", "industryTags": ["Tech", "Events"], "styleTags": ["Minimal", "Corporate"]}'::jsonb)
on conflict do nothing;

-- Seed templates
insert into templates (id, organization_id, family_id, design_school_id, key, name, format, canvas_width, canvas_height, template_data, tags, status, metadata)
values
  ('11111111-1111-1111-1111-111111111111', null, 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'feed-announcement-v1', 'Feed Announcement v1', 'feed', 1080, 1080, '{"layout": "centered", "elements": ["headline", "image", "cta"]}'::jsonb, '{"announcement", "feed", "product"}'::text[], 'active', '{"intent": "Introduce"}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', null, '00000000-0000-0000-0000-000000000001', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'story-launch-v1', 'Story Launch v1', 'story', 1080, 1920, '{"layout": "full-bleed", "elements": ["headline", "image", "swipe-up"]}'::jsonb, '{"launch", "story", "product"}'::text[], 'active', '{"intent": "Signal"}'::jsonb)
on conflict do nothing;

-- Seed specimens
insert into specimens (id, organization_id, design_school_id, template_id, title, description, status, specimen_data, atoms, review_state, metadata)
values
  ('33333333-3333-3333-3333-333333333333', null, 'dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', 'Clean Product Shot', 'Minimal product photography with neutral background', 'active', '{"layout": "centered", "background": "#f5f5f5"}'::jsonb, '{"photography": "product", "lighting": "soft", "background": "neutral"}'::jsonb, 'approved', '{}')
on conflict do nothing;

-- Seed asset folders
insert into asset_folders (id, organization_id, parent_id, name, slug, metadata)
values
  ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', null, 'Campaign Assets', 'campaign-assets', '{}'),
  ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', null, 'Brand Library', 'brand-library', '{}'),
  ('66666666-6666-6666-6666-666666666666', '22222222-2222-2222-2222-222222222222', null, 'Social Content', 'social-content', '{}')
on conflict do nothing;

-- Seed assets
insert into assets (id, organization_id, brand_id, folder_id, name, type, mime_type, url, storage_key, width, height, size_bytes, status, title, format, pipeline_stage, approval_status, quality_status, version_number, locked_fields, item_images, created_by, metadata)
values
  ('77777777-7777-7777-7777-777777777777', '11111111-1111-1111-1111-111111111111', null, '44444444-4444-4444-4444-444444444444', 'Product Launch Hero', 'image', 'image/png', 'https://placehold.co/1080x1080?text=Product+Launch', null, 1080, 1080, 0, 'uploaded', 'Product Launch Hero', 'feed', 'approved', 'approved', 'high', 1, '[]'::jsonb, '["https://placehold.co/1080x1080?text=Product+Launch"]'::jsonb, 'auth-user-1', '{"campaign": "Summer Launch", "intent": "Introduce"}'::jsonb),
  ('88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', null, '55555555-5555-5555-5555-555555555555', 'Brand Guidelines', 'image', 'image/png', 'https://placehold.co/1080x1080?text=Brand+Guidelines', null, 1080, 1080, 0, 'uploaded', 'Brand Guidelines', 'feed', 'approved', 'approved', 'high', 1, '[]'::jsonb, '["https://placehold.co/1080x1080?text=Brand+Guidelines"]'::jsonb, 'auth-user-1', '{"type": "brand", "locked": true}'::jsonb),
  ('99999999-9999-9999-9999-999999999999', '22222222-2222-2222-2222-222222222222', null, '66666666-6666-6666-6666-666666666666', 'Summer Collection', 'image', 'image/png', 'https://placehold.co/1080x1920?text=Summer+Collection', null, 1080, 1920, 0, 'uploaded', 'Summer Collection', 'story', 'in_progress', 'pending', 'draft', 1, '[]'::jsonb, '["https://placehold.co/1080x1920?text=Summer+Collection"]'::jsonb, 'auth-user-2', '{"campaign": "Summer 2024", "intent": "Celebrate"}'::jsonb)
on conflict do nothing;

-- Seed campaigns
insert into studio_campaigns (id, organization_id, name, description, status, objective, target_audience, positioning, proof_points, tone, campaign_cta, offers, required_formats, design_schools, brand_rules, source_material, brief_approval_status, output_families, metadata)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Summer Product Launch', 'Launching our new AI-powered design tool', 'active', 'Drive 1000 signups', 'Designers and marketers', 'The fastest way to create on-brand content', '10x faster than competitors, AI-powered', 'Professional and enthusiastic', 'Get early access', '50% off first month', '["feed", "story", "banner"]'::jsonb, '["swiss", "bauhaus"]'::jsonb, 'Use clean minimal layouts, orange accent color', 'Previous campaign data, product screenshots', 'approved', '[{"family_id": "ffffffff-ffff-ffff-ffff-ffffffffffff", "format": "feed", "quantity": 3}]'::jsonb, '{}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'Spring Collection', 'Showcasing the new spring fashion line', 'draft', 'Increase brand awareness', 'Fashion-forward millennials', 'Sustainable luxury fashion', '100% organic materials, ethical production', 'Warm and inviting', 'Shop the collection', 'Free shipping over $100', '["feed", "story", "portrait"]'::jsonb, '["bauhaus"]'::jsonb, 'Use warm tones, editorial photography', 'Lookbook shots, model photography', 'draft', '[]'::jsonb, '{}')
on conflict do nothing;

-- Seed connectors
insert into studio_connectors (id, organization_id, connector_type, display_name, config, status, metadata)
values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'wordpress', 'Acme Blog', '{"url": "https://acme.example.com/blog", "api_key": "***"}'::jsonb, 'active', '{}'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 'shopify', 'Bloom Store', '{"store_url": "bloom-store.myshopify.com", "api_key": "***"}'::jsonb, 'active', '{}')
on conflict do nothing;

-- Seed source packs
insert into studio_source_packs (id, organization_id, user_id, name, description, content_type, primary_intent, output_format, entities, assets, claims, confidence, open_count, metadata)
values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '11111111-1111-1111-1111-111111111111', 'auth-user-1', 'Product Content Pack', 'All product-related content sources', 'article', 'introduce', 'feed', '[{"name": "AI Design Tool", "type": "product"}]'::jsonb, '[{"url": "https://acme.example.com/tool.png", "type": "image"}]'::jsonb, '[{"text": "10x faster than competitors", "confidence": 95}]'::jsonb, 85, 12, '{}'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', '22222222-2222-2222-2222-222222222222', 'auth-user-2', 'Fashion Lookbook', 'Spring collection lookbook assets', 'article', 'celebrate', 'story', '[{"name": "Spring Collection", "type": "collection"}]'::jsonb, '[{"url": "https://bloom.example.com/lookbook.jpg", "type": "image"}]'::jsonb, '[{"text": "100% organic materials", "confidence": 100}]'::jsonb, 92, 8, '{}')
on conflict do nothing;

-- Seed notifications
insert into studio_notifications (id, organization_id, user_id, type, title, body, data, read, created_at)
values
  ('11111111-1111-1111-1111-111111111112', '11111111-1111-1111-1111-111111111111', 'auth-user-1', 'asset_approved', 'Asset Approved', 'Your "Product Launch Hero" asset has been approved.', '{"asset_id": "77777777-7777-7777-7777-777777777777"}'::jsonb, false, now() - interval '1 hour'),
  ('22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111111', 'auth-user-1', 'campaign_update', 'Campaign Brief Approved', 'The Summer Product Launch brief is approved and ready for production.', '{"campaign_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}'::jsonb, false, now() - interval '2 hours')
on conflict do nothing;

-- Seed workflow rules
insert into studio_workflow_rules (id, organization_id, name, trigger_event, conditions, actions, enabled, metadata)
values
  ('33333333-3333-3333-3333-333333333334', '11111111-1111-1111-1111-111111111111', 'Auto-export on approval', 'asset_approved', '{"pipeline_stage": "approved"}'::jsonb, '{"action": "auto_export_variants", "formats": ["feed", "story"]}'::jsonb, true, '{}'),
  ('44444444-4444-4444-4444-444444444445', '11111111-1111-1111-1111-111111111111', 'Notify team on new asset', 'asset_created', '{}'::jsonb, '{"action": "notify_team", "message": "New asset created"}'::jsonb, true, '{}')
on conflict do nothing;

-- Seed brief requests
insert into studio_brief_requests (id, organization_id, requester_id, title, description, status, priority, requested_formats, due_date, metadata)
values
  ('55555555-5555-5555-5555-555555555556', '11111111-1111-1111-1111-111111111111', 'auth-user-1', 'Holiday Campaign Assets', 'Need 5 feed posts and 3 stories for the holiday campaign', 'pending', 'high', '["feed", "story"]'::jsonb, now() + interval '7 days', '{}'),
  ('66666666-6666-6666-6666-666666666667', '22222222-2222-2222-2222-222222222222', 'auth-user-2', 'Product Photography', 'Need product shots for the new collection', 'in_progress', 'medium', '["feed", "portrait"]'::jsonb, now() + interval '14 days', '{}')
on conflict do nothing;

-- Seed content calendar events
insert into studio_content_calendar_events (id, organization_id, title, description, event_date, asset_id, status, event_type, metadata)
values
  ('77777777-7777-7777-7777-777777777778', '11111111-1111-1111-1111-111111111111', 'Summer Launch Post', 'Main product launch announcement', now() + interval '3 days', '77777777-7777-7777-7777-777777777777', 'scheduled', 'manual', '{}'),
  ('88888888-8888-8888-8888-888888888889', '11111111-1111-1111-1111-111111111111', 'Brand Guidelines Refresh', 'Updated brand guidelines announcement', now() + interval '10 days', '88888888-8888-8888-8888-888888888888', 'scheduled', 'manual', '{}')
on conflict do nothing;

-- Seed admin settings
insert into admin_settings (id, key, value, category, metadata)
values
  ('99999999-9999-9999-9999-99999999999a', 'platform_name', '{"value": "Easel Studio"}'::jsonb, 'general', '{}'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab', 'default_plan', '{"value": "starter"}'::jsonb, 'general', '{}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbc', 'max_team_size', '{"value": 5}'::jsonb, 'limits', '{}')
on conflict do nothing;

-- Seed admin specimens
insert into admin_specimens (id, organization_id, design_school_id, template_id, title, description, status, specimen_data, atoms, review_state, metadata)
values
  ('cccccccc-cccc-cccc-cccc-cccccccccccd', null, 'dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', 'Minimal Product Grid', 'A clean grid layout for product showcases', 'approved', '{"layout": "grid", "columns": 3}'::jsonb, '{"grid": "clean", "spacing": "tight"}'::jsonb, 'approved', '{}'),
  ('dddddddd-dddd-dddd-dddd-ddddddddddde', null, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '22222222-2222-2222-2222-222222222222', 'Editorial Split Screen', 'A split-screen layout for editorial content', 'needs_review', '{"layout": "split", "ratio": "50-50"}'::jsonb, '{"composition": "balanced", "typography": "hierarchy"}'::jsonb, 'pending', '{}')
on conflict do nothing;

-- Seed CMS site settings
insert into cms_site_settings (id, organization_id, site_name, site_description, primary_color, logo_url, favicon_url, custom_css, metadata)
values
  ('00000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Acme Creative', 'A creative technology studio.', '#1a1a1a', 'https://placehold.co/200x80?text=AC', 'https://placehold.co/100x100?text=AC', '', '{}'),
  ('00000000-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'Bloom Agency', 'A boutique fashion agency.', '#d4a574', 'https://placehold.co/200x80?text=BA', 'https://placehold.co/100x100?text=BA', '', '{}')
on conflict do nothing;

-- Seed CMS article categories
insert into cms_article_categories (id, name, slug, metadata)
values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeef', 'Product Updates', 'product-updates', '{}'),
  ('ffffffff-ffff-ffff-ffff-fffffffffffg', 'Design Tips', 'design-tips', '{}')
on conflict do nothing;

-- Seed CMS articles
insert into cms_articles (id, title, slug, content, excerpt, category_id, status, featured_image, featured, view_count, metadata)
values
  ('11111111-1111-1111-1111-111111111113', 'Introducing AI-Powered Design', 'introducing-ai-powered-design', '<p>We are excited to announce our new AI-powered design features...</p>', 'New AI features are here to help you create faster.', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeef', 'published', 'https://placehold.co/800x400?text=AI+Design', true, 1240, '{}'),
  ('22222222-2222-2222-2222-222222222224', '10 Tips for Better Brand Consistency', '10-tips-brand-consistency', '<p>Brand consistency is key to building trust...</p>', 'Learn how to maintain brand consistency across channels.', 'ffffffff-ffff-ffff-ffff-fffffffffffg', 'published', 'https://placehold.co/800x400?text=Brand+Tips', false, 856, '{}')
on conflict do nothing;

-- Seed support tickets
insert into support_tickets (id, organization_id, user_id, email, subject, body, status, priority, metadata)
values
  ('33333333-3333-3333-3333-333333333335', '11111111-1111-1111-1111-111111111111', 'auth-user-1', 'admin@acme.example.com', 'How to set up brand colors', 'I need help configuring the brand color palette in the studio.', 'open', 'low', '{}'),
  ('44444444-4444-4444-4444-444444444446', '22222222-2222-2222-2222-222222222222', 'auth-user-2', 'lead@bloom.example.com', 'Export quality issues', 'My exports are coming out blurry. How do I fix this?', 'in_progress', 'medium', '{}')
on conflict do nothing;

-- Seed payment providers
insert into payment_providers (id, organization_id, provider, is_enabled, config, metadata)
values
  ('55555555-5555-5555-5555-555555555557', '11111111-1111-1111-1111-111111111111', 'stripe', true, '{"public_key": "pk_test_***"}'::jsonb, '{}'),
  ('66666666-6666-6666-6666-666666666668', '22222222-2222-2222-2222-222222222222', 'stripe', true, '{"public_key": "pk_test_***"}'::jsonb, '{}')
on conflict do nothing;

-- Seed profiles
insert into profiles (id, email, full_name, display_name, avatar_url, bio, plan, onboarding_completed, metadata)
values
  ('auth-user-1', 'admin@acme.example.com', 'Alex Chen', 'Alex', 'https://placehold.co/100x100?text=AC', 'Creative director at Acme', 'team', true, '{}'),
  ('auth-user-2', 'lead@bloom.example.com', 'Sam Rivera', 'Sam', 'https://placehold.co/100x100?text=SR', 'Brand strategist at Bloom', 'creator', true, '{}')
on conflict do nothing;

-- Seed format variants
insert into studio_format_variants (id, organization_id, name, format_type, dimensions, metadata)
values
  ('77777777-7777-7777-7777-777777777779', '11111111-1111-1111-1111-111111111111', 'Instagram Feed', 'feed', '{"width": 1080, "height": 1080}'::jsonb, '{}'),
  ('88888888-8888-8888-8888-88888888888a', '11111111-1111-1111-1111-111111111111', 'Instagram Story', 'story', '{"width": 1080, "height": 1920}'::jsonb, '{}')
on conflict do nothing;

-- Seed plugins
insert into studio_plugins (id, organization_id, plugin_key, display_name, enabled, config, metadata)
values
  ('99999999-9999-9999-9999-99999999999b', '11111111-1111-1111-1111-111111111111', 'auto-export', 'Auto Export', true, '{"formats": ["feed", "story"]}'::jsonb, '{}'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac', '11111111-1111-1111-1111-111111111111', 'ai-copy', 'AI Copy Assistant', true, '{"model": "gpt-4"}'::jsonb, '{}')
on conflict do nothing;

-- Seed asset packs
insert into studio_asset_packs (id, organization_id, name, description, pack_type, assets, status, metadata)
values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbd', '11111111-1111-1111-1111-111111111111', 'Starter Pack', 'Essential assets for getting started', 'starter', '["product-shot", "team-portrait", "office-scene"]'::jsonb, 'active', '{}'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccce', '11111111-1111-1111-1111-111111111111', 'Event Pack', 'Assets for event promotion', 'event', '["venue-photo", "crowd-shot", "speaker-portrait"]'::jsonb, 'active', '{}')
on conflict do nothing;

-- Seed admin learning loop
insert into admin_learning_loop (id, title, insight, source, priority, status, metadata)
values
  ('dddddddd-dddd-dddd-dddd-dddddddddddf', 'Template match rate is low', 'Users are not finding templates that match their brand DNA', 'analytics', 'high', 'open', '{}'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeeg', 'Export times are increasing', 'Average export time has increased by 20% in the last week', 'monitoring', 'medium', 'open', '{}')
on conflict do nothing;

-- Seed performance metrics
insert into studio_performance_metrics (id, organization_id, asset_id, channel, metric_date, impressions, clicks, engagements, conversions, spend, revenue, reach, video_views, avg_watch_time, ctr, cpc, roas, metadata)
values
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', '11111111-1111-1111-1111-111111111111', '77777777-7777-7777-7777-777777777777', 'instagram', current_date, 15420, 892, 1240, 45, 500.00, 2250.00, 12400, 0, 0, 0.0578, 0.56, 4.50, '{}'),
  ('00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '77777777-7777-7777-7777-777777777777', 'facebook', current_date, 22100, 1240, 1890, 67, 750.00, 3350.00, 18900, 0, 0, 0.0561, 0.60, 4.47, '{}')
on conflict do nothing;

-- Mark migration as applied
insert into schema_migrations (version, applied_at) values ('005_seed_data', now()) on conflict do nothing;