/* =====================================================================
   BLOG NAV — Shared navigation for blog listing and article pages.
   ===================================================================== */

import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import ThemeToggle from "@/components/feature/ThemeToggle";
import SiteLogo from "@/components/feature/SiteLogo";

export default function BlogNav() {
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
          ? "bg-wk-paper/95 backdrop-blur-md border-b border-wk-soft-grey shadow-wkSm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo />

          <div className="hidden md:flex items-center gap-8">
            <Link
              to="/"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Home
            </Link>
            <Link
              to="/about"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              About
            </Link>
            <Link
              to="/features"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/blog"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Blog
            </Link>
            <Link
              to="/help"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Help
            </Link>
            <Link
              to="/support"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Support
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/auth?mode=login"
              className="text-sm font-inter font-medium text-wk-ink hover:text-wk-meta-grey transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 flex items-center justify-center text-wk-ink cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-wk-paper border-b border-wk-soft-grey px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Home
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            About
          </Link>
          <Link
            to="/features"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Features
          </Link>
          <Link
            to="/pricing"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Pricing
          </Link>
          <Link
            to="/blog"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Blog
          </Link>
          <Link
            to="/help"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Help
          </Link>
          <Link
            to="/support"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Support
          </Link>
          <div className="pt-2 border-t border-wk-soft-grey flex flex-col gap-2">
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-inter font-medium text-wk-ink py-2"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium whitespace-nowrap"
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