import { Link, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  MapPin,
  Clock,
  DollarSign,
  Monitor,
  BookOpen,
  Heart,
  Globe,
  Coffee,
  CheckCircle2,
  MessageSquare,
  Send,
  ChevronRight,
} from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import ThemeToggle from "@/components/feature/ThemeToggle";
import NotFound from "@/pages/NotFound";

/* =====================================================================
   ROLE DATA (mirrors careers/page.tsx)
   ===================================================================== */

interface Role {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  highlights: string[];
  responsibilities: string[];
  requirements: string[];
  niceToHave?: string[];
}

const ROLES: Role[] = [
  {
    id: "senior-frontend-engineer",
    title: "Senior Frontend Engineer",
    department: "Engineering",
    location: "Remote",
    type: "Full-time",
    description:
      "Lead the development of our React-based studio interface. You will own complex UI features like the composition editor, real-time collaboration layers, and design system architecture.",
    highlights: ["React + TypeScript", "Design systems", "Real-time sync"],
    responsibilities: [
      "Architect and build core studio UI components using React, TypeScript, and Tailwind CSS",
      "Implement real-time collaboration features using WebSockets and optimistic UI patterns",
      "Own the design system and component library used across all studio surfaces",
      "Collaborate with product designers to translate Figma designs into pixel-perfect implementations",
      "Mentor junior engineers and lead code reviews",
      "Optimize rendering performance for large canvas compositions",
    ],
    requirements: [
      "5+ years of production experience with React and modern frontend tooling",
      "Deep understanding of browser rendering, state management, and performance optimization",
      "Experience building or maintaining component libraries / design systems",
      "Strong TypeScript skills and comfort with strict type safety",
      "Experience with real-time sync technologies (WebSockets, CRDTs, or similar)",
    ],
    niceToHave: [
      "Experience with canvas-based rendering (Fabric.js, Konva, or custom Canvas API)",
      "Background in creative tools, Figma plugins, or design software",
      "Contributions to open-source frontend libraries",
    ],
  },
  {
    id: "product-designer",
    title: "Product Designer",
    department: "Design",
    location: "Remote",
    type: "Full-time",
    description:
      "Shape the future of Easel's creative tools. You'll work across the entire product — from micro-interactions in the editor to the information architecture of our campaign management system.",
    highlights: ["Figma mastery", "Design systems", "User research"],
    responsibilities: [
      "Design end-to-end user experiences for the Easel studio and web surfaces",
      "Own the design system tokens, components, and documentation",
      "Conduct user research and usability testing with creative teams",
      "Create high-fidelity prototypes for complex interaction patterns",
      "Collaborate closely with engineers to ensure design fidelity in production",
      "Evolve our visual language while maintaining consistency across the product",
    ],
    requirements: [
      "4+ years of product design experience in SaaS or creative tools",
      "A portfolio demonstrating strong interaction design and visual craft",
      "Expert-level proficiency in Figma and prototyping tools",
      "Experience building or contributing to design systems",
      "Comfort working in an iterative, feedback-heavy environment",
    ],
    niceToHave: [
      "Experience with motion design and micro-interaction prototyping",
      "Background in editorial design, publishing, or content creation tools",
      "Familiarity with frontend constraints (HTML, CSS, responsive design)",
    ],
  },
  {
    id: "ai-ml-engineer",
    title: "AI / ML Engineer",
    department: "Engineering",
    location: "Remote",
    type: "Full-time",
    description:
      "Build the models that power our copy generation, strategy scoring, and brand analysis. You'll work with LLMs, fine-tune models for creative writing tasks, and build evaluation pipelines.",
    highlights: ["LLMs & fine-tuning", "Python / PyTorch", "Evaluation pipelines"],
    responsibilities: [
      "Design and implement LLM-powered features for AI copy generation and strategy scoring",
      "Fine-tune models for creative writing, brand voice matching, and editorial tone",
      "Build evaluation frameworks to measure output quality, safety, and brand alignment",
      "Optimize inference latency and cost for production-scale usage",
      "Collaborate with product and design to ship AI features that feel magical, not mechanical",
      "Stay current with latest research in NLP, generative AI, and prompt engineering",
    ],
    requirements: [
      "3+ years of experience in machine learning engineering or applied AI",
      "Strong Python skills and experience with PyTorch or TensorFlow",
      "Hands-on experience with LLMs (OpenAI, Anthropic, open-source models)",
      "Experience building and deploying ML models in production environments",
      "Understanding of NLP fundamentals and transformer architectures",
    ],
    niceToHave: [
      "Published research or contributions to open-source ML projects",
      "Experience with vector databases and retrieval-augmented generation (RAG)",
      "Background in computational linguistics or creative writing",
    ],
  },
  {
    id: "customer-success-manager",
    title: "Customer Success Manager",
    department: "Operations",
    location: "Remote",
    type: "Full-time",
    description:
      "Be the voice of our customers inside Easel. You'll onboard new teams, run training sessions, gather feedback, and help shape our product roadmap based on real user needs.",
    highlights: ["SaaS experience", "Creative industry", "Onboarding & training"],
    responsibilities: [
      "Own the post-sale customer journey from onboarding through renewal",
      "Run personalized onboarding sessions for creative teams and agencies",
      "Proactively identify expansion opportunities and churn risks",
      "Gather structured customer feedback and communicate it to product and engineering",
      "Build help documentation, video tutorials, and best-practice guides",
      "Collaborate with sales on upsell motions and case study development",
    ],
    requirements: [
      "3+ years in customer success, account management, or related roles in SaaS",
      "Experience working with creative teams, agencies, or media organizations",
      "Strong written and verbal communication skills",
      "Data-driven approach to measuring customer health and satisfaction",
      "Comfort working in fast-moving, early-stage product environments",
    ],
    niceToHave: [
      "Experience with content creation, design, or social media workflows",
      "Background in product-led growth (PLG) motions",
      "Multilingual capabilities for global customer base",
    ],
  },
  {
    id: "content-strategist",
    title: "Content Strategist",
    department: "Marketing",
    location: "Remote",
    type: "Full-time",
    description:
      "Tell Easel's story to the creative world. You'll own our blog, case studies, and product marketing — writing about design, AI, and the future of creative work.",
    highlights: ["Editorial writing", "SEO & analytics", "Brand storytelling"],
    responsibilities: [
      "Own the Easel Journal — our blog, newsletter, and long-form content",
      "Write case studies that showcase customer success and product value",
      "Develop product marketing copy for launches, feature releases, and campaigns",
      "Build and execute an SEO strategy that drives qualified organic traffic",
      "Collaborate with design on visual storytelling and brand consistency",
      "Repurpose content across channels: social, email, community, and events",
    ],
    requirements: [
      "4+ years in content marketing, editorial, or product marketing",
      "Exceptional writing and editing skills with an editorial voice",
      "Proven ability to write about technical topics for creative audiences",
      "Experience with SEO tools, content calendars, and distribution strategy",
      "Comfort working in fast-moving startup environments",
    ],
    niceToHave: [
      "Background in journalism, publishing, or creative industries",
      "Experience building communities around creative tools",
      "Video or podcast production experience",
    ],
  },
];

