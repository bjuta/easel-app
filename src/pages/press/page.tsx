import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, ExternalLink, FileText, Image, Mail, Newspaper, Palette, Video } from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import ThemeToggle from "@/components/feature/ThemeToggle";

const PRESS_MENTIONS = [
  ["TechCrunch", "March 2025", "Easel raises $4.2M to build the editorial content studio for creative teams"],
  ["The Verge", "January 2025", "How Easel is using AI to help creative teams ship polished content at speed"],
  ["Fast Company", "November 2024", "The 10 most innovative design tools of 2024"],
  ["Design Week", "September 2024", "Inside Easel's brand-guarded AI copy engine"],
  ["Creative Review", "July 2024", "Why editorial teams are switching to Easel for campaign production"],
];

const ASSETS = [
  { icon: <Image className="h-5 w-5" />, title: "Logo kit", desc: "PNG, SVG, and monochrome versions of the Easel logo.", format: "ZIP — 2.4 MB" },
  { icon: <Palette className="h-5 w-5" />, title: "Brand guidelines", desc: "Color, typography, spacing, and brand usage rules.", format: "PDF — 1.8 MB" },
  { icon: <FileText className="h-5 w-5" />, title: "Fact sheet", desc: "Company overview, key metrics, leadership bios, and funding history.", format: "PDF — 840 KB" },
  { icon: <Video className="h-5 w-5" />, title: "Product screenshots", desc: "High-resolution studio screenshots and UI crops for editorial use.", format: "ZIP — 18 MB" },
];

function PressNav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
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
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function PressFooter() {
  return (
    <footer className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row md:px-6">
        <p className="font-inter text-xs text-[var(--easel-text-muted)]">&copy; {new Date().getFullYear()} Easel. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <Link to="/privacy-policy" className="font-inter text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Privacy Policy</Link>
          <Link to="/terms-of-service" className="font-inter text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Terms of Service</Link>
        </div>
      </div>
    </footer>
  );
}

export default function PressPage() {
  return (
    <>
      <SiteMeta pageTitle="Press & Media" pageDescription="Press kit, media assets, and recent coverage for Easel." />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <PressNav />
        <section className="relative overflow-hidden bg-[var(--easel-bg)] pb-16 pt-32 md:pb-24 md:pt-40">
          <div className="absolute right-[10%] top-[15%] h-80 w-80 rounded-full bg-[var(--easel-accent-glow)] blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 md:px-6">
            <div className="max-w-3xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-3 py-1.5">
                <Newspaper className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
                <span className="text-xs font-medium tracking-wide text-[var(--easel-accent-label)]">Press & Media</span>
              </div>
              <h1 className="mb-5 font-garamond text-3xl font-semibold leading-tight md:text-4xl lg:text-5xl">The story of <span className="text-[var(--easel-accent-label)]">Easel.</span></h1>
              <p className="mb-8 max-w-xl text-base leading-relaxed text-[var(--easel-text-muted)] md:text-lg">Download brand assets, read our story, and get in touch with our communications team.</p>
              <div className="flex flex-wrap items-center gap-4">
                <a href="mailto:press@easelmode.com" className="inline-flex items-center gap-2 rounded-lg bg-[var(--easel-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]"><Mail className="h-4 w-4" /> Contact press team</a>
                <a href="#assets" className="inline-flex items-center gap-2 rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--easel-text)] hover:bg-[var(--easel-bg-raised)]"><Download className="h-4 w-4" /> Download assets</a>
              </div>
            </div>
          </div>
        </section>
        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-12 md:py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 md:grid-cols-4 md:px-6">
            {[["Founded", "2023"], ["Team size", "24 people"], ["Countries", "12"], ["Users", "12,000+"]].map(([label, value]) => (
              <div key={label} className="text-center"><p className="mb-1 font-garamond text-2xl font-semibold md:text-3xl">{value}</p><p className="text-xs uppercase tracking-wider text-[var(--easel-text-muted)]">{label}</p></div>
            ))}
          </div>
        </section>
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-4xl px-4 md:px-6">
            <div className="mb-10"><span className="wk-label mb-3 block">Coverage</span><h2 className="font-garamond text-2xl font-semibold md:text-3xl">Recent press</h2></div>
            <div className="space-y-3">
              {PRESS_MENTIONS.map(([outlet, date, title]) => (
                <a key={title} href="#" className="group flex flex-col gap-2 rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 transition-all hover:border-[rgba(142,228,186,0.28)] sm:flex-row sm:items-center sm:gap-4">
                  <span className="shrink-0 rounded-full bg-[var(--easel-accent-dim)] px-2 py-0.5 text-[11px] font-semibold text-[var(--easel-accent-label)]">{outlet}</span>
                  <h3 className="min-w-0 flex-1 truncate text-sm font-medium transition-colors group-hover:text-[var(--easel-accent-label)]">{title}</h3>
                  <span className="text-xs text-[var(--easel-text-muted)]">{date}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--easel-text-muted)] group-hover:text-[var(--easel-accent-label)]" />
                </a>
              ))}
            </div>
          </div>
        </section>
        <section id="assets" className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mx-auto mb-12 max-w-2xl text-center md:mb-16"><span className="wk-label mb-3 block">Assets</span><h2 className="mb-4 font-garamond text-2xl font-semibold md:text-3xl">Brand kit & media downloads</h2><p className="text-sm text-[var(--easel-text-muted)]">All assets are provided under our Brand Guidelines.</p></div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
              {ASSETS.map((asset) => (
                <div key={asset.title} className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg)] p-6 transition-all hover:border-[rgba(142,228,186,0.28)]">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)]">{asset.icon}</div>
                  <h3 className="mb-2 font-garamond text-lg font-semibold">{asset.title}</h3>
                  <p className="mb-4 text-sm leading-relaxed text-[var(--easel-text-muted)]">{asset.desc}</p>
                  <span className="text-[11px] text-[var(--easel-text-muted)]">{asset.format}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
        <PressFooter />
      </div>
    </>
  );
}
