import { Link } from "react-router-dom";
import SiteLogo from "@/components/feature/SiteLogo";

const links = [
  ["About", "/about"],
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Blog", "/blog"],
  ["Support", "/support"],
  ["Help", "/help"],
];

export default function BlogFooter() {
  return (
    <footer className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <SiteLogo />
          <div className="flex flex-wrap items-center justify-center gap-6">
            {links.map(([label, href]) => (
              <Link key={href} to={href} className="font-inter text-xs text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
                {label}
              </Link>
            ))}
            <a href="mailto:hello@easelmode.com" className="font-inter text-xs text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]">
              Contact
            </a>
          </div>
          <p className="font-inter text-xs text-[var(--easel-text-muted)]">
            &copy; {new Date().getFullYear()} Easel. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
