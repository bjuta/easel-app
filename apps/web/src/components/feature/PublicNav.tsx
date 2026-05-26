import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X, ArrowRight } from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import ThemeToggle from "@/components/feature/ThemeToggle";
import { usePublicNav, SiteNavConfig } from "@/hooks/useCMS";

interface PublicNavProps {
  dark?: boolean;
}

const DEFAULT_NAV: SiteNavConfig = {
  items: [
    { label: "Features", href: "/features", isExternal: false },
    { label: "Pricing", href: "/pricing", isExternal: false },
    { label: "About", href: "/about", isExternal: false },
    { label: "Blog", href: "/blog", isExternal: false },
  ],
  cta_label: "Start free trial",
  cta_href: "/auth",
  show_signin: true,
  signin_label: "Sign in",
  signin_href: "/auth?mode=login",
};

export default function PublicNav({ dark = true }: PublicNavProps) {
  const { nav, loading } = usePublicNav();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const effectiveNav = loading ? DEFAULT_NAV : nav;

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
          ? "bg-white/90 dark:bg-[--wk-soft-black]/90 backdrop-blur-xl border-b border-[--wk-line]"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo dark={dark} />

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            {effectiveNav.items.map((item) => (
              item.isExternal ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-inter text-[--wk-meta-grey] hover:text-[--wk-ink] dark:text-white/50 dark:hover:text-white transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  className="text-sm font-inter text-[--wk-meta-grey] hover:text-[--wk-ink] dark:text-white/50 dark:hover:text-white transition-colors"
                >
                  {item.label}
                </Link>
              )
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            {effectiveNav.show_signin && (
              <Link
                to={effectiveNav.signin_href}
                className="text-sm font-inter font-medium text-[--wk-ink]/70 dark:text-white/60 hover:text-[--wk-ink] dark:hover:text-white transition-colors"
              >
                {effectiveNav.signin_label}
              </Link>
            )}
            <Link
              to={effectiveNav.cta_href}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[--wk-green] text-[--wk-ink] rounded-lg text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              {effectiveNav.cta_label}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 flex items-center justify-center text-[--wk-ink] dark:text-white cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white/95 dark:bg-[--wk-soft-black]/95 backdrop-blur-xl border-b border-[--wk-line] px-4 py-4 space-y-3">
          {effectiveNav.items.map((item) => (
            item.isExternal ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-inter text-[--wk-meta-grey] dark:text-white/50 hover:text-[--wk-ink] dark:hover:text-white transition-colors py-2"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-inter text-[--wk-meta-grey] dark:text-white/50 hover:text-[--wk-ink] dark:hover:text-white transition-colors py-2"
              >
                {item.label}
              </Link>
            )
          ))}
          <div className="pt-2 border-t border-[--wk-line] flex flex-col gap-2">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm font-inter text-[--wk-meta-grey] dark:text-white/50">Theme</span>
              <ThemeToggle />
            </div>
            {effectiveNav.show_signin && (
              <Link
                to={effectiveNav.signin_href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-inter font-medium text-[--wk-ink] dark:text-white py-2"
              >
                {effectiveNav.signin_label}
              </Link>
            )}
            <Link
              to={effectiveNav.cta_href}
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[--wk-green] text-[--wk-ink] rounded-lg text-sm font-inter font-semibold whitespace-nowrap"
            >
              {effectiveNav.cta_label}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}