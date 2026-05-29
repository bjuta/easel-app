import { Link } from "react-router-dom";
import { Zap, ArrowRight, CheckCircle2 } from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";

export default function FeaturesCTAFooter() {
  const productLinks = [
    { label: "Features", href: "/features" },
    { label: "Pricing", href: "/pricing" },
    { label: "Content Studio", href: "/studio" },
    { label: "Campaign Packs", href: "/studio/campaigns" },
  ];

  const companyLinks = [
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Careers", href: "/careers" },
    { label: "Press", href: "/press" },
  ];

  const supportLinks = [
    { label: "Help Center", href: "/help" },
    { label: "Contact Us", href: "/support" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms of Service", href: "/terms-of-service" },
  ];

  const FooterColumn = ({ title, links }: { title: string; links: { label: string; href: string }[] }) => (
    <div>
      <h4 className="mb-4 font-inter text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">
        {title}
      </h4>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              to={link.href}
              className="font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <>
      <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg)] py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-4 text-center md:px-6">
          <h2 className="mb-5 font-garamond text-3xl font-semibold leading-tight text-[var(--easel-text)] md:text-4xl lg:text-5xl">
            Your ideas deserve better tools.
          </h2>
          <p className="mx-auto mb-10 max-w-lg font-inter text-base leading-relaxed text-[var(--easel-text-muted)]">
            One studio. No switching. No brand drift. Start shipping work you are proud of — today.
          </p>
          <div className="mb-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--easel-accent)] px-7 py-3.5 font-inter text-sm font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)] whitespace-nowrap"
            >
              <Zap className="h-4 w-4" />
              Start your free trial
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] px-7 py-3.5 font-inter text-sm font-medium text-[var(--easel-text)] transition-colors hover:bg-[var(--easel-bg-raised)] whitespace-nowrap"
            >
              View pricing
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 font-inter text-xs text-[var(--easel-text-muted)]">
            {["No credit card required", "14-day free trial", "Cancel anytime"].map((item) => (
              <span key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
          <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <SiteLogo dark />
              </div>
              <p className="mb-5 max-w-xs font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">
                The content studio for people who actually make things. AI-powered, brand-guarded, built so your work looks like you — not like a template.
              </p>
            </div>
            <FooterColumn title="Product" links={productLinks} />
            <FooterColumn title="Company" links={companyLinks} />
            <FooterColumn title="Support" links={supportLinks} />
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--easel-border)] pt-8 sm:flex-row">
            <p className="font-inter text-xs text-[var(--easel-text-muted)]">
              &copy; {new Date().getFullYear()} Easel. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              {["twitter-x", "instagram", "linkedin"].map((icon) => (
                <a
                  key={icon}
                  href="#"
                  className="text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]"
                  aria-label={icon}
                >
                  <i className={`ri-${icon}-line flex h-5 w-5 items-center justify-center text-base`} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
