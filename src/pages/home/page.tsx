import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SiteMeta from "@/components/feature/SiteMeta";
import SiteLogo from "@/components/feature/SiteLogo";
import { DEFAULT_LOGO_MINT } from "@/contexts/BrandConfigContext";

type AssetCopy = [headline: string, body: string];
type Theme = "dark" | "light";

const heroCards: AssetCopy[][] = [
  [
    ["Summer starts now. So do the savings.", "Shop the season's best looks — up to 40% off, this weekend only."],
    ["The sale that earns its buzz.", "Sustainably made, sensibly priced. Your summer wardrobe — refreshed."],
    ["Craft over clout.", "Every piece in the summer edit is built to last longer than the trend."],
  ],
  [
    ["The edit you've been waiting for", "Curated for the season. Crafted for you. Open to see what's new."],
    ["Summer, done right.", "Open to see why 12,000 customers made the switch to slow fashion."],
    ["Your wardrobe, but better.", "Pieces that work harder, last longer, and look exactly like you."],
  ],
  [
    ["Made for mornings like this.", "Quality that earns its place in your routine. Shop the new collection."],
    ["Less trend. More character.", "Clothes that grow with your story, not against it."],
    ["You'll still be wearing this in 2030.", "That's the point. Sustainable fashion that outlasts the season."],
  ],
];

const marqueeItems = [
  "Social Captions",
  "Email Subjects",
  "Ad Headlines",
  "Press Releases",
  "Product Descriptions",
  "Blog Intros",
  "Campaign Taglines",
  "SMS Copy",
  "Landing Page Headers",
  "Brand Voice Guides",
];

const demoSamples: Record<"all" | "social" | "email" | "ads", Array<[string, string]>> = {
  all: [
    ["Instagram Caption", "Summer, made slower. Discover responsibly crafted pieces designed for sunlit weekends, late dinners, and years of repeat wear."],
    ["Email Subject", "The summer edit with staying power"],
    ["Google Ad Headline", "Wear Summer Longer"],
    ["SMS Message", "The limited summer edit is live — consciously made, beautifully priced, and ready when you are."],
  ],
  social: [
    ["Instagram Caption", "A lighter wardrobe, a longer point of view. Meet the summer pieces made to outlast the season."],
    ["Twitter/X Post", "The summer edit is here: fewer impulse buys, better everyday pieces, and a limited-time offer worth opening."],
    ["LinkedIn Opener", "Sustainable fashion moves faster when the craft is already built in."],
  ],
  email: [
    ["Email Subject", "The edit you've been waiting for"],
    ["Email Preheader", "Limited-time savings on pieces made to last."],
    ["Opening Line", "Your summer wardrobe deserves fewer compromises and more staying power."],
  ],
  ads: [
    ["Google Headline", "Summer Styles, Built To Last"],
    ["Facebook Ad Headline", "Meet The Sustainable Summer Edit"],
    ["Display Tagline", "Buy Better. Wear Longer."],
  ],
};

