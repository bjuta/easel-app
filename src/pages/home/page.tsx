import { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Play,
  Menu,
  X,
  Sparkles,
  Palette,
  Layers,
  Zap,
  CheckCircle2,
  BarChart3,
  Users,
  Lock,
  PenTool,
  Image,
  BookOpen,
  Share2,
  ChevronDown,
  Star,
  Mail,
  ArrowUpRight,
  MessageSquare,
  Wand2,
  Clock,
  Target,
  GitCompare,
  Bell,
  Download,
  TrendingUp,
} from "lucide-react";
import ThemeToggle from "@/components/feature/ThemeToggle";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import PublicNav from "@/components/feature/PublicNav";
import PublicFooter from "@/components/feature/PublicFooter";
import AnimatedStudioPreview from "./components/AnimatedStudioPreview";
import DemoModal from "./components/DemoModal";
import FeatureDemoViewer from "./components/FeatureDemoViewer";
import InteractiveDemoModal from "./components/InteractiveDemoModal";
import { usePageSections, getSectionData } from "@/hooks/useCMS";

/* ================================================================
   SCROLL REVEAL HOOK
   ================================================================ */
function useScrollReveal(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, visible };
}

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, visible } = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${className} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ================================================================
   ICON HELPER — Maps CMS icon names to Lucide components
   ================================================================ */
function iconFromName(name: string, className = "w-5 h-5"): React.ReactNode {
  const icons: Record<string, React.ReactNode> = {
    "pen-tool": <PenTool className={className} />,
    "target": <Target className={className} />,
    "palette": <Palette className={className} />,
    "layers": <Layers className={className} />,
    "image": <Image className={className} />,
    "book-open": <BookOpen className={className} />,
    "users": <Users className={className} />,
    "git-compare": <GitCompare className={className} />,
    "clock": <Clock className={className} />,
    "trending-up": <TrendingUp className={className} />,
    "bar-chart-3": <BarChart3 className={className} />,
    "check-circle-2": <CheckCircle2 className={className} />,
    "zap": <Zap className={className} />,
    "lock": <Lock className={className} />,
    "download": <Download className={className} />,
    "sparkles": <Sparkles className={className} />,
    "star": <Star className={className} />,
  };
  return icons[name] || <Sparkles className={className} />;
}

/* ================================================================
   NAVBAR — now uses shared PublicNav (read from CMS)
   ================================================================ */

/* ================================================================
   HERO — Dark cinematic with animated stats
   ================================================================ */
function HeroSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [demoOpen, setDemoOpen] = useState(false);
  const [interactiveOpen, setInteractiveOpen] = useState(false);
  const [count1, setCount1] = useState(0);
  const [count2, setCount2] = useState(0);
  const [count3, setCount3] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroVisible, setHeroVisible] = useState(false);

  const badge = (cmsData?.badge as string) || "AI Strategy & Team Approvals — Now Live";
  const headline = (cmsData?.headline as string) || "Your brand runs on";
  const headlineAccent = (cmsData?.headlineAccent as string) || "too many tools.";
  const subheadline = (cmsData?.subheadline as string) || "Easel puts copy, design, review, and export in a single studio. So your team stops juggling tabs and starts shipping work they are actually proud of.";
  const primaryCta = (cmsData?.primaryCta as string) || "Start free trial";
  const secondaryCta = (cmsData?.secondaryCta as string) || "Watch demo";
  const tertiaryCta = (cmsData?.tertiaryCta as string) || "Try it now";
  const cmsStats = (cmsData?.stats as Array<{ value: string; label: string }>) || [];

  const stat1 = cmsStats[0] || { value: "70%", label: "Faster production" };
  const stat2 = cmsStats[1] || { value: "4x", label: "More assets shipped" };
  const stat3 = cmsStats[2] || { value: "12K+", label: "Creators trust us" };

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHeroVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!heroVisible) return;
    const d1 = setInterval(() => setCount1((c) => (c < 70 ? c + 1 : 70)), 20);
    const d2 = setInterval(() => setCount2((c) => (c < 4 ? c + 1 : 4)), 400);
    const d3 = setInterval(() => setCount3((c) => (c < 12 ? c + 1 : 12)), 150);
    return () => {
      clearInterval(d1);
      clearInterval(d2);
      clearInterval(d3);
    };
  }, [heroVisible]);

  return (
    <section
      ref={heroRef}
      className="relative min-h-screen flex items-center overflow-hidden bg-wk-paper dark:bg-wk-plum"
    >
      {/* Animated background */}
      <div className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, var(--wk-green) 1px, transparent 0)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute top-0 right-0 w-[60%] h-full opacity-15 pointer-events-none">
        <div className="absolute top-[10%] right-[15%] w-[500px] h-[500px] rounded-full bg-wk-green/20 dark:bg-wk-green/15 blur-[150px] animate-pulse" />
        <div className="absolute bottom-[20%] right-[5%] w-[400px] h-[400px] rounded-full bg-wk-lime/10 blur-[120px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 w-full pt-28 pb-16 md:pt-32 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-wk-green/12 dark:bg-wk-green/10 dark:bg-wk-green/8 border border-wk-green/15 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-wk-green" />
              <span className="text-xs font-inter font-medium text-wk-green/80">
                {badge}
              </span>
            </div>
            <h1 className="font-garamond text-4xl md:text-5xl lg:text-[64px] font-semibold text-wk-ink dark:text-white leading-[1.05] tracking-tight mb-6">
              {headline}
              <br />
              <span className="text-wk-green">{headlineAccent}</span>
            </h1>
            <p className="text-base md:text-lg text-wk-meta-grey/80 dark:text-white/35 leading-relaxed mb-10 max-w-md">
              {subheadline}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-12">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-wk-green text-wk-ink rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                {primaryCta}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={() => setDemoOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 text-wk-ink dark:text-white rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {secondaryCta}
                </button>
                <button
                  onClick={() => setInteractiveOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-wk-green/12 dark:bg-wk-green/10 dark:bg-wk-green/8 border border-wk-green/15 text-wk-green rounded-lg text-sm font-inter font-medium hover:bg-wk-green/12 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Wand2 className="w-4 h-4" />
                  {tertiaryCta}
                </button>
              </div>
            </div>

            {/* Animated stats */}
            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-wk-line/60 dark:border-white/5">
              <div>
                <p className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white mb-1">
                  {count1}%
                </p>
                <p className="text-xs text-wk-meta-grey/70 dark:text-white/30 font-inter">
                  {stat1.label}
                </p>
              </div>
              <div>
                <p className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white mb-1">
                  {count2}x
                </p>
                <p className="text-xs text-wk-meta-grey/70 dark:text-white/30 font-inter">
                  {stat2.label}
                </p>
              </div>
              <div>
                <p className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white mb-1">
                  {count3}K+
                </p>
                <p className="text-xs text-wk-meta-grey/70 dark:text-white/30 font-inter">
                  {stat3.label}
                </p>
              </div>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <AnimatedStudioPreview />
          </div>
        </div>
      </div>

      <DemoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      <InteractiveDemoModal
        open={interactiveOpen}
        onClose={() => setInteractiveOpen(false)}
      />
    </section>
  );
}

/* ================================================================
   LOGO BAR
   ================================================================ */
