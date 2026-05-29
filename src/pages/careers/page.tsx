import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  ChevronRight,
  Coffee,
  DollarSign,
  Globe,
  Heart,
  MapPin,
  MessageSquare,
  Monitor,
  Users,
  Zap,
} from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import ThemeToggle from "@/components/feature/ThemeToggle";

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
    description: "Lead the development of our React-based studio interface, including complex UI features, collaboration layers, and design system architecture.",
    highlights: ["React + TypeScript", "Design systems", "Real-time sync"],
  },
  {
    id: "product-designer",
    title: "Product Designer",
    department: "Design",
    location: "Remote",
    type: "Full-time",
    description: "Shape the future of Easel's creative tools, from editor micro-interactions to the information architecture of campaign management.",
    highlights: ["Figma mastery", "Design systems", "User research"],
  },
  {
    id: "ai-ml-engineer",
    title: "AI / ML Engineer",
    department: "Engineering",
    location: "Remote",
    type: "Full-time",
    description: "Build the systems that power copy generation, strategy scoring, brand analysis, and creative evaluation pipelines.",
    highlights: ["LLMs", "Python", "Evaluation pipelines"],
  },
  {
    id: "customer-success-manager",
    title: "Customer Success Manager",
    department: "Operations",
    location: "Remote",
    type: "Full-time",
    description: "Onboard teams, run training sessions, gather feedback, and help shape product priorities from real user needs.",
    highlights: ["SaaS", "Creative industry", "Training"],
  },
  {
    id: "content-strategist",
    title: "Content Strategist",
    department: "Marketing",
    location: "Remote",
    type: "Full-time",
    description: "Tell Easel's story through essays, case studies, product marketing, and sharp thinking about design and AI.",
    highlights: ["Editorial writing", "SEO", "Brand storytelling"],
  },
];

const BENEFITS = [
  { icon: <Globe className="h-5 w-5" />, title: "Fully remote", desc: "Work from anywhere with flexible hours." },
  { icon: <Heart className="h-5 w-5" />, title: "Health & wellness", desc: "Comprehensive health support for you and dependents." },
  { icon: <DollarSign className="h-5 w-5" />, title: "Competitive pay", desc: "Salary benchmarks, thoughtful equity, and transparent growth paths." },
  { icon: <Monitor className="h-5 w-5" />, title: "Home office budget", desc: "Annual stipend for your workspace and tools." },
  { icon: <BookOpen className="h-5 w-5" />, title: "Learning budget", desc: "Courses, conferences, books, and workshops." },
  { icon: <Coffee className="h-5 w-5" />, title: "Retreats", desc: "Periodic team gatherings in inspiring cities." },
];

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
    <nav className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/92 shadow-[var(--easel-shadow-sm)] backdrop-blur-xl" : "bg-transparent"}`}>
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex h-16 items-center justify-between md:h-20">
          <SiteLogo dark />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/" className="inline-flex items-center gap-1.5 font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function RoleCard({ role }: { role: Role }) {
  return (
    <div className="group rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6 transition-all duration-300 hover:border-[rgba(142,228,186,0.28)] md:p-7">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-full bg-[var(--easel-accent-dim)] px-2 py-0.5 font-inter text-[11px] font-semibold text-[var(--easel-accent-label)]">
              {role.department}
            </span>
            <span className="font-inter text-[11px] text-[var(--easel-text-muted)]">{role.type}</span>
          </div>
          <h3 className="font-garamond text-lg font-semibold text-[var(--easel-text)] transition-colors group-hover:text-[var(--easel-accent-label)] md:text-xl">
            {role.title}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1 font-inter text-xs text-[var(--easel-text-muted)]">
          <MapPin className="h-3.5 w-3.5" /> {role.location}
        </div>
      </div>
      <p className="mb-5 font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{role.description}</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {role.highlights.map((highlight) => (
          <span key={highlight} className="rounded-md border border-[var(--easel-border)] bg-[var(--easel-bg-raised)] px-2.5 py-1 font-inter text-[11px] font-medium text-[var(--easel-text-muted)]">
            {highlight}
          </span>
        ))}
      </div>
      <Link to={`/careers/${role.id}`} className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-[var(--easel-accent-label)] transition-all hover:gap-2.5">
        View role <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function CareersFooter() {
  return (
    <footer className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row md:px-6">
        <p className="font-inter text-xs text-[var(--easel-text-muted)]">&copy; {new Date().getFullYear()} Easel. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/privacy-policy" className="font-inter text-xs text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">Privacy Policy</Link>
          <Link to="/terms-of-service" className="font-inter text-xs text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">Terms of Service</Link>
        </div>
      </div>
    </footer>
  );
}

