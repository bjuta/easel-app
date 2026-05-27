import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Newspaper,
  Download,
  ExternalLink,
  Mail,
  Image,
  FileText,
  Video,
  Palette,
  ArrowRight,
  MessageSquare,
  Calendar,
  User,
  ChevronRight,
} from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

/* =====================================================================
   NAV
   ===================================================================== */

function PressNav() {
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
   PRESS MENTIONS
   ===================================================================== */

const PRESS_MENTIONS = [
  {
    outlet: "TechCrunch",
    date: "March 2025",
    title: "Easel raises $4.2M to build the editorial content studio for creative teams",
    url: "#",
  },
  {
    outlet: "The Verge",
    date: "January 2025",
    title: "How Easel is using AI to help creative teams ship polished content at speed",
    url: "#",
  },
  {
    outlet: "Fast Company",
    date: "November 2024",
    title: "The 10 most innovative design tools of 2024",
    url: "#",
  },
  {
    outlet: "Design Week",
    date: "September 2024",
    title: "Inside Easel's brand-guarded AI copy engine",
    url: "#",
  },
  {
    outlet: "Creative Review",
    date: "July 2024",
    title: "Why editorial teams are switching to Easel for campaign production",
    url: "#",
  },
];

/* =====================================================================
   BRAND ASSETS
   ===================================================================== */

const ASSETS = [
  {
    icon: <Image className="w-5 h-5" />,
    title: "Logo kit",
    desc: "PNG, SVG, and monochrome versions of the Easel logo for light and dark backgrounds.",
    format: "ZIP — 2.4 MB",
  },
  {
    icon: <Palette className="w-5 h-5" />,
    title: "Brand guidelines",
    desc: "Color palette, typography rules, spacing guidelines, and do's & don'ts for using our brand.",
    format: "PDF — 1.8 MB",
  },
  {
    icon: <FileText className="w-5 h-5" />,
    title: "Fact sheet",
    desc: "Company overview, key metrics, leadership bios, and funding history in one pagers.",
    format: "PDF — 840 KB",
  },
  {
    icon: <Video className="w-5 h-5" />,
    title: "Product screenshots",
    desc: "High-resolution studio screenshots, UI crops, and lifestyle mockups for editorial use.",
    format: "ZIP — 18 MB",
  },
];

/* =====================================================================
   FOOTER
   ===================================================================== */

function PressFooter() {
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

export default function PressPage() {
  return (
    <>
      <SiteMeta
        pageTitle="Press & Media"
        pageDescription="Press kit, media assets, and recent coverage for Easel. Download logos, brand guidelines, and fact sheets."
      />
      <div className="min-h-screen bg-wk-paper dark:bg-[#2a1810] font-inter animate-page-enter">
        <PressNav />

        {/* Hero */}
        <section className="relative pt-32 md:pt-40 pb-16 md:pb-24 bg-wk-paper dark:bg-[#2a1810] overflow-hidden">
          <div className="absolute top-0 right-0 w-[50%] h-full opacity-20">
            <div className="absolute top-[15%] right-[10%] w-80 h-80 rounded-full bg-gradient-to-br from-[#c45d3a]/8 to-transparent blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 md:px-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-6">
                <Newspaper className="w-3.5 h-3.5 text-[#c45d3a]" />
                <span className="text-xs font-inter font-medium text-[#c45d3a] tracking-wide">
                  Press & Media
                </span>
              </div>
              <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink dark:text-white leading-tight mb-5">
                The story of{" "}
                <span className="text-[#c45d3a]">Easel.</span>
              </h1>
              <p className="text-base md:text-lg text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed max-w-xl mb-8">
                Download brand assets, read our story, and get in touch with our communications team.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="mailto:press@easelmode.com"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" />
                  Contact press team
                </a>
                <a
                  href="#assets"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-white/[0.05] text-wk-ink dark:text-white border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Download assets
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Quick facts */}
        <section className="bg-wk-paper-warm dark:bg-[#1e1814] border-y border-wk-line/60 dark:border-white/5 py-12 md:py-16">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {[
                { label: "Founded", value: "2023" },
                { label: "Team size", value: "24 people" },
                { label: "Countries", value: "12" },
                { label: "Users", value: "12,000+" },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white mb-1">
                    {stat.value}
                  </p>
                  <p className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter uppercase tracking-wider">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Press mentions */}
        <section className="py-16 md:py-24">
          <div className="max-w-4xl mx-auto px-4 md:px-6">
            <div className="mb-10">
              <span className="wk-label mb-3 block">Coverage</span>
              <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight">
                Recent press
              </h2>
            </div>

            <div className="space-y-3">
              {PRESS_MENTIONS.map((m) => (
                <a
                  key={m.title}
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-5 bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-xl hover:border-[#c45d3a]/20 transition-all duration-300 group"
                >
                  <div className="shrink-0">
                    <span className="text-[11px] font-inter font-semibold text-[#c45d3a] bg-[#c45d3a]/8 px-2 py-0.5 rounded-full">
                      {m.outlet}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-inter font-medium text-wk-ink dark:text-white group-hover:text-[#c45d3a] transition-colors truncate">
                      {m.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter">
                      {m.date}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-wk-meta-grey/40 group-hover:text-[#c45d3a] transition-colors" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Brand assets */}
        <section id="assets" className="bg-wk-paper-warm dark:bg-[#1e1814] border-t border-wk-line/60 dark:border-white/5 py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
              <span className="wk-label mb-3 block">Assets</span>
              <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                Brand kit & media downloads
              </h2>
              <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter">
                All assets are provided under our Brand Guidelines. Please review them before use.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
              {ASSETS.map((asset) => (
                <div
                  key={asset.title}
                  className="bg-white dark:bg-white/[0.02] border border-wk-line/60 dark:border-white/5 rounded-2xl p-6 hover:border-[#c45d3a]/15 transition-all duration-300 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#c45d3a]/8 flex items-center justify-center text-[#c45d3a] mb-4">
                    {asset.icon}
                  </div>
                  <h3 className="font-garamond text-lg font-semibold text-wk-ink dark:text-white mb-2">
                    {asset.title}
                  </h3>
                  <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter leading-relaxed mb-4">
                    {asset.desc}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-inter text-wk-meta-grey/40 dark:text-white/20">
                      {asset.format}
                    </span>
                    <button className="inline-flex items-center gap-1 text-xs font-inter font-medium text-[#c45d3a] hover:gap-1.5 transition-all">
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="py-16 md:py-24">
          <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
            <MessageSquare className="w-10 h-10 text-[#c45d3a] mx-auto mb-5" />
            <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
              Press inquiries
            </h2>
            <p className="text-sm text-wk-meta-grey/60 dark:text-white/25 font-inter mb-8 max-w-md mx-auto">
              For interview requests, speaker bookings, product demos for editorial review, or partnership opportunities — our communications team is here to help.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="mailto:press@easelmode.com"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                press@easelmode.com
              </a>
              <Link
                to="/support"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-white/[0.05] text-wk-ink dark:text-white border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
              >
                General support
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        <PressFooter />
      </div>
    </>
  );
}