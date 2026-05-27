import { Link } from "react-router-dom";
import { Zap, ArrowRight, CheckCircle2 } from "lucide-react";
import ThemeToggle from "@/components/feature/ThemeToggle";
import SiteLogo from "@/components/feature/SiteLogo";

export default function FeaturesCTAFooter() {
  return (
    <>
      <section className="bg-wk-paper dark:bg-[#2a1810] py-20 md:py-28 border-t border-wk-line/60 dark:border-white/5">
        <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
          <h2 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink dark:text-white leading-tight mb-5">
            Your ideas deserve better tools.
          </h2>
          <p className="text-base text-wk-meta-grey/70 dark:text-white/30 leading-relaxed mb-10 max-w-lg mx-auto font-inter">
            One studio. No switching. No brand drift. Start shipping work you are proud of — today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#c45d3a] text-[#2a1810] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              Start your free trial
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white dark:bg-white/[0.05] text-wk-ink dark:text-white border border-wk-line dark:border-white/10 rounded-lg text-sm font-inter font-medium hover:bg-wk-soft-grey dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
            >
              View pricing
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-wk-meta-grey/50 dark:text-white/20 font-inter">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#c45d3a]" />
              No credit card required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#c45d3a]" />
              14-day free trial
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#c45d3a]" />
              Cancel anytime
            </span>
          </div>
        </div>
      </section>

      <footer className="bg-wk-paper dark:bg-[#2a1810] border-t border-wk-line/60 dark:border-white/5">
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
              <h4 className="text-[11px] font-inter font-semibold text-white/30 uppercase tracking-wider mb-4">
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
              <h4 className="text-[11px] font-inter font-semibold text-white/30 uppercase tracking-wider mb-4">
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
              <h4 className="text-[11px] font-inter font-semibold text-white/30 uppercase tracking-wider mb-4">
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

          <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-wk-meta-grey/40 dark:text-white/15 font-inter">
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
    </>
  );
}