export default function CareersPage() {
  const [activeDept, setActiveDept] = useState("All");
  const departments = ["All", ...new Set(OPEN_ROLES.map((role) => role.department))];
  const filtered = activeDept === "All" ? OPEN_ROLES : OPEN_ROLES.filter((role) => role.department === activeDept);

  return (
    <>
      <SiteMeta pageTitle="Careers at Easel" pageDescription="Join the team building the future of creative work." />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <CareersNav />
        <section className="relative overflow-hidden bg-[var(--easel-bg)] pb-16 pt-32 md:pb-24 md:pt-40">
          <div className="absolute right-[10%] top-[15%] h-80 w-80 rounded-full bg-[var(--easel-accent-glow)] blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 md:px-6">
            <div className="max-w-3xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-3 py-1.5">
                <Briefcase className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
                <span className="font-inter text-xs font-medium tracking-wide text-[var(--easel-accent-label)]">We are hiring</span>
              </div>
              <h1 className="mb-5 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl lg:text-5xl">
                Build the future of <span className="text-[var(--easel-accent-label)]">creative work.</span>
              </h1>
              <p className="mb-8 max-w-xl font-inter text-base leading-relaxed text-[var(--easel-text-muted)] md:text-lg">
                Easel is a remote team of designers, engineers, and writers who believe great tools should feel invisible. Join us.
              </p>
              <div className="flex flex-wrap items-center gap-4 font-inter text-xs text-[var(--easel-text-muted)]">
                <span className="flex items-center gap-1.5"><Globe className="h-3.5 w-3.5" /> Fully remote</span>
                <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Growing team</span>
                <span className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" /> Fast-moving</span>
              </div>
            </div>
          </div>
        </section>
        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16 md:py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 md:grid-cols-3 md:gap-12 md:px-6">
            {[
              ["01", "Craft over speed", "We ship fast, but never at the expense of quality."],
              ["02", "Remote by design", "Async-first, documentation-heavy, trust-based."],
              ["03", "Users over metrics", "We measure success by the quality of work our users publish."],
            ].map(([num, title, desc]) => (
              <div key={num}>
                <span className="mb-3 block font-garamond text-2xl font-semibold text-[var(--easel-text-faint)]">{num}</span>
                <h3 className="mb-3 font-garamond text-xl font-semibold text-[var(--easel-text)]">{title}</h3>
                <p className="font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
              <span className="wk-label mb-3 block">Benefits</span>
              <h2 className="mb-4 font-garamond text-2xl font-semibold leading-tight text-[var(--easel-text)] md:text-3xl">The things that matter</h2>
              <p className="font-inter text-sm text-[var(--easel-text-muted)]">Great work happens when people feel supported, trusted, and free to focus.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title} className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6 transition-all duration-300 hover:border-[rgba(142,228,186,0.28)]">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)]">{benefit.icon}</div>
                  <h3 className="mb-2 font-garamond text-lg font-semibold text-[var(--easel-text)]">{benefit.title}</h3>
                  <p className="font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{benefit.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16 md:py-24">
          <div className="mx-auto max-w-4xl px-4 md:px-6">
            <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="wk-label mb-3 block">Open positions</span>
                <h2 className="font-garamond text-2xl font-semibold leading-tight text-[var(--easel-text)] md:text-3xl">{filtered.length} role{filtered.length !== 1 ? "s" : ""} available</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {departments.map((department) => (
                  <button key={department} onClick={() => setActiveDept(department)} className={`rounded-full px-3 py-1.5 font-inter text-xs font-medium transition-all whitespace-nowrap ${activeDept === department ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]" : "border border-[var(--easel-border)] bg-[var(--easel-bg)] text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}>
                    {department}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">{filtered.map((role) => <RoleCard key={role.id} role={role} />)}</div>
            {filtered.length === 0 && <div className="py-12 text-center"><p className="font-inter text-sm text-[var(--easel-text-muted)]">No open roles in this department right now. Email <a href="mailto:careers@easelmode.com" className="text-[var(--easel-accent-label)] hover:underline">careers@easelmode.com</a>.</p></div>}
          </div>
        </section>
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-3xl px-4 text-center md:px-6">
            <h2 className="mb-4 font-garamond text-2xl font-semibold leading-tight text-[var(--easel-text)] md:text-3xl">Do not see the right role?</h2>
            <p className="mx-auto mb-8 max-w-md font-inter text-sm text-[var(--easel-text-muted)]">Send us your portfolio or CV and tell us what you would build at Easel.</p>
            <a href="mailto:careers@easelmode.com" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--easel-accent)] px-6 py-3 font-inter text-sm font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)] whitespace-nowrap">
              <MessageSquare className="h-4 w-4" /> Send a general application <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>
        <CareersFooter />
      </div>
    </>
  );
}
