import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { getCompositionLabel, type CompositionType } from "@/types/workspace";

export const ASPECT_RATIOS: Record<string, { w: number; h: number; label: string }> = {
  feed: { w: 400, h: 400, label: "1:1 Feed" },
  portrait: { w: 400, h: 500, label: "4:5 Portrait" },
  story: { w: 360, h: 640, label: "9:16 Story" },
  banner: { w: 640, h: 360, label: "16:9 Banner" },
  carousel: { w: 400, h: 400, label: "1:1 Carousel" },
};

export const COLOR_STYLES: Record<string, { bg: string; text: string; meta: string; accent: string; overlay?: string }> = {
  "Clean Editorial White": { bg: "var(--wk-white)", text: "var(--wk-ink)", meta: "var(--wk-meta-grey)", accent: "var(--wk-green)" },
  "Editorial Black": { bg: "var(--wk-soft-black)", text: "var(--wk-white)", meta: "var(--wk-soft-grey)", accent: "var(--wk-green)" },
  "Vibrant Portrait Field": { bg: "var(--wk-plum)", text: "var(--wk-white)", meta: "var(--wk-paper)", accent: "var(--wk-green)" },
  "Image Full-Bleed": { bg: "var(--wk-ink)", text: "var(--wk-white)", meta: "var(--wk-soft-grey)", accent: "var(--wk-green)", overlay: "rgba(0,0,0,0.45)" },
  "Object Gallery": { bg: "var(--wk-paper)", text: "var(--wk-ink)", meta: "var(--wk-meta-grey)", accent: "var(--wk-green)" },
  "Paper": { bg: "var(--wk-paper)", text: "var(--wk-ink)", meta: "var(--wk-meta-grey)", accent: "var(--wk-green)" },
};

export function getFontClass(mode: string, role: "headline" | "body" | "meta" | "cta"): string {
  const lower = mode.toLowerCase();
  if (lower.includes("inter bold") || lower.includes("inter-led")) return "font-inter";
  if (lower.includes("eb garamond-led") || lower.includes("garamond italic")) {
    return "font-garamond";
  }
  if (role === "headline" || role === "body") return "font-garamond";
  return "font-inter";
}

export function SafeZoneOverlay({ format }: { format: string }) {
  if (format !== "story") return null;
  return (
    <>
      <div className="absolute top-0 left-0 right-0 h-[60px] border-b border-dashed border-wk-green/30 pointer-events-none z-10">
        <span className="absolute top-1 left-2 text-[8px] text-wk-green/60 font-inter">Platform UI Zone</span>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-[100px] border-t border-dashed border-wk-green/30 pointer-events-none z-10">
        <span className="absolute bottom-1 left-2 text-[8px] text-wk-green/60 font-inter">Platform UI Zone</span>
      </div>
    </>
  );
}

export function parseItem(item: string): [string, string] {
  const separators = [" — ", " - ", "–", "—", "-"];
  for (const sep of separators) {
    const idx = item.indexOf(sep);
    if (idx > 0) {
      return [item.slice(0, idx).trim(), item.slice(idx + sep.length).trim()];
    }
  }
  return [item.trim(), ""];
}

export function resolveTypeLabel(entityType: string, compositionType: string): string {
  if (compositionType && compositionType !== "default") {
    return getCompositionLabel(compositionType as CompositionType);
  }
  return entityType ? entityType.charAt(0).toUpperCase() + entityType.slice(1) : "Content";
}

export function resolveItemCountLabel(entityType: string, count: number): string {
  const nounMap: Record<string, string> = {
    article: "reading",
    event: "session",
    report: "finding",
    launch: "feature",
    brief: "point",
  };
  const noun = nounMap[entityType] || "item";
  return `${count} ${noun}${count !== 1 ? "s" : ""}`;
}

export function Logo({ position, isLight }: { position: string; isLight: boolean }) {
  const { getLogoLight, getLogoDark, config } = useBrandConfig();
  const logoSrc = isLight ? getLogoDark() : getLogoLight();
  const positions: Record<string, React.CSSProperties> = {
    "top-left": { top: 16, left: 16 },
    "top-right": { top: 16, right: 16 },
    "bottom-left": { bottom: 16, left: 16 },
    "bottom-center": { bottom: 16, left: "50%", transform: "translateX(-50%)" },
    "stamp": { top: 16, right: 16 },
  };
  const pos = positions[position] || positions["top-left"];

  return (
    <div style={{ position: "absolute", ...pos, zIndex: 5 }}>
      <img src={logoSrc} alt={config.brand_name} style={{ height: 16, width: "auto" }} />
    </div>
  );
}