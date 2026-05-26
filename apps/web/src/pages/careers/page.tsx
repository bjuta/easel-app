import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Users,
  MapPin,
  Briefcase,
  Zap,
  Globe,
  Heart,
  Coffee,
  ChevronRight,
  Clock,
  DollarSign,
  Monitor,
  BookOpen,
  MessageSquare,
} from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

/* =====================================================================
   NAV
   ===================================================================== */

function CareersNav() {
  const [scrolled, setScrolled] = useState(false);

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
          ? "bg-white/95 dark:bg-[#2a1810]/95 backdrop-blur-md border-b border-wk-line dark:border-white/5 shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo dark />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>
      </div>
    </nav>
  );
}

/* =====================================================================
   OPEN ROLES DATA
   ===================================================================== */

interface Role {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  highlights: string[];
}

const OPEN_ROLES: Role[] = [
  {
    id: "senior-frontend-engineer",
    title: "Senior Frontend Engineer",
    department: "Engineering",
    location: "Remote",
    type: "Full-time",
    description: "Lead the development of our React-based studio interface. You will own complex UI features like the composition editor, real-time collaboration layers, and design system architecture.",
    highlights: ["React + TypeScript", "Design systems", "Real-time sync"],
  },
  {
    id: "product-designer",
    title: "Product Designer",
    department: "Design",
    location: "Remote",
    type: "Full-time",
    description: "Shape the future of Easel's creative tools. You'll work across the entire product — from micro-interactions in the editor to the information architecture of our campaign management system.",
    highlights: ["Figma mastery", "Design systems", "User research"],
  },
  {
    id: "ai-ml-engineer",
    title: "AI / ML Engineer",
    department: "Engineering",
    location: "Remote",
    type: "Full-time",
    description: "Build the models that power our copy generation, strategy scoring, and brand analysis. You'll work with LLMs, fine-tune models for creative writing tasks, and build evaluation pipelines.",
    highlights: ["LLMs & fine-tuning", "Python / PyTorch", "Evaluation pipelines"],
  },
  {
    id: "customer-success-manager",
    title: "Customer Success Manager",
    department: "Operations",
    location: "Remote",
    type: "Full-time",
    description: "Be the voice of our customers inside Easel. You'll onboard new teams, run training sessions, gather feedback, and help shape our product roadmap based on real user needs.",
    highlights: ["SaaS experience", "Creative industry", "Onboarding & training"],
  },
  {
    id: "content-strategist",
    title: "Content Strategist",
    department: "Marketing",
    location: "Remote",
    type: "Full-time",
    description: "Tell Easel's story to the creative world. You'll own our blog, case studies, and product marketing — writing about design, AI, and the future of creative work.",
    highlights: ["Editorial writing", "SEO & analytics", "Brand storytelling"],
  },
];

const BENEFITS = [
  { icon: <Globe className="w-5 h-5" />, title: "Fully remote", desc: "Work from anywhere in the world with flexible hours." },
  { icon: <Heart className="w-5 h-5" />, title: "Health & wellness", desc: "Comprehensive health, dental, and vision coverage for you and dependents." },
  { icon: <DollarSign className="w-5 h-5" />, title: "Competitive pay", desc: "Salary benchmarks against top-tier tech companies, plus equity." },
  { icon: <Monitor className="w-5 h-5" />, title: "Home office budget", desc: "Annual stipend for your workspace, plus a new laptop every two years." },
  { icon: <BookOpen className="w-5 h-5" />, title: "Learning budget", desc: "$2,000/year for courses, conferences, books, and workshops." },
  { icon: <Coffee className="w-5 h-5" />, title: "Retreats & gatherings", desc: "Quarterly team meetups in inspiring cities around the world." },
];

/* =====================================================================
   ROLE CARD
   ===================================================================== */

