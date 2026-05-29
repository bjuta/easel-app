import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import { usePublicFooter, SiteFooterConfig } from "@/hooks/useCMS";

interface PublicFooterProps {
  minimal?: boolean;
}

const DEFAULT_FOOTER: SiteFooterConfig = {
  tagline: "One studio for your entire content operation. Copy, design, review, export — all in one place.",
  columns: [
    { title: "Product", links: [{ label: "Features", href: "/features" }, { label: "Pricing", href: "/pricing" }] },
    { title: "Company", links: [{ label: "About", href: "/about" }, { label: "Blog", href: "/blog" }] },
    { title: "Support", links: [{ label: "Help Center", href: "/support" }] },
  ],
  newsletter_enabled: true,
  social_links: [
    { platform: "twitter", icon: "ri-twitter-x-line", url: "" },
    { platform: "instagram", icon: "ri-instagram-line", url: "" },
    { platform: "linkedin", icon: "ri-linkedin-line", url: "" },
  ],
  copyright: "",
};

export default function PublicFooter({ minimal = false }: PublicFooterProps) {
  const { footer, loading } = usePublicFooter();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const effectiveFooter = loading ? DEFAULT_FOOTER : footer;
  const year = new Date().getFullYear();
  const copyrightText = effectiveFooter.copyright || `\u00a9 ${year} Easel. All rights reserved.`;

  if (minimal) {
    return (
      <footer className="bg-[--wk-paper] dark:bg-[#1D1D2C] border-t border-[--wk-line]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[--wk-meta-grey]/40 dark:text-white/15 font-inter">
            {copyrightText}
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="text-xs text-[--wk-meta-grey]/40 dark:text-white/15 font-inter hover:text-[--wk-meta-grey] dark:hover:text-white/40 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="text-xs text-[--wk-meta-grey]/40 dark:text-white/15 font-inter hover:text-[--wk-meta-grey] dark:hover:text-white/40 transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-[--wk-paper] dark:bg-[#1D1D2C] border-t border-[--wk-line]">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <SiteLogo dark />
            </div>
            <p className="text-sm text-[--wk-meta-grey]/70 dark:text-white/30 font-inter leading-relaxed mb-5 max-w-xs">
              {effectiveFooter.tagline}
            </p>
            {effectiveFooter.newsletter_enabled && (
              <form
                data-readdy-form
                action="https://readdy.ai/api/form/d87o6p2gmnqsqcm2ivbg"
                method="POST"
                className="flex gap-2"
                onSubmit={() => setSubmitted(true)}
              >
                <div className="relative flex-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[--wk-meta-grey]/50 dark:text-white/20" />
                  <input
                    type="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[--wk-line] bg-white dark:bg-white/[0.02] text-sm font-inter text-[--wk-ink] dark:text-white placeholder:text-[--wk-meta-grey]/40 dark:placeholder:text-white/15 focus:outline-none focus:border-[--wk-green]/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitted}
                  className="px-4 py-2.5 bg-[--wk-green] text-[--wk-ink] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
                >
                  {submitted ? "Subscribed!" : "Subscribe"}
                </button>
              </form>
            )}
          </div>

          {/* Footer columns */}
          {effectiveFooter.columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-[11px] font-inter font-semibold text-[--wk-meta-grey]/70 dark:text-white/40 uppercase tracking-wider mb-4">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.isExternal ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-[--wk-meta-grey]/60 dark:text-white/25 font-inter hover:text-[--wk-ink]/60 dark:hover:text-white/60 transition-colors"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        to={link.href}
                        className="text-sm text-[--wk-meta-grey]/60 dark:text-white/25 font-inter hover:text-[--wk-ink]/60 dark:hover:text-white/60 transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-[--wk-line] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[--wk-meta-grey]/40 dark:text-white/15 font-inter">
            {copyrightText}
          </p>
          <div className="flex items-center gap-4">
            {effectiveFooter.social_links.filter((s) => s.url).map((s) => (
              <a
                key={s.platform}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[--wk-meta-grey]/40 dark:text-white/15 hover:text-[--wk-meta-grey] dark:hover:text-white/40 transition-colors"
                aria-label={s.platform}
              >
                <i className={`${s.icon} text-base w-5 h-5 flex items-center justify-center`} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}