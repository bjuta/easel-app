/* =====================================================================
   SHARED BLOG DATA — Article metadata + full editorial body content.
   Both the listing page and individual article pages import from here.
   ===================================================================== */

export type BodyBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'image'; src: string; caption?: string }
  | { type: 'list'; items: string[] };

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  date: string;
  featured: boolean;
  coverImage: string;
  author: string;
  authorRole: string;
  body: BodyBlock[];
}

export const ARTICLES: Article[] = [
  /* ── 1. AI COPY ─────────────────────────────────────────────── */
  {
    slug: "ai-copy-that-does-not-sound-like-a-robot",
    title: "AI copy that does not sound like a robot",
    excerpt:
      "The problem with most AI writing tools is not the technology — it is the training data. We spent six months curating editorial samples from magazines, longform essays, and brand writing that actually sounds human — to teach our model the difference between promotional and poetic.",
    category: "AI & Creativity",
    readTime: "8 min read",
    date: "May 18, 2026",
    featured: true,
    coverImage:
      "https://readdy.ai/api/search-image?query=Close-up%20of%20a%20vintage%20mechanical%20typewriter%20keyboard%20with%20a%20sheet%20of%20white%20paper%20inserted%20the%20paper%20showing%20typed%20text%20shallow%20depth%20of%20field%20focusing%20on%20the%20keys%20old%20books%20slightly%20blurred%20in%20the%20background%20indoor%20desk%20setting&width=1200&height=675&seq=blog-featured-real-v1&orientation=landscape",
    author: "Editorial Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "Most AI writing tools sound the same because they were trained on the same internet. Marketing blogs, press releases, SEO farms, and product descriptions. The result is prose that is grammatically perfect and spiritually hollow — a kind of linguistic muzak that fills space without moving anyone.",
      },
      { type: "heading", text: "The training data problem" },
      {
        type: "paragraph",
        text:
          "When we started building Easel's copy engine, we knew the bottleneck would not be the model architecture. GPT-class models are already capable of extraordinary linguistic range. The problem was the prompt — or more precisely, the examples we gave it to learn from. Feed a model ten thousand press releases and it will write the eleven-thousandth press release. Feed it longform essays, magazine features, and editorial brand copy, and something else happens entirely.",
      },
      {
        type: "quote",
        text:
          "The best AI writing does not sound like AI at all. It sounds like a person who has read widely, thought deeply, and chosen their words with care.",
        attribution: "Easel Editorial Team",
      },
      { type: "heading", text: "Six months of curation" },
      {
        type: "paragraph",
        text:
          "We spent half a year building what we call the Editorial Corpus — a hand-curated collection of over twelve thousand pieces of writing that represent the kind of voice we believe creative work deserves. Independent magazine features. Longform essays from celebrated writers. Copy from brands that actually sounds like it was written by humans, not by committee. Editorial language that respects the reader's intelligence.",
      },
      {
        type: "paragraph",
        text:
          "Every piece was tagged by tone, structure, and context. We did not just feed raw text into a vector database. We built a taxonomy of voice: intimate versus declarative, poetic versus direct, warm versus sharp. When Easel generates copy today, it is not predicting the next most likely word. It is retrieving a voice that matches the spirit of what you are trying to say.",
      },
      {
        type: "image",
        src: "https://readdy.ai/api/search-image?query=Stack%20of%20vintage%20magazines%20and%20worn%20notebooks%20on%20a%20wooden%20bookshelf%20various%20spines%20and%20covers%20visible%20slightly%20disorganized%20arrangement%20natural%20ambient%20lighting%20from%20the%20side&width=1000&height=560&seq=blog-corpus-real-v1&orientation=landscape",
        caption:
          "A small part of the physical reference library that informed the Editorial Corpus.",
      },
      { type: "heading", text: "What poetic means to us" },
      {
        type: "paragraph",
        text:
          "Poetic does not mean flowery. It means precise. It means choosing the word that carries the most weight, not the one that takes up the most space. It means rhythm and pacing. It means knowing when to stop. Our model was explicitly trained to value compression over expansion — to prefer a thirteen-word headline that lands over a fifty-word paragraph that floats.",
      },
      {
        type: "list",
        items: [
          "Specificity over abstraction: ' rust-orange sunset' instead of 'beautiful evening'",
          "Rhythm over decoration: sentences that breathe, not just rhyme",
          "Cultural reference over generic aspiration: naming the thing, not the feeling about the thing",
          "Compression over expansion: saying it in twelve words if twelve words is enough",
        ],
      },
      { type: "heading", text: "The result" },
      {
        type: "paragraph",
        text:
          "When you open Easel today and ask for a brand headline, you get something that could run in a magazine, not just a banner ad. When you ask for campaign copy, you get something that reads like it was written by someone who understands the audience. The difference is not magic. It is curation. It is taste encoded into training data. It is the belief that AI should elevate the craft of writing, not replace it.",
      },
      {
        type: "paragraph",
        text:
          "We are still learning. Every week we add new voices to the corpus, refine the taxonomy, and adjust the weights. But the principle is fixed: great writing deserves great training data. And the first place that happens is in the data you choose to learn from.",
      },
    ],
  },

  /* ── 2. DESIGN SYSTEMS ──────────────────────────────────────── */
  {
    slug: "why-your-brand-needs-a-design-system-not-a-style-guide",
    title: "Why your brand needs a design system, not a style guide",
    excerpt:
      "Style guides sit in PDFs and die. Design systems live inside your workflow. Here is how we think about brand guardrails that actually get used — and why we built them into the core of Easel instead of bolting them on.",
    category: "Design Systems",
    readTime: "6 min read",
    date: "May 12, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=A%20designer%20desk%20with%20an%20open%20color%20reference%20book%20showing%20Pantone%20swatches%20graphite%20pencils%20and%20a%20metal%20ruler%20on%20a%20white%20desk%20surface%20clean%20organized%20workspace%20bright%20overhead%20lighting&width=800&height=450&seq=blog-design-real-v1&orientation=landscape",
    author: "Design Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "Every brand starts with good intentions. Someone chooses a typeface. A color palette is approved. A logo is refined. And then, somewhere between the third Instagram post and the tenth email newsletter, the visual identity starts to drift. Colors shift by a few hex values. Fonts are substituted because the approved one is not loading. Spacing becomes a matter of personal taste rather than system logic.",
      },
      { type: "heading", text: "Style guides are where brands go to die" },
      {
        type: "paragraph",
        text:
          "The traditional response to this drift is a style guide — a PDF, usually, created by an agency and delivered with a sense of finality. It is beautiful, thorough, and almost immediately obsolete. By the time the guide lands in your inbox, the product has already changed. New platforms have emerged. The team has grown. And the PDF sits in a folder, opened once a year during onboarding, ignored the rest of the time.",
      },
      {
        type: "quote",
        text:
          "A style guide is a photograph of a brand at a single moment. A design system is the brand's nervous system.",
      },
      { type: "heading", text: "Systems live inside your workflow" },
      {
        type: "paragraph",
        text:
          "A design system is not a document. It is infrastructure. It is the set of rules, components, and constraints that make it easier to do the right thing than the wrong thing. When your design system is embedded in your creative tools, the brand does not need to be policed. It simply becomes the path of least resistance.",
      },
      {
        type: "paragraph",
        text:
          "In Easel, this means every template, every color picker, every typography scale is connected to your brand configuration. When a designer opens the editor, they are not starting from a blank canvas and hoping they remember the hex code. They are starting from a system that already knows who you are.",
      },
      { type: "heading", text: "How we built it into the core" },
      {
        type: "list",
        items: [
          "Brand configs that define your palette, type, and tone once and propagate everywhere",
          "Asset packs that lock approved photography, illustration, and iconography into the library",
          "Template families that encode layout rules so composition stays consistent across campaigns",
          "Real-time validation that flags off-brand colors or type choices before they ship",
        ],
      },
      {
        type: "paragraph",
        text:
          "The difference is philosophical. A style guide says 'here is what you should do.' A design system says 'here is what is possible.' The guardrails are invisible, but they are always there. And the result is work that feels coherent without feeling templated — distinctive without being chaotic.",
      },
      {
        type: "paragraph",
        text:
          "We built Easel this way because we have lived the alternative. We have watched teams spend more time debating whether a headline is 'on brand' than writing the headline itself. Design systems end those debates by making the right choice obvious. And when the right choice is obvious, creativity can focus on what matters: the idea.",
      },
    ],
  },

  /* ── 3. APPROVAL WORKFLOW ───────────────────────────────────── */
  {
    slug: "the-approval-workflow-that-saved-our-sanity",
    title: "The approval workflow that saved our sanity",
    excerpt:
      "Before we built Easel, our team managed approvals through a chaotic mix of Slack threads, email chains, and Google Doc comments. This is the story of how we designed a review system that respects both speed and quality.",
    category: "Team Workflow",
    readTime: "5 min read",
    date: "May 5, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=Three%20colleagues%20seated%20at%20a%20conference%20table%20looking%20up%20at%20a%20wall-mounted%20display%20screen%20one%20person%20pointing%20at%20the%20screen%20showing%20a%20presentation%20modern%20meeting%20room%20with%20glass%20walls%20candid%20work%20discussion&width=800&height=450&seq=blog-approval-real-v1&orientation=landscape",
    author: "Product Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "Creative teams know the feeling. You finish a campaign at midnight. You send it to the group chat for feedback. Someone replies with a screenshot annotated in iPhone markup. Someone else sends three paragraphs in an email. The client adds comments in a Google Doc that do not sync with the design file. By morning, you have four conflicting sets of feedback, none of them actionable, and a deadline that has not moved.",
      },
      { type: "heading", text: "The chaos before" },
      {
        type: "paragraph",
        text:
          "We built Easel's approval system because we were our own first user. Our early team was distributed across three time zones, working on campaigns for artists, labels, and magazines. Our review process was held together by Slack threads, email chains, and the occasional desperate phone call. Feedback got lost. Decisions got reversed. People got frustrated. And the work suffered.",
      },
      {
        type: "quote",
        text:
          "The best approval process is not the one with the most checkpoints. It is the one where everyone knows exactly what is expected of them and when.",
      },
      { type: "heading", text: "Speed versus quality is a false choice" },
      {
        type: "paragraph",
        text:
          "The conventional wisdom says you can have fast approvals or thorough approvals, but not both. We disagree. The problem is not speed or quality. The problem is ambiguity. When feedback is vague, it creates loops. When roles are unclear, decisions get escalated unnecessarily. When there is no single source of truth, everyone works from a different version of reality.",
      },
      { type: "heading", text: "How it works now" },
      {
        type: "list",
        items: [
          "Every campaign gets a clear approval chain: who reviews, who approves, who has veto power",
          "Feedback is pinned to specific assets, not scattered across threads and inboxes",
          "Versions are tracked automatically: every revision is saved, labeled, and recoverable",
          "Status is visible to everyone: no more 'did you see my email?' conversations",
          "Notifications are intelligent: people get alerted when their input is needed, not for every comment",
        ],
      },
      {
        type: "paragraph",
        text:
          "The result is not a slower process. It is a faster one, because the time spent on confusion and conflict has been eliminated. Our internal team reduced their average campaign approval time from four days to eighteen hours. Not by cutting corners, but by cutting noise.",
      },
      {
        type: "paragraph",
        text:
          "We believe creative work deserves a review process that respects the craft. One that gives feedback the same care that went into making the work. Easel's approval system is our attempt to build that — and we use it every single day.",
      },
    ],
  },

  /* ── 4. HEADLINES FOR SCROLLERS ────────────────────────────── */
  {
    slug: "writing-headlines-for-scrollers",
    title: "Writing headlines for scrollers",
    excerpt:
      "You have 1.7 seconds to stop a thumb. We analyzed three hundred high-performing cultural headlines to find the patterns that work — and the cliches that make people keep scrolling. The answer is surprisingly human.",
    category: "Copywriting",
    readTime: "7 min read",
    date: "April 28, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=A%20person%20sitting%20at%20a%20cafe%20table%20holding%20a%20smartphone%20with%20both%20hands%20the%20phone%20screen%20visible%20showing%20text%20content%20coffee%20cup%20on%20the%20wooden%20table%20blurred%20cafe%20background%20with%20other%20patrons%20natural%20daylight&width=800&height=450&seq=blog-headlines-real-v1&orientation=landscape",
    author: "Editorial Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "The average person scrolls through ninety meters of content every day. That is the height of the Statue of Liberty, measured in tweets, posts, stories, and ads. In that river of content, your headline has roughly 1.7 seconds to matter. Not to be read. To be noticed. To make someone pause, lean in, and decide that what comes next is worth their attention.",
      },
      { type: "heading", text: "The 1.7-second test" },
      {
        type: "paragraph",
        text:
          "We ran a study. Three hundred headlines from cultural publications, artist profiles, music releases, and independent magazines. We measured engagement, share rate, and — most importantly — scroll-stopping power. The headlines that worked were not the loudest. They were not the most clever. They were the most specific.",
      },
      {
        type: "quote",
        text:
          "The best headline does not tell you what the article is about. It tells you what you will feel after reading it.",
      },
      { type: "heading", text: "What we learned from 300 headlines" },
      {
        type: "paragraph",
        text:
          "Headlines that stopped thumbs shared a few common traits. They used concrete nouns instead of abstract concepts. They named places, people, and objects. They created tension or curiosity without being clickbait. And they almost always promised a perspective, not just information. 'Inside the Studio Behind Your Favorite Brand' outperformed 'Best Design Studios' by an order of magnitude. Specificity is the engine of attention.",
      },
      { type: "heading", text: "Patterns that stop the thumb" },
      {
        type: "list",
        items: [
          "Specificity over generality: name the place, the person, the object",
          "Tension without trickery: create curiosity, not deception",
          "Perspective over information: promise a point of view, not a list of facts",
          "Rhythm and brevity: headlines that scan well on small screens",
          "Cultural resonance: references that land with your intended audience",
        ],
      },
      { type: "heading", text: "Cliches that make people scroll" },
      {
        type: "list",
        items: [
          "'Everything you need to know about...' — assumes the reader wants to know everything",
          "'The ultimate guide to...' — promises homework, not pleasure",
          "'Top 10 ways to...' — list fatigue is real and deep",
          "'Revolutionary new...' — every startup is revolutionary. No one believes it anymore.",
          "'You won't believe...' — actually, we will believe it, and we will resent you for the assumption",
        ],
      },
      {
        type: "paragraph",
        text:
          "The surprising finding was that the most effective headlines often broke conventional marketing wisdom. They were longer than recommended. They did not always include keywords. They sometimes required cultural context to fully land. But they always respected the reader's intelligence. And that respect, it turns out, is the most scroll-stopping thing of all.",
      },
      {
        type: "paragraph",
        text:
          "Easel's headline generator was trained on this corpus. When you ask for a headline, you are not getting an algorithmic guess at virality. You are getting a piece of language that has been tested against the standard of human attention. We cannot guarantee the thumb will stop. But we can guarantee the headline will deserve it.",
      },
    ],
  },

  /* ── 5. LINER NOTES TO LINK-IN-BIO ─────────────────────────── */
  {
    slug: "from-liner-notes-to-link-in-bio",
    title: "The hidden cost of switching tools all day",
    excerpt:
      "Every time you move from one app to another, you lose more than time. You lose momentum, context, and the fragile thread of creative attention. Here is what tool-switching actually costs your team — and why integrated workflows aren't just convenient, they're strategic.",
    category: "Team Workflow",
    readTime: "9 min read",
    date: "April 20, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=Multiple%20application%20windows%20open%20on%20a%20large%20desktop%20computer%20monitor%20showing%20different%20software%20interfaces%20including%20a%20design%20tool%20a%20document%20editor%20and%20a%20messaging%20app%20organized%20workspace%20complex%20digital%20workflow%20setup&width=800&height=450&seq=blog-switching-real-v1&orientation=landscape",
    author: "Product Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "There is a quiet tax that almost every creative team pays, and almost nobody talks about. It is not a line item on an invoice. It does not show up in analytics. But it eats hours every week and bleeds quality from every campaign. It is the cost of switching tools.",
      },
      { type: "heading", text: "The switching tax, quantified" },
      {
        type: "paragraph",
        text:
          "Research on attention economics suggests that every time you switch contexts — from a writing tool to a design tool, from a design tool to a messaging app, from a messaging app back to the writing tool — you lose roughly twenty-three minutes of focused productive time. Not twenty-three minutes total. Twenty-three minutes per switch. The cognitive cost of reloading context, remembering where you left off, and rebuilding momentum is far higher than most people estimate.",
      },
      {
        type: "quote",
        text:
          "The best creative work happens in flow states. Every tool switch is a flow state killer. The math is brutal: six switches a day equals two lost hours of deep work.",
        attribution: "Easel Product Team",
      },
      { type: "heading", text: "What a typical day actually looks like" },
      {
        type: "paragraph",
        text:
          "Let us walk through a real workflow. You open a document to draft copy. You switch to a design tool to lay it out. You screenshot the layout and drop it in a messaging app for feedback. Someone replies with notes in a different thread. You find the notes, switch back to the design tool, make changes, re-export, and send again. Then someone asks for a different format — so you rebuild the whole thing in a different canvas size, manually adjusting every text block and image crop. By the time you are done, you have touched five or six applications and spent more time navigating between them than actually creating.",
      },
      { type: "heading", text: "Why integrated workflows win" },
      {
        type: "paragraph",
        text:
          "An integrated workflow is not about convenience. It is about preserving attention. When your copy tool, design tool, review tool, and export tool are the same tool, you do not lose context. Your brand settings travel with the asset. Feedback lives on the asset itself, not in a separate thread. Format changes trigger automatic reflow instead of manual rebuilds. The creative thread stays unbroken from first draft to final export.",
      },
      {
        type: "image",
        src: "https://readdy.ai/api/search-image?query=A%20clean%20creative%20workspace%20with%20a%20single%20large%20monitor%20showing%20a%20unified%20design%20interface%20that%20has%20copy%20editing%20layout%20controls%20and%20comment%20threads%20all%20visible%20in%20one%20window%20minimal%20desk%20setup%20with%20notebook%20and%20coffee&width=1000&height=560&seq=blog-integrated-real-v1&orientation=landscape",
        caption:
          "An integrated studio keeps copy, design, feedback, and export in one view — no switching required.",
      },
      { type: "heading", text: "What we built instead" },
      {
        type: "paragraph",
        text:
          "Easel was designed around a simple observation: the most painful part of creative production is not the creating. It is the coordinating. So we collapsed the stack. AI copy generation lives next to the layout canvas. Brand settings propagate automatically. Approval threads are pinned to the asset, not scattered across inboxes. Format switching reflows everything — copy, crops, spacing — with a single click. Export happens in the same panel, at platform-native resolutions, with no rework required.",
      },
      {
        type: "paragraph",
        text:
          "The result is not just faster. It is better. Because when your attention is not fractured across six tools, you can actually focus on the work. You can iterate without penalty. You can try three headlines instead of settling for the first one because switching back to the copy tool feels like too much effort. Integration is not a luxury feature. It is the foundation of good creative work.",
      },
      {
        type: "paragraph",
        text:
          "We built Easel this way because we lived the alternative. We were the team with six tabs open, losing track of which version was current. We were the team debating hex codes in Slack at eleven at night. We were the team that shipped work we knew could have been better — if only we had not run out of time fighting the tools. The switching tax is real. But it is also optional.",
      },
    ],
  },

  /* ── 6. DEFAULT PALETTES ──────────────────────────────────── */
  {
    slug: "the-politics-of-default-palettes",
    title: "Your design defaults are telling a story — make sure it is yours",
    excerpt:
      "Every design tool ships with default colors, fonts, and layouts. Those defaults are not neutral — they shape what feels possible before you make a single decision. Here is why we built brand configuration as a first-class feature, not an afterthought.",
    category: "Design Systems",
    readTime: "6 min read",
    date: "April 14, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=Ceramic%20bowls%20containing%20dried%20spices%20ground%20pigments%20and%20colored%20powders%20in%20various%20hues%20arranged%20on%20a%20rough%20wooden%20cutting%20board%20cooking%20and%20art%20supplies%20mixed%20together%20natural%20kitchen%20lighting&width=800&height=450&seq=blog-palettes-real-v1&orientation=landscape",
    author: "Design Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "Open any design tool and look at the default color palette. You will find a lot of blue. Some green, usually in the mint-to-emerald range. A touch of red for errors. And a sea of greys — cool, neutral, corporate greys that look equally at home in a bank app and a hospital interface. These defaults are not neutral. They encode assumptions about who will use the tool and what they will make with it.",
      },
      { type: "heading", text: "Defaults encode assumptions" },
      {
        type: "paragraph",
        text:
          "The default palette of a design tool is its unspoken manifesto. It says, without saying: this is what design looks like. This is what good taste looks like. This is who this tool is for. When every major platform defaults to cool corporate tones, it quietly tells independent studios, boutique agencies, and brand-driven teams that their visual language is an edge case. Something to be customized, not centered.",
      },
      {
        type: "quote",
        text:
          "A default is not a suggestion. It is an assumption made visible. And assumptions have power.",
      },
      { type: "heading", text: "Corporate neutrals and who they serve" },
      {
        type: "paragraph",
        text:
          "There is nothing wrong with blue. Blue is a beautiful color. But the dominance of cool neutrals in design tools reflects the dominance of a certain kind of client in the design economy: tech companies, financial services, healthcare systems. These are important sectors, but they are not the whole world. Culture, community, food, fashion, music, activism — these fields have their own visual vocabularies, and they are rarely reflected in the default settings of the tools they are expected to use.",
      },
      { type: "heading", text: "Brand configuration as architecture" },
      {
        type: "paragraph",
        text:
          "We built Easel's brand configuration system to be structural, not cosmetic. It is not a theme picker. It is the foundation that every template, every AI generation, and every export draws from. Your colors, typefaces, spacing rules, and voice tone are defined once and propagate everywhere — every asset, every campaign, every team member. The guardrails are invisible, but they are always there.",
      },
      { type: "heading", text: "What this means in practice" },
      {
        type: "paragraph",
        text:
          "When a designer opens Easel, they are not starting from a blank canvas hoping they remember the hex codes. They are starting from a system that already knows who the brand is. The right colors appear in the picker. The right fonts are loaded. The AI copy engine adjusts its tone to match. Format switching preserves brand settings automatically. The result is work that feels coherent without feeling templated — consistent without being boring.",
      },
      {
        type: "paragraph",
        text:
          "We know our defaults will not work for everyone. That is the point. The brand config system is designed to be replaced — to be overwritten with your identity, your palette, your voice. The default is just a starting point. But it is a starting point that says: your brand deserves to be the baseline, not the customization. Your visual language should be the path of least resistance, not something you have to fight the tool to achieve.",
      },
    ],
  },

  /* ── 7. NATIVE MAG ──────────────────────────────────────────── */
  {
    slug: "how-native-mag-ships-a-daily-issue",
    title: "How Field & Frame cut their campaign production from days to hours",
    excerpt:
      "Field & Frame runs a lean four-person creative team that ships daily campaign content. Their creative lead walked us through the systems, rituals, and standards that make that cadence possible without burning anyone out.",
    category: "Case Study",
    readTime: "11 min read",
    date: "April 7, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=A%20modern%20open-plan%20creative%20studio%20with%20rows%20of%20desks%20and%20glowing%20computer%20screens%20people%20working%20at%20their%20stations%20overhead%20lights%20mixed%20with%20screen%20glow%20deadline%20atmosphere%20candid%20office%20environment&width=800&height=450&seq=blog-field-frame-real-v1&orientation=landscape",
    author: "Priya Mehta",
    authorRole: "Content Lead, Field & Frame",
    body: [
      {
        type: "paragraph",
        text:
          "Field & Frame ships campaign content every single day. Not a single post. Not a newsletter. A full campaign pack — with a hero asset, a visual essay, a product feature, a quote card, and a closing CTA. They have done this for over eight hundred consecutive days. When we heard that cadence, we assumed they must have a massive team, a brutal culture, or some secret automation. The truth is more interesting: they have a system.",
      },
      { type: "heading", text: "The systems that make it possible" },
      {
        type: "paragraph",
        text:
          "Priya Mehta, Field & Frame's content lead, walked us through their operation. The team is lean: four full-time creatives, two designers, and a rotating cast of freelance writers and photographers. The daily cadence is not driven by hustle. It is driven by clarity. Every role has a single responsibility. Every day has a single shape. And every campaign follows a template that is flexible enough to surprise, rigid enough to ship.",
      },
      {
        type: "paragraph",
        text:
          "Their content management system is built around what Priya calls 'the skeleton' — a predefined structure for every campaign that includes the hero slot, the visual essay slot, the product feature, and the closing CTA. The skeleton does not dictate content. It dictates space. When a creative sits down in the morning, they are not starting from a blank page. They are filling a form that has been refined over hundreds of iterations.",
      },
      {
        type: "image",
        src: "https://readdy.ai/api/search-image?query=A%20content%20editor%20desk%20with%20printed%20article%20layouts%20spread%20out%20a%20laptop%20showing%20a%20content%20management%20calendar%20yellow%20highlighter%20pens%20sticky%20notes%20on%20the%20monitor%20edge%20coffee%20cup%20typical%20working%20journalist%20setup&width=1000&height=560&seq=blog-desk-real-v1&orientation=landscape",
        caption:
          "Field & Frame's campaign skeleton, refined over 800+ daily deliveries.",
      },
      { type: "heading", text: "The rituals" },
      {
        type: "paragraph",
        text:
          "The team starts every day with a fifteen-minute standup that is strictly timed. No updates on what anyone did yesterday. Only three questions: what is the hero asset, what is the visual essay, and what could go wrong. The standup ends when the timer ends, even if someone is mid-sentence. Priya calls it 'radical brevity' and says it is the most important meeting of the day.",
      },
      {
        type: "paragraph",
        text:
          "Every campaign is produced in the same three-hour window, from ten in the morning to one in the afternoon. The designers work in parallel on their assigned sections, using a shared component library that ensures visual consistency without limiting creative expression. By one o'clock, the campaign is assembled, proofed, and scheduled for publication at six.",
      },
      {
        type: "quote",
        text:
          "The discipline is not the enemy of creativity. It is the container that holds it. Without the skeleton, we would drown in possibility. With it, we can afford to take risks in the spaces that matter.",
        attribution: "Priya Mehta",
      },
      { type: "heading", text: "Stubborn standards" },
      {
        type: "paragraph",
        text:
          "What surprised us most was not the speed but the standards. Field & Frame has a list of non-negotiables that every campaign must meet, regardless of deadline pressure. The hero image must be original photography, never stock. The closing CTA must be written by a team member, never outsourced. The visual essay must include at least one image from a contributor outside the core team. These standards are not checked by a lead. They are checked by the team, collectively, in a five-minute review that happens before every campaign ships.",
      },
      {
        type: "list",
        items: [
          "Cover image: original photography only, no exceptions",
          "Closing CTA: written in-house, never outsourced",
          "Visual essay: minimum one contributor image from outside the core team",
          "Visual feature: minimum twelve images, curated as a sequence not a gallery",
          "Typography: body text never smaller than 16px, line height never tighter than 1.6",
        ],
      },
      {
        type: "paragraph",
        text:
          "We asked Priya if she ever worries about burning out the team. She said the opposite: the system protects them. 'When the structure is clear, the work is finite. You know when you are done. You know what good looks like. The anxiety comes from ambiguity, not from volume.' It is a philosophy we have taken to heart at Easel. Speed without clarity is chaos. Speed with clarity is craft.",
      },
      {
        type: "paragraph",
        text:
          "Field & Frame uses Easel for their campaign pipeline — the Instagram carousels, email headers, and promotional banners that extend each campaign into the platforms where their audience actually lives. Priya says the integration saved them two hours a day. But more importantly, it let her designers focus on the campaign itself, while the platform handled the derivatives. 'The campaign is the art. The social assets are the distribution. We needed a tool that understood the difference.'",
      },
    ],
  },

  /* ── 8. VERSION HISTORY ────────────────────────────────────── */
  {
    slug: "version-history-is-self-care",
    title: "Version history is self-care",
    excerpt:
      "The ability to undo is not a luxury — it is a psychological safety net. We talk to creative teams about the terror of overwriting good work, and why we believe every save should create a recoverable moment in time.",
    category: "Product Philosophy",
    readTime: "4 min read",
    date: "March 30, 2026",
    featured: false,
    coverImage:
      "https://readdy.ai/api/search-image?query=Hands%20holding%20and%20comparing%20two%20printed%20design%20mockups%20with%20visible%20differences%20red%20pen%20correction%20marks%20on%20the%20paper%20wooden%20desk%20surface%20creative%20revision%20process%20close-up%20of%20the%20comparison&width=800&height=450&seq=blog-version-real-v1&orientation=landscape",
    author: "Product Team",
    authorRole: "Easel",
    body: [
      {
        type: "paragraph",
        text:
          "There is a specific kind of dread that every creative person knows. It happens at 2 AM, after hours of iteration, when you make one final adjustment — a color shift, a type resize, a crop — and something breaks. The balance is gone. The magic that was there an hour ago has evaporated. And you cannot get it back because you overwrote the file. You saved the new version on top of the old one, and now the old one is gone. Forever.",
      },
      { type: "heading", text: "The terror of overwriting" },
      {
        type: "paragraph",
        text:
          "We have interviewed dozens of designers, writers, photographers, and art directors about their worst professional moments. The stories vary, but a surprising number of them involve losing work. Not to a crashed hard drive or a corrupted file — those are tragedies of technology. But to a simple overwrite. To a moment of inattention, a reflexive Command-S, a trust in undo that turned out to be misplaced.",
      },
      {
        type: "quote",
        text:
          "I once spent six hours on a headline treatment, found the perfect weight and tracking, and then accidentally pasted a client brief over the artboard. I still think about that headline.",
        attribution: "Senior Designer, Independent Studio",
      },
      { type: "heading", text: "Psychological safety in creative tools" },
      {
        type: "paragraph",
        text:
          "Version history is not just a technical feature. It is a psychological safety net. It changes how you work. When you know that every state is recoverable, you take risks. You experiment. You push further because the fear of losing something good no longer holds you back. The undo stack becomes a net, not a trapdoor.",
      },
      {
        type: "paragraph",
        text:
          "We built Easel's version history system with this psychology in mind. Every save creates a named, timestamped, recoverable moment. You can see the evolution of your work as a timeline. You can compare versions side by side. You can branch — take an older version in a new direction without losing the current one. And you can name versions, so your history reads like a story instead of a log file.",
      },
      { type: "heading", text: "Every save is a recoverable moment" },
      {
        type: "paragraph",
        text:
          "The implementation is simple on the surface and complex underneath. Every version is stored as a diff, not a copy, which keeps storage efficient even for large campaigns with hundreds of assets. The timeline is indexed for instant retrieval. And the comparison view uses a custom diffing algorithm that highlights what changed — color, type, layout, copy — in a way that is readable, not just accurate.",
      },
      {
        type: "paragraph",
        text:
          "But the real value is not in the technology. It is in the feeling. The feeling of safety. The feeling that your tool has your back. That you can explore without penalty, iterate without fear, and create without the low-grade anxiety that comes from knowing a single mistake could cost you hours of work.",
      },
      {
        type: "paragraph",
        text:
          "We call version history a self-care feature because that is how our users describe it. Not as a nice-to-have. Not as enterprise functionality. As something that makes their workday less stressful. Something that lets them sleep better. Something that protects not just their files, but their creative confidence. And in a world where creative work is already under enough pressure, that protection matters.",
      },
    ],
  },
];

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export function getRelatedArticles(currentSlug: string, count = 3): Article[] {
  return ARTICLES.filter((a) => a.slug !== currentSlug).slice(0, count);
}