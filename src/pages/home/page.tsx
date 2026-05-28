import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Play,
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
  X,
  FileText,
  Type,
  Smartphone,
  Newspaper,
  ShoppingBag,
  Tag,
  Send,
  AlertTriangle,
  Search,
  Copy,
  RefreshCw,
  Check,
  Loader2,
  SendHorizontal,
  Calendar,
} from "lucide-react";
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
   ICON HELPER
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
   FLOATING COPY CARDS — Hero background visual
   ================================================================ */
const FLOATING_COPIES = [
  { text: "The edit you\u2019ve been waiting for", label: "Email Subject", top: "12%", left: "3%", anim: "float-gentle", delay: "0s", duration: "7s" },
  { text: "Made for mornings like this.", label: "Social Caption", top: "20%", right: "5%", anim: "float-gentle-alt", delay: "1s", duration: "8s" },
  { text: "The summer starts now. So do the savings.", label: "Ad Headline", top: "55%", left: "2%", anim: "float-gentle-slow", delay: "2s", duration: "9s" },
  { text: "Curated for the season. Crafted for you.", label: "SMS Copy", top: "65%", right: "3%", anim: "float-gentle", delay: "3s", duration: "6s" },
  { text: "Quality that earns its place in your routine", label: "Product Description", top: "38%", left: "6%", anim: "float-gentle-alt", delay: "1.5s", duration: "7s" },
  { text: "Open to see what\u2019s new", label: "Campaign Tagline", top: "72%", left: "10%", anim: "float-gentle-slow", delay: "2.5s", duration: "8s" },
  { text: "Shop the new collection", label: "Email Subject", top: "78%", right: "8%", anim: "float-gentle", delay: "0.5s", duration: "9s" },
  { text: "Up to 40% off, this week and only.", label: "Ad Headline", top: "45%", right: "4%", anim: "float-gentle-alt", delay: "3.5s", duration: "6s" },
];

/* ================================================================
   HERO — Editorial with floating copy
   ================================================================ */
function HeroSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [demoOpen, setDemoOpen] = useState(false);
  const [interactiveOpen, setInteractiveOpen] = useState(false);
  const [count1, setCount1] = useState(0);
  const [count2, setCount2] = useState(0);
  const [count3, setCount3] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroVisible, setHeroVisible] = useState(false);

  const badge = (cmsData?.badge as string) || "BRAND PRODUCTION STUDIO";
  const headline = (cmsData?.headline as string) || "Your brand";
  const headlineAccent = (cmsData?.headlineAccent as string) || "at any speed.";
  const subheadline = (cmsData?.subheadline as string) || "Easel turns campaign briefs into beautiful, on-brand assets \u2014 instantly. Built for marketing teams who refuse to choose between craft and velocity.";
  const primaryCta = (cmsData?.primaryCta as string) || "See it work";
  const secondaryCta = (cmsData?.secondaryCta as string) || "How it works";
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
      className="relative min-h-screen flex items-center overflow-hidden bg-wk-paper-warm dark:bg-[#1D1D2C]"
    >
      {/* Subtle warm texture */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, var(--wk-ink) 1px, transparent 0)",
          backgroundSize: "64px 64px",
        }}
      />

      {/* Floating copy cards — desktop only */}
      <div className="hidden lg:block absolute inset-0 pointer-events-none overflow-hidden">
        {FLOATING_COPIES.map((fc, i) => (
          <div
            key={i}
            className="absolute rounded-xl border border-wk-line/50 bg-white/70 dark:bg-white/[0.04] backdrop-blur-sm p-3 shadow-sm max-w-[200px]"
            style={{
              top: fc.top,
              left: fc.left,
              right: fc.right,
              animation: `${fc.anim} ${fc.duration} ease-in-out ${fc.delay} infinite`,
            }}
          >
            <span className="text-[9px] font-inter font-semibold text-wk-green uppercase tracking-wider block mb-1">
              {fc.label}
            </span>
            <p className="text-sm font-garamond text-wk-ink/70 dark:text-white/60 leading-tight">
              {fc.text}
            </p>
          </div>
        ))}
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 w-full pt-28 pb-16 md:pt-32 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-wk-green/10 dark:bg-wk-green/8 border border-wk-green/15 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-wk-green" />
              <span className="text-xs font-inter font-medium text-wk-green/80 tracking-wider uppercase">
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
              <button
                onClick={() => setDemoOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-wk-green text-wk-ink rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {primaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setInteractiveOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 text-wk-ink dark:text-white rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                {secondaryCta}
              </button>
            </div>

            {/* Stats */}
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
   COPY MARQUEE — Shows all copy types Easel generates
   ================================================================ */
function CopyMarqueeSection() {
  const copyTypes = [
    { icon: <Share2 className="w-4 h-4" />, label: "Social Captions", example: "Made for mornings like this." },
    { icon: <Mail className="w-4 h-4" />, label: "Email Subjects", example: "The edit you\u2019ve been waiting for" },
    { icon: <Target className="w-4 h-4" />, label: "Ad Headlines", example: "The summer starts now. So do the savings." },
    { icon: <Smartphone className="w-4 h-4" />, label: "SMS Copy", example: "Curated for the season. Crafted for you." },
    { icon: <Newspaper className="w-4 h-4" />, label: "Press Releases", example: "We are pleased to announce our summer event." },
    { icon: <ShoppingBag className="w-4 h-4" />, label: "Product Descriptions", example: "Quality that earns its place in your routine." },
    { icon: <FileText className="w-4 h-4" />, label: "Blog Intros", example: "The story behind the collection you\u2019ll wear all season." },
    { icon: <Tag className="w-4 h-4" />, label: "Campaign Taglines", example: "Open to see what\u2019s new." },
  ];

  return (
    <section className="bg-wk-ink dark:bg-[#0f0f1a] py-12 md:py-16 overflow-hidden border-y border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6 mb-8">
        <Reveal>
          <p className="text-center text-xs font-inter font-semibold text-wk-meta-grey/40 dark:text-white/20 uppercase tracking-widest">
            Every format your team needs
          </p>
        </Reveal>
      </div>
      <div className="relative">
        <div className="flex gap-4 animate-[marquee-scroll_40s_linear_infinite] w-max">
          {[...copyTypes, ...copyTypes, ...copyTypes].map((ct, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-5 py-3 rounded-xl border border-white/8 bg-white/[0.03] shrink-0"
            >
              <div className="text-wk-green/60">{ct.icon}</div>
              <div>
                <p className="text-[10px] font-inter font-semibold text-white/30 uppercase tracking-wider">
                  {ct.label}
                </p>
                <p className="text-sm font-garamond text-white/70 whitespace-nowrap">
                  {ct.example}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================
   01 — THE PROBLEM
   ================================================================ */
function ProblemSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const sectionTitle = (cmsData?.sectionTitle as string) || "Your brand is bleeding consistency";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "Every campaign, a new firefight. Assets that don\u2019t match. Copy that doesn\u2019t sound like you. Teams drowning in Slack threads and revision cycles.";

  const painPoints = [
    {
      icon: <Clock className="w-5 h-5" />,
      title: "Creative bottlenecks kill campaigns",
      desc: "Your designers are buried in resize requests and copy tweaks. Strategic work waits while production queues pile up.",
      marks: [
        { icon: <X className="w-3.5 h-3.5" />, text: "Arial 12pt \u2014 wrong font" },
        { icon: <X className="w-3.5 h-3.5" />, text: "Tone copy \u2014 too formal" },
        { icon: <X className="w-3.5 h-3.5" />, text: "#FF5500 \u2014 not in palette" },
      ],
    },
    {
      icon: <Users className="w-5 h-5" />,
      title: "Brand consistency breaks at scale",
      desc: "Six campaigns, four agencies, three interns. Your brand starts sounding like it has multiple personalities.",
      marks: [
        { icon: <X className="w-3.5 h-3.5" />, text: "V4 FINAL final (2).docx" },
        { icon: <X className="w-3.5 h-3.5" />, text: "No brand guidelines enforced" },
        { icon: <X className="w-3.5 h-3.5" />, text: "Looks different on every channel" },
      ],
    },
    {
      icon: <AlertTriangle className="w-5 h-5" />,
      title: "Agencies cost time and money",
      desc: "Two-week turnarounds on copy decks. $4k for a social package. You need velocity \u2014 they charge for process.",
      marks: [
        { icon: <X className="w-3.5 h-3.5" />, text: "$4k for a social package" },
        { icon: <X className="w-3.5 h-3.5" />, text: "Two-week turnaround" },
        { icon: <X className="w-3.5 h-3.5" />, text: "Revision cycles burn budget" },
      ],
    },
  ];

  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-24 md:py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-6 relative">
        <Reveal>
          <div className="mb-16 md:mb-20 relative">
            <span className="absolute -top-8 -left-2 md:-left-4 font-garamond text-[120px] md:text-[180px] font-semibold text-wk-ink/[0.03] dark:text-white/[0.03] leading-none select-none">
              01
            </span>
            <span className="wk-label mb-3 block relative">The Problem</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5 max-w-2xl relative">
              {sectionTitle}
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter max-w-xl relative">
              {sectionSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {painPoints.map((point, idx) => (
            <Reveal key={point.title} delay={idx * 100}>
              <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 md:p-7 hover:border-wk-line dark:border-white/10 hover:bg-white dark:bg-white/[0.03] transition-all duration-300 h-full flex flex-col">
                <div className="w-10 h-10 rounded-xl bg-wk-rust/10 dark:bg-wk-rust/8 flex items-center justify-center text-wk-rust mb-5">
                  {point.icon}
                </div>
                <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white mb-3">
                  {point.title}
                </h3>
                <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 leading-relaxed font-inter mb-5 flex-1">
                  {point.desc}
                </p>
                <div className="space-y-2 pt-4 border-t border-wk-line/40 dark:border-white/5">
                  {point.marks.map((mark, mIdx) => (
                    <div key={mIdx} className="flex items-center gap-2 text-wk-rust/70">
                      {mark.icon}
                      <span className="text-xs font-inter text-wk-meta-grey/60 dark:text-white/25">{mark.text}</span>
                    </div>
                  ))}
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
   02 — WHY EVERYTHING ELSE FAILS
   ================================================================ */
function WhyFailsSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const sectionTitle = (cmsData?.sectionTitle as string) || "The tools you tried weren\u2019t built for brands";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "Templates are too rigid. Generic AI is too random. Brief-to-asset workflows are too manual. None of them know your brand.";

  const failures = [
    {
      num: "01",
      title: "Template tools",
      desc: "You can spot a Canva template from 50 feet. They force your brand into someone else\u2019s mould. Every asset looks borrowed.",
      failMarks: [
        { text: "No brand DNA" },
        { text: "Looks templated" },
      ],
    },
    {
      num: "02",
      title: "Generic AI writers",
      desc: "ChatGPT doesn\u2019t know your voice. It writes for everyone, so it sounds like no one. You spend more time editing than you saved generating.",
      failMarks: [
        { text: "Glacially slow" },
        { text: "Sounds like everyone" },
      ],
    },
    {
      num: "03",
      title: "Manual workflows",
      desc: "Brief \u2192 briefing \u2192 design \u2192 revision \u2192 approval. Four days for a tweet. Your campaign ships cold.",
      failMarks: [
        { text: "Four days for a tweet" },
        { text: "No brand guardrails" },
      ],
    },
  ];

  return (
    <section className="bg-wk-charcoal dark:bg-[#141420] py-24 md:py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-6 relative">
        <Reveal>
          <div className="mb-16 md:mb-20 relative">
            <span className="absolute -top-8 -left-2 md:-left-4 font-garamond text-[120px] md:text-[180px] font-semibold text-white/[0.03] leading-none select-none">
              02
            </span>
            <span className="wk-label mb-3 block relative text-wk-green/80">Why Everything Else Fails</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-white leading-tight mb-5 max-w-2xl relative">
              {sectionTitle}
            </h2>
            <p className="text-base text-white/35 leading-relaxed font-inter max-w-xl relative">
              {sectionSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {failures.map((fail, idx) => (
            <Reveal key={fail.title} delay={idx * 120}>
              <div className="relative">
                <span className="font-garamond text-5xl font-semibold text-white/10 leading-none mb-4 block">
                  {fail.num}
                </span>
                <h3 className="font-garamond text-xl font-semibold text-white mb-3">
                  {fail.title}
                </h3>
                <p className="text-sm text-white/40 leading-relaxed font-inter mb-6">
                  {fail.desc}
                </p>
                <div className="space-y-2">
                  {fail.failMarks.map((mark, mIdx) => (
                    <div key={mIdx} className="flex items-center gap-2 text-wk-rust/70">
                      <X className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-xs font-inter text-white/30">{mark.text}</span>
                    </div>
                  ))}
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
   03 — THE SOLUTION
   ================================================================ */
function SolutionSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [activeFeature, setActiveFeature] = useState(0);

  const sectionTitle = (cmsData?.sectionTitle as string) || "A studio that knows your brand by heart";
  const sectionSubtitle = (cmsData?.sectionSubtitle as string) || "Easel learns your voice, visual rules, and campaign patterns. Every asset it generates could have come from your best creative director \u2014 on demand.";

  const capabilities = [
    {
      icon: <BookOpen className="w-5 h-5" />,
      title: "Brand DNA ingestion",
      desc: "Feed Easel your guidelines, past campaigns, and tone-of-voice docs. It learns the rules so you don\u2019t have to enforce them.",
      stat: "0",
      statLabel: "manual brand checks needed",
      color: "var(--wk-green)",
      before: "Scattered PDFs, no enforcement",
      after: "One brand profile, always enforced",
    },
    {
      icon: <Zap className="w-5 h-5" />,
      title: "One-prompt production",
      desc: "Type a brief. Get a full asset suite \u2014 social, email, ads, blog \u2014 all on-brand, in seconds.",
      stat: "3 min",
      statLabel: "per campaign vs. 4 days",
      color: "var(--wk-lime)",
      before: "Brief \u2192 design \u2192 revision \u2192 approval",
      after: "One prompt \u2192 full asset suite",
    },
    {
      icon: <GitCompare className="w-5 h-5" />,
      title: "Smart variant testing",
      desc: "Generate A/B/C variants tuned for different audiences and moments. Test before you invest.",
      stat: "3x",
      statLabel: "variants per campaign",
      color: "var(--wk-rust)",
      before: "One version, hope it works",
      after: "Tested variants, data-backed",
    },
    {
      icon: <Lock className="w-5 h-5" />,
      title: "Brand compliance guardrails",
      desc: "Nothing ships without passing your brand rules. Tone, claims, formatting \u2014 all checked automatically.",
      stat: "100%",
      statLabel: "compliance rate",
      color: "var(--wk-rust-deep)",
      before: "Manual review, human error",
      after: "Auto-check, zero off-brand",
    },
  ];

  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-24 md:py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-6 relative">
        <Reveal>
          <div className="mb-16 md:mb-20 relative">
            <span className="absolute -top-8 -left-2 md:-left-4 font-garamond text-[120px] md:text-[180px] font-semibold text-wk-ink/[0.03] dark:text-white/[0.03] leading-none select-none">
              03
            </span>
            <span className="wk-label mb-3 block relative">The Solution</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5 max-w-2xl relative">
              {sectionTitle}
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter max-w-xl relative">
              {sectionSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Capability list */}
          <div className="lg:col-span-1 space-y-2">
            {capabilities.map((cap, idx) => (
              <Reveal key={cap.title} delay={idx * 60}>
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
                      {cap.icon}
                    </div>
                    <div className="flex-1">
                      <p
                        className={`text-sm font-inter font-medium transition-colors ${
                          activeFeature === idx
                            ? "text-wk-ink dark:text-white"
                            : "text-wk-meta-grey dark:text-white/40 group-hover:text-wk-ink/60 dark:text-white/60"
                        }`}
                      >
                        {cap.title}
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

          {/* Detail panel */}
          <div className="lg:col-span-2">
            <Reveal delay={100}>
              <div className="relative bg-white dark:bg-white/[0.02] border border-wk-line/70 dark:border-white/8 rounded-2xl p-8 md:p-10 h-full">
                <div className="flex items-start gap-4 mb-6">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: `${capabilities[activeFeature].color}15`,
                      color: capabilities[activeFeature].color,
                    }}
                  >
                    {capabilities[activeFeature].icon}
                  </div>
                  <div>
                    <h3 className="font-garamond text-2xl font-semibold text-wk-ink dark:text-white mb-1">
                      {capabilities[activeFeature].title}
                    </h3>
                    <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter">
                      {capabilities[activeFeature].stat} \u2014{" "}
                      {capabilities[activeFeature].statLabel}
                    </p>
                  </div>
                </div>
                <p className="text-base text-wk-meta-grey dark:text-white/50 leading-relaxed font-inter mb-6 max-w-lg">
                  {capabilities[activeFeature].desc}
                </p>

                {/* Before / After */}
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex-1 rounded-lg border border-wk-rust/20 bg-wk-rust/[0.03] p-3">
                    <span className="text-[9px] font-inter font-semibold text-wk-rust/70 uppercase tracking-wider block mb-2">
                      Before
                    </span>
                    <p className="text-xs text-wk-meta-grey/60 dark:text-white/25 font-inter">
                      {capabilities[activeFeature].before}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-wk-meta-grey/30 dark:text-white/10 shrink-0" />
                  <div className="flex-1 rounded-lg border border-wk-green/20 bg-wk-green/[0.03] p-3">
                    <span className="text-[9px] font-inter font-semibold text-wk-green/70 uppercase tracking-wider block mb-2">
                      After
                    </span>
                    <p className="text-xs text-wk-meta-grey/60 dark:text-white/25 font-inter">
                      {capabilities[activeFeature].after}
                    </p>
                  </div>
                </div>

                <div className="relative bg-wk-soft-black border border-white/10 rounded-2xl overflow-hidden h-[320px] md:h-[380px]">
                  <FeatureDemoViewer
                    activeIndex={activeFeature}
                    color={capabilities[activeFeature].color}
                  />
                </div>

                <div className="mt-6 flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: capabilities[activeFeature].color }}
                  />
                  <span className="text-xs font-inter text-wk-meta-grey/50 dark:text-white/20">
                    Feature {activeFeature + 1} of {capabilities.length}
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
   LIVE DEMO — Interactive brand engine preview
   ================================================================ */
function LiveDemoSection() {
  const [brief, setBrief] = useState("A summer campaign for our fashion brand launching a new collection");
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [activeFormat, setActiveFormat] = useState("all");

  const formats = [
    { key: "all", label: "All Formats" },
    { key: "social", label: "Social" },
    { key: "email", label: "Email" },
    { key: "ad", label: "Ad" },
    { key: "sms", label: "SMS" },
  ];

  const outputs = [
    { label: "Social Caption", text: "Made for mornings like this. The new collection drops Tuesday." },
    { label: "Email Subject", text: "The edit you\u2019ve been waiting for is here" },
    { label: "Ad Headline", text: "The summer starts now. So do the savings." },
    { label: "SMS Copy", text: "New collection drops Tuesday. Early access: link in bio." },
  ];

  const handleGenerate = () => {
    setGenerating(true);
    setGenerated(false);
    setTimeout(() => {
      setGenerating(false);
      setGenerated(true);
    }, 1800);
  };

  return (
    <section className="bg-wk-ink dark:bg-[#0f0f1a] py-24 md:py-32">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center mb-12 md:mb-16">
            <span className="wk-label mb-3 block text-wk-green/80">Live Demo</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-white leading-tight mb-5">
              Type a brief. Get campaign-ready copy.
            </h2>
            <p className="text-base text-white/35 leading-relaxed font-inter max-w-lg mx-auto">
              This is a live preview of Easel\u2019s brand engine. Describe your campaign and watch on-brand assets appear.
            </p>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="rounded-2xl border border-white/10 bg-wk-soft-black/50 p-6 md:p-8">
            {/* Header */}
            <div className="flex items-center gap-2 mb-6">
              <span className="text-wk-green text-sm font-bold">&#9670;</span>
              <span className="text-xs font-inter text-white/40">Easel Brand Engine \u2014 Live Preview</span>
            </div>

            {/* Input */}
            <div className="mb-4">
              <label className="text-[10px] font-inter text-white/30 uppercase tracking-wider block mb-2">
                Campaign Brief
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/20 font-inter focus:outline-none focus:border-wk-green/30"
                  placeholder="Describe your campaign..."
                />
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-wk-green text-wk-ink rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Generate
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Format toggles */}
            <div className="flex gap-2 mb-6 flex-wrap">
              {formats.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setActiveFormat(f.key)}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-inter font-medium border transition-all whitespace-nowrap ${
                    activeFormat === f.key
                      ? "border-wk-green/40 bg-wk-green/10 text-wk-green"
                      : "border-white/10 bg-white/5 text-white/30"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Output */}
            {generated && (
              <div className="space-y-3 animate-scale-in-soft">
                {outputs.map((out, idx) => (
                  <div
                    key={out.label}
                    className="rounded-lg border border-white/10 bg-white/[0.03] p-4 flex items-start gap-3"
                    style={{ animationDelay: `${idx * 100}ms` }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-wk-green/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-4 h-4 text-wk-green" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[9px] font-inter font-semibold text-wk-green uppercase tracking-wider block mb-1">
                        {out.label}
                      </span>
                      <p className="text-sm font-garamond text-white/80 leading-relaxed">
                        {out.text}
                      </p>
                    </div>
                    <button className="text-white/20 hover:text-white/40 transition-colors shrink-0">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Empty state hint */}
            {!generated && !generating && (
              <div className="text-center py-8">
                <p className="text-xs text-white/20 font-inter">
                  Enter a brief above and click Generate to see on-brand copy in every format.
                </p>
              </div>
            )}

            {/* Loading state */}
            {generating && (
              <div className="space-y-3 py-4">
                <div className="h-12 rounded-lg border border-white/10 bg-white/[0.02] animate-pulse" />
                <div className="h-12 rounded-lg border border-white/10 bg-white/[0.02] animate-pulse" style={{ animationDelay: "150ms" }} />
                <div className="h-12 rounded-lg border border-white/10 bg-white/[0.02] animate-pulse" style={{ animationDelay: "300ms" }} />
                <div className="h-12 rounded-lg border border-white/10 bg-white/[0.02] animate-pulse" style={{ animationDelay: "450ms" }} />
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================
   STATS + TESTIMONIALS
   ================================================================ */
function StatsTestimonialsSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const cmsStats = (cmsData?.stats as Array<{ value: string; label: string }>) || [];

  const stats = cmsStats.length > 0 ? cmsStats : [
    { value: "94%", label: "Faster asset production" },
    { value: "80%", label: "Reduction in revision cycles" },
    { value: "12x", label: "More content shipped" },
  ];

  const cmsQuotes = (cmsData?.quotes as Array<{ quote: string; author: string; role: string }>) || [];

  const defaultQuotes = [
    {
      quote: "We shipped a full campaign suite in 40 minutes. That used to take a week.",
      author: "Sarah R.",
      role: "Creative Director, Pattern Studio",
    },
    {
      quote: "Our designers stopped being a bottleneck. Now they focus on what actually needs a human.",
      author: "Anika L.",
      role: "Head of Brand, Arc & Line",
    },
    {
      quote: "Finally an AI tool that sounds like us. Not a robot. Not a generic LinkedIn post.",
      author: "Jordan Chen",
      role: "Content Lead, Field & Frame",
    },
  ];

  const quotes = cmsQuotes.length > 0 ? cmsQuotes : defaultQuotes;

  return (
    <section className="bg-wk-paper dark:bg-[#1D1D2C] py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
            <span className="wk-label mb-3 block">What Teams Say</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              Built for the brands that move fast
            </h2>
          </div>
        </Reveal>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mb-20 md:mb-24">
          {stats.map((stat, idx) => (
            <Reveal key={stat.label} delay={idx * 80}>
              <div className="text-center">
                <p className="font-garamond text-4xl md:text-5xl font-semibold text-wk-ink dark:text-white mb-2">
                  {stat.value}
                </p>
                <p className="text-xs text-wk-meta-grey/60 dark:text-white/25 font-inter uppercase tracking-wider">
                  {stat.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Testimonials */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {quotes.map((q, idx) => (
            <Reveal key={q.author} delay={idx * 100}>
              <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 md:p-7 flex flex-col hover:border-wk-line dark:border-white/10 hover:bg-white dark:bg-white/[0.03] transition-all duration-300 h-full">
                <div className="flex items-center gap-1 mb-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-wk-lime fill-wk-lime" />
                  ))}
                </div>
                <p className="text-sm text-wk-meta-grey dark:text-white/50 leading-relaxed font-inter mb-6 flex-1">
                  &ldquo;{q.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-wk-green/12 dark:bg-wk-green/10 flex items-center justify-center">
                    <span className="text-xs font-inter font-semibold text-wk-green">
                      {q.author.split(" ").map((n) => n[0]).join("")}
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
   PRICING PREVIEW
   ================================================================ */
function PricingPreview() {
  return (
    <section id="pricing" className="bg-wk-paper-warm dark:bg-[#181828] py-24 md:py-32">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="wk-label mb-3 block">Pricing</span>
            <h2 className="font-garamond text-3xl md:text-4xl lg:text-[48px] font-semibold text-wk-ink dark:text-white leading-tight mb-5">
              Simple pricing. No surprises.
            </h2>
            <p className="text-base text-wk-meta-grey/80 dark:text-white/35 leading-relaxed font-inter">
              Start free, upgrade when you need more. Every paid plan includes a 14-day trial \u2014 no credit card, no surprises.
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
   FAQ
   ================================================================ */
function FAQSection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const sectionTitle = (cmsData?.sectionTitle as string) || "Questions? Answered.";
  const cmsFaqs = (cmsData?.faqs as Array<{ q: string; a: string }>) || [];

  const defaultFaqs = [
    {
      q: "What happens after my 14-day trial ends?",
      a: "You can upgrade to any paid plan, or stay on the free Starter tier. Your work \u2014 assets, campaigns, version history \u2014 stays right where it is. We never delete anything.",
    },
    {
      q: "Do I need design experience to use Easel?",
      a: "Nope. The studio is built for content teams, marketers, and anyone who publishes brand work \u2014 not just designers. AI handles copy, compositions handle layout, and brand configs keep everything consistent.",
    },
    {
      q: "Can I connect my own AI API keys?",
      a: "Yes \u2014 you can add your own OpenAI or Anthropic keys in brand settings. They are stored securely and scoped to your organization.",
    },
    {
      q: "What file formats can I export?",
      a: "PNG, JPEG, and PDF at platform-native resolutions. Story and portrait exports are optimized for Instagram, TikTok, and everywhere else your content lives. Watermark-free on paid plans.",
    },
    {
      q: "How does the approval workflow work?",
      a: "Team plan and above: send assets for review via a shareable link. Reviewers comment, approve, or request changes \u2014 no Easel account needed. You get real-time notifications and a full comment thread inside the studio.",
    },
  ];

  const faqs = cmsFaqs.length > 0 ? cmsFaqs : defaultFaqs;

  return (
    <section id="faq" className="bg-wk-paper dark:bg-[#1D1D2C] py-24 md:py-32">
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
   BOOK WALKTHROUGH MODAL
   ================================================================ */
function BookWalkthroughModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) {
      setSubmitted(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-wk-ink/80 backdrop-blur-sm" />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-wk-soft-grey">
          <div className="flex items-center justify-between">
            <h3 className="font-garamond text-lg font-semibold text-wk-ink">Book a Walkthrough</h3>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center text-wk-meta-grey hover:text-wk-ink transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-wk-meta-grey/70 font-inter mt-1">
            Get a 15-minute demo tailored to your team.
          </p>
        </div>
        {submitted ? (
          <div className="px-6 py-10 text-center">
            <div className="w-12 h-12 rounded-full bg-wk-green/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6 text-wk-green" />
            </div>
            <h4 className="font-garamond text-lg font-semibold text-wk-ink mb-2">You\u2019re on the list</h4>
            <p className="text-sm text-wk-meta-grey/70 font-inter">
              We\u2019ll reach out within 24 hours to schedule your walkthrough.
            </p>
          </div>
        ) : (
          <form
            data-readdy-form
            action="https://readdy.ai/api/form/d8ca4sdktk0chtul1bug"
            method="POST"
            className="px-6 py-5 space-y-4"
            onSubmit={() => setSubmitted(true)}
          >
            <div>
              <label className="text-[11px] font-inter font-semibold text-wk-meta-grey/70 uppercase tracking-wider block mb-1.5">
                Name
              </label>
              <input
                type="text"
                name="name"
                required
                className="w-full rounded-lg border border-wk-line bg-white px-3 py-2.5 text-sm text-wk-ink placeholder:text-wk-meta-grey/40 font-inter focus:outline-none focus:border-wk-green/30"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="text-[11px] font-inter font-semibold text-wk-meta-grey/70 uppercase tracking-wider block mb-1.5">
                Email
              </label>
              <input
                type="email"
                name="email"
                required
                className="w-full rounded-lg border border-wk-line bg-white px-3 py-2.5 text-sm text-wk-ink placeholder:text-wk-meta-grey/40 font-inter focus:outline-none focus:border-wk-green/30"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="text-[11px] font-inter font-semibold text-wk-meta-grey/70 uppercase tracking-wider block mb-1.5">
                Company
              </label>
              <input
                type="text"
                name="company"
                className="w-full rounded-lg border border-wk-line bg-white px-3 py-2.5 text-sm text-wk-ink placeholder:text-wk-meta-grey/40 font-inter focus:outline-none focus:border-wk-green/30"
                placeholder="Your company"
              />
            </div>
            <div>
              <label className="text-[11px] font-inter font-semibold text-wk-meta-grey/70 uppercase tracking-wider block mb-1.5">
                Team Size
              </label>
              <select
                name="team_size"
                className="w-full rounded-lg border border-wk-line bg-white px-3 py-2.5 text-sm text-wk-ink font-inter focus:outline-none focus:border-wk-green/30"
              >
                <option value="1-5">1-5 people</option>
                <option value="6-20">6-20 people</option>
                <option value="21-100">21-100 people</option>
                <option value="100+">100+ people</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-wk-green text-wk-ink rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity"
            >
              Request Walkthrough
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ================================================================
   FINAL CTA
   ================================================================ */
function CTASection({ cmsData }: { cmsData?: Record<string, unknown> }) {
  const [interactiveOpen, setInteractiveOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const headline = (cmsData?.headline as string) || "Ship your first campaign this afternoon.";
  const subheadline = (cmsData?.subheadline as string) || "Setup takes 10 minutes. Your brand voice is live in one session. No agency. No retainer. No waiting.";
  const primaryCta = (cmsData?.primaryCta as string) || "Start for free";
  const secondaryCta = (cmsData?.secondaryCta as string) || "Book a walkthrough";

  return (
    <section className="bg-wk-paper-warm dark:bg-[#181828] py-24 md:py-32 border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
        <Reveal>
          <span className="wk-label mb-3 block">Start Today</span>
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
              onClick={() => setWalkthroughOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white dark:bg-white/[0.05] text-wk-ink dark:text-white border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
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
      <BookWalkthroughModal
        open={walkthroughOpen}
        onClose={() => setWalkthroughOpen(false)}
      />
    </section>
  );
}

/* ================================================================
   PAGE
   ================================================================ */
export default function Home() {
  const { sections } = usePageSections("home");

  return (
    <>
      <SiteMeta />
      <div className="min-h-screen bg-wk-paper dark:bg-wk-paper dark:bg-[#1D1D2C] font-inter animate-page-enter">
        <PublicNav />
        <HeroSection cmsData={getSectionData(sections, "hero")} />
        <CopyMarqueeSection />
        <ProblemSection cmsData={getSectionData(sections, "problem")} />
        <WhyFailsSection cmsData={getSectionData(sections, "whyFails")} />
        <SolutionSection cmsData={getSectionData(sections, "solution")} />
        <LiveDemoSection />
        <StatsTestimonialsSection cmsData={getSectionData(sections, "testimonials")} />
        <PricingPreview />
        <FAQSection cmsData={getSectionData(sections, "faq")} />
        <CTASection cmsData={getSectionData(sections, "cta")} />
        <PublicFooter />
      </div>
    </>
  );
}