const BENEFITS = [
  { icon: <Globe className="w-5 h-5" />, title: "Fully remote", desc: "Work from anywhere in the world with flexible hours." },
  { icon: <Heart className="w-5 h-5" />, title: "Health & wellness", desc: "Comprehensive health, dental, and vision coverage." },
  { icon: <DollarSign className="w-5 h-5" />, title: "Competitive pay", desc: "Top-tier salary benchmarks plus meaningful equity." },
  { icon: <Monitor className="w-5 h-5" />, title: "Home office budget", desc: "Annual stipend for your workspace and a new laptop every two years." },
  { icon: <BookOpen className="w-5 h-5" />, title: "Learning budget", desc: "$2,000/year for courses, conferences, books, and workshops." },
  { icon: <Coffee className="w-5 h-5" />, title: "Team retreats", desc: "Quarterly gatherings in inspiring cities around the world." },
];

/* =====================================================================
   NAV
   ===================================================================== */

function RoleNav() {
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
          ? "bg-white/95 dark:bg-[#1D1D2C]/95 backdrop-blur-md border-b border-wk-line dark:border-white/5 shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo dark />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/careers"
              className="inline-flex items-center gap-1.5 text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              All roles
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

/* =====================================================================
   APPLICATION FORM
   ===================================================================== */

function ApplicationForm({ roleTitle }: { roleTitle: string }) {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-8 md:p-10 text-center">
        <div className="w-12 h-12 rounded-full bg-[#c45d3a]/10 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-6 h-6 text-[#c45d3a]" />
        </div>
        <h3 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white mb-2">
          Application received
        </h3>
        <p className="text-sm text-wk-meta-grey/70 dark:text-white/30 font-inter mb-6">
          Thank you for applying to the {roleTitle} position. We review every application personally and will be in touch within 5 business days.
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-white/[0.05] border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium text-wk-ink dark:text-white hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors"
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form
      data-readdy-form
      action="https://readdy.ai/api/form/d87qgufpdngvj9d69h60"
      method="POST"
      className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 md:p-8 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new URLSearchParams();
        const formData = new FormData(form);
        formData.forEach((value, key) => {
          data.append(key, value as string);
        });
        fetch(form.action, {
          method: "POST",
          body: data,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        }).then(() => setSubmitted(true));
      }}
    >
      <input type="hidden" name="role" value={roleTitle} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="firstName" className="block text-xs font-inter font-medium text-wk-ink dark:text-white mb-1.5">
            First name
          </label>
          <input
            type="text"
            id="firstName"
            name="firstName"
            required
            placeholder="Jane"
            className="w-full px-3 py-2.5 rounded-lg border border-wk-line/70 dark:border-white/8 bg-white dark:bg-white/[0.02] text-sm font-inter text-wk-ink dark:text-white placeholder:text-wk-meta-grey/40 focus:outline-none focus:border-[#c45d3a]/30"
          />
        </div>
        <div>
          <label htmlFor="lastName" className="block text-xs font-inter font-medium text-wk-ink dark:text-white mb-1.5">
            Last name
          </label>
          <input
            type="text"
            id="lastName"
            name="lastName"
            required
            placeholder="Doe"
            className="w-full px-3 py-2.5 rounded-lg border border-wk-line/70 dark:border-white/8 bg-white dark:bg-white/[0.02] text-sm font-inter text-wk-ink dark:text-white placeholder:text-wk-meta-grey/40 focus:outline-none focus:border-[#c45d3a]/30"
          />
        </div>
      </div>

      <div>
        <label htmlFor="email" className="block text-xs font-inter font-medium text-wk-ink dark:text-white mb-1.5">
          Email address
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          placeholder="jane@example.com"
          className="w-full px-3 py-2.5 rounded-lg border border-wk-line/70 dark:border-white/8 bg-white dark:bg-white/[0.02] text-sm font-inter text-wk-ink dark:text-white placeholder:text-wk-meta-grey/40 focus:outline-none focus:border-[#c45d3a]/30"
        />
      </div>

      <div>
        <label htmlFor="linkedin" className="block text-xs font-inter font-medium text-wk-ink dark:text-white mb-1.5">
          LinkedIn profile (optional)
        </label>
        <input
          type="url"
          id="linkedin"
          name="linkedin"
          placeholder="https://linkedin.com/in/..."
          className="w-full px-3 py-2.5 rounded-lg border border-wk-line/70 dark:border-white/8 bg-white dark:bg-white/[0.02] text-sm font-inter text-wk-ink dark:text-white placeholder:text-wk-meta-grey/40 focus:outline-none focus:border-[#c45d3a]/30"
        />
      </div>

      <div>
        <label htmlFor="portfolio" className="block text-xs font-inter font-medium text-wk-ink dark:text-white mb-1.5">
          Portfolio / Website (optional)
        </label>
        <input
          type="url"
          id="portfolio"
          name="portfolio"
          placeholder="https://..."
          className="w-full px-3 py-2.5 rounded-lg border border-wk-line/70 dark:border-white/8 bg-white dark:bg-white/[0.02] text-sm font-inter text-wk-ink dark:text-white placeholder:text-wk-meta-grey/40 focus:outline-none focus:border-[#c45d3a]/30"
        />
      </div>

      <div>
        <label htmlFor="coverLetter" className="block text-xs font-inter font-medium text-wk-ink dark:text-white mb-1.5">
          Why Easel? (optional)
        </label>
        <textarea
          id="coverLetter"
          name="coverLetter"
          rows={4}
          maxLength={500}
          placeholder="Tell us what excites you about this role..."
          className="w-full px-3 py-2.5 rounded-lg border border-wk-line/70 dark:border-white/8 bg-white dark:bg-white/[0.02] text-sm font-inter text-wk-ink dark:text-white placeholder:text-wk-meta-grey/40 focus:outline-none focus:border-[#c45d3a]/30 resize-none"
        />
        <p className="text-[11px] text-wk-meta-grey/40 mt-1 font-inter">Max 500 characters</p>
      </div>

      <button
        type="submit"
        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        <Send className="w-4 h-4" />
        Submit application
      </button>
    </form>
  );
}