function RoleCard({ role }: { role: Role }) {
  return (
    <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 md:p-7 hover:border-[#c45d3a]/20 transition-all duration-300 group">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-inter font-semibold text-[#c45d3a] bg-[#c45d3a]/8 px-2 py-0.5 rounded-full">
              {role.department}
            </span>
            <span className="text-[11px] font-inter text-wk-meta-grey/60 dark:text-white/30">
              {role.type}
            </span>
          </div>
          <h3 className="font-garamond text-lg md:text-xl font-semibold text-wk-ink dark:text-white group-hover:text-[#c45d3a] transition-colors">
            {role.title}
          </h3>
        </div>
        <div className="flex items-center gap-1 text-xs font-inter text-wk-meta-grey/60 dark:text-white/30 shrink-0">
          <MapPin className="w-3.5 h-3.5" />
          {role.location}
        </div>
      </div>

      <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed mb-5">
        {role.description}
      </p>

      <div className="flex flex-wrap gap-2 mb-5">
        {role.highlights.map((h) => (
          <span
            key={h}
            className="text-[11px] font-inter font-medium text-wk-meta-grey/70 dark:text-white/40 bg-wk-paper dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/5 px-2.5 py-1 rounded-md"
          >
            {h}
          </span>
        ))}
      </div>

      <Link
        to={`/careers/${role.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-inter font-medium text-[#c45d3a] hover:gap-2.5 transition-all"
      >
        View role
        <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

/* =====================================================================
   FOOTER
   ===================================================================== */

function CareersFooter() {
  return (
    <footer className="bg-wk-paper dark:bg-[#2a1810] border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-wk-meta-grey/40 dark:text-white/15 font-inter">
          &copy; {new Date().getFullYear()} Easel. All rights reserved.
        </p>
        <div className="flex items-center gap-4">
          <Link to="/privacy-policy" className="text-xs font-inter text-wk-meta-grey/60 hover:text-wk-ink transition-colors">
            Privacy Policy
          </Link>
          <Link to="/terms-of-service" className="text-xs font-inter text-wk-meta-grey/60 hover:text-wk-ink transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}

/* =====================================================================
   PAGE
   ===================================================================== */

export default function CareersPage() {
  const [activeDept, setActiveDept] = useState("All");
  const departments = ["All", ...new Set(OPEN_ROLES.map((r) => r.department))];
  const filtered = activeDept === "All" ? OPEN_ROLES : OPEN_ROLES.filter((r) => r.department === activeDept);

  return (
    <>
      <SiteMeta
        pageTitle="Careers at Easel"
        pageDescription="Join the team building the future of creative work. Open roles in engineering, design, AI, and operations."
      />
      <div className="min-h-screen bg-wk-paper dark:bg-[#2a1810] font-inter animate-page-enter">
        <CareersNav />

        {/* Hero */}
        <section className="relative pt-32 md:pt-40 pb-16 md:pb-24 bg-wk-paper dark:bg-[#2a1810] overflow-hidden">
          <div className="absolute top-0 right-0 w-[50%] h-full opacity-20">
            <div className="absolute top-[15%] right-[10%] w-80 h-80 rounded-full bg-gradient-to-br from-[#c45d3a]/8 to-transparent blur-3xl" />
            <div className="absolute bottom-[25%] right-[5%] w-96 h-96 rounded-full bg-gradient-to-br from-[#d4a853]/6 to-transparent blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 md:px-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-6">
                <Briefcase className="w-3.5 h-3.5 text-[#c45d3a]" />
                <span className="text-xs font-inter font-medium text-[#c45d3a] tracking-wide">
                  We are hiring
                </span>
              </div>
              <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink dark:text-white leading-tight mb-5">
                Build the future of{" "}
                <span className="text-[#c45d3a]">creative work.</span>
              </h1>
              <p className="text-base md:text-lg text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed max-w-xl mb-8">
                Easel is a fully remote team of designers, engineers, and writers who believe great tools should feel invisible. Join us.
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs font-inter text-wk-meta-grey/50 dark:text-white/20">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Fully remote
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Growing team
                </span>
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Fast-moving
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="bg-wk-paper-warm dark:bg-[#1e1814] border-y border-wk-line/60 dark:border-white/5 py-16 md:py-20">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
              {[
                {
                  num: "01",
                  title: "Craft over speed",
                  desc: "We ship fast, but never at the expense of quality. Every animation timing, every default setting, every API response shape is debated.",
                },
                {
                  num: "02",
                  title: "Remote by design",
                  desc: "We are not a co-located company that went remote. We were built this way from day one. Async-first, documentation-heavy, trust-based.",
                },
                {
                  num: "03",
                  title: "Users over metrics",
                  desc: "We measure success by the quality of work our users publish, not by sign-up velocity. The product sells itself when it is genuinely useful.",
                },
              ].map((v) => (
                <div key={v.num}>
                  <span className="font-garamond text-2xl font-semibold text-wk-meta-grey/30 dark:text-white/15 mb-3 block">
                    {v.num}
                  </span>
                  <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white mb-3">
                    {v.title}
                  </h3>
                  <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter leading-relaxed">
                    {v.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
              <span className="wk-label mb-3 block">Benefits</span>
              <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                The things that matter
              </h2>
              <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter">
                We believe great work happens when people feel supported, trusted, and free to focus.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {BENEFITS.map((b) => (
                <div
                  key={b.title}
                  className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 hover:border-[#c45d3a]/15 transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#c45d3a]/8 flex items-center justify-center text-[#c45d3a] mb-4">
                    {b.icon}
                  </div>
                  <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white mb-2">
                    {b.title}
                  </h3>
                  <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter leading-relaxed">
                    {b.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Open roles */}
        <section className="bg-wk-paper-warm dark:bg-[#1e1814] border-t border-wk-line/60 dark:border-white/5 py-16 md:py-24">
          <div className="max-w-4xl mx-auto px-4 md:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
              <div>
                <span className="wk-label mb-3 block">Open positions</span>
                <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight">
                  {filtered.length} role{filtered.length !== 1 ? "s" : ""} available
                </h2>
              </div>

              {/* Department filter */}
              <div className="flex flex-wrap gap-2">
                {departments.map((d) => (
                  <button
                    key={d}
                    onClick={() => setActiveDept(d)}
                    className={`px-3 py-1.5 rounded-full text-xs font-inter font-medium transition-all whitespace-nowrap ${
                      activeDept === d
                        ? "bg-ink-black text-white"
                        : "bg-white dark:bg-white/[0.03] border border-wk-line/60 dark:border-white/5 text-wk-meta-grey dark:text-white/40 hover:text-wk-ink dark:hover:text-white"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filtered.map((role) => (
                <RoleCard key={role.id} role={role} />
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="text-center py-12">
                <p className="text-sm text-wk-meta-grey/50 font-inter">
                  No open roles in this department right now. Check back soon or send us your CV at{" "}
                  <a href="mailto:careers@easelmode.com" className="text-[#c45d3a] hover:underline">
                    careers@easelmode.com
                  </a>.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 md:py-24">
          <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
            <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
              Do not see the right role?
            </h2>
            <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter mb-8 max-w-md mx-auto">
              We are always looking for exceptional people. Send us your portfolio or CV and tell us what you would build at Easel.
            </p>
            <a
              href="mailto:careers@easelmode.com"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              Send a general application
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>

        <CareersFooter />
      </div>
    </>
  );
}