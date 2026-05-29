import { Link } from "react-router-dom";
import { useSiteLogo } from "@/hooks/useCMS";
import { DEFAULT_LOGO_LIGHT, DEFAULT_LOGO_DARK, DEFAULT_LOGO_MINT } from "@/contexts/BrandConfigContext";

interface SiteLogoProps {
  to?: string;
  className?: string;
  dark?: boolean;
  size?: "sm" | "md";
  showText?: boolean;
  variant?: "default" | "mint";
}

export default function SiteLogo({
  to = "/",
  className = "",
  dark = false,
  size = "md",
  showText = true,
  variant = "default",
}: SiteLogoProps) {
  const { logoUrl, logoDarkUrl, brandName } = useSiteLogo();

  // Use CMS settings if available, otherwise fall back to uploaded Easel logos
  // Always use light logo to avoid recoloring across the site
  const activeLogo =
    variant === "mint" && DEFAULT_LOGO_MINT
      ? DEFAULT_LOGO_MINT
      : (logoUrl || DEFAULT_LOGO_LIGHT);
  const textClass = size === "sm" ? "text-base" : "text-lg";
  const diamondClass = size === "sm" ? "text-lg" : "text-xl";
  const imgClass = size === "sm" ? "h-5 w-auto" : "h-6 w-auto";

  return (
    <Link to={to} className={`flex items-center gap-2 shrink-0 ${className}`}>
      {activeLogo ? (
        <img src={activeLogo} alt={brandName || "Easel"} className={imgClass} />
      ) : (
        <>
          <span className={`text-[var(--wk-green)] font-bold ${diamondClass}`}>&#9670;</span>
          {showText && (
            <span
              className={`font-garamond font-semibold tracking-tight ${textClass} text-wk-ink ${dark ? "dark:text-white" : ""}`}
            >
              {brandName}
            </span>
          )}
        </>
      )}
    </Link>
  );
}