/* =====================================================================
   FOOTER
   ===================================================================== */

function RoleFooter() {
  return (
    <footer className="bg-wk-paper dark:bg-[#1D1D2C] border-t border-wk-line/60 dark:border-white/5">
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

export default function CareersDetailPage() {
  const { id } = useParams<{ id: string }>();
  const role = ROLES.find((r) => r.id === id);

  if (!role) {
    return <NotFound />;
  }

  return (
    <>
      <SiteMeta
        pageTitle={`${role.title} — Careers at Easel`}
        pageDescription={`Apply for the ${role.title} position at Easel. ${role.description}`}
      />
      <div className="min-h-screen bg-wk-paper dark:bg-[#1D1D2C] font-inter animate-page-enter">
        <RoleNav />

        {/* Hero */}
        <section className="pt-32 md:pt-40 pb-12 md:pb-20 bg-wk-paper dark:bg-[#1D1D2C]">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="max-w-4xl">
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-[11px] font-inter font-semibold text-[#c45d3a] bg-[#c45d3a]/8 px-2.5 py-0.5 rounded-full">
                  {role.department}
                </span>
                <span className="text-xs text-wk-meta-grey/60 dark:text-white/30 font-inter">
                  {role.type}
                </span>
              </div>
              <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                {role.title}
              </h1>
              <p className="text-base md:text-lg text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed max-w-2xl mb-8">
                {role.description}
              </p>
              <div className="flex flex-wrap items-center gap-6 text-sm font-inter text-wk-meta-grey/60 dark:text-white/25">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {role.location}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {role.type}
                </span>
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" />
                  {role.department}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Content grid */}
        <section className="pb-16 md:pb-24">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12 lg:gap-16">
              {/* Left — details */}
              <div className="space-y-10">
                {/* Responsibilities */}
                <div>
                  <h2 className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink dark:text-white mb-5">
                    What you will do
                  </h2>
                  <ul className="space-y-3">
                    {role.responsibilities.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
                        <span className="text-sm text-wk-meta-grey/80 dark:text-white/35 font-inter leading-relaxed">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Requirements */}
                <div>
                  <h2 className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink dark:text-white mb-5">
                    What we are looking for
                  </h2>
                  <ul className="space-y-3">
                    {role.requirements.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-[#c45d3a] shrink-0 mt-0.5" />
                        <span className="text-sm text-wk-meta-grey/80 dark:text-white/35 font-inter leading-relaxed">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Nice to have */}
                {role.niceToHave && (
                  <div>
                    <h2 className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink dark:text-white mb-5">
                      Nice to have
                    </h2>
                    <ul className="space-y-3">
                      {role.niceToHave.map((item) => (
                        <li key={item} className="flex items-start gap-3">
                          <span className="w-4 h-4 rounded-full border border-[#c45d3a]/40 shrink-0 mt-0.5" />
                          <span className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter leading-relaxed">
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Benefits teaser */}
                <div>
                  <h2 className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink dark:text-white mb-5">
                    What we offer
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BENEFITS.map((b) => (
                      <div
                        key={b.title}
                        className="flex items-start gap-3 p-4 rounded-xl border border-wk-line/60 dark:border-white/5 bg-white dark:bg-white/[0.02]"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#c45d3a]/8 flex items-center justify-center text-[#c45d3a] shrink-0">
                          {b.icon}
                        </div>
                        <div>
                          <p className="text-sm font-inter font-medium text-wk-ink dark:text-white">
                            {b.title}
                          </p>
                          <p className="text-xs text-wk-meta-grey/60 dark:text-white/20 font-inter mt-0.5">
                            {b.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Other roles */}
                <div className="pt-6 border-t border-wk-line/60 dark:border-white/5">
                  <h2 className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink dark:text-white mb-5">
                    Other open roles
                  </h2>
                  <div className="space-y-3">
                    {ROLES.filter((r) => r.id !== role.id).map((r) => (
                      <Link
                        key={r.id}
                        to={`/careers/${r.id}`}
                        className="flex items-center justify-between p-4 rounded-xl border border-wk-line/60 dark:border-white/5 bg-white dark:bg-white/[0.02] hover:border-[#c45d3a]/20 transition-all group"
                      >
                        <div>
                          <p className="text-sm font-inter font-medium text-wk-ink dark:text-white group-hover:text-[#c45d3a] transition-colors">
                            {r.title}
                          </p>
                          <p className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter mt-0.5">
                            {r.department} · {r.location}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-wk-meta-grey/30 group-hover:text-[#c45d3a] transition-colors" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right — application form */}
              <div className="lg:sticky lg:top-28 self-start">
                <h2 className="font-garamond text-xl font-semibold text-wk-ink dark:text-white mb-4">
                  Apply for this role
                </h2>
                <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter mb-6">
                  We read every application personally. No cover letter required — just tell us what excites you about Easel.
                </p>
                <ApplicationForm roleTitle={role.title} />
              </div>
            </div>
          </div>
        </section>

        <RoleFooter />
      </div>
    </>
  );
}