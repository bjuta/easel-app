import { Link } from "react-router-dom";
import { useSiteLogo } from "@/hooks/useCMS";

interface SiteLogoProps {
  to?: string;
  className?: string;
  dark?: boolean;
  size?: "sm" | "md";
  showText?: boolean;
}

export default function SiteLogo({
  to = "/",
  className = "",
  dark = false,
  size = "md",
  showText = true,
}: SiteLogoProps) {
  const { logoUrl, logoDarkUrl, brandName } = useSiteLogo();

  const activeLogo = dark && logoDarkUrl ? logoDarkUrl : logoUrl;
  const textClass = size === "sm" ? "text-base" : "text-lg";
  const diamondClass = size === "sm" ? "text-lg" : "text-xl";
  const imgClass = size === "sm" ? "h-5 w-auto" : "h-6 w-auto";

  return (
    <Link to={to} className={`flex items-center gap-2 shrink-0 ${className}`}>
      {activeLogo ? (
        <img src={activeLogo} alt={brandName} className={imgClass} />
      ) : (
        <>
          <span className="text-[var(--wk-green)] font-bold ${diamondClass}">&#9670;</span>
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