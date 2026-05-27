/* =====================================================================
   BLOG FOOTER — Shared footer for blog listing and article pages.
   ===================================================================== */

import { Link } from "react-router-dom";
import SiteLogo from "@/components/feature/SiteLogo";

export default function BlogFooter() {
  return (
    <footer className="bg-wk-paper-warm border-t border-wk-soft-grey">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <SiteLogo />
          <div className="flex items-center gap-6">
            <Link
              to="/about"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              About
            </Link>
            <Link
              to="/features"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/blog"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Blog
            </Link>
            <Link
              to="/support"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Support
            </Link>
            <Link
              to="/help"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Help
            </Link>
            <a
              href="mailto:hello@easelmode.com"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Contact
            </a>
          </div>
          <p className="text-xs text-wk-meta-grey font-inter">
            &copy; {new Date().getFullYear()} Easel. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}