function LogoBar({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const label = (cmsData?.label as string) || "Trusted by creative teams at";
  const logos = (cmsData?.logos as string[]) || [
    "Pattern Studio",
    "Arc & Line",
    "Field & Frame",
    "Common Form",
    "Half Letter Press",
    "Index Creative",
  ];
  return (
    <section className="bg-wk-paper dark:bg-wk-soft-black border-y border-wk-line/60 dark:border-white/5 py-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <p className="text-center text-[11px] font-inter font-semibold text-wk-meta-grey/50 dark:text-white/20 uppercase tracking-widest mb-6">
          {label}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
          {logos.map((name) => (
            <span
              key={name}
              className="text-sm font-garamond font-semibold text-wk-meta-grey/40 dark:text-white/15 hover:text-wk-meta-grey dark:text-white/40 transition-colors cursor-default"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   STORYTELLING FEATURES — Interactive hover cards
   ================================================================ */
function FeaturesSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [activeFeature, setActiveFeature] = useState(0);

  const sectionTitle = (cmsData?.sectionTitle as string) || "What you get when you stop switching tabs.";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "Every capability your content team needs — copy, design, crops, approvals, exports — lives in one studio. No integrations, no context switching, no \"which folder did I save that in.\"";

  const cmsFeatures = (cmsData?.features as Array<{
    icon: string;
    title: string;
    description: string;
    stat: string;
    statLabel: string;
    color: string;
  }>) || [];

  const defaultFeatures = [
    {
      icon: <PenTool className="w-5 h-5" />,
      title: "AI Copy Generation",
      description:
        "Generate headlines, sublines, CTAs, and ranked list copy in one click. Context-aware prompts that sound editorial — never robotic.",
      stat: "3 min",
      statLabel: "per asset vs. 45 min manually",
      color: "var(--wk-green)",
    },
    {
      icon: <Target className="w-5 h-5" />,
      title: "AI Strategy Panel",
      description:
        "Your built-in creative director. Scores copy on tone, length, and engagement — then suggests concrete rewrites you can apply instantly.",
      stat: "92%",
      statLabel: "average engagement score",
      color: "var(--wk-lime)",
    },
    {
      icon: <Palette className="w-5 h-5" />,
      title: "Brand Configuration",
      description:
        "Lock colors, fonts, logos, and spacing into the studio. Every asset stays on-brand whether you make one or a hundred.",
      stat: "0",
      statLabel: "off-brand exports with configs on",
      color: "var(--wk-rust)",
    },
    {
      icon: <Layers className="w-5 h-5" />,
      title: "Multi-Format Compositions",
      description:
        "Feed, story, portrait, print — switch compositions and your copy reflows automatically. No rewriting, no re-cropping.",
      stat: "4",
      statLabel: "formats from one asset",
      color: "var(--wk-rust-deep)",
    },
    {
      icon: <Image className="w-5 h-5" />,
      title: "Smart Image Studio",
      description:
        "Upload once, crop intelligently per composition. Face-aware centering, safe-zone guides, and export-ready crops for every platform.",
      stat: "1 click",
      statLabel: "to generate all crops",
      color: "var(--wk-green)",
    },
    {
      icon: <BookOpen className="w-5 h-5" />,
      title: "Campaign Packs",
      description:
        "Organize assets into campaigns with shared brand settings. Batch-edit, batch-export, and keep visual coherence across every drop.",
      stat: "50+",
      statLabel: "assets per campaign pack",
      color: "var(--wk-lime)",
    },
    {
      icon: <Users className="w-5 h-5" />,
      title: "Team Approvals",
      description:
        "Send assets for review via shareable links. Collect comments, approve, reject, or request changes — reviewers don't need an account.",
      stat: "24hr",
      statLabel: "average review turnaround",
      color: "var(--wk-rust)",
    },
    {
      icon: <GitCompare className="w-5 h-5" />,
      title: "Version History & Compare",
      description:
        "Every save creates a version snapshot. Compare any two side-by-side and roll back instantly when you need to pivot.",
      stat: "∞",
      statLabel: "versions per asset",
      color: "var(--wk-rust-deep)",
    },
  ];

  const features = cmsFeatures.length > 0
    ? cmsFeatures.map((f) => ({
        ...f,
        icon: iconFromName(f.icon, "w-5 h-5"),
      }))
    : defaultFeatures;

  return (
    <section id="features" className="bg-wk-paper dark:bg-wk-plum py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-3 block">Capabilities</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              {sectionTitle}
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter">
              {sectionSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Feature list */}
          <div className="lg:col-span-1 space-y-2">
            {features.map((f, idx) => (
              <Reveal key={f.title} delay={idx * 60}>
                <button
                  onClick={() => setActiveFeature(idx)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl transition-all duration-300 group ${
                    activeFeature === idx
                      ? "bg-white dark:bg-white/[0.06] border border-wk-line dark:border-white/10"
                      : "bg-transparent border border-transparent hover:bg-white dark:bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors duration-300 ${
                        activeFeature === idx
                          ? "bg-wk-green/20 dark:bg-wk-green/15 text-wk-green"
                          : "bg-white dark:bg-white/[0.03] text-wk-meta-grey/70 dark:text-white/30 group-hover:text-wk-meta-grey/70 dark:group-hover:text-white/50"
                      }`}
                    >
                      {f.icon}
                    </div>
                    <div className="flex-1">
                      <p
                        className={`text-sm font-inter font-medium transition-colors ${
                          activeFeature === idx
                            ? "text-wk-ink dark:text-white"
                            : "text-wk-meta-grey dark:text-white/40 group-hover:text-wk-ink/60 dark:text-white/60"
                        }`}
                      >
                        {f.title}
                      </p>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 transition-all duration-300 ${
                        activeFeature === idx
                          ? "text-wk-green translate-x-0 opacity-100"
                          : "text-wk-meta-grey/30 dark:text-white/10 -translate-x-2 opacity-0"
                      }`}
                    />
                  </div>
                </button>
              </Reveal>
            ))}
          </div>

          {/* Feature detail panel */}
          <div className="lg:col-span-2">
            <Reveal delay={100}>
              <div className="relative bg-white dark:bg-white/[0.02] border border-wk-line/70 dark:border-white/8 rounded-2xl p-8 md:p-10 h-full">
                <div className="flex items-start gap-4 mb-6">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: `${features[activeFeature].color}15`,
                      color: features[activeFeature].color,
                    }}
                  >
                    {features[activeFeature].icon}
                  </div>
                  <div>
                    <h3 className="font-garamond text-2xl font-semibold text-wk-ink dark:text-white mb-1">
                      {features[activeFeature].title}
                    </h3>
                    <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter">
                      {features[activeFeature].stat} —{" "}
                      {features[activeFeature].statLabel}
                    </p>
                  </div>
                </div>
                <p className="text-base text-wk-meta-grey dark:text-white/50 leading-relaxed font-inter mb-8 max-w-lg">
                  {features[activeFeature].description}
                </p>

                <div className="relative bg-wk-soft-black border border-white/10 rounded-2xl overflow-hidden h-[400px] md:h-[420px]">
                  <FeatureDemoViewer
                    activeIndex={activeFeature}
                    color={features[activeFeature].color}
                  />
                </div>

                <div className="mt-6 flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: features[activeFeature].color }}
                  />
                  <span className="text-xs font-inter text-wk-meta-grey/50 dark:text-white/20">
                    Feature {activeFeature + 1} of {features.length}
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   SHOWCASE — Composition gallery with scroll animations
   ================================================================ */
function ShowcaseSection() {
  const compositions = [
    {
      label: "Feed Post",
      ratio: "aspect-square",
      accent: "var(--wk-green)",
      img: "https://readdy.ai/api/search-image?query=A%20musician%20playing%20guitar%20on%20an%20outdoor%20festival%20stage%20at%20dusk%2C%20colorful%20purple%20and%20amber%20stage%20lights%2C%20crowd%20silhouettes%20visible%20in%20the%20background%2C%20candid%20performance%20shot%20from%20the%20front%20row%2C%20sharp%20focus%20on%20the%20performer%2C%20atmospheric%20evening%20lighting&width=800&height=800&seq=showcase-feed-real-v1&orientation=squarish",
      alt: "Musician performing on an outdoor festival stage at dusk with colorful purple and amber stage lighting",
    },
    {
      label: "Story",
      ratio: "aspect-[9/16]",
      accent: "var(--wk-lime)",
      img: "https://readdy.ai/api/search-image?query=A%20young%20African%20woman%20singer%20in%20a%20recording%20studio%20booth%20wearing%20professional%20headphones%20standing%20at%20a%20microphone%20with%20a%20pop%20filter%20natural%20daylight%20coming%20through%20a%20window%20behind%20her%20focused%20expression%20vertical%20candid%20shot%20capturing%20the%20creative%20process&width=540&height=960&seq=showcase-story-real-v1&orientation=portrait",
      alt: "Young singer in a recording studio booth wearing headphones at a microphone with natural daylight",
    },
    {
      label: "Portrait",
      ratio: "aspect-[3/4]",
      accent: "var(--wk-rust)",
      img: "https://readdy.ai/api/search-image?query=Portrait%20of%20a%20young%20African%20man%20with%20natural%20dreadlocks%20wearing%20a%20plain%20black%20t-shirt%20photographed%20against%20a%20raw%20concrete%20wall%20with%20soft%20natural%20side%20lighting%20from%20a%20window%20relaxed%20confident%20pose%20shallow%20depth%20of%20field%20authentic%20character%20study&width=600&height=800&seq=showcase-portrait-real-v1&orientation=portrait",
      alt: "Portrait of a young man with natural dreadlocks photographed against a raw concrete wall with soft side lighting",
    },
    {
      label: "Print A4",
      ratio: "aspect-[3/4]",
      accent: "var(--wk-rust-deep)",
      img: "https://readdy.ai/api/search-image?query=Open%20editorial%20magazine%20spread%20on%20a%20wooden%20table%20showing%20portrait%20photography%20and%20article%20text%20coffee%20cup%20visible%20at%20the%20edge%20of%20the%20frame%20soft%20natural%20overhead%20lighting%20printed%20pages%20with%20visible%20typography%20and%20image%20layouts%20reading%20material%20in%20a%20casual%20setting&width=600&height=800&seq=showcase-print-real-v1&orientation=portrait",
      alt: "Open editorial magazine spread on a wooden table showing portrait photography and article text",
    },
  ];

  return (
    <section id="showcase" className="bg-wk-paper dark:bg-wk-soft-black py-24 md:py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-6 relative">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-3 block">Showcase</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              One asset. Every format.
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter">
              Design once, switch formats in a click. Your copy reflows, your crops adjust, and your brand stays locked — no matter where the asset ends up.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-12 md:mb-16">
          {compositions.map((c, idx) => (
            <Reveal key={c.label} delay={idx * 100}>
              <div
                className={`relative ${c.ratio} rounded-2xl overflow-hidden border border-wk-line/60 dark:border-white/5 hover:border-wk-line dark:border-white/10 transition-all duration-500 group ${
                  idx === 1 ? "md:mt-10" : idx === 2 ? "md:-mt-8" : ""
                }`}
              >
                <img
                  src={c.img}
                  alt={c.alt}
                  className="absolute inset-0 w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-70 group-hover:opacity-50 transition-opacity duration-500" />
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: c.accent }}
                    />
                    <span className="text-[11px] font-inter font-semibold uppercase tracking-wider text-wk-ink dark:text-white drop-shadow-md">
                      {c.label}
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {[
            {
              icon: <Zap className="w-4 h-4 text-wk-green" />,
              title: "Switch in one click",
              desc: "Change composition type and watch your copy reflow automatically. No rewrites needed.",
            },
            {
              icon: <Lock className="w-4 h-4 text-wk-lime" />,
              title: "Brand lock persists",
              desc: "Colors, fonts, and logos stay locked no matter which format you choose.",
            },
            {
              icon: <Download className="w-4 h-4 text-wk-rust" />,
              title: "Export ready",
              desc: "Download PNG, JPEG, or PDF at the exact resolution each platform demands.",
            },
          ].map((item, idx) => (
            <Reveal key={item.title} delay={idx * 80}>
              <div className="flex items-start gap-4 bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-xl p-5 hover:border-wk-line dark:border-white/10 hover:bg-white dark:bg-white/[0.03] transition-all duration-300">
                <div className="w-10 h-10 rounded-lg bg-white dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/5 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <h4 className="text-sm font-inter font-medium text-wk-ink/70 dark:text-white/70 mb-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   WORKFLOW — Storytelling with numbered steps
   ================================================================ */
function WorkflowSection() {
  const steps = [
    {
      num: "01",
      title: "Create with AI",
      desc: "Pick a content type and let the AI generate headlines, sublines, and CTAs that match your brand voice. Seconds, not hours.",
      icon: <Sparkles className="w-5 h-5 text-wk-green" />,
    },
    {
      num: "02",
      title: "Refine in the Editor",
      desc: "Switch between feed, story, portrait, and print. Lock the fields you love. Let the Strategy Panel score every line before it ships.",
      icon: <PenTool className="w-5 h-5 text-wk-lime" />,
    },
    {
      num: "03",
      title: "Review as a Team",
      desc: "Send a shareable link to stakeholders. They comment, approve, or request changes — no account needed. You get notified when decisions land.",
      icon: <Users className="w-5 h-5 text-wk-rust" />,
    },
    {
      num: "04",
      title: "Export Everywhere",
      desc: "PNG, JPEG, PDF at the exact resolutions each platform wants. Every composition exports clean, cropped, and on-brand in one click.",
      icon: <Download className="w-5 h-5 text-wk-rust-deep" />,
    },
  ];

  return (
    <section className="bg-wk-paper dark:bg-wk-plum py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-3 block">How it works</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              Four steps. That is the whole thing.
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter">
              No separate tools for copy, design, review, or export. Everything lives in one studio. Your team stays in flow, and the work ships faster.
            </p>
          </div>
        </Reveal>

        <div className="relative">
          {/* Connecting line */}
          <div className="hidden lg:block absolute top-10 left-[12.5%] right-[12.5%] h-px bg-white/5" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {steps.map((step, idx) => (
              <Reveal key={step.num} delay={idx * 120}>
                <div className="relative group">
                  <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 hover:border-wk-line dark:border-white/10 hover:bg-white dark:bg-white/[0.03] transition-all duration-300">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="w-10 h-10 rounded-xl bg-wk-green/12 dark:bg-wk-green/10 flex items-center justify-center text-wk-green">
                        {step.icon}
                      </div>
                      <span className="font-garamond text-2xl font-semibold text-wk-meta-grey/50 dark:text-white/20">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white mb-3">
                      {step.title}
                    </h3>
                    <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter">
                      {step.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   INTERACTIVE STATS BAR
   ================================================================ */
function StatsBar({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const cmsStats = (cmsData?.stats as Array<{ value: string; label: string; icon: string }>) || [];

  const defaultStats = [
    { value: "3 min", label: "Average time per asset", icon: <Clock className="w-4 h-4" /> },
    { value: "70%", label: "Less production time", icon: <TrendingUp className="w-4 h-4" /> },
    { value: "4x", label: "More content shipped", icon: <BarChart3 className="w-4 h-4" /> },
    { value: "0", label: "Design tools needed", icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  const stats = cmsStats.length > 0
    ? cmsStats.map((s) => ({ ...s, icon: iconFromName(s.icon, "w-4 h-4") }))
    : defaultStats;

  return (
    <section className="bg-wk-paper dark:bg-wk-soft-black border-y border-wk-line/60 dark:border-white/5 py-16 md:py-20">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {stats.map((stat, idx) => (
            <Reveal key={stat.label} delay={idx * 80}>
              <div className="text-center">
                <div className="w-10 h-10 rounded-xl bg-wk-green/12 dark:bg-wk-green/10 dark:bg-wk-green/8 flex items-center justify-center text-wk-green mx-auto mb-4">
                  {stat.icon}
                </div>
                <p className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink dark:text-white mb-1">
                  {stat.value}
                </p>
                <p className="text-xs text-wk-meta-grey/60 dark:text-white/25 font-inter uppercase tracking-wider">
                  {stat.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   PRICING PREVIEW — Clean teaser
   ================================================================ */
function PricingPreview() {
  return (
    <section id="pricing" className="bg-wk-paper dark:bg-wk-plum py-24 md:py-32">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="wk-label mb-3 block">Pricing</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              Simple pricing. No surprises.
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter">
              Start free, upgrade when you need more. Every paid plan includes a 14-day trial — no credit card, no surprises.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {[
            {
              name: "Starter",
              price: "Free",
              period: "forever",
              desc: "5 assets/month. Basic formats. Watermarked.",
              cta: "Get started",
              highlight: false,
            },
            {
              name: "Creator",
              price: "$19",
              period: "/month",
              desc: "Unlimited. Full AI. All formats. No watermark.",
              cta: "Start 14-day trial",
              highlight: true,
            },
            {
              name: "Team",
              price: "$39",
              period: "/month",
              desc: "5 members. Approvals. Shared library. Dedicated support.",
              cta: "Start 14-day trial",
              highlight: false,
            },
          ].map((tier, idx) => (
            <Reveal key={tier.name} delay={idx * 100}>
              <div
                className={`relative rounded-2xl border p-6 md:p-7 flex flex-col transition-all duration-300 hover-lift-glow ${
                  tier.highlight
                    ? "border-wk-green/25 bg-wk-green/[0.02]"
                    : "border-wk-line/60 dark:border-white/5 bg-white/[0.01]"
                }`}
              >
                {tier.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-wk-green text-wk-ink text-[11px] font-inter font-semibold rounded-full">
                      <Star className="w-3 h-3" />
                      Most popular
                    </span>
                  </div>
                )}
                <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white mb-1">
                  {tier.name}
                </h3>
                <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter mb-4">
                  {tier.desc}
                </p>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="font-garamond text-3xl font-semibold text-wk-ink dark:text-white">
                    {tier.price}
                  </span>
                  <span className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter">
                    {tier.period}
                  </span>
                </div>
                <Link
                  to="/pricing"
                  className={`mt-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-inter font-medium transition-all whitespace-nowrap ${
                    tier.highlight
                      ? "bg-wk-green text-wk-ink hover:opacity-90"
                      : "bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.08]"
                  }`}
                >
                  {tier.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={300}>
          <div className="mt-8 text-center">
            <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter">
              Annual billing saves 20%.{" "}
              <Link
                to="/pricing"
                className="text-wk-green hover:text-wk-green/80 transition-colors"
              >
                View full pricing
              </Link>
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================
   TESTIMONIALS
   ================================================================ */
function TestimonialsSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const sectionTitle = (cmsData?.sectionTitle as string) || "What teams actually say after switching.";
  const cmsQuotes = (cmsData?.quotes as Array<{ quote: string; author: string; role: string }>) || [];

  const defaultQuotes = [
    {
      quote:
        "We cut production time by 70% in the first month. The AI copy sounds like us — not like a robot guessing what our voice is. And the approval flow means nothing ships until the right person signs off. Game changer.",
      author: "Jordan Chen",
      role: "Creative Director, Pattern Studio",
    },
    {
      quote:
        "The brand lock is the killer feature. I can hand the studio to a junior designer and not worry about hex codes drifting across a 20-asset campaign. That alone saved our Q4.",
      author: "Sam Rivera",
      role: "Head of Brand, Arc & Line",
    },
    {
      quote:
        "We used to burn an entire day assembling campaign packs across four tools. Now we batch everything in Easel, get sign-off in the same tab, and export in under two hours. The time we get back goes into the actual creative work.",
      author: "Priya Mehta",
      role: "Content Lead, Field & Frame",
    },
  ];

  const quotes = cmsQuotes.length > 0 ? cmsQuotes : defaultQuotes;

  return (
    <section className="bg-wk-paper dark:bg-wk-soft-black py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-3 block">Testimonials</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              {sectionTitle}
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {quotes.map((q, idx) => (
            <Reveal key={q.author} delay={idx * 100}>
              <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 md:p-7 flex flex-col hover:border-wk-line dark:border-white/10 hover:bg-white dark:bg-white/[0.03] transition-all duration-300 h-full">
                <div className="flex items-center gap-1 mb-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 text-wk-lime fill-wk-lime"
                    />
                  ))}
                </div>
                <p className="text-sm text-wk-meta-grey dark:text-white/50 leading-relaxed font-inter mb-6 flex-1">
                  &ldquo;{q.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-wk-green/12 dark:bg-wk-green/10 flex items-center justify-center">
                    <span className="text-xs font-inter font-semibold text-wk-green">
                      {q.author
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-inter font-medium text-wk-ink/70 dark:text-white/70">
                      {q.author}
                    </p>
                    <p className="text-xs text-wk-meta-grey/60 dark:text-white/25 font-inter">
                      {q.role}
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   FAQ
   ================================================================ */
function FAQSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const sectionTitle = (cmsData?.sectionTitle as string) || "Questions? Answered.";
  const cmsFaqs = (cmsData?.faqs as Array<{ q: string; a: string }>) || [];

  const defaultFaqs = [
    {
      q: "What happens after my 14-day trial ends?",
      a: "You can upgrade to any paid plan, or stay on the free Starter tier. Your work — assets, campaigns, version history — stays right where it is. We never delete anything.",
    },
    {
      q: "Do I need design experience to use Easel?",
      a: "Nope. The studio is built for content teams, marketers, and anyone who publishes brand work — not just designers. AI handles copy, compositions handle layout, and brand configs keep everything consistent.",
    },
    {
      q: "Can I connect my own AI API keys?",
      a: "Yes — you can add your own OpenAI or Anthropic keys in brand settings. They are stored securely and scoped to your organization.",
    },
    {
      q: "What file formats can I export?",
      a: "PNG, JPEG, and PDF at platform-native resolutions. Story and portrait exports are optimized for Instagram, TikTok, and everywhere else your content lives. Watermark-free on paid plans.",
    },
    {
      q: "How does the approval workflow work?",
      a: "Team plan and above: send assets for review via a shareable link. Reviewers comment, approve, or request changes — no Easel account needed. You get real-time notifications and a full comment thread inside the studio.",
    },
  ];

  const faqs = cmsFaqs.length > 0 ? cmsFaqs : defaultFaqs;

  return (
    <section id="faq" className="bg-wk-paper dark:bg-wk-plum py-24 md:py-32">
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center mb-12 md:mb-16">
            <span className="wk-label mb-3 block">FAQ</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight">
              {sectionTitle}
            </h2>
          </div>
        </Reveal>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <Reveal key={idx} delay={idx * 60}>
              <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-xl overflow-hidden hover-glow transition-all duration-200">
                <button
                  onClick={() =>
                    setOpenIndex(openIndex === idx ? null : idx)
                  }
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-inter font-medium text-wk-ink/60 dark:text-white/60">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-wk-meta-grey/50 dark:text-white/20 shrink-0 transition-transform duration-200 ${
                      openIndex === idx ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openIndex === idx && (
                  <div className="px-5 pb-4">
                    <p className="text-sm text-wk-meta-grey/80 dark:text-white/35 font-inter leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   FINAL CTA
   ================================================================ */
function CTASection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [interactiveOpen, setInteractiveOpen] = useState(false);
  const headline = (cmsData?.headline as string) || "Your best ideas are waiting.";
  const subheadline = (cmsData?.subheadline as string) || "Join the teams who stopped juggling tools and started shipping. One studio, everything you need, 14 days free.";
  const primaryCta = (cmsData?.primaryCta as string) || "Start your free trial";
  const secondaryCta = (cmsData?.secondaryCta as string) || "Try interactive demo";

  return (
    <section className="bg-wk-paper dark:bg-wk-soft-black py-24 md:py-32 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
        <Reveal>
          <h2 className="font-garamond text-3xl md:text-4xl lg:text-[56px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
            {headline}
          </h2>
          <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed mb-10 max-w-lg mx-auto font-inter">
            {subheadline}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-wk-green text-wk-ink rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              {primaryCta}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={() => setInteractiveOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white dark:bg-white/[0.05] text-wk-ink dark:text-white border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
              {secondaryCta}
            </button>
          </div>
          <p className="text-xs text-wk-meta-grey/40 dark:text-white/15 font-inter">
            No credit card required. 14-day free trial. Cancel anytime.
          </p>
        </Reveal>
      </div>
      <InteractiveDemoModal
        open={interactiveOpen}
        onClose={() => setInteractiveOpen(false)}
      />
    </section>
  );
}

/* ================================================================
   FOOTER — now uses shared PublicFooter (read from CMS)
   ================================================================ */

/* ================================================================
   PAGE
   ================================================================ */
export default function Home() {
  const { sections } = usePageSections("home");

  return (
    <>
      <SiteMeta />
      <div className="min-h-screen bg-wk-paper dark:bg-wk-paper dark:bg-wk-plum font-inter animate-page-enter">
      <PublicNav />
      <HeroSection cmsData={getSectionData(sections, "hero")} />
      <LogoBar cmsData={getSectionData(sections, "logoBar")} />
      <FeaturesSection cmsData={getSectionData(sections, "features")} />
      <StatsBar cmsData={getSectionData(sections, "statsBar")} />
      <ShowcaseSection />
      <WorkflowSection />
      <PricingPreview />
      <TestimonialsSection cmsData={getSectionData(sections, "testimonials")} />
      <FAQSection cmsData={getSectionData(sections, "faq")} />
      <CTASection cmsData={getSectionData(sections, "cta")} />
      <PublicFooter />
      </div>
    </>
  );
}