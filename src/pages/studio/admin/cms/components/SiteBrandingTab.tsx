import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Menu,
  Plus,
  X,
  Save,
  CheckCircle2,
  Loader2,
  GripVertical,
  ExternalLink,
  Globe,
  Palette,
  Type,
  ArrowRight,
  Eye,
  EyeOff,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useSiteBranding, SiteNavLink, SiteFooterColumn, SiteFooterLink, SiteSocialLink } from "@/hooks/useCMS";

/* ═══════════════════════════════════════════════════════════════════
   SITE BRANDING TAB
   ═══════════════════════════════════════════════════════════════════ */

export default function SiteBrandingTab() {
  const { nav, footer, loading, saveNav, saveFooter } = useSiteBranding();
  const [navSaving, setNavSaving] = useState(false);
  const [footerSaving, setFooterSaving] = useState(false);
  const [navSaved, setNavSaved] = useState(false);
  const [footerSaved, setFooterSaved] = useState(false);
  const [expandedNavSection, setExpandedNavSection] = useState<"links" | "cta">("links");

  // Local nav state
  const [localNav, setLocalNav] = useState<typeof nav | null>(null);
  const [localFooter, setLocalFooter] = useState<typeof footer | null>(null);

  const effectiveNav = localNav || nav;
  const effectiveFooter = localFooter || footer;

  // ── Nav helpers ──
  const updateNavItem = (idx: number, field: keyof SiteNavLink, value: string | boolean) => {
    setLocalNav((prev) => {
      const current = prev || { ...nav };
      const items = [...current.items];
      items[idx] = { ...items[idx], [field]: value };
      return { ...current, items };
    });
  };

  const addNavItem = () => {
    setLocalNav((prev) => {
      const current = prev || { ...nav };
      return { ...current, items: [...current.items, { label: "", href: "", isExternal: false }] };
    });
  };

  const removeNavItem = (idx: number) => {
    setLocalNav((prev) => {
      const current = prev || { ...nav };
      return { ...current, items: current.items.filter((_, i) => i !== idx) };
    });
  };

  const moveNavItem = (idx: number, dir: "up" | "down") => {
    setLocalNav((prev) => {
      const current = prev || { ...nav };
      const items = [...current.items];
      const targetIdx = dir === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= items.length) return current;
      [items[idx], items[targetIdx]] = [items[targetIdx], items[idx]];
      return { ...current, items };
    });
  };

  const updateNavField = (field: string, value: string | boolean) => {
    setLocalNav((prev) => {
      const current = prev || { ...nav };
      return { ...current, [field]: value };
    });
  };

  const handleSaveNav = async () => {
    if (!localNav) return;
    setNavSaving(true);
    await saveNav(localNav);
    setNavSaving(false);
    setNavSaved(true);
    setLocalNav(null);
    setTimeout(() => setNavSaved(false), 2000);
  };

  // ── Footer helpers ──
  const updateFooterField = (field: string, value: string | boolean) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      return { ...current, [field]: value };
    });
  };

  const addFooterColumn = () => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      return { ...current, columns: [...current.columns, { title: "", links: [] }] };
    });
  };

  const removeFooterColumn = (colIdx: number) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      return { ...current, columns: current.columns.filter((_, i) => i !== colIdx) };
    });
  };

  const updateFooterColumnTitle = (colIdx: number, title: string) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      const columns = [...current.columns];
      columns[colIdx] = { ...columns[colIdx], title };
      return { ...current, columns };
    });
  };

  const addFooterLink = (colIdx: number) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      const columns = [...current.columns];
      columns[colIdx] = { ...columns[colIdx], links: [...columns[colIdx].links, { label: "", href: "" }] };
      return { ...current, columns };
    });
  };

  const removeFooterLink = (colIdx: number, linkIdx: number) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      const columns = [...current.columns];
      columns[colIdx] = { ...columns[colIdx], links: columns[colIdx].links.filter((_, i) => i !== linkIdx) };
      return { ...current, columns };
    });
  };

  const updateFooterLink = (colIdx: number, linkIdx: number, field: keyof SiteFooterLink, value: string | boolean) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      const columns = [...current.columns];
      const links = [...columns[colIdx].links];
      links[linkIdx] = { ...links[linkIdx], [field]: value };
      columns[colIdx] = { ...columns[colIdx], links };
      return { ...current, columns };
    });
  };

  const updateSocialLink = (idx: number, field: keyof SiteSocialLink, value: string) => {
    setLocalFooter((prev) => {
      const current = prev || { ...footer };
      const social_links = [...current.social_links];
      social_links[idx] = { ...social_links[idx], [field]: value };
      return { ...current, social_links };
    });
  };

  const handleSaveFooter = async () => {
    if (!localFooter) return;
    setFooterSaving(true);
    await saveFooter(localFooter);
    setFooterSaving(false);
    setFooterSaved(true);
    setLocalFooter(null);
    setTimeout(() => setFooterSaved(false), 2000);
  };

  const hasNavChanges = localNav !== null;
  const hasFooterChanges = localFooter !== null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 text-metadata-grey animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      {/* ── HEADER WITH QUICK LINK ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-garamond text-lg font-semibold text-ink-black">Site Branding</h2>
          <p className="text-xs text-metadata-grey font-inter mt-0.5">
            Control the public website navigation, footer links, and visual identity.
          </p>
        </div>
        <Link
          to="/studio/brand-config"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
        >
          <Palette className="w-3.5 h-3.5" />
          Colors & Fonts
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="bg-ink-black/3 rounded-xl p-4 flex items-start gap-3">
        <div className="w-7 h-7 rounded-md bg-ink-black flex items-center justify-center shrink-0 mt-0.5">
          <Palette className="w-3.5 h-3.5 text-white" />
        </div>
        <div>
          <p className="text-xs font-inter font-medium text-ink-black mb-0.5">Colors & fonts live in Brand Config</p>
          <p className="text-[11px] text-metadata-grey font-inter leading-relaxed">
            Your brand colors and fonts are managed in <Link to="/studio/brand-config" className="text-easel-green hover:underline">Brand Configuration</Link>.
            Changes there flow through every public page automatically. This tab controls navigation structure and footer content.
          </p>
        </div>
      </div>

      {/* ════════════════ NAVIGATION EDITOR ════════════════ */}
      <section className="bg-white rounded-xl border border-soft-grey overflow-hidden">
        <div className="px-5 py-4 border-b border-soft-grey flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-paper flex items-center justify-center">
              <Menu className="w-3.5 h-3.5 text-ink-black" />
            </div>
            <div>
              <h3 className="text-sm font-inter font-semibold text-ink-black">Navigation Menu</h3>
              <p className="text-[10px] text-metadata-grey font-inter">Desktop nav links, CTA button, and sign-in toggle</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasNavChanges && (
              <span className="text-[10px] font-inter font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                Unsaved
              </span>
            )}
            <button
              onClick={handleSaveNav}
              disabled={!hasNavChanges || navSaving}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                hasNavChanges && !navSaving
                  ? "bg-ink-black text-white hover:bg-soft-black"
                  : "bg-paper text-metadata-grey cursor-not-allowed"
              }`}
            >
              {navSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : navSaved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {navSaved ? "Saved" : navSaving ? "Saving..." : "Save Nav"}
            </button>
          </div>
        </div>

        <div className="p-5">
          {/* Section toggle */}
          <div className="flex items-center gap-1 mb-5">
            <button
              onClick={() => setExpandedNavSection("links")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-inter font-medium transition-colors ${
                expandedNavSection === "links" ? "bg-ink-black text-white" : "text-metadata-grey hover:text-ink-black hover:bg-paper"
              }`}
            >
              Nav Links
            </button>
            <button
              onClick={() => setExpandedNavSection("cta")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-inter font-medium transition-colors ${
                expandedNavSection === "cta" ? "bg-ink-black text-white" : "text-metadata-grey hover:text-ink-black hover:bg-paper"
              }`}
            >
              CTA & Sign In
            </button>
          </div>

          {expandedNavSection === "links" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                  Menu Items
                </span>
                <button
                  onClick={addNavItem}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  Add Link
                </button>
              </div>

              {effectiveNav.items.length === 0 && (
                <p className="text-xs text-metadata-grey font-inter py-4 text-center">No nav links yet. Add one above.</p>
              )}

              {effectiveNav.items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-paper rounded-lg p-2 group">
                  <div className="flex flex-col gap-0.5">
                    <button
                      onClick={() => moveNavItem(idx, "up")}
                      disabled={idx === 0}
                      className="p-0.5 text-metadata-grey hover:text-ink-black disabled:opacity-20 transition-colors cursor-pointer"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => moveNavItem(idx, "down")}
                      disabled={idx === effectiveNav.items.length - 1}
                      className="p-0.5 text-metadata-grey hover:text-ink-black disabled:opacity-20 transition-colors cursor-pointer"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </div>
                  <GripVertical className="w-3 h-3 text-metadata-grey/30 shrink-0" />
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => updateNavItem(idx, "label", e.target.value)}
                    placeholder="Label"
                    className="flex-1 px-2 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                  />
                  <input
                    type="text"
                    value={item.href}
                    onChange={(e) => updateNavItem(idx, "href", e.target.value)}
                    placeholder="/path"
                    className="flex-1 px-2 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                  />
                  <button
                    onClick={() => updateNavItem(idx, "isExternal", !item.isExternal)}
                    className={`p-1.5 rounded-md transition-colors ${item.isExternal ? "bg-ink-black/10 text-ink-black" : "text-metadata-grey hover:text-ink-black"}`}
                    title={item.isExternal ? "External link" : "Internal link"}
                  >
                    {item.isExternal ? <ExternalLink className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => removeNavItem(idx)}
                    className="p-1.5 rounded-md text-metadata-grey hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-inter font-medium text-ink-black mb-1">CTA Button Label</label>
                  <input
                    type="text"
                    value={effectiveNav.cta_label}
                    onChange={(e) => updateNavField("cta_label", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-inter font-medium text-ink-black mb-1">CTA Button Link</label>
                  <input
                    type="text"
                    value={effectiveNav.cta_href}
                    onChange={(e) => updateNavField("cta_href", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 p-3 bg-paper rounded-lg">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={effectiveNav.show_signin}
                    onChange={(e) => updateNavField("show_signin", e.target.checked)}
                    className="rounded border-soft-grey"
                  />
                  <span className="text-xs font-inter text-ink-black">Show Sign In link</span>
                </label>
              </div>

              {effectiveNav.show_signin && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 ml-6 pl-3 border-l-2 border-soft-grey">
                  <div>
                    <label className="block text-xs font-inter font-medium text-ink-black mb-1">Sign In Label</label>
                    <input
                      type="text"
                      value={effectiveNav.signin_label}
                      onChange={(e) => updateNavField("signin_label", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-inter font-medium text-ink-black mb-1">Sign In Link</label>
                    <input
                      type="text"
                      value={effectiveNav.signin_href}
                      onChange={(e) => updateNavField("signin_href", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ════════════════ FOOTER EDITOR ════════════════ */}
      <section className="bg-white rounded-xl border border-soft-grey overflow-hidden">
        <div className="px-5 py-4 border-b border-soft-grey flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-paper flex items-center justify-center">
              <Globe className="w-3.5 h-3.5 text-ink-black" />
            </div>
            <div>
              <h3 className="text-sm font-inter font-semibold text-ink-black">Footer</h3>
              <p className="text-[10px] text-metadata-grey font-inter">Columns, links, newsletter, social links, and copyright</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasFooterChanges && (
              <span className="text-[10px] font-inter font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                Unsaved
              </span>
            )}
            <button
              onClick={handleSaveFooter}
              disabled={!hasFooterChanges || footerSaving}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                hasFooterChanges && !footerSaving
                  ? "bg-ink-black text-white hover:bg-soft-black"
                  : "bg-paper text-metadata-grey cursor-not-allowed"
              }`}
            >
              {footerSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : footerSaved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              {footerSaved ? "Saved" : footerSaving ? "Saving..." : "Save Footer"}
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {/* Brand tagline */}
          <div>
            <label className="block text-xs font-inter font-medium text-ink-black mb-1">Brand Tagline</label>
            <input
              type="text"
              value={effectiveFooter.tagline}
              onChange={(e) => updateFooterField("tagline", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
              placeholder="One studio for your entire content operation..."
            />
          </div>

          {/* Newsletter toggle */}
          <div className="flex items-center gap-4 p-3 bg-paper rounded-lg">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={effectiveFooter.newsletter_enabled}
                onChange={(e) => updateFooterField("newsletter_enabled", e.target.checked)}
                className="rounded border-soft-grey"
              />
              <span className="text-xs font-inter text-ink-black">Show newsletter subscription form</span>
            </label>
          </div>

          {/* Copyright */}
          <div>
            <label className="block text-xs font-inter font-medium text-ink-black mb-1">Copyright Text</label>
            <input
              type="text"
              value={effectiveFooter.copyright}
              onChange={(e) => updateFooterField("copyright", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
              placeholder="Leave empty for default: © 2025 Easel. All rights reserved."
            />
          </div>

          {/* Footer columns */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                Footer Columns
              </span>
              <button
                onClick={addFooterColumn}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
              >
                <Plus className="w-3 h-3" />
                Add Column
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {effectiveFooter.columns.map((col, colIdx) => (
                <div key={colIdx} className="bg-paper rounded-lg p-3 border border-soft-grey group">
                  <div className="flex items-center gap-2 mb-3">
                    <input
                      type="text"
                      value={col.title}
                      onChange={(e) => updateFooterColumnTitle(colIdx, e.target.value)}
                      className="flex-1 px-2 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter font-semibold text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                      placeholder="Column Title"
                    />
                    <button
                      onClick={() => removeFooterColumn(colIdx)}
                      className="p-1 rounded-md text-metadata-grey hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5 mb-2">
                    {col.links.length === 0 && (
                      <p className="text-[10px] text-metadata-grey font-inter py-1">No links yet.</p>
                    )}
                    {col.links.map((link, linkIdx) => (
                      <div key={linkIdx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={link.label}
                          onChange={(e) => updateFooterLink(colIdx, linkIdx, "label", e.target.value)}
                          className="flex-1 px-2 py-1 rounded border border-soft-grey bg-white text-[11px] font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                          placeholder="Label"
                        />
                        <input
                          type="text"
                          value={link.href}
                          onChange={(e) => updateFooterLink(colIdx, linkIdx, "href", e.target.value)}
                          className="flex-1 px-2 py-1 rounded border border-soft-grey bg-white text-[11px] font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                          placeholder="/path"
                        />
                        <button
                          onClick={() => removeFooterLink(colIdx, linkIdx)}
                          className="p-0.5 text-metadata-grey hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => addFooterLink(colIdx)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-white transition-colors w-full justify-center"
                  >
                    <Plus className="w-3 h-3" />
                    Add Link
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Social links */}
          <div>
            <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider block mb-3">
              Social Links
            </span>
            <div className="space-y-2">
              {effectiveFooter.social_links.map((social, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="w-20 shrink-0">
                    <span className="text-[11px] font-inter font-medium text-ink-black capitalize">{social.platform}</span>
                  </div>
                  <input
                    type="text"
                    value={social.icon}
                    onChange={(e) => updateSocialLink(idx, "icon", e.target.value)}
                    className="w-36 shrink-0 px-2 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-ink-black"
                    placeholder="icon class"
                  />
                  <input
                    type="text"
                    value={social.url}
                    onChange={(e) => updateSocialLink(idx, "url", e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                    placeholder="https://..."
                  />
                </div>
              ))}
            </div>
            <p className="text-[10px] text-metadata-grey font-inter mt-2">
              Social links with empty URLs are hidden on the public site. Icons use Remix Icon classes (e.g. ri-twitter-x-line).
            </p>
          </div>
        </div>
      </section>

      {/* ── LIVE PREVIEW LINK ── */}
      <div className="flex items-center justify-between bg-paper rounded-xl border border-soft-grey p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-ink-black flex items-center justify-center">
            <Eye className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs font-inter font-medium text-ink-black">Preview your changes</p>
            <p className="text-[10px] text-metadata-grey font-inter">Open the public site in a new tab to see your branding live.</p>
          </div>
        </div>
        <Link
          to="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Site
        </Link>
      </div>
    </div>
  );
}