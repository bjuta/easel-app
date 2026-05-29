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

  const navLinks = [
    ["Home", "/"],
    ["About", "/about"],
    ["Blog", "/blog"],
    ["Pricing", "/pricing"],
  ];

  return (
    <nav className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/92 shadow-[var(--easel-shadow-sm)] backdrop-blur-xl" : "bg-transparent"}`}>
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex h-16 items-center justify-between md:h-20">
          <SiteLogo dark />

          <div className="hidden items-center gap-8 md:flex">
            {navLinks.map(([label, href]) => (
              <Link key={href} to={href} className="font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
                {label}
              </Link>
            ))}
            <a href="#capabilities" className="font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
              Capabilities
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <Link to="/auth?mode=login" className="font-inter text-sm font-medium text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
              Sign in
            </Link>
            <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 font-inter text-sm font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)] whitespace-nowrap">
              Start free trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <button onClick={() => setMobileOpen(!mobileOpen)} className="flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--easel-text)] md:hidden">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="space-y-3 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          {navLinks.map(([label, href]) => (
            <Link key={href} to={href} onClick={() => setMobileOpen(false)} className="block py-2 font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
              {label}
            </Link>
          ))}
          <a href="#capabilities" onClick={() => setMobileOpen(false)} className="block py-2 font-inter text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
            Capabilities
          </a>
          <div className="flex flex-col gap-2 border-t border-[var(--easel-border)] pt-2">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm font-inter text-[var(--easel-text-muted)]">Theme</span>
              <ThemeToggle />
            </div>
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="py-2 font-inter text-sm font-medium text-[var(--easel-text)]">
              Sign in
            </Link>
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 font-inter text-sm font-semibold text-[var(--easel-accent-on)] whitespace-nowrap">
              Start free trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
