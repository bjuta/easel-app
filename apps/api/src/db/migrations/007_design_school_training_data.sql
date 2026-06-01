-- Design school training data for Easel Creative Director Engine
-- Seeded from the 17 founder-authored reference-school markdown documents.

create table if not exists schema_migrations (
  version text primary key,
  applied_at timestamptz not null default now()
);

create table if not exists art_direction_reference_schools (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  axis text not null default 'reference_school',
  status text not null default 'active',
  origin_summary text,
  period_summary text,
  geography_summary text,
  principles_json jsonb not null default '[]'::jsonb,
  anti_rules_json jsonb not null default '[]'::jsonb,
  atom_weights_json jsonb not null default '{}'::jsonb,
  lineage_json jsonb not null default '{}'::jsonb,
  source_document_version text,
  source_file text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table art_direction_reference_schools add column if not exists key text;
alter table art_direction_reference_schools add column if not exists name text;
alter table art_direction_reference_schools add column if not exists axis text default 'reference_school';
alter table art_direction_reference_schools add column if not exists status text default 'active';
alter table art_direction_reference_schools add column if not exists origin_summary text;
alter table art_direction_reference_schools add column if not exists period_summary text;
alter table art_direction_reference_schools add column if not exists geography_summary text;
alter table art_direction_reference_schools add column if not exists principles_json jsonb default '[]'::jsonb;
alter table art_direction_reference_schools add column if not exists anti_rules_json jsonb default '[]'::jsonb;
alter table art_direction_reference_schools add column if not exists atom_weights_json jsonb default '{}'::jsonb;
alter table art_direction_reference_schools add column if not exists lineage_json jsonb default '{}'::jsonb;
alter table art_direction_reference_schools add column if not exists source_document_version text;
alter table art_direction_reference_schools add column if not exists source_file text;
alter table art_direction_reference_schools add column if not exists metadata jsonb default '{}'::jsonb;
alter table art_direction_reference_schools add column if not exists created_at timestamptz default now();
alter table art_direction_reference_schools add column if not exists updated_at timestamptz default now();

create unique index if not exists idx_art_direction_reference_schools_key on art_direction_reference_schools(key);
create index if not exists idx_art_direction_reference_schools_status on art_direction_reference_schools(status);

create table if not exists art_direction_school_atom_weights (
  id uuid primary key default gen_random_uuid(),
  reference_school_key text not null references art_direction_reference_schools(key) on delete cascade,
  atom_axis text not null,
  atom_value text not null,
  weight text not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(reference_school_key, atom_axis, atom_value)
);

alter table art_direction_school_atom_weights add column if not exists reference_school_key text;
alter table art_direction_school_atom_weights add column if not exists atom_axis text;
alter table art_direction_school_atom_weights add column if not exists atom_value text;
alter table art_direction_school_atom_weights add column if not exists weight text;
alter table art_direction_school_atom_weights add column if not exists note text;
alter table art_direction_school_atom_weights add column if not exists created_at timestamptz default now();
alter table art_direction_school_atom_weights add column if not exists updated_at timestamptz default now();

create unique index if not exists idx_art_direction_school_atom_weights_unique on art_direction_school_atom_weights(reference_school_key, atom_axis, atom_value);
create index if not exists idx_art_direction_school_atom_weights_school on art_direction_school_atom_weights(reference_school_key);

with school_seed(key, name, source_file, origin_summary, period_summary, principles_json, anti_rules_json, atom_weights_json, lineage_json) as (
  values
  ('editorial_magazine','Editorial Magazine','editorial_magazine.md','Magazine art direction, spreads, covers, pacing, captions, pull quotes, and authored editorial hierarchy.','Active from twentieth-century magazine publishing to contemporary digital editorial systems.',
   '["The page is paced, not merely filled.","Hierarchy is editorial judgment.","Images, captions, folios, headlines, and whitespace work as one reading system."]'::jsonb,
   '["Template sameness.","Unconsidered stock photography.","Equal-weight information."]'::jsonb,
   '{"composition_bias":{"modular_grid":"primary","asymmetric":"common","poster_stack":"common"},"density":{"balanced":"primary","sparse":"common","dense":"common"},"typographic_temperament":{"loose_small_editorial":"primary","restrained_geometric":"common"},"imagery_mode":{"editorial_crop":"primary","full_bleed_background":"common"},"device":{"editorial_hairline":"primary","column_rule":"primary","numeric_overlay":"common"}}'::jsonb,
   '{"descends_from":["magazine publishing","newspaper layout","photographic editorial"],"influenced":["modernist_poster","luxury_fashion_editorial","information_design"]}'::jsonb),

  ('swiss','Swiss','swiss.md','International Typographic Style: grid discipline, objective typography, clarity, and systematic communication.','Canonical mid twentieth century practice with continuing global influence.',
   '["The grid is a moral and structural device.","Clarity outranks expression.","Typography should be objective, precise, and systematic."]'::jsonb,
   '["Decorative chaos.","Mixed historical type families.","Mystery as style."]'::jsonb,
   '{"composition_bias":{"modular_grid":"primary","edge_anchored":"common","grid_broken":"refused"},"density":{"balanced":"primary","sparse":"common"},"typographic_temperament":{"restrained_geometric":"primary","mixed_weight_aggressive":"refused"},"color_application_strategy":{"accent_only":"primary","monochromatic_restraint":"common"},"cta_behavior":{"text_link":"primary","badge_cta":"refused"}}'::jsonb,
   '{"descends_from":["modernism","Bauhaus","information design"],"influenced":["minimal_product","information_design","tactical_utility"]}'::jsonb),

  ('bauhaus','Bauhaus','bauhaus.md','German school uniting art, craft, geometry, pedagogy, and industrial production.','Institution active 1919 to 1933; influence continuous.',
   '["Art and craft are one practice.","Form follows function, broadly conceived.","Geometric primitives are the universal vocabulary."]'::jsonb,
   '["Ornament without function.","Historicism.","Symmetric centred composition as default."]'::jsonb,
   '{"composition_bias":{"asymmetric":"primary","modular_grid":"common"},"typographic_temperament":{"restrained_geometric":"primary","tight_stacked_display":"common"},"color_application_strategy":{"high_contrast_blocks":"primary"},"imagery_mode":{"abstract_shapes":"primary","no_imagery":"common"},"device":{"letterform_motif":"primary","editorial_hairline":"common"}}'::jsonb,
   '{"descends_from":["Werkbund","De Stijl","Constructivism"],"influenced":["swiss","midcentury_modern","modernist_poster"]}'::jsonb),

  ('memphis_postmodern','Memphis Postmodern','memphis_postmodern.md','Milan postmodern design around Memphis Group, surface pattern, artificial geometry, and colour clash.','Canonical 1981 to 1988, with later graphic revivals.',
   '["Good taste is not a law.","Surface pattern is content.","Serious systems can be sabotaged by delight."]'::jsonb,
   '["Neutral modernist purity.","Fear of decoration.","Invisible personality."]'::jsonb,
   '{"composition_bias":{"poster_stack":"common","grid_broken":"common","centered_symmetric":"common"},"density":{"maximal":"primary","dense":"common"},"typographic_temperament":{"mixed_weight_aggressive":"primary"},"color_application_strategy":{"high_contrast_blocks":"primary"},"imagery_mode":{"abstract_shapes":"primary"},"logo_behavior":{"stamp_overlay":"primary"}}'::jsonb,
   '{"descends_from":["Bauhaus","Pop","Radical Design"],"influenced":["streetwear_graphic","y2k_futurist","anti_design_diy"]}'::jsonb),

  ('anti_design_diy','Anti Design DIY','anti_design_diy.md','Punk, zine, photocopy, rave flyer, desktop publishing, and anti-professional graphic cultures.','Active from 1970s punk print culture through contemporary anti-polish scenes.',
   '["Urgency beats polish.","Mistakes can become evidence of authorship.","Material limitation is part of the message."]'::jsonb,
   '["Corporate smoothness.","Invisible production.","Luxury finish."]'::jsonb,
   '{"composition_bias":{"grid_broken":"primary","edge_anchored":"common"},"density":{"maximal":"primary","dense":"common"},"typographic_temperament":{"mixed_weight_aggressive":"primary"},"color_application_strategy":{"duotone_field":"primary","high_contrast_blocks":"primary"},"imagery_mode":{"illustration_system":"primary","editorial_crop":"common"},"cta_behavior":{"text_link":"primary","badge_cta":"primary"}}'::jsonb,
   '{"descends_from":["punk","zine culture","rave","photocopy"],"influenced":["brutalist_web","streetwear_graphic"]}'::jsonb),

  ('luxury_fashion_editorial','Luxury Fashion Editorial','luxury_fashion_editorial.md','Fashion magazine art direction, luxury advertising, couture lookbooks, and photographic editorial culture.','Active from twentieth-century fashion publishing to present.',
   '["The image is sovereign.","Whitespace signals price.","Typography behaves like couture."]'::jsonb,
   '["Retail catalogue logic.","Too many product facts on the surface.","Crowded discount-style CTAs."]'::jsonb,
   '{"composition_bias":{"asymmetric":"common","centered_symmetric":"common"},"density":{"sparse":"primary","balanced":"common"},"typographic_temperament":{"loose_small_editorial":"primary"},"color_application_strategy":{"monochromatic_restraint":"primary","soft_tonal_layers":"primary"},"imagery_mode":{"editorial_crop":"primary","full_bleed_background":"primary"},"cta_behavior":{"quiet_bottom_rail":"primary"},"logo_behavior":{"small_confident_corner":"primary","large_brand_mark":"primary"}}'::jsonb,
   '{"descends_from":["editorial_magazine","fashion photography","luxury advertising"],"influenced":["japanese_minimal","minimal_product","streetwear_graphic"]}'::jsonb),

  ('midcentury_modern','Midcentury Modern','midcentury_modern.md','Post-war modern design culture across corporate identity, furniture, illustration, advertising, and optimistic consumer modernity.','Canonical 1945 to 1970; contemporary revivals continue.',
   '["Optimism is structural.","Geometry is warm, not austere.","Corporate identity can have wit."]'::jsonb,
   '["Victorian heaviness.","Aggressive anti-design ugliness.","Ultra-minimal digital emptiness."]'::jsonb,
   '{"composition_bias":{"asymmetric":"primary","modular_grid":"common","poster_stack":"common"},"density":{"balanced":"primary","sparse":"common"},"typographic_temperament":{"restrained_geometric":"primary"},"color_application_strategy":{"accent_only":"primary","high_contrast_blocks":"primary"},"imagery_mode":{"illustration_system":"primary","abstract_shapes":"primary"},"device":{"letterform_motif":"primary","negative_third":"primary"}}'::jsonb,
   '{"descends_from":["Bauhaus","Swiss","American corporate modernism"],"influenced":["modernist_poster","minimal_product","editorial_magazine"]}'::jsonb),

  ('streetwear_graphic','Streetwear Graphic','streetwear_graphic.md','Skate, hip-hop, graffiti, surf, sneaker, bootleg, sportswear, and drop-culture graphics.','Roots in 1980s and 1990s; contemporary dominance through streetwear and sneaker culture.',
   '["Identity is worn, not merely seen.","Logos can be content.","Scarcity and drop logic shape composition."]'::jsonb,
   '["Neutral corporate anonymity.","Polite conversion-first CTAs.","Scene-less aesthetic borrowing."]'::jsonb,
   '{"composition_bias":{"poster_stack":"primary","centered_symmetric":"primary","grid_broken":"common"},"density":{"dense":"primary","maximal":"primary"},"typographic_temperament":{"tight_stacked_display":"primary","mixed_weight_aggressive":"primary"},"color_application_strategy":{"high_contrast_blocks":"primary"},"cta_behavior":{"badge_cta":"primary","prominent_button":"common"},"logo_behavior":{"large_brand_mark":"primary","stamp_overlay":"primary"},"device":{"stamped_initials":"primary","text_as_pattern":"primary"}}'::jsonb,
   '{"descends_from":["skate","graffiti","hip-hop","sneaker culture"],"influenced":["anti_design_diy","tactical_utility","luxury_fashion_editorial"]}'::jsonb),

  ('modernist_poster','Modernist Poster','modernist_poster.md','International poster culture treating a single sheet as a public argument and remembered image.','Active from interwar avant-garde through late twentieth century and contemporary poster practice.',
   '["The sheet is a single public argument.","Reduction creates force.","The poster must work at distance before close reading."]'::jsonb,
   '["Many equal messages.","Default corporate layout.","Over-explaining the concept."]'::jsonb,
   '{"composition_bias":{"asymmetric":"primary","poster_stack":"primary","edge_anchored":"common"},"density":{"balanced":"common","sparse":"common"},"typographic_temperament":{"tight_stacked_display":"primary"},"color_application_strategy":{"high_contrast_blocks":"primary"},"imagery_mode":{"editorial_crop":"primary","full_bleed_background":"common"},"device":{"numeric_overlay":"common","letterform_motif":"common"}}'::jsonb,
   '{"descends_from":["Swiss","Bauhaus","Constructivism"],"influenced":["editorial_magazine","streetwear_graphic"]}'::jsonb),

  ('folk_vernacular','Folk Vernacular','folk_vernacular.md','Local sign-painting, craft, textile, market, religious, festival, hand-lettering, and community graphic traditions.','Continuous across regions; contemporary in food, cultural, craft, music, tourism, and community media.',
   '["Place is not decoration; it is the source.","The hand carries knowledge software cannot invent.","Borrowing without understanding becomes extraction."]'::jsonb,
   '["Generic global minimalism.","Token cultural motifs pasted onto corporate layouts.","AI-invented pseudo-ethnic ornament."]'::jsonb,
   '{"composition_bias":{"asymmetric":"primary","poster_stack":"common"},"density":{"dense":"primary","maximal":"primary"},"typographic_temperament":{"mixed_weight_aggressive":"primary"},"color_application_strategy":{"high_contrast_blocks":"primary","soft_tonal_layers":"common"},"imagery_mode":{"illustration_system":"primary"},"cta_behavior":{"badge_cta":"primary"},"logo_behavior":{"large_brand_mark":"primary","stamp_overlay":"primary"},"device":{"corner_frame":"primary","text_as_pattern":"primary","stamped_initials":"primary"}}'::jsonb,
   '{"descends_from":["local craft","sign painting","textiles","market graphics"],"influenced":["letterpress_hand_set","streetwear_graphic","anti_design_diy"]}'::jsonb),

  ('japanese_minimal','Japanese Minimal','japanese_minimal.md','Japanese concepts of ma, wabi-sabi restraint, Zen emptiness, Muji no-brand systems, and quiet packaging/product design.','Continuous contemporary discipline with deep premodern roots.',
   '["Emptiness is not absence; it is the primary field of attention.","Hierarchy is quiet but exact.","The design should make the user slower, not louder."]'::jsonb,
   '["Attention-seeking maximalism.","Aggressive CTA behaviour.","Overdesigned brand marks."]'::jsonb,
   '{"composition_bias":{"modular_grid":"common","edge_anchored":"common","asymmetric":"common"},"density":{"sparse":"primary"},"typographic_temperament":{"restrained_geometric":"common","loose_small_editorial":"common"},"color_application_strategy":{"monochromatic_restraint":"primary","soft_tonal_layers":"primary","high_contrast_blocks":"refused"},"imagery_mode":{"no_imagery":"primary","editorial_crop":"common"},"logo_behavior":{"small_confident_corner":"primary"},"device":{"negative_third":"primary","editorial_hairline":"common"}}'::jsonb,
   '{"descends_from":["Zen spatial thinking","Japanese packaging","Muji"],"influenced":["minimal_product","swiss","luxury_fashion_editorial"]}'::jsonb),

  ('minimal_product','Minimal Product','minimal_product.md','Digital product, industrial design, consumer technology, startup design systems, and post-Swiss interface minimalism.','Canonical contemporary period from 2007 to present.',
   '["The interface must get out of the user way.","Restraint is a product promise.","The system must scale across states, screens, and edge cases."]'::jsonb,
   '["Decorative complexity.","Hard-to-read type treatments.","Brutalist friction unless deliberately positioned."]'::jsonb,
   '{"composition_bias":{"modular_grid":"primary","edge_anchored":"common"},"density":{"balanced":"primary","sparse":"primary"},"typographic_temperament":{"restrained_geometric":"primary"},"color_application_strategy":{"accent_only":"primary","soft_tonal_layers":"primary"},"imagery_mode":{"illustration_system":"primary","no_imagery":"primary"},"cta_behavior":{"text_link":"primary","prominent_button":"primary"},"logo_behavior":{"small_confident_corner":"primary","header_anchored":"common"}}'::jsonb,
   '{"descends_from":["Swiss","Dieter Rams","Apple","SaaS design systems"],"influenced":["information_design","tactical_utility"]}'::jsonb),

  ('tactical_utility','Tactical Utility','tactical_utility.md','Military, outdoor, technical apparel, industrial labelling, equipment manuals, and utility-fashion systems.','Modern military and industrial roots with contemporary outdoor, logistics, and techwear expression.',
   '["Utility is the visible aesthetic.","Every mark should seem to do a job.","Modularity is non-negotiable."]'::jsonb,
   '["Pure decoration.","Ambiguous hierarchy.","Unstructured expressive type."]'::jsonb,
   '{"composition_bias":{"modular_grid":"primary","edge_anchored":"primary"},"density":{"dense":"primary","maximal":"refused"},"typographic_temperament":{"restrained_geometric":"primary","utility_monospace":"primary"},"color_application_strategy":{"accent_only":"primary","monochromatic_restraint":"primary"},"imagery_mode":{"no_imagery":"primary"},"cta_behavior":{"text_link":"primary","edge_tab":"primary"},"logo_behavior":{"small_confident_corner":"primary","header_anchored":"primary"},"device":{"column_rule":"primary","numeric_overlay":"primary","brand_vector_corner":"primary"}}'::jsonb,
   '{"descends_from":["military manuals","industrial labelling","outdoor gear"],"influenced":["information_design","minimal_product","streetwear_graphic"]}'::jsonb),

  ('letterpress_hand_set','Letterpress Hand Set','letterpress_hand_set.md','Movable type, wood type, letterpress printing, handset posters, small-press books, and tactile craft print.','Historical roots from movable type; contemporary through revival studios and artist books.',
   '["The impression is part of the image.","Type is a physical object before it is a digital outline.","The work should feel made, not merely rendered."]'::jsonb,
   '["Perfectly frictionless digital smoothness.","Synthetic distress filters pretending to be print.","Glassmorphism, gradients, and light effects."]'::jsonb,
   '{"composition_bias":{"poster_stack":"primary","centered_symmetric":"primary","edge_anchored":"common"},"density":{"dense":"primary","balanced":"common"},"typographic_temperament":{"tight_stacked_display":"primary"},"color_application_strategy":{"monochromatic_restraint":"primary","duotone_field":"primary","soft_tonal_layers":"refused"},"imagery_mode":{"no_imagery":"primary"},"cta_behavior":{"badge_cta":"primary"},"logo_behavior":{"large_brand_mark":"primary","stamp_overlay":"primary"},"device":{"letterform_motif":"primary","stamped_initials":"primary","corner_frame":"primary"}}'::jsonb,
   '{"descends_from":["movable type","wood type","Arts and Crafts"],"influenced":["folk_vernacular","editorial_magazine","modernist_poster"]}'::jsonb),

  ('brutalist_web','Brutalist Web','brutalist_web.md','Web-native anti-polish, default-browser aesthetics, raw grids, visible systems, and deliberately uncomfortable interfaces.','Visible from mid-2010s to present with early web and net-art ancestors.',
   '["The interface is allowed to show its structure.","Default browser elements are material.","Anti-beauty must still be usable enough to survive."]'::jsonb,
   '["Soft SaaS smoothness.","Invisible interface chrome.","Accessibility-hostile chaos."]'::jsonb,
   '{"composition_bias":{"edge_anchored":"primary","grid_broken":"primary","modular_grid":"common"},"density":{"dense":"primary","maximal":"common"},"typographic_temperament":{"mixed_weight_aggressive":"primary","utility_monospace":"primary"},"color_application_strategy":{"high_contrast_blocks":"primary"},"imagery_mode":{"abstract_shapes":"common","no_imagery":"common"},"cta_behavior":{"text_link":"primary","prominent_button":"common"},"device":{"column_rule":"primary","text_as_pattern":"primary"}}'::jsonb,
   '{"descends_from":["early web","punk print","net art"],"influenced":["anti_design_diy","tactical_utility","y2k_futurist"]}'::jsonb),

  ('information_design','Information Design','information_design.md','Statistical graphics, wayfinding, civic diagrams, Isotype, transit maps, dashboards, and evidence-led visual systems.','Modern roots from nineteenth-century statistical graphics through contemporary data journalism.',
   '["The information structure is the design.","Clarity is a moral commitment.","The viewer should leave with a more accurate mental model."]'::jsonb,
   '["Decorative chartjunk.","Data distortion for drama.","Unlabelled visual encoding."]'::jsonb,
   '{"composition_bias":{"modular_grid":"primary","edge_anchored":"primary"},"density":{"dense":"primary","balanced":"common"},"typographic_temperament":{"restrained_geometric":"primary","utility_monospace":"primary"},"color_application_strategy":{"accent_only":"primary","duotone_field":"primary","soft_tonal_layers":"refused"},"imagery_mode":{"illustration_system":"primary","no_imagery":"primary"},"cta_behavior":{"text_link":"primary","edge_tab":"primary"},"logo_behavior":{"header_anchored":"primary"},"device":{"editorial_hairline":"primary","column_rule":"primary","numeric_overlay":"primary"}}'::jsonb,
   '{"descends_from":["Isotype","statistical graphics","transit maps","Swiss typography"],"influenced":["swiss","tactical_utility","minimal_product"]}'::jsonb),

  ('y2k_futurist','Y2K Futurist','y2k_futurist.md','Late-1990s and early-2000s techno-optimist visual culture: interfaces, rave flyers, cyber fashion, chrome type, and speculative digital futures.','Canonical 1997 to 2005; contemporary revival through fashion, music, gaming, beauty, and internet nostalgia.',
   '["The future is shiny, synthetic, and unstable.","Interface graphics are visual culture.","Motion and transformation are central to the affect."]'::jsonb,
   '["Flat modernist restraint as default.","Analog letterpress texture.","Retro futurism without digital materiality."]'::jsonb,
   '{"composition_bias":{"grid_broken":"primary","edge_anchored":"common"},"density":{"maximal":"primary","dense":"common"},"typographic_temperament":{"mixed_weight_aggressive":"primary","utility_monospace":"primary"},"color_application_strategy":{"duotone_field":"primary","high_contrast_blocks":"primary","soft_tonal_layers":"common"},"imagery_mode":{"full_bleed_background":"primary","abstract_shapes":"primary"},"cta_behavior":{"prominent_button":"primary","badge_cta":"common"},"logo_behavior":{"large_brand_mark":"primary"},"device":{"brand_vector_corner":"primary","numeric_overlay":"common"},"motion_behavior":{"kinetic_type":"primary","ambient_loop":"primary"}}'::jsonb,
   '{"descends_from":["rave","cyberculture","game UI","early web"],"influenced":["brutalist_web","streetwear_graphic","memphis_postmodern"]}'::jsonb)
)
insert into art_direction_reference_schools (
  key, name, axis, status, origin_summary, period_summary, geography_summary,
  principles_json, anti_rules_json, atom_weights_json, lineage_json,
  source_document_version, source_file, metadata, updated_at
)
select
  key,
  name,
  'reference_school',
  'active',
  origin_summary,
  period_summary,
  'Global and context-dependent. See source document for full geography notes.',
  principles_json,
  anti_rules_json,
  atom_weights_json,
  lineage_json,
  '1.0',
  source_file,
  jsonb_build_object('seeded_from','founder_reference_school_docs','seed_version','007'),
  now()
from school_seed
on conflict (key) do update set
  name = excluded.name,
  axis = excluded.axis,
  status = excluded.status,
  origin_summary = excluded.origin_summary,
  period_summary = excluded.period_summary,
  geography_summary = excluded.geography_summary,
  principles_json = excluded.principles_json,
  anti_rules_json = excluded.anti_rules_json,
  atom_weights_json = excluded.atom_weights_json,
  lineage_json = excluded.lineage_json,
  source_document_version = excluded.source_document_version,
  source_file = excluded.source_file,
  metadata = excluded.metadata,
  updated_at = now();

insert into art_direction_school_atom_weights (reference_school_key, atom_axis, atom_value, weight, note, updated_at)
select
  school.key,
  axis.key,
  value.key,
  value.value #>> '{}',
  null,
  now()
from art_direction_reference_schools school
cross join lateral jsonb_each(school.atom_weights_json) axis(key, value)
cross join lateral jsonb_each(axis.value) value(key, value)
where school.metadata ->> 'seed_version' = '007'
on conflict (reference_school_key, atom_axis, atom_value) do update set
  weight = excluded.weight,
  note = excluded.note,
  updated_at = now();

insert into schema_migrations (version, applied_at)
values ('007_design_school_training_data', now())
on conflict (version) do update set applied_at = excluded.applied_at;
