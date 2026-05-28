import { useEffect, useState, useMemo } from "react";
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
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,600&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
.easel-home {
  --bg: #0B0A08;
  --bg-surface: #161410;
  --bg-raised: #1E1C18;
  --text: #F2EDE3;
  --text-muted: #8A8476;
  --text-faint: #4A4640;
  --accent: #E8952A;
  --accent-dim: rgba(232,149,42,0.12);
  --accent-hover: #F5A840;
  --border: rgba(242,237,227,0.08);
  --border-strong: rgba(242,237,227,0.16);
  --radius: 10px;
  --radius-lg: 16px;
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  font-family: 'DM Sans', sans-serif;
  line-height: 1.6;
  overflow-x: hidden;
  transition: background 0.3s ease, color 0.3s ease;
}
.easel-home[data-theme="light"] {
  --bg: #F7F4EF;
  --bg-surface: #FFFFFF;
  --bg-raised: #EFEBE4;
  --text: #1A1814;
  --text-muted: #6B6660;
  --text-faint: #B8B3AC;
  --accent: #C97820;
  --accent-dim: rgba(201,120,32,0.10);
  --accent-hover: #B56A18;
  --border: rgba(26,24,20,0.08);
  --border-strong: rgba(26,24,20,0.16);
}
.easel-home *, .easel-home *::before, .easel-home *::after { box-sizing: border-box; }
.easel-home a { color: inherit; text-decoration: none; }
.easel-container { max-width: 1100px; margin: 0 auto; padding: 0 28px; }
.easel-nav { position: fixed; top: 0; left: 0; right: 0; z-index: 100; background: var(--bg); border-bottom: 1px solid var(--border); }
.easel-nav-inner { display: flex; align-items: center; justify-content: space-between; max-width: 1100px; margin: 0 auto; padding: 0 28px; height: 60px; }
.easel-logo { font-family: 'Cormorant Garamond', serif; font-size: 22px; font-weight: 600; color: var(--text); letter-spacing: -0.01em; }
.easel-logo span { color: var(--accent); }
.easel-nav-right { display: flex; align-items: center; gap: 12px; }
.easel-theme-toggle { width: 36px; height: 36px; border: 1px solid var(--border-strong); border-radius: 8px; background: transparent; cursor: pointer; color: var(--text-muted); display: flex; align-items: center; justify-content: center; font-size: 15px; transition: all 0.2s; }
.easel-theme-toggle:hover { background: var(--bg-raised); color: var(--text); }
.easel-btn-nav, .easel-btn-primary, .easel-btn-secondary, .easel-btn-generate { border: 0; font-family: 'DM Sans', sans-serif; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: background 0.2s, transform 0.15s, border-color 0.2s; }
.easel-btn-nav { padding: 8px 18px; background: var(--accent); color: #fff; border-radius: 8px; font-size: 14px; font-weight: 500; }
.easel-btn-nav:hover, .easel-btn-primary:hover, .easel-btn-generate:hover { background: var(--accent-hover); transform: translateY(-1px); }
.easel-section { padding: 100px 0; }
.easel-hero { padding: 140px 0 80px; text-align: center; position: relative; overflow: hidden; }
.easel-hero::before { content: ''; position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 700px; height: 500px; background: radial-gradient(ellipse at 50% 20%, rgba(232,149,42,0.08) 0%, transparent 65%); pointer-events: none; }
.easel-eyebrow { display: inline-flex; align-items: center; gap: 8px; background: var(--accent-dim); border: 1px solid rgba(232,149,42,0.25); color: var(--accent); font-size: 12px; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; padding: 6px 14px; border-radius: 100px; margin-bottom: 28px; }
.easel-eyebrow-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); animation: easel-pulse 2s ease-in-out infinite; }
@keyframes easel-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
.easel-h1, .easel-h2 { font-family: 'Cormorant Garamond', serif; font-weight: 500; line-height: 1.05; letter-spacing: -0.02em; color: var(--text); }
.easel-h1 { font-size: clamp(48px, 7vw, 84px); margin: 0 0 24px; }
.easel-h2 { font-size: clamp(36px, 5vw, 58px); line-height: 1.1; margin: 0 0 20px; }
.easel-h1 em, .easel-h2 em { font-style: italic; color: var(--accent); }
.easel-hero-sub, .easel-section-sub, .easel-pitch-sub { color: var(--text-muted); font-weight: 300; line-height: 1.65; }
.easel-hero-sub { font-size: 18px; max-width: 520px; margin: 0 auto 40px; }
.easel-hero-ctas, .easel-pitch-ctas { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.easel-btn-primary { padding: 14px 28px; background: var(--accent); color: #fff; border-radius: 10px; font-size: 15px; font-weight: 500; }
.easel-btn-secondary { padding: 14px 28px; background: transparent; color: var(--text); border: 1px solid var(--border-strong); border-radius: 10px; font-size: 15px; font-weight: 400; }
.easel-btn-secondary:hover { background: var(--bg-raised); border-color: var(--text-faint); }
.easel-hero-preview { margin: 60px auto 0; max-width: 860px; background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; box-shadow: 0 40px 80px rgba(0,0,0,0.25); animation: easel-fade-up 0.7s ease both; }
.easel-window-bar { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--border); background: var(--bg-raised); }
.easel-dot { width: 10px; height: 10px; border-radius: 50%; flex: 0 0 auto; }
.easel-window-title { flex: 1; text-align: center; font-size: 12px; color: var(--text-muted); font-weight: 400; }
.easel-preview-canvas { padding: 24px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; min-height: 220px; }
.easel-asset-card, .easel-problem-point, .easel-feature-row, .easel-output-card { border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg-raised); }
.easel-asset-card { padding: 16px; font-size: 12px; text-align: left; cursor: pointer; transition: border-color 0.2s, transform 0.2s; }
.easel-asset-card:hover { border-color: var(--accent); transform: translateY(-2px); }
.easel-asset-tag, .easel-output-type { font-size: 10px; text-transform: uppercase; letter-spacing: 0.07em; color: var(--accent); font-weight: 500; margin-bottom: 10px; }
.easel-asset-headline { font-family: 'Cormorant Garamond', serif; font-size: 16px; font-weight: 600; color: var(--text); line-height: 1.3; margin-bottom: 8px; }
.easel-asset-body { font-size: 11px; color: var(--text-muted); line-height: 1.5; }
.easel-asset-pill { display: inline-block; margin-top: 10px; padding: 3px 8px; border-radius: 4px; background: var(--accent-dim); color: var(--accent); font-size: 10px; font-weight: 500; }
.easel-marquee-section { border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 16px 0; overflow: hidden; background: var(--bg-surface); }
.easel-marquee-track { display: flex; animation: easel-marquee 28s linear infinite; white-space: nowrap; width: max-content; }
.easel-marquee-item { display: inline-flex; align-items: center; gap: 10px; padding: 0 28px; font-size: 13px; color: var(--text-muted); font-weight: 300; letter-spacing: 0.03em; }
.easel-marquee-item strong { color: var(--text); font-weight: 500; }
.easel-marquee-sep { color: var(--accent); font-size: 10px; }
@keyframes easel-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
.easel-section-label { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent); font-weight: 500; margin-bottom: 16px; }
.easel-section-sub { font-size: 17px; max-width: 560px; }
.easel-problem-section, .easel-solution-section, .easel-proof-section { background: var(--bg); }
.easel-expo-section, .easel-demo-section, .easel-pitch-section { background: var(--bg-surface); }
.easel-problem-grid, .easel-solution-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; margin-top: 60px; }
.easel-chaos-board { position: relative; height: 360px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--bg-surface); overflow: hidden; }
.easel-chaos-item { position: absolute; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; font-size: 11px; color: var(--text-muted); white-space: nowrap; animation: easel-chaos-float linear infinite; opacity: 0.7; }
@keyframes easel-chaos-float { 0%,100% { transform: translateY(0px) rotate(var(--rot)); } 50% { transform: translateY(-8px) rotate(calc(var(--rot) * -1)); } }
.easel-chaos-badge { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); background: rgba(226, 79, 74, 0.15); color: #E24F4A; border: 1px solid rgba(226, 79, 74, 0.3); border-radius: 100px; padding: 6px 16px; font-size: 12px; font-weight: 500; white-space: nowrap; }
.easel-problem-points, .easel-solution-features { display: flex; flex-direction: column; gap: 20px; }
.easel-problem-point, .easel-feature-row { display: flex; gap: 16px; align-items: flex-start; padding: 20px; background: var(--bg-surface); transition: all 0.2s; text-align: left; color: inherit; width: 100%; }
.easel-feature-row { cursor: pointer; }
.easel-problem-point:hover { border-color: var(--border-strong); }
.easel-feature-row:hover, .easel-feature-row.active { border-color: var(--accent); background: var(--accent-dim); }
.easel-problem-icon, .easel-feature-icon { width: 38px; height: 38px; flex-shrink: 0; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; }
.easel-problem-icon { background: rgba(226, 79, 74, 0.12); color: #E24F4A; }
.easel-feature-icon { background: var(--accent-dim); color: var(--accent); }
.easel-home h3 { font-size: 15px; font-weight: 500; margin: 0 0 4px; color: var(--text); }
.easel-home p { margin-top: 0; }
.easel-small-copy { font-size: 13px; color: var(--text-muted); line-height: 1.55; margin-bottom: 0; }
.easel-expo-cards, .easel-proof-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 52px; }
.easel-expo-card, .easel-proof-card { border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 28px; background: var(--bg); transition: border-color 0.2s, transform 0.2s; }
.easel-proof-card { background: var(--bg-surface); }
.easel-expo-card:hover { border-color: var(--border-strong); transform: translateY(-3px); }
.easel-expo-number { font-family: 'Cormorant Garamond', serif; font-size: 56px; font-weight: 400; color: var(--text-faint); line-height: 1; margin-bottom: 16px; }
.easel-expo-tag { display: inline-flex; align-items: center; gap: 6px; margin-top: 16px; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 500; background: rgba(226,79,74,0.1); color: #E24F4A; }
.easel-solution-header { max-width: 680px; margin-bottom: 60px; }
.easel-ba-container { position: relative; border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; background: var(--bg-surface); user-select: none; height: 400px; }
.easel-ba-before, .easel-ba-after { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 24px; }
.easel-ba-before { background: var(--bg-raised); }
.easel-ba-after { background: var(--bg-surface); }
.easel-ba-divider { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--accent); z-index: 5; cursor: ew-resize; transform: translateX(-1px); }
.easel-ba-handle { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 32px; height: 32px; border-radius: 50%; background: var(--accent); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.3); }
.easel-ba-label { position: absolute; bottom: 14px; z-index: 10; font-size: 11px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; padding: 4px 10px; border-radius: 4px; }
.easel-ba-label-before { left: 14px; background: rgba(226,79,74,0.2); color: #E24F4A; }
.easel-ba-label-after { right: 14px; background: rgba(232,149,42,0.2); color: var(--accent); }
.easel-before-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.easel-before-item, .easel-after-item { padding: 12px; border-radius: 8px; border: 1px solid var(--border); font-size: 11px; }
.easel-after-item { border-color: rgba(232,149,42,0.2); background: rgba(232,149,42,0.04); font-family: 'Cormorant Garamond', serif; }
.easel-swatches { display: flex; gap: 4px; margin-top: 8px; align-items: center; }
.easel-swatch { width: 16px; height: 16px; border-radius: 3px; }
.easel-demo-box { max-width: 820px; margin: 52px auto 0; border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; background: var(--bg); }
.easel-demo-body { padding: 24px; }
.easel-demo-label { font-size: 12px; color: var(--text-muted); margin-bottom: 8px; font-weight: 400; }
.easel-demo-textarea { width: 100%; min-height: 80px; background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: var(--radius); padding: 14px 16px; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 14px; line-height: 1.5; resize: vertical; outline: none; }
.easel-demo-textarea:focus, .easel-demo-select:focus { border-color: var(--accent); }
.easel-demo-controls { display: flex; align-items: center; justify-content: space-between; margin: 14px 0 20px; flex-wrap: wrap; gap: 12px; }
.easel-demo-selects { display: flex; gap: 8px; flex-wrap: wrap; }
.easel-demo-select { padding: 7px 12px; background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: 8px; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 13px; cursor: pointer; outline: none; }
.easel-btn-generate { padding: 10px 22px; background: var(--accent); color: #fff; border-radius: 8px; font-size: 14px; font-weight: 500; }
.easel-demo-output { display: flex; flex-direction: column; gap: 10px; min-height: 40px; }
.easel-output-card { padding: 16px 18px; background: var(--bg-surface); animation: easel-fade-in 0.4s ease forwards; }
.easel-output-text { font-size: 14px; color: var(--text); line-height: 1.55; }
.easel-demo-hint, .easel-pitch-note { font-size: 12px; color: var(--text-faint); margin-top: 14px; text-align: center; }
.easel-stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: var(--border); border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; margin-top: 60px; }
.easel-stat-item { padding: 32px 28px; background: var(--bg-surface); text-align: center; }
.easel-stat-num { font-family: 'Cormorant Garamond', serif; font-size: 52px; font-weight: 500; color: var(--accent); line-height: 1; margin-bottom: 8px; }
.easel-stat-label, .easel-author-role { font-size: 13px; color: var(--text-muted); }
.easel-proof-quote { font-family: 'Cormorant Garamond', serif; font-size: 19px; font-style: italic; line-height: 1.5; color: var(--text); margin-bottom: 20px; }
.easel-author { display: flex; align-items: center; gap: 10px; }
.easel-avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--accent-dim); border: 1px solid rgba(232,149,42,0.3); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 500; color: var(--accent); }
.easel-author-name { font-size: 13px; font-weight: 500; }
.easel-pitch-inner { max-width: 680px; margin: 0 auto; text-align: center; }
.easel-pitch-sub { font-size: 17px; margin-bottom: 40px; }
.easel-footer { border-top: 1px solid var(--border); padding: 32px 0; background: var(--bg); }
.easel-footer-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; max-width: 1100px; margin: 0 auto; padding: 0 28px; }
.easel-footer-links { display: flex; gap: 24px; flex-wrap: wrap; }
.easel-footer-links a, .easel-copy { font-size: 13px; color: var(--text-muted); }
.easel-copy { color: var(--text-faint); }
.easel-reveal { animation: easel-fade-up 0.7s ease both; }
@keyframes easel-fade-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
@keyframes easel-fade-in { from { opacity: 0; } to { opacity: 1; } }
@media (max-width: 768px) {
  .easel-problem-grid, .easel-solution-grid, .easel-expo-cards, .easel-proof-grid, .easel-stats-row, .easel-preview-canvas { grid-template-columns: 1fr; }
  .easel-problem-grid, .easel-solution-grid { gap: 32px; }
  .easel-section { padding: 76px 0; }
  .easel-h1 { font-size: 42px; }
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
              <button
                className="easel-theme-toggle"
                type="button"
                aria-label="Toggle theme"
                onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
              >
                {theme === "dark" ? "☀" : "🌙"}
              </button>
              <a href="#demo" className="easel-btn-nav">Try the demo</a>
            </div>
          </div>
        </nav>

        <main id="top">
          <section className="easel-hero">
            <div className="easel-container">
              <div className="easel-eyebrow"><span className="easel-eyebrow-dot" />Brand Production Studio</div>
              <h1 className="easel-h1">Your brand,<br />at <em>any speed.</em></h1>
              <p className="easel-hero-sub">Easel turns campaign briefs into beautiful, on-brand assets — instantly. Built for marketing teams who refuse to choose between craft and velocity.</p>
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
                <p className="easel-section-sub" style={{ margin: "0 auto" }}>This is a live preview of Easel's brand engine. Describe your campaign and watch on-brand assets appear.</p>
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
              <h2 className="easel-h2">Built for the<br />brands that <em>move fast.</em></h2>
              <div className="easel-stats-row">
                {[["12×", "faster asset production"], ["94%", "brand consistency score"], ["80%", "reduction in revision cycles"]].map(([number, label]) => <div className="easel-stat-item" key={label}><div className="easel-stat-num">{number}</div><div className="easel-stat-label">{label}</div></div>)}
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