const styles = `
.easel-home {
  --bg: #1C1C1E;
  --bg-surface: #2C2C2E;
  --bg-raised: #3A3A3C;
  --bg-overlay: #48484A;
  --text: #F5F5F5;
  --text-muted: #8E8E93;
  --text-faint: #48484A;
  --accent: #8EE4BA;
  --accent-dim: rgba(142, 228, 186, 0.12);
  --accent-glow: rgba(142, 228, 186, 0.18);
  --accent-hover: #A8EDCA;
  --accent-on: #1C1C1E;
  --accent-label: #8EE4BA;
  --border: rgba(255, 255, 255, 0.07);
  --border-strong: rgba(255, 255, 255, 0.13);
  --danger: #FF6B6B;
  --danger-dim: rgba(255, 107, 107, 0.12);
  --radius: 12px;
  --radius-lg: 18px;
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.3), 0 8px 24px rgba(0, 0, 0, 0.25);
  --shadow-lg: 0 2px 8px rgba(0, 0, 0, 0.4), 0 24px 64px rgba(0, 0, 0, 0.35);
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-inter);
  line-height: 1.6;
  overflow-x: hidden;
  transition: background 0.25s ease, color 0.25s ease;
}
.easel-home[data-theme="light"] {
  --bg: #F2F2F7;
  --bg-surface: #FFFFFF;
  --bg-raised: #E5E5EA;
  --bg-overlay: #D1D1D6;
  --text: #1C1C1E;
  --text-muted: #6C6C70;
  --text-faint: #AEAEB2;
  --accent: #8EE4BA;
  --accent-dim: rgba(142, 228, 186, 0.18);
  --accent-glow: rgba(142, 228, 186, 0.25);
  --accent-hover: #70D9A8;
  --accent-on: #0D3D28;
  --accent-label: #0D7A4E;
  --border: rgba(0, 0, 0, 0.07);
  --border-strong: rgba(0, 0, 0, 0.12);
  --danger: #D93025;
  --danger-dim: rgba(217, 48, 37, 0.10);
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 2px 8px rgba(0, 0, 0, 0.10), 0 24px 64px rgba(0, 0, 0, 0.08);
}
.easel-home *, .easel-home *::before, .easel-home *::after { box-sizing: border-box; }
.easel-home a { color: inherit; text-decoration: none; }
.easel-container { max-width: 1080px; margin: 0 auto; padding: 0 28px; }
.easel-nav { position: fixed; top: 0; left: 0; right: 0; z-index: 100; background: color-mix(in srgb, var(--bg) 85%, transparent); backdrop-filter: blur(16px) saturate(1.6); -webkit-backdrop-filter: blur(16px) saturate(1.6); border-bottom: 1px solid var(--border); transition: background 0.25s; }
.easel-nav-inner { display: flex; align-items: center; justify-content: space-between; max-width: 1080px; margin: 0 auto; padding: 0 28px; height: 58px; }
.easel-nav-right { display: flex; align-items: center; gap: 10px; }
.easel-nav-links { display: flex; gap: 4px; }
.easel-nav-link { padding: 6px 12px; border-radius: 8px; font-size: 14px; color: var(--text-muted); font-weight: 400; transition: color 0.15s, background 0.15s; }
.easel-nav-link:hover { color: var(--text); background: var(--bg-raised); }
.easel-theme-toggle { width: 34px; height: 34px; border: 1px solid var(--border-strong); border-radius: 9px; background: transparent; cursor: pointer; color: var(--text-muted); display: flex; align-items: center; justify-content: center; font-size: 15px; transition: all 0.15s; }
.easel-theme-toggle:hover { background: var(--bg-raised); color: var(--text); }
.easel-btn-nav, .easel-btn-primary, .easel-btn-secondary, .easel-btn-generate { font-family: var(--font-inter); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; transition: background 0.15s, transform 0.12s, border-color 0.15s; }
.easel-btn-nav { padding: 8px 18px; background: var(--accent); color: var(--accent-on); border: 0; border-radius: 10px; font-size: 14px; font-weight: 500; }
.easel-btn-nav:hover, .easel-btn-primary:hover, .easel-btn-generate:hover { background: var(--accent-hover); transform: translateY(-1px); }
.easel-section { padding: 96px 0; }
.easel-hero { padding: 140px 0 80px; text-align: center; position: relative; overflow: hidden; }
.easel-hero::before { content: ''; position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 800px; height: 560px; background: radial-gradient(ellipse at 50% 10%, var(--accent-glow) 0%, transparent 60%); pointer-events: none; }
.easel-eyebrow { display: inline-flex; align-items: center; gap: 7px; background: var(--accent-dim); border: 1px solid rgba(142, 228, 186, 0.22); color: var(--accent-label); font-size: 11.5px; font-weight: 500; letter-spacing: 0.07em; text-transform: uppercase; padding: 5px 13px; border-radius: 100px; margin-bottom: 28px; position: relative; z-index: 1; }
.easel-eyebrow-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); animation: easel-pulse 2.2s ease-in-out infinite; }
@keyframes easel-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.75)} }
.easel-h1, .easel-h2 { font-family: var(--font-garamond); font-weight: 500; line-height: 1.06; letter-spacing: -0.025em; color: var(--text); }
.easel-h1 { font-size: clamp(46px, 7vw, 82px); margin: 0 0 24px; position: relative; z-index: 1; }
.easel-h2 { font-size: clamp(34px, 5vw, 56px); line-height: 1.1; margin: 0 0 18px; }
.easel-h1 em, .easel-h2 em { font-style: italic; color: var(--accent); }
.easel-home[data-theme="light"] .easel-h1 em, .easel-home[data-theme="light"] .easel-h2 em, .easel-home[data-theme="light"] .easel-stat-num { color: var(--accent-label); }
.easel-hero-sub, .easel-section-sub, .easel-pitch-sub { color: var(--text-muted); font-weight: 300; line-height: 1.7; }
.easel-hero-sub { font-size: 17.5px; max-width: 500px; margin: 0 auto 40px; position: relative; z-index: 1; }
.easel-hero-ctas, .easel-pitch-ctas { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; position: relative; z-index: 1; }
.easel-btn-primary { padding: 13px 26px; background: var(--accent); color: var(--accent-on); border: 0; border-radius: 11px; font-size: 15px; font-weight: 500; }
.easel-btn-primary:hover { transform: translateY(-2px); }
.easel-btn-secondary { padding: 13px 26px; background: var(--bg-surface); color: var(--text); border: 1px solid var(--border-strong); border-radius: 11px; font-size: 15px; font-weight: 400; }
.easel-btn-secondary:hover { background: var(--bg-raised); }
.easel-hero-preview { margin: 56px auto 0; max-width: 840px; background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-lg); animation: easel-fade-up 0.7s ease both; position: relative; z-index: 1; }
.easel-window-bar { display: flex; align-items: center; gap: 6px; padding: 11px 16px; border-bottom: 1px solid var(--border); background: var(--bg-raised); }
.easel-dot { width: 10px; height: 10px; border-radius: 50%; flex: 0 0 auto; }
.easel-window-title { flex: 1; text-align: center; font-size: 12px; color: var(--text-muted); font-weight: 400; }
.easel-preview-canvas { padding: 20px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.easel-asset-card, .easel-problem-point, .easel-feature-row, .easel-output-card { border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg-raised); }
.easel-asset-card { padding: 16px 16px 14px; font-size: 12px; text-align: left; cursor: pointer; transition: border-color 0.2s, transform 0.18s, box-shadow 0.2s; color: inherit; }
.easel-asset-card:hover { border-color: var(--accent); transform: translateY(-2px); box-shadow: 0 0 0 3px var(--accent-dim); }
.easel-asset-tag, .easel-output-type { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-label); font-weight: 500; margin-bottom: 9px; }
.easel-asset-headline { font-family: var(--font-garamond); font-size: 15.5px; font-weight: 600; color: var(--text); line-height: 1.3; margin-bottom: 7px; }
.easel-asset-body { font-size: 11px; color: var(--text-muted); line-height: 1.55; }
.easel-asset-pill { display: inline-block; margin-top: 10px; padding: 3px 8px; border-radius: 5px; background: var(--accent-dim); color: var(--accent-label); font-size: 9.5px; font-weight: 500; }
.easel-marquee-section { border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 15px 0; overflow: hidden; background: var(--bg-surface); }
.easel-marquee-track { display: flex; animation: easel-marquee 32s linear infinite; white-space: nowrap; width: max-content; }
.easel-marquee-item { display: inline-flex; align-items: center; gap: 10px; padding: 0 26px; font-size: 13px; color: var(--text-muted); font-weight: 300; }
.easel-marquee-item strong { color: var(--text); font-weight: 500; }
.easel-marquee-sep { color: var(--accent); font-size: 8px; }
@keyframes easel-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
.easel-section-label { font-size: 11px; letter-spacing: 0.11em; text-transform: uppercase; color: var(--accent-label); font-weight: 500; margin-bottom: 14px; }
.easel-section-sub { font-size: 17px; max-width: 540px; }
.easel-problem-section, .easel-solution-section, .easel-proof-section { background: var(--bg); }
.easel-expo-section, .easel-demo-section, .easel-pitch-section { background: var(--bg-surface); }
.easel-problem-grid, .easel-solution-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 52px; align-items: center; margin-top: 56px; }
.easel-chaos-board { position: relative; height: 350px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--bg-surface); overflow: hidden; }
.easel-chaos-item { position: absolute; background: var(--bg-raised); border: 1px solid var(--border-strong); border-radius: 8px; padding: 9px 13px; font-size: 11px; color: var(--text-muted); white-space: nowrap; animation: easel-chaos-float linear infinite; opacity: 0.75; }
@keyframes easel-chaos-float { 0%,100% { transform: translateY(0) rotate(var(--rot)); } 50% { transform: translateY(-7px) rotate(calc(var(--rot) * -1)); } }
.easel-chaos-badge { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); background: var(--danger-dim); color: var(--danger); border: 1px solid rgba(255, 107, 107, 0.25); border-radius: 100px; padding: 5px 14px; font-size: 11.5px; font-weight: 500; white-space: nowrap; }
.easel-problem-points, .easel-solution-features { display: flex; flex-direction: column; gap: 12px; }
.easel-problem-point, .easel-feature-row { display: flex; gap: 14px; align-items: flex-start; padding: 18px; background: var(--bg-surface); transition: all 0.2s; text-align: left; color: inherit; width: 100%; }
.easel-feature-row { cursor: pointer; }
.easel-problem-point:hover { border-color: var(--border-strong); }
.easel-feature-row:hover, .easel-feature-row.active { border-color: var(--accent); background: var(--accent-dim); }
.easel-problem-icon, .easel-feature-icon { width: 36px; height: 36px; flex-shrink: 0; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 15px; }
.easel-problem-icon { background: var(--danger-dim); color: var(--danger); }
.easel-feature-icon { background: var(--accent-dim); color: var(--accent-label); }
.easel-home h3 { font-size: 14.5px; font-weight: 500; margin: 0 0 3px; color: var(--text); }
.easel-home p { margin-top: 0; }
.easel-small-copy { font-size: 13px; color: var(--text-muted); line-height: 1.55; margin-bottom: 0; }
.easel-expo-cards, .easel-proof-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 48px; }
.easel-expo-card, .easel-proof-card { border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 26px; background: var(--bg); transition: border-color 0.2s, transform 0.2s; }
.easel-proof-card { background: var(--bg-surface); }
.easel-expo-card:hover { border-color: var(--border-strong); transform: translateY(-3px); }
.easel-expo-number { font-family: var(--font-garamond); font-size: 52px; font-weight: 400; color: var(--text-faint); line-height: 1; margin-bottom: 14px; }
.easel-expo-tag { display: inline-flex; align-items: center; gap: 5px; margin-top: 14px; padding: 4px 9px; border-radius: 6px; font-size: 11px; font-weight: 500; background: var(--danger-dim); color: var(--danger); }
.easel-solution-header { max-width: 640px; margin-bottom: 52px; }
.easel-ba-container { position: relative; border: 1px solid var(--border-strong); border-radius: var(--radius-lg); overflow: hidden; background: var(--bg-surface); user-select: none; height: 400px; box-shadow: var(--shadow); }
.easel-ba-before, .easel-ba-after { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 22px; }
.easel-ba-before { background: var(--bg-raised); }
.easel-ba-after { background: var(--bg-surface); }
.easel-ba-divider { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--accent); z-index: 5; cursor: ew-resize; transform: translateX(-1px); }
.easel-ba-handle { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 30px; height: 30px; border-radius: 50%; background: var(--accent); display: flex; align-items: center; justify-content: center; color: var(--accent-on); font-size: 11px; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,0.3); }
.easel-ba-label { position: absolute; bottom: 12px; z-index: 10; font-size: 10.5px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; padding: 4px 10px; border-radius: 5px; }
.easel-ba-label-before { left: 12px; background: var(--danger-dim); color: var(--danger); }
.easel-ba-label-after { right: 12px; background: var(--accent-dim); color: var(--accent-label); }
.easel-before-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
.easel-before-item, .easel-after-item { padding: 11px 13px; border-radius: 9px; border: 1px solid var(--border); font-size: 11px; background: var(--bg-surface); }
.easel-before-item strong { font-size: 9.5px; font-weight: 600; margin-bottom: 4px; color: var(--danger) !important; }
.easel-after-item { border-color: rgba(142, 228, 186, 0.2); background: rgba(142, 228, 186, 0.05); font-family: var(--font-garamond); margin-bottom: 0; }
.easel-swatches { display: flex; gap: 4px; margin-top: 7px; align-items: center; }
.easel-swatch { width: 14px; height: 14px; border-radius: 3px; flex-shrink: 0; }
.easel-demo-box { max-width: 800px; margin: 48px auto 0; border: 1px solid var(--border-strong); border-radius: var(--radius-lg); overflow: hidden; background: var(--bg); box-shadow: var(--shadow); }
.easel-demo-body { padding: 22px; }
.easel-demo-label { font-size: 12px; color: var(--text-muted); margin-bottom: 7px; font-weight: 400; }
.easel-demo-textarea { width: 100%; min-height: 76px; background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: var(--radius); padding: 13px 15px; color: var(--text); font-family: var(--font-inter); font-size: 14px; line-height: 1.55; resize: vertical; outline: none; transition: border-color 0.15s; }
.easel-demo-textarea::placeholder { color: var(--text-faint); }
.easel-demo-textarea:focus, .easel-demo-select:focus { border-color: var(--accent); }
.easel-demo-controls { display: flex; align-items: center; justify-content: space-between; margin: 12px 0 18px; flex-wrap: wrap; gap: 10px; }
.easel-demo-selects { display: flex; gap: 8px; flex-wrap: wrap; }
.easel-demo-select { padding: 7px 11px; background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: 8px; color: var(--text); font-family: var(--font-inter); font-size: 13px; cursor: pointer; outline: none; }
.easel-btn-generate { padding: 9px 20px; background: var(--accent); color: var(--accent-on); border: 0; border-radius: 9px; font-size: 14px; font-weight: 500; }
.easel-demo-output { display: flex; flex-direction: column; gap: 8px; min-height: 40px; }
.easel-output-card { padding: 14px 16px; background: var(--bg-surface); animation: easel-fade-up 0.35s ease forwards; }
.easel-output-text { font-size: 14px; color: var(--text); line-height: 1.55; }
.easel-demo-hint, .easel-pitch-note { font-size: 11.5px; color: var(--text-faint); margin-top: 12px; text-align: center; }
.easel-stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: var(--border); border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; margin-top: 52px; }
.easel-stat-item { padding: 30px 26px; background: var(--bg-surface); text-align: center; }
.easel-stat-num { font-family: var(--font-garamond); font-size: 50px; font-weight: 500; color: var(--accent); line-height: 1; margin-bottom: 6px; }
.easel-stat-label, .easel-author-role { font-size: 13px; color: var(--text-muted); }
.easel-proof-quote { font-family: var(--font-garamond); font-size: 18.5px; font-style: italic; line-height: 1.55; color: var(--text); margin-bottom: 18px; }
.easel-author { display: flex; align-items: center; gap: 10px; }
.easel-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--accent-dim); border: 1px solid rgba(142, 228, 186, 0.25); display: flex; align-items: center; justify-content: center; font-size: 11.5px; font-weight: 500; color: var(--accent-label); }
.easel-author-name { font-size: 13px; font-weight: 500; }
.easel-pitch-inner { max-width: 640px; margin: 0 auto; text-align: center; }
.easel-pitch-sub { font-size: 17px; margin-bottom: 38px; }
.easel-footer { border-top: 1px solid var(--border); padding: 28px 0; background: var(--bg); }
.easel-footer-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; max-width: 1080px; margin: 0 auto; padding: 0 28px; }
.easel-footer-links { display: flex; gap: 22px; flex-wrap: wrap; }
.easel-footer-links a { font-size: 13px; color: var(--text-muted); transition: color 0.15s; }
.easel-footer-links a:hover { color: var(--text); }
.easel-copy { font-size: 13px; color: var(--text-faint); }
.easel-reveal { animation: easel-fade-up 0.7s ease both; }
@keyframes easel-fade-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
@media (max-width: 768px) {
  .easel-problem-grid, .easel-solution-grid, .easel-expo-cards, .easel-proof-grid, .easel-stats-row, .easel-preview-canvas { grid-template-columns: 1fr; }
  .easel-problem-grid, .easel-solution-grid { gap: 32px; }
  .easel-section { padding: 76px 0; }
  .easel-h1 { font-size: 40px; }
  .easel-h2 { font-size: 32px; }
  .easel-nav-links { display: none; }
  .easel-nav-inner, .easel-container, .easel-footer-inner { padding-left: 20px; padding-right: 20px; }
  .easel-ba-container { height: 470px; }
  .easel-before-grid { grid-template-columns: 1fr; }
}
`;

