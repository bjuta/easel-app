import { Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Menu,
  X,
  Sparkles,
  Heart,
  Compass,
  Users,
  Zap,
  Feather,
  Globe,
  PenTool,
  Quote,
} from "lucide-react";
import ThemeToggle from "@/components/feature/ThemeToggle";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import { usePageSections, getSectionData } from "@/hooks/useCMS";

/* =====================================================================
   ABOUT PAGE — Dark premium aesthetic. Philosophy-first storytelling.
   ===================================================================== */

function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${className} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  NAV                                                               */
/* ------------------------------------------------------------------ */

function AboutNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/90 dark:bg-[#1D1D2C]/90 backdrop-blur-xl border-b border-wk-line dark:border-white/5"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo dark />

          <div className="hidden md:flex items-center gap-8">
            <Link
              to="/"
              className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
            >
              Home
            </Link>
            <Link
              to="/features"
              className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/blog"
              className="text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
            >
              Blog
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/auth?mode=login"
              className="text-sm font-inter font-medium text-wk-ink/70 dark:text-white/60 hover:text-wk-ink dark:hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 flex items-center justify-center text-wk-ink dark:text-white cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white/95 dark:bg-[#1D1D2C]/95 backdrop-blur-xl border-b border-wk-line dark:border-white/10 px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors py-2"
          >
            Home
          </Link>
          <Link
            to="/features"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors py-2"
          >
            Features
          </Link>
          <Link
            to="/pricing"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors py-2"
          >
            Pricing
          </Link>
          <Link
            to="/blog"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors py-2"
          >
            Blog
          </Link>
          <div className="pt-2 border-t border-wk-line dark:border-white/10 flex flex-col gap-2">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm font-inter text-wk-meta-grey dark:text-white/50">Theme</span>
              <ThemeToggle />
            </div>
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-inter font-medium text-wk-ink dark:text-white py-2"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  HERO                                                              */
/* ------------------------------------------------------------------ */

function AboutHero({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const badge = (cmsData?.badge as string) || "Our Story";
  const subheadline = (cmsData?.subheadline as string) || "Easel was built for the teams who stay up late getting the headline right. Who argue about kerning in group chats. Who believe that a single post can carry an entire movement.";
  return (
    <section className="relative min-h-[92vh] flex items-end overflow-hidden bg-wk-paper dark:bg-[#1D1D2C]">
      <div className="absolute inset-0">
        <img
          src="https://readdy.ai/api/search-image?query=Interior%20of%20a%20modern%20creative%20agency%20workspace%20with%20open%20floor%20plan%20several%20people%20working%20at%20desks%20with%20large%20monitors%20displaying%20design%20software%20concrete%20floors%20potted%20plants%20near%20floor-to-ceiling%20windows%20natural%20daylight%20filling%20the%20room%20candid%20office%20environment%20shot&width=1600&height=1000&seq=about-hero-real-v1&orientation=landscape"
          alt="Modern creative agency workspace with people working at desks with large monitors and natural daylight from floor-to-ceiling windows"
          className="w-full h-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-wk-paper via-wk-paper/70 to-wk-paper/30 dark:from-[#2a1810] dark:via-[#2a1810]/70 dark:to-[#2a1810]/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-wk-paper/80 via-transparent to-wk-paper/40 dark:from-[#2a1810]/80 dark:via-transparent dark:to-[#2a1810]/40" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 w-full pt-32 pb-20 md:pb-28">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-8">
            <Sparkles className="w-3.5 h-3.5 text-[#c45d3a]" />
            <span className="text-xs font-inter font-medium text-[#c45d3a] tracking-wide">
              {badge}
            </span>
          </div>

          <h1 className="font-garamond text-4xl md:text-5xl lg:text-6xl font-semibold text-wk-ink dark:text-white leading-[1.08] tracking-tight mb-8">
            Great creative work deserves tools
            <br />
            <span className="text-[#c45d3a]">that match the ambition behind it.</span>
          </h1>

          <p className="text-base md:text-lg text-wk-meta-grey/80 dark:text-white/50 leading-relaxed max-w-xl font-inter mb-10">
            For the teams who stay up late getting the headline right. Who argue about kerning in group chats. Who believe a single post can carry an entire campaign — and that the tools shouldn't get in the way.
          </p>

          <div className="flex items-center gap-6">
            <div className="h-px flex-1 bg-wk-line/60 dark:bg-white/10" />
            <span className="text-xs font-inter text-wk-meta-grey/60 dark:text-white/30 tracking-widest uppercase">
              Scroll to read our story
            </span>
            <div className="h-px flex-1 bg-wk-line/60 dark:bg-white/10" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  THE PROBLEM                                                        */
/* ------------------------------------------------------------------ */

function TheProblemSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const title = (cmsData?.title as string) || "Creative teams were drowning in the wrong kind of work";
  const paragraphs = (cmsData?.paragraphs as string[]) || [
    "We watched brilliant writers open five apps to publish one asset. We saw designers copy-paste headlines into design frames at 2 AM because the copy tool and the layout tool refused to talk to each other. We heard editors beg for something — anything — that understood the difference between a product announcement and a brand manifesto, not just as categories but as completely different creative modes.",
    "The existing tools were built for one thing at a time. Write here. Design there. Review somewhere else. Export in yet another place. None of them understood that creative work isn't a linear assembly line — it's a conversation between words and images, between the person making and the person approving, between the idea and the format it lands in.",
    "So we built the studio we wished we had.",
  ];
  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-20 md:py-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <ScrollReveal>
            <div>
              <span className="wk-label mb-4 block">The moment we saw</span>
              <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-6">
                {title}
              </h2>
              <div className="space-y-5">
                {paragraphs.map((p, i) => (
                  <p key={i} className={`text-base leading-relaxed font-inter ${i === paragraphs.length - 1 ? "text-wk-meta-grey dark:text-white/70 font-medium" : "text-wk-meta-grey/80 dark:text-white/35"}`}>
                    {p}
                  </p>
                ))}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={150}>
            <div className="relative">
              <div className="rounded-2xl overflow-hidden border border-wk-line/60 dark:border-white/5">
                <img
                  src="https://readdy.ai/api/search-image?query=Overhead%20view%20of%20a%20whiteboard%20meeting%20room%20table%20covered%20with%20colorful%20sticky%20notes%20arranged%20in%20clusters%20marker%20pens%20open%20notebooks%20with%20handwritten%20sketches%20coffee%20cups%20a%20tablet%20showing%20a%20wireframe%20collaborative%20planning%20session&width=800&height=600&seq=about-brainstorm-real-v1&orientation=landscape"
                  alt="Overhead view of a meeting table covered with colorful sticky notes, notebooks with handwritten sketches, and a tablet showing a wireframe"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-white dark:bg-[#1D1D2C] rounded-xl border border-wk-line/60 dark:border-white/5 p-4 max-w-[220px] hidden md:block">
                <p className="text-sm font-garamond text-wk-meta-grey dark:text-white/70 leading-snug italic">
                  &ldquo;The best creative work happens in the space between tools — we
                  wanted to close that gap.&rdquo;
                </p>
                <p className="text-[11px] font-inter text-wk-meta-grey/50 dark:text-white/25 mt-2">
                  — Founding principle, 2023
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  PHILOSOPHY                                                         */
/* ------------------------------------------------------------------ */

function PhilosophySection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const cmsPillars = (cmsData?.pillars as Array<{ icon: string; title: string; description: string }>) || [];
  const sectionTitle = (cmsData?.sectionTitle as string) || "Four principles that shape every pixel";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "Easel is not a feature list. It is a point of view about how creative work should feel.";

  const iconMap: Record<string, React.ReactNode> = {
    feather: <Feather className="w-5 h-5 text-[#c45d3a]" />,
    compass: <Compass className="w-5 h-5 text-[#d4a853]" />,
    users: <Users className="w-5 h-5 text-[#b8522f]" />,
    zap: <Zap className="w-5 h-5 text-[#c45d3a]" />,
  };

  const defaultPillars = [
    {
      icon: <Feather className="w-5 h-5 text-[#c45d3a]" />,
      title: "Editorial first",
      desc: "Every feature starts with the question: does this help someone write a better headline? Design a more honest layout? Tell a truer story? If the answer is no, we don't build it.",
    },
    {
      icon: <Compass className="w-5 h-5 text-[#d4a853]" />,
      title: "Context-aware",
      desc: "A product launch and a brand manifesto are not the same thing. Our tools understand the difference — different copy cadences, different visual rhythms, different calls to action.",
    },
    {
      icon: <Users className="w-5 h-5 text-[#b8522f]" />,
      title: "Collaboration as craft",
      desc: "The best work is reviewed, debated, refined. Approval workflows are not bureaucracy — they are how good taste gets sharpened by many eyes without losing momentum.",
    },
    {
      icon: <Zap className="w-5 h-5 text-[#c45d3a]" />,
      title: "Speed without sacrifice",
      desc: "AI should not replace judgment. It should remove the mechanical drudgery — the reformatting, the re-cropping, the re-typing — so humans have more energy for the decisions that actually matter.",
    },
  ];

  const pillars = cmsPillars.length > 0
    ? cmsPillars.map((p) => ({
        icon: iconMap[p.icon] || <Feather className="w-5 h-5 text-[#c45d3a]" />,
        title: p.title,
        desc: p.description,
      }))
    : defaultPillars;

  return (
    <section className="bg-wk-paper-warm dark:bg-[#1D1D2C] py-20 md:py-32 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-4 block">What we believe</span>
            <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              {sectionTitle}
            </h2>
            <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
              {sectionSubtitle}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {pillars.map((p, idx) => (
            <ScrollReveal key={p.title} delay={idx * 100}>
              <div className="bg-white dark:bg-white/[0.02] rounded-2xl border border-wk-line/60 dark:border-white/5 p-7 md:p-8 hover:border-[#c45d3a]/15 hover:bg-white/80 dark:hover:bg-white/[0.03] transition-all duration-300 group">
                <div className="w-10 h-10 rounded-xl bg-[#c45d3a]/8 flex items-center justify-center mb-5 group-hover:bg-[#c45d3a]/12 transition-colors">
                  {p.icon}
                </div>
                <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white mb-3">
                  {p.title}
                </h3>
                <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
                  {p.desc}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  THE CRAFT                                                          */
/* ------------------------------------------------------------------ */

function CraftSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const title = (cmsData?.title as string) || "We sweat the details so you don't have to.";
  const cmsParagraphs = (cmsData?.paragraphs as string[]) || [];
  const cmsStats = (cmsData?.stats as Array<{ num: string; label: string }>) || [];

  const defaultParagraphs = [
    "Every animation timing was debated across three time zones. Every default color palette was tested against real brand identities in production. The AI was trained on editorial-grade writing — the kind of language that makes someone stop scrolling and actually read — not on generic marketing copy.",
    "We built the Strategy Panel because we believe judgment should be amplified, not outsourced. We built version history because we know the first idea is rarely the best one. We made approvals shareable by link because great feedback often comes from people outside your organization — and those people shouldn't need to create an account to have an opinion.",
  ];

  const defaultStats = [
    { num: "140+", label: "Animation timing reviews" },
    { num: "48", label: "Brand palettes tested" },
    { num: "12K+", label: "Copy samples for AI training" },
    { num: "0", label: "Shortcuts on taste" },
  ];

  const paragraphs = cmsParagraphs.length > 0 ? cmsParagraphs : defaultParagraphs;
  const stats = cmsStats.length > 0 ? cmsStats : defaultStats;

  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-20 md:py-32 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <ScrollReveal>
            <div className="order-2 lg:order-1">
              <div className="rounded-2xl overflow-hidden border border-wk-line/60 dark:border-white/5">
                <img
                  src="https://readdy.ai/api/search-image?query=Close-up%20of%20hands%20feeding%20white%20paper%20sheets%20into%20a%20modern%20digital%20printing%20press%20machine%20sharp%20focus%20on%20the%20paper%20path%20and%20mechanical%20rollers%20clean%20industrial%20workspace%20bright%20even%20lighting%20showing%20the%20production%20process%20in%20detail&width=800&height=600&seq=about-craft-real-v1&orientation=landscape"
                  alt="Close-up of hands feeding paper sheets into a modern digital printing press machine in a clean industrial workspace"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={150}>
            <div className="order-1 lg:order-2">
              <span className="wk-label mb-4 block">The craft</span>
              <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-6">
                {title.split(" so ")[0] || title}
                <br />
                <span className="text-[#c45d3a]">{title.includes(" so ") ? "so " + title.split(" so ")[1] : "so you don't have to."}</span>
              </h2>
              <div className="space-y-5">
                {paragraphs.map((p, i) => (
                  <p key={i} className="text-base text-wk-meta-grey/70 dark:text-white/40 leading-relaxed font-inter">
                    {p}
                  </p>
                ))}
              </div>

              <div className="mt-10 grid grid-cols-2 gap-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="border-l-2 border-[#c45d3a]/40 pl-4">
                    <div className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white mb-1">
                      {stat.num}
                    </div>
                    <div className="text-xs font-inter text-wk-meta-grey/60 dark:text-white/25">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  VOICES                                                             */
/* ------------------------------------------------------------------ */

function VoicesSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const sectionTitle = (cmsData?.sectionTitle as string) || "The people who use Easel";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "We do not speak for the community. We listen to it. Here is what they say about the work they make inside the studio.";
  const cmsQuotes = (cmsData?.quotes as Array<{ quote: string; name: string; role: string }>) || [];

  const defaultVoices = [
    { quote: "Easel understands that a product announcement and a brand manifesto are not the same thing. The AI writes differently for each. That is the difference between a tool and a partner.", name: "Jordan Chen", role: "Creative Director, Pattern Studio" },
    { quote: "We used to lose half our week to formatting. Now we spend that time on the work that actually matters — the story, the angle, the voice. The studio handles the rest.", name: "Sam Rivera", role: "Head of Brand, Arc & Line" },
    { quote: "The approval workflow changed how our team communicates. Instead of scattered Slack threads and lost feedback, everything lives in one thread, attached to the actual asset.", name: "Priya Mehta", role: "Content Lead, Field & Frame" },
    { quote: "I am a designer who cares about type. Easel does not fight me on fonts. It lets me set the rules and then gets out of the way. That respect for craft is rare.", name: "Kai Nakamura", role: "Independent Designer" },
    { quote: "As a lean creative team, we need to move fast without looking rushed. Easel lets us publish daily with the polish of a monthly magazine.", name: "Lena Osei", role: "Editor, Half Letter Press" },
    { quote: "The Strategy Panel taught our junior writers what strong copy looks like. It is not just generating text — it is teaching taste.", name: "Marcus Webb", role: "Content Lead, Index Creative" },
  ];

  const voices = cmsQuotes.length > 0 ? cmsQuotes : defaultVoices;

  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-20 md:py-32 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-4 block">Voices</span>
            <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              {sectionTitle}
            </h2>
            <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
              {sectionSubtitle}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {voices.map((v, idx) => (
            <ScrollReveal key={v.name} delay={idx * 80}>
              <div className="bg-white dark:bg-white/[0.02] rounded-2xl border border-wk-line/60 dark:border-white/5 p-7 flex flex-col hover:border-[#c45d3a]/10 transition-all duration-300 h-full">
                <Quote className="w-6 h-6 text-[#c45d3a]/25 mb-4" />
                <p className="text-sm text-wk-meta-grey/70 dark:text-white/40 leading-relaxed font-inter mb-6 flex-1">
                  &ldquo;{v.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/5 flex items-center justify-center">
                    <span className="text-xs font-inter font-semibold text-wk-meta-grey/70 dark:text-white/40">
                      {v.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-inter font-medium text-wk-ink dark:text-white">
                      {v.name}
                    </p>
                    <p className="text-xs text-wk-meta-grey/60 dark:text-white/25 font-inter">
                      {v.role}
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  VALUES                                                             */
/* ------------------------------------------------------------------ */

function ValuesSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const cmsValues = (cmsData?.values as Array<{ icon: string; title: string; description: string }>) || [];
  const sectionTitle = (cmsData?.sectionTitle as string) || "What we stand for";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "These are not marketing statements. They are the criteria we use when deciding what to build, what to ship, and what to say no to.";

  const iconMap: Record<string, React.ReactNode> = {
    globe: <Globe className="w-5 h-5 text-[#c45d3a]" />,
    heart: <Heart className="w-5 h-5 text-[#b8522f]" />,
    "pen-tool": <PenTool className="w-5 h-5 text-[#d4a853]" />,
    users: <Users className="w-5 h-5 text-[#c45d3a]" />,
  };

  const defaultValues = [
    {
      icon: <Globe className="w-5 h-5 text-[#c45d3a]" />,
      title: "Built for creative teams, not for the valley",
      desc: "Our defaults, our templates, and our language models were built for the people who actually make things — designers, writers, art directors, brand leads. Not for the people who optimize click-through rates on banner ads.",
    },
    {
      icon: <Heart className="w-5 h-5 text-[#b8522f]" />,
      title: "Care is a feature",
      desc: "Accessibility, readable type, respectful defaults, and ethical AI use are not checkboxes for us. They are woven into the foundation of every screen we ship. If it doesn't work for everyone, it doesn't ship.",
    },
    {
      icon: <PenTool className="w-5 h-5 text-[#d4a853]" />,
      title: "The tool shapes the work",
      desc: "Every tool makes some things easy and other things hard. We design ours to make on-brand, well-crafted work the path of least resistance — and off-brand, sloppy work feel like swimming upstream.",
    },
    {
      icon: <Users className="w-5 h-5 text-[#c45d3a]" />,
      title: "Community over conversion",
      desc: "We measure success by the quality of work our users publish, not by how quickly they click a paywall. Our free tier is genuinely usable because we trust the product to sell itself — and because good tools should be available to people who are just starting out.",
    },
  ];

  const values = cmsValues.length > 0
    ? cmsValues.map((v) => ({
        icon: iconMap[v.icon] || <Globe className="w-5 h-5 text-[#c45d3a]" />,
        title: v.title,
        desc: v.description,
      }))
    : defaultValues;

  return (
    <section className="bg-wk-paper-warm dark:bg-[#1D1D2C] py-20 md:py-32 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
          <ScrollReveal>
            <div className="lg:sticky lg:top-28">
              <span className="wk-label mb-4 block">Our values</span>
              <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-6">
                {sectionTitle}
              </h2>
              <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
                {sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="space-y-5">
            {values.map((v, i) => (
              <ScrollReveal key={v.title} delay={i * 100}>
                <div className="bg-white dark:bg-white/[0.02] rounded-2xl border border-wk-line/60 dark:border-white/5 p-6 md:p-7 hover:border-[#c45d3a]/10 transition-all duration-300">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#c45d3a]/8 flex items-center justify-center shrink-0">
                      {v.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-[10px] font-inter font-bold text-wk-meta-grey/50 dark:text-white/20 uppercase tracking-wider">
                          0{i + 1}
                        </span>
                        <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white">
                          {v.title}
                        </h3>
                      </div>
                      <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
                        {v.desc}
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  CTA                                                                */
/* ------------------------------------------------------------------ */

function AboutCTA({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const headline = (cmsData?.headline as string) || "Your ideas deserve better tools.";
  const subheadline = (cmsData?.subheadline as string) || "Solo creative or team of twenty. Easel helps you tell stories that land — beautifully, consistently, at the speed your audience expects.";
  const primaryCta = (cmsData?.primaryCta as string) || "Start your free trial";
  const secondaryCta = (cmsData?.secondaryCta as string) || "Explore features";
  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-20 md:py-28 border-t border-wk-line/60 dark:border-white/5">
      <ScrollReveal>
        <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
          <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white leading-tight mb-5">
            {headline}
          </h2>
          <p className="text-base text-wk-meta-grey/70 dark:text-white/40 leading-relaxed mb-10 max-w-lg mx-auto font-inter">
            {subheadline}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              {primaryCta}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/features"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white dark:bg-white/[0.05] text-wk-ink dark:text-white border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
            >
              {secondaryCta}
            </Link>
          </div>
          <p className="text-xs text-wk-meta-grey/50 dark:text-white/15 font-inter mt-6">
            No credit card required. 14 days free. Cancel anytime.
          </p>
        </div>
      </ScrollReveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  FOOTER                                                             */
/* ------------------------------------------------------------------ */

function AboutFooter() {
  return (
    <footer className="bg-wk-paper dark:bg-[#1D1D2C] border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <SiteLogo dark />
            </div>
            <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter leading-relaxed mb-5 max-w-xs">
              The content studio for people who actually make things. AI-powered, brand-guarded, built so your work looks like you — not like a template.
            </p>
          </div>

          <div>
            <h4 className="text-[11px] font-inter font-semibold text-wk-meta-grey dark:text-white/40 uppercase tracking-wider mb-4">
              Product
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: "Features", href: "/features" },
                { label: "Pricing", href: "/pricing" },
                { label: "Content Studio", href: "/studio" },
                { label: "Campaign Packs", href: "/studio/campaigns" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter hover:text-wk-meta-grey dark:hover:text-white/50 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-inter font-semibold text-wk-meta-grey dark:text-white/40 uppercase tracking-wider mb-4">
              Company
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: "About", href: "/about" },
                { label: "Blog", href: "/blog" },
                { label: "Careers", href: "/careers" },
                { label: "Press", href: "/press" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter hover:text-wk-meta-grey dark:hover:text-white/50 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-inter font-semibold text-wk-meta-grey dark:text-white/40 uppercase tracking-wider mb-4">
              Support
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: "Help Center", href: "/support" },
                { label: "Contact Us", href: "/support" },
                { label: "Privacy Policy", href: "/privacy-policy" },
                { label: "Terms of Service", href: "/terms-of-service" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter hover:text-wk-meta-grey dark:hover:text-white/50 transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-wk-line/60 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-wk-meta-grey/50 dark:text-white/15 font-inter">
            &copy; {new Date().getFullYear()} Easel. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a
              href="#"
              className="text-wk-meta-grey/40 dark:text-white/15 hover:text-wk-meta-grey dark:hover:text-white/30 transition-colors"
              aria-label="Twitter"
            >
              <i className="ri-twitter-x-line text-base w-5 h-5 flex items-center justify-center" />
            </a>
            <a
              href="#"
              className="text-wk-meta-grey/40 dark:text-white/15 hover:text-wk-meta-grey dark:hover:text-white/30 transition-colors"
              aria-label="Instagram"
            >
              <i className="ri-instagram-line text-base w-5 h-5 flex items-center justify-center" />
            </a>
            <a
              href="#"
              className="text-wk-meta-grey/40 dark:text-white/15 hover:text-wk-meta-grey dark:hover:text-white/30 transition-colors"
              aria-label="LinkedIn"
            >
              <i className="ri-linkedin-line text-base w-5 h-5 flex items-center justify-center" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function AboutPage() {
  const { sections } = usePageSections("about");

  const heroData = getSectionData(sections, "hero");
  const problemData = getSectionData(sections, "problem");
  const philosophyData = getSectionData(sections, "philosophy");
  const craftData = getSectionData(sections, "craft");
  const voicesData = getSectionData(sections, "voices");
  const valuesData = getSectionData(sections, "values");
  const ctaData = getSectionData(sections, "cta");

  return (
    <>
      <SiteMeta pageTitle="About" pageDescription="Easel was built for teams who stay up late getting the headline right. The editorial content studio for modern creative teams." />
    <div className="min-h-screen bg-wk-paper dark:bg-[#1D1D2C] font-inter animate-page-enter">
      <AboutNav />
      <AboutHero cmsData={heroData} />
      <TheProblemSection cmsData={problemData} />
      <PhilosophySection cmsData={philosophyData} />
      <CraftSection cmsData={craftData} />
      <VoicesSection cmsData={voicesData} />
      <ValuesSection cmsData={valuesData} />
      <AboutCTA cmsData={ctaData} />
      <AboutFooter />
    </div>
    </>
  );
}