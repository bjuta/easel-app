import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import ThemeToggle from "@/components/feature/ThemeToggle";
import SiteLogo from "@/components/feature/SiteLogo";

export default function FeaturesNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
          ? "bg-[var(--easel-bg-surface)]/90 dark:bg-[var(--easel-bg)]/90 backdrop-blur-xl border-b border-[var(--easel-border)]"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo dark />

          <div className="hidden md:flex items-center gap-8">
            <Link
              to="/"
              className="text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors"
            >
              Home
            </Link>
            <Link
              to="/about"
              className="text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors"
            >
              About
            </Link>
            <Link
              to="/blog"
              className="text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors"
            >
              Blog
            </Link>
            <Link
              to="/pricing"
              className="text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors"
            >
              Pricing
            </Link>
            <a
              href="#capabilities"
              className="text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors"
            >
              Capabilities
            </a>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/auth?mode=login"
              className="text-sm font-inter font-medium text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[var(--easel-accent)] text-[var(--easel-accent-on)] rounded-lg text-sm font-inter font-semibold hover:bg-[var(--easel-accent-hover)] transition-colors whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 flex items-center justify-center text-[var(--easel-text)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-[var(--easel-bg-surface)]/95 dark:bg-[var(--easel-bg)]/95 backdrop-blur-xl border-b border-[var(--easel-border)] px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors py-2"
          >
            Home
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors py-2"
          >
            About
          </Link>
          <Link
            to="/pricing"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors py-2"
          >
            Pricing
          </Link>
          <a
            href="#capabilities"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-[var(--easel-text-muted)] hover:text-[var(--easel-text)] transition-colors py-2"
          >
            Capabilities
          </a>
          <div className="pt-2 border-t border-[var(--easel-border)] flex flex-col gap-2">
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-inter font-medium text-[var(--easel-text)] py-2"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[var(--easel-accent)] text-[var(--easel-accent-on)] rounded-lg text-sm font-inter font-semibold whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