function WindowDots() {
  return (
    <>
      <span className="easel-dot" style={{ background: "#E24F4A" }} />
      <span className="easel-dot" style={{ background: "#F5C842" }} />
      <span className="easel-dot" style={{ background: "#29C940" }} />
    </>
  );
}

function Home() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [cardState, setCardState] = useState([0, 0, 0]);
  const [activeFeature, setActiveFeature] = useState(0);
  const [sliderPct, setSliderPct] = useState(50);
  const [brief, setBrief] = useState("");
  const [assetType, setAssetType] = useState<keyof typeof demoSamples>("all");
  const [generated, setGenerated] = useState<Array<[string, string]>>([]);

  const marquee = useMemo(() => [...marqueeItems, ...marqueeItems], []);

  const setSliderFromPointer = (clientX: number, target: EventTarget & HTMLDivElement) => {
    const rect = target.getBoundingClientRect();
    const pct = Math.max(5, Math.min(95, ((clientX - rect.left) / rect.width) * 100));
    setSliderPct(pct);
  };

  const generateDemo = () => {
    if (!brief.trim()) return;
    setGenerated(demoSamples[assetType]);
  };

  return (
    <>
      <SiteMeta
        pageTitle="Brand Production Studio"
        pageDescription="Easel turns campaign briefs into beautiful, on-brand assets instantly."
      />
      <style>{styles}</style>
      <div className="easel-home" data-theme={theme}>
        <nav className="easel-nav" aria-label="Primary navigation">
          <div className="easel-nav-inner">
            <SiteLogo dark={theme === "dark"} size="md" />
            <div className="easel-nav-right">
              <div className="easel-nav-links" aria-label="Landing page sections">
                <a className="easel-nav-link" href="#problem">Problem</a>
                <a className="easel-nav-link" href="#solution">Solution</a>
                <a className="easel-nav-link" href="#demo">Demo</a>
              </div>
              <button
                className="easel-theme-toggle"
                type="button"
                aria-label="Toggle theme"
                onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
              >
                {theme === "dark" ? "☀" : "🌙"}
              </button>
              <a href="#demo" className="easel-btn-nav">Try it free</a>
            </div>
          </div>
        </nav>

        <main id="top">
          <section className="easel-hero">
            <div className="easel-container">
              <div className="easel-eyebrow"><span className="easel-eyebrow-dot" />Brand Production Studio</div>
              <h1 className="easel-h1">Your brand,<br />at <em>any speed.</em></h1>
              <p className="easel-hero-sub">Easel turns campaign briefs into beautiful, on-brand assets — instantly. For teams who refuse to choose between craft and velocity.</p>
              <div className="easel-hero-ctas">
                <a href="#demo" className="easel-btn-primary">See it work →</a>
                <a href="#solution" className="easel-btn-secondary">How it works</a>
              </div>

              <div className="easel-hero-preview">
                <div className="easel-window-bar">
                  <WindowDots />
                  <span className="easel-window-title">easel.studio — brand workspace</span>
                </div>
                <div className="easel-preview-canvas">
                  {["Social Caption", "Email Subject", "Ad Headline"].map((label, index) => {
                    const [headline, body] = heroCards[index][cardState[index]];
                    return (
                      <button
                        key={label}
                        type="button"
                        className="easel-asset-card"
                        onClick={() => setCardState((state) => state.map((value, i) => (i === index ? (value + 1) % heroCards[index].length : value)))}
                      >
                        <div className="easel-asset-tag">{label}</div>
                        <div className="easel-asset-headline">{headline}</div>
                        <div className="easel-asset-body">{body}</div>
                        <div className="easel-asset-pill">{index === 0 ? "Instagram" : index === 1 ? "Email" : "Paid Social"} · On-brand ✓</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <div className="easel-marquee-section" aria-label="Supported asset types">
            <div className="easel-marquee-track">
              {marquee.map((item, index) => (
                <div className="easel-marquee-item" key={`${item}-${index}`}><strong>{item}</strong> <span className="easel-marquee-sep">◆</span></div>
              ))}
            </div>
          </div>

          <section className="easel-section easel-problem-section" id="problem">
            <div className="easel-container">
              <div className="easel-section-label">01 — The Problem</div>
              <h2 className="easel-h2">Your brand is<br /><em>bleeding consistency.</em></h2>
              <p className="easel-section-sub">Every campaign, a new firefight. Assets that don't match. Copy that doesn't sound like you. Teams drowning in Slack threads and revision cycles.</p>
              <div className="easel-problem-grid">
                <div className="easel-chaos-board" aria-label="Examples of brand chaos">
                  <span className="easel-chaos-item" style={{ top: "14%", left: "8%", "--rot": "-3deg", animationDuration: "5.2s" } as React.CSSProperties}>❌ Arial 12pt — wrong font</span>
                  <span className="easel-chaos-item" style={{ top: "30%", left: "22%", "--rot": "2deg", animationDuration: "4.8s" } as React.CSSProperties}>🎨 #FF5500 — not in palette</span>
                  <span className="easel-chaos-item" style={{ top: "48%", left: "5%", "--rot": "-5deg", animationDuration: "6.1s" } as React.CSSProperties}>📋 V4 FINAL final (2).docx</span>
                  <span className="easel-chaos-item" style={{ top: "18%", right: "6%", "--rot": "3deg", animationDuration: "5.5s" } as React.CSSProperties}>⚠️ Off-tone copy — too formal</span>
                  <span className="easel-chaos-item" style={{ top: "60%", right: "8%", "--rot": "-2deg", animationDuration: "4.4s" } as React.CSSProperties}>🔁 Waiting on design review</span>
                  <span className="easel-chaos-item" style={{ top: "72%", left: "18%", "--rot": "4deg", animationDuration: "5.8s" } as React.CSSProperties}>📐 Wrong aspect ratio</span>
                  <span className="easel-chaos-item" style={{ top: "42%", right: "12%", "--rot": "-4deg", animationDuration: "6.3s" } as React.CSSProperties}>🗓 Campaign ships in 2 hours</span>
                  <span className="easel-chaos-badge">Brand chaos detected</span>
                </div>
                <div className="easel-problem-points">
                  {[
                    ["⏳", "Creative bottlenecks kill campaigns", "Your designers are buried in resize requests and copy tweaks. Strategic work waits while production queues pile up."],
                    ["🎭", "Brand consistency breaks at scale", "Six campaigns, four agencies, three interns. Your brand starts sounding like it has multiple personalities."],
                    ["💸", "Agencies cost time and money", "Two-week turnarounds on copy decks. $4k for a social package. You need velocity — they charge for process."],
                  ].map(([icon, title, copy]) => (
                    <div className="easel-problem-point" key={title}>
                      <div className="easel-problem-icon">{icon}</div>
                      <div><h3>{title}</h3><p className="easel-small-copy">{copy}</p></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="easel-section easel-expo-section">
            <div className="easel-container">
              <div className="easel-section-label">02 — Why Everything Else Fails</div>
              <h2 className="easel-h2">The tools you tried<br /><em>weren't built for brands.</em></h2>
              <p className="easel-section-sub">Templates are too rigid. Generic AI is too random. Brief-to-asset workflows are too manual. None of them know your brand.</p>
              <div className="easel-expo-cards">
                {[
                  ["01", "Template tools", "You can spot a template from 50 feet. They force your brand into someone else's mould. Every asset looks borrowed.", "❌ Looks templated"],
                  ["02", "Generic AI writers", "Generic assistants don't know your voice. They write for everyone, so they sound like no one.", "❌ No brand context"],
                  ["03", "Manual workflows", "Brief → design → copy → review → revision → approval. Four days for a tweet. Your campaign ships cold.", "❌ Glacially slow"],
                ].map(([number, title, copy, tag]) => (
                  <article className="easel-expo-card" key={title}>
                    <div className="easel-expo-number">{number}</div>
                    <h3>{title}</h3>
                    <p className="easel-small-copy">{copy}</p>
                    <div className="easel-expo-tag">{tag}</div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="easel-section easel-solution-section" id="solution">
            <div className="easel-container">
              <div className="easel-solution-header">
                <div className="easel-section-label">03 — The Solution</div>
                <h2 className="easel-h2">A studio that<br />knows your brand <em>by heart.</em></h2>
                <p className="easel-section-sub">Easel learns your voice, visual rules, and campaign patterns. Every asset it generates could have come from your best creative director — on demand.</p>
              </div>
              <div className="easel-solution-grid">
                <div className="easel-solution-features">
                  {[
                    ["🧬", "Brand DNA ingestion", "Feed Easel your guidelines, past campaigns, and tone-of-voice docs. It learns the rules — and when to break them."],
                    ["⚡", "One-prompt production", "Type a brief. Get a full asset suite — social, email, display, search — all on-brand, in seconds."],
                    ["🔄", "Smart variant testing", "Generate A/B/C variants tuned for different audiences, channels, and moments. Test before you invest."],
                    ["🛡️", "Brand compliance guardrails", "Nothing ships without passing your brand rules. Tone, vocabulary, claims, formatting — all checked automatically."],
                  ].map(([icon, title, copy], index) => (
                    <button type="button" className={`easel-feature-row ${activeFeature === index ? "active" : ""}`} key={title} onClick={() => setActiveFeature(index)}>
                      <div className="easel-feature-icon">{icon}</div>
                      <div><h3>{title}</h3><p className="easel-small-copy">{copy}</p></div>
                    </button>
                  ))}
                </div>
                <div
                  className="easel-ba-container"
                  onPointerDown={(event) => setSliderFromPointer(event.clientX, event.currentTarget)}
                  onPointerMove={(event) => {
                    if (event.buttons === 1) setSliderFromPointer(event.clientX, event.currentTarget);
                  }}
                >
                  <div className="easel-ba-before">
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 12, fontWeight: 500 }}>Without Easel</div>
                    <div className="easel-before-grid">
                      <div className="easel-before-item"><strong style={{ color: "#E24F4A" }}>BRAND X</strong><div style={{ fontStyle: "italic", fontSize: 13 }}>Big summer sale is here!! Don't miss out lol 🔥🔥🔥</div><div className="easel-swatches"><span className="easel-swatch" style={{ background: "#FF0099" }} /><span className="easel-swatch" style={{ background: "#00FF00" }} /><span className="easel-swatch" style={{ background: "#0000FF" }} /><small>← wrong palette</small></div></div>
                      <div className="easel-before-item"><strong style={{ color: "#E24F4A", fontFamily: "monospace" }}>BRANDX MARKETING</strong><div style={{ fontFamily: "monospace", fontSize: 10 }}>We are pleased to announce our promotional event featuring discounted merchandise.</div></div>
                      <div className="easel-before-item" style={{ gridColumn: "1 / -1" }}><small>Email subject attempt 4:</small><div style={{ fontFamily: "Georgia, serif", fontSize: 12 }}>July Sale!!!! Open now (Please read)</div></div>
                    </div>
                  </div>
                  <div className="easel-ba-after" style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}>
                    <div style={{ fontSize: 12, color: "var(--accent)", marginBottom: 12, fontWeight: 500 }}>With Easel</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div className="easel-after-item"><div className="easel-asset-tag">Instagram Caption</div><strong style={{ fontSize: 15, color: "var(--text)" }}>Summer starts now.</strong><p className="easel-small-copy">The season's most wanted styles, refreshed and ready. Shop the summer edit — this week only.</p><div className="easel-swatches"><span className="easel-swatch" style={{ background: "var(--accent)" }} /><span className="easel-swatch" style={{ background: "#1A1814" }} /><span className="easel-swatch" style={{ background: "#F7F4EF" }} /><small style={{ color: "var(--accent)" }}>✓ brand palette</small></div></div>
                      <div className="easel-after-item"><div className="easel-asset-tag">Email Subject</div><strong style={{ fontSize: 15, color: "var(--text)" }}>The edit you've been waiting for</strong></div>
                      <div className="easel-after-item"><div className="easel-asset-tag">Ad Headline</div><strong style={{ fontSize: 15, color: "var(--text)" }}>Made to be worn, not just owned.</strong></div>
                    </div>
                  </div>
                  <div className="easel-ba-divider" style={{ left: `${sliderPct}%` }}><div className="easel-ba-handle">⇔</div></div>
                  <div className="easel-ba-label easel-ba-label-before">Before</div>
                  <div className="easel-ba-label easel-ba-label-after">After</div>
                </div>
              </div>
            </div>
          </section>

          <section className="easel-section easel-demo-section" id="demo">
            <div className="easel-container">
              <div style={{ textAlign: "center" }}>
                <div className="easel-section-label">04 — Live Demo</div>
                <h2 className="easel-h2">Type a brief.<br />Get <em>campaign-ready</em> copy.</h2>
                <p className="easel-section-sub" style={{ margin: "0 auto" }}>A live preview of Easel's brand engine. Describe your campaign and watch on-brand assets appear.</p>
              </div>
              <div className="easel-demo-box">
                <div className="easel-window-bar"><WindowDots /><span className="easel-window-title">Easel Brand Engine — Live Preview</span></div>
                <div className="easel-demo-body">
                  <div className="easel-demo-label">Describe your campaign brief</div>
                  <textarea className="easel-demo-textarea" value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="e.g. Summer sale campaign for a sustainable fashion brand targeting eco-conscious millennials." />
                  <div className="easel-demo-controls">
                    <div className="easel-demo-selects">
                      <select className="easel-demo-select" aria-label="Brand voice"><option>Warm editorial</option><option>Bold & direct</option><option>Luxury & refined</option></select>
                      <select className="easel-demo-select" aria-label="Asset type" value={assetType} onChange={(event) => setAssetType(event.target.value as keyof typeof demoSamples)}><option value="all">All formats</option><option value="social">Social only</option><option value="email">Email only</option><option value="ads">Ad copy only</option></select>
                    </div>
                    <button type="button" className="easel-btn-generate" onClick={generateDemo}>Generate assets →</button>
                  </div>
                  <div className="easel-demo-output">
                    {generated.length === 0 ? <div style={{ padding: "12px 0", fontSize: 13, color: "var(--text-faint)", textAlign: "center" }}>Enter a brief above and hit Generate to see Easel in action.</div> : generated.map(([type, text]) => <div className="easel-output-card" key={type}><div className="easel-output-type">{type}</div><div className="easel-output-text">{text}</div></div>)}
                  </div>
                  <div className="easel-demo-hint">Illustrative results generated in-browser for this preview.</div>
                </div>
              </div>
            </div>
          </section>

          <section className="easel-section easel-proof-section">
            <div className="easel-container">
              <div className="easel-section-label">What teams say</div>
              <h2 className="easel-h2">Built for brands<br />that <em>move fast.</em></h2>
              <div className="easel-stats-row">
                {[["12×", "faster asset production"], ["94%", "brand consistency score"], ["80%", "fewer revision cycles"]].map(([number, label]) => <div className="easel-stat-item" key={label}><div className="easel-stat-num">{number}</div><div className="easel-stat-label">{label}</div></div>)}
              </div>
              <div className="easel-proof-grid" style={{ marginTop: 40 }}>
                {[
                  ["We shipped a full campaign suite in 40 minutes. That used to take a week.", "SR", "Sarah R.", "Head of Brand, Volta Commerce"],
                  ["Finally an AI tool that sounds like us. Not a robot. Not a generic LinkedIn post.", "MK", "Marcus K.", "Creative Director, Northfield Agency"],
                  ["Our designers stopped being a bottleneck. Now they focus on what actually needs a human.", "AL", "Anika L.", "VP Marketing, Fenix Health"],
                ].map(([quote, initials, name, role]) => <article className="easel-proof-card" key={name}><div className="easel-proof-quote">“{quote}”</div><div className="easel-author"><div className="easel-avatar">{initials}</div><div><div className="easel-author-name">{name}</div><div className="easel-author-role">{role}</div></div></div></article>)}
              </div>
            </div>
          </section>

          <section className="easel-section easel-pitch-section" id="pitch">
            <div className="easel-container"><div className="easel-pitch-inner">
              <div className="inline-flex items-center justify-center mb-5">
                <img src={DEFAULT_LOGO_MINT} alt="Easel" className="h-10 w-auto" />
              </div>
              <div className="easel-section-label">Start today</div>
              <h2 className="easel-h2">Ship your first campaign<br /><em>this afternoon.</em></h2>
              <p className="easel-pitch-sub">Set up takes 10 minutes. Your brand voice is live in one session. No agency. No retainer. No waiting.</p>
              <div className="easel-pitch-ctas"><Link to="/auth" className="easel-btn-primary">Start for free →</Link><a href="mailto:hello@easel.app" className="easel-btn-secondary">Book a walkthrough</a></div>
              <p className="easel-pitch-note">Free plan available · No credit card required · Cancel anytime</p>
            </div></div>
          </section>
        </main>

        <footer className="easel-footer">
          <div className="easel-footer-inner">
            <SiteLogo dark={theme === "dark"} size="sm" />
            <div className="easel-footer-links"><Link to="/features">Product</Link><Link to="/pricing">Pricing</Link><Link to="/blog">Blog</Link><Link to="/help">Docs</Link><Link to="/privacy-policy">Privacy</Link></div>
            <div className="easel-copy">© 2026 Easel. All rights reserved.</div>
          </div>
        </footer>
      </div>
    </>
  );
}

export default Home;
