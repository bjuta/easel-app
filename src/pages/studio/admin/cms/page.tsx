import { useState, useCallback, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Settings,
  Layout,
  FileText,
  HelpCircle,
  Image,
  Save,
  Loader2,
  CheckCircle2,
  Globe,
  ChevronRight,
  Plus,
  Search,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  ArrowUpRight,
  Upload,
  X,
  ArrowLeft,
  Tag,
  Clock,
  CalendarDays,
  ImagePlus,
  Palette,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import { AdminPageHeader, LoadingSpinner } from "../components/AdminComponents";
import { useCMSSettings, useCMSPage, useCMSArticles } from "@/hooks/useCMS";
import LexicalRichTextEditor from "./components/LexicalEditor";
import PageSectionEditor from "./components/PageSectionEditor";
import { supabase } from "@/lib/supabase";
import { ContentService } from "@/lib/easel-api";
import SiteBrandingTab from "./components/SiteBrandingTab";

/* ═══════════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════════ */

type TabId =
  | "settings"
  | "branding"
  | "landing"
  | "about"
  | "blog"
  | "help"
  | "media";

interface TabDef {
  id: TabId;
  label: string;
  icon: React.ElementType;
}

const TABS: TabDef[] = [
  { id: "settings", label: "Site Settings", icon: Globe },
  { id: "branding", label: "Site Branding", icon: Palette },
  { id: "landing", label: "Landing Page", icon: Layout },
  { id: "about", label: "About Page", icon: FileText },
  { id: "blog", label: "Blog Articles", icon: FileText },
  { id: "help", label: "Help Articles", icon: HelpCircle },
  { id: "media", label: "Media Library", icon: Image },
];

/* ═══════════════════════════════════════════════════════════════════
   UTILS
   ═══════════════════════════════════════════════════════════════════ */

function useDelayedSave(callback: () => Promise<void>, delay = 600) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const trigger = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setSaved(false);
    timer.current = setTimeout(async () => {
      setSaving(true);
      await callback();
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, delay);
  }, [callback, delay]);

  return { saving, saved, trigger };
}

/* ═══════════════════════════════════════════════════════════════════
   SETTINGS TAB
   ═══════════════════════════════════════════════════════════════════ */

function SettingsTab() {
  const { settings, loading, updateSetting } = useCMSSettings();
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoSaved, setLogoSaved] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [faviconUploading, setFaviconUploading] = useState(false);
  const [faviconSaved, setFaviconSaved] = useState(false);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);

  const [darkLogoUploading, setDarkLogoUploading] = useState(false);
  const [darkLogoSaved, setDarkLogoSaved] = useState(false);
  const [darkLogoPreview, setDarkLogoPreview] = useState<string | null>(null);

  useEffect(() => {
    if (settings?.logo_url) setLogoPreview(settings.logo_url);
    if (settings?.favicon_url) setFaviconPreview(settings.favicon_url);
    if (settings?.logo_dark_url) setDarkLogoPreview(settings.logo_dark_url);
  }, [settings?.logo_url, settings?.favicon_url, settings?.logo_dark_url]);

  if (loading || !settings)
    return <LoadingSpinner text="Loading settings..." />;

  const fields = [
    { key: "brand_name", label: "Brand Name", placeholder: "Easel" },
    {
      key: "brand_tagline",
      label: "Brand Tagline",
      placeholder: "The editorial content studio...",
    },
    {
      key: "contact_email",
      label: "Contact Email",
      placeholder: "hello@example.com",
      type: "email",
    },
    {
      key: "social_twitter",
      label: "Twitter URL",
      placeholder: "https://twitter.com/...",
    },
    {
      key: "social_instagram",
      label: "Instagram URL",
      placeholder: "https://instagram.com/...",
    },
    {
      key: "social_linkedin",
      label: "LinkedIn URL",
      placeholder: "https://linkedin.com/...",
    },
    {
      key: "seo_default_title",
      label: "Default SEO Title",
      placeholder: "Easel — Editorial Content Studio",
    },
    {
      key: "seo_default_description",
      label: "Default SEO Description",
      placeholder: "AI-powered content studio...",
    },
    {
      key: "seo_keywords",
      label: "SEO Keywords",
      placeholder:
        "brand production, content studio, AI copy generation, design system",
    },
  ] as const;

  const handleChange = (key: string, value: string) => {
    updateSetting(key, value);
  };

  const doUpload = async (
    file: File,
    key: string,
    path: string,
    onSuccess: (url: string) => void,
    setUploading: (v: boolean) => void,
  ) => {
    setUploading(true);
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === "cms-media");
    if (!exists) {
      await supabase.storage.createBucket("cms-media", { public: true });
    }
    await supabase.storage
      .from("cms-media")
      .upload(path, file, { upsert: true });
    const { data: urlData } = supabase.storage
      .from("cms-media")
      .getPublicUrl(path);
    const publicUrl = urlData?.publicUrl || "";
    if (publicUrl) {
      await ContentService.upsertSiteSetting(key, { url: publicUrl });
      onSuccess(publicUrl);
    }
    setUploading(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const ext = file.name.split(".").pop() || "png";
    await doUpload(
      file,
      "logo_url",
      `logo/site-logo.${ext}`,
      (url) => {
        setLogoPreview(url);
        setLogoSaved(true);
        setTimeout(() => setLogoSaved(false), 2500);
      },
      setLogoUploading,
    );
  };

  const handleLogoClear = async () => {
    await ContentService.upsertSiteSetting("logo_url", { url: "" });
    setLogoPreview(null);
  };

  const handleFaviconUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const ext = file.name.split(".").pop() || "png";
    await doUpload(
      file,
      "favicon_url",
      `favicon/site-favicon.${ext}`,
      (url) => {
        setFaviconPreview(url);
        setFaviconSaved(true);
        setTimeout(() => setFaviconSaved(false), 2500);
      },
      setFaviconUploading,
    );
  };

  const handleFaviconClear = async () => {
    await ContentService.upsertSiteSetting("favicon_url", { url: "" });
    setFaviconPreview(null);
  };

  const handleDarkLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const ext = file.name.split(".").pop() || "png";
    await doUpload(
      file,
      "logo_dark_url",
      `logo/site-logo-dark.${ext}`,
      (url) => {
        setDarkLogoPreview(url);
        setDarkLogoSaved(true);
        setTimeout(() => setDarkLogoSaved(false), 2500);
      },
      setDarkLogoUploading,
    );
  };

  const handleDarkLogoClear = async () => {
    await ContentService.upsertSiteSetting("logo_dark_url", { url: "" });
    setDarkLogoPreview(null);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="font-garamond text-lg font-semibold text-ink-black">
        Site-wide Settings
      </h2>
      <p className="text-xs text-metadata-grey font-inter">
        Changes save automatically. These values power the public-facing site.
      </p>

      {/* Logo upload */}
      <div className="bg-white rounded-xl border border-soft-grey p-5">
        <h3 className="text-sm font-inter font-semibold text-ink-black mb-1">
          App Logo
        </h3>
        <p className="text-xs text-metadata-grey font-inter mb-4">
          Appears in navbars and footers across the public site. Recommended:
          SVG or PNG with transparent background, at least 200px wide.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <div className="w-24 h-14 rounded-lg border border-soft-grey bg-paper flex items-center justify-center overflow-hidden shrink-0">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo preview"
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-1">
                <ImagePlus className="w-5 h-5 text-metadata-grey" />
                <span className="text-[10px] text-metadata-grey font-inter">
                  No logo
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer">
              {logoUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {logoUploading ? "Uploading..." : "Upload Logo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
                disabled={logoUploading}
              />
            </label>
            {logoPreview && (
              <button
                onClick={handleLogoClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-inter font-medium hover:bg-red-100 transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Remove Logo
              </button>
            )}
          </div>
          {logoSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-inter text-green-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved!
            </span>
          )}
        </div>
        {logoPreview && (
          <div className="mt-3 p-3 bg-paper rounded-lg">
            <p className="text-[10px] text-metadata-grey font-inter mb-1">
              Preview URL
            </p>
            <p className="text-[11px] font-mono text-ink-black break-all">
              {logoPreview}
            </p>
          </div>
        )}
      </div>

      {/* Dark logo upload */}
      <div className="bg-white rounded-xl border border-soft-grey p-5">
        <h3 className="text-sm font-inter font-semibold text-ink-black mb-1">
          Dark Mode Logo
        </h3>
        <p className="text-xs text-metadata-grey font-inter mb-4">
          Shown on dark navbars and footers. Upload a light-colored variant so
          your brand stays visible in dark mode.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <div className="w-24 h-14 rounded-lg border border-soft-grey bg-[#0a0a0a] flex items-center justify-center overflow-hidden shrink-0">
            {darkLogoPreview ? (
              <img
                src={darkLogoPreview}
                alt="Dark logo preview"
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-1">
                <ImagePlus className="w-5 h-5 text-metadata-grey" />
                <span className="text-[10px] text-metadata-grey font-inter">
                  No dark logo
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer">
              {darkLogoUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {darkLogoUploading ? "Uploading..." : "Upload Dark Logo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleDarkLogoUpload}
                disabled={darkLogoUploading}
              />
            </label>
            {darkLogoPreview && (
              <button
                onClick={handleDarkLogoClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-inter font-medium hover:bg-red-100 transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Remove Dark Logo
              </button>
            )}
          </div>
          {darkLogoSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-inter text-green-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved!
            </span>
          )}
        </div>
        {darkLogoPreview && (
          <div className="mt-3 p-3 bg-paper rounded-lg">
            <p className="text-[10px] text-metadata-grey font-inter mb-1">
              Preview URL
            </p>
            <p className="text-[11px] font-mono text-ink-black break-all">
              {darkLogoPreview}
            </p>
          </div>
        )}
      </div>

      {/* Favicon upload */}
      <div className="bg-white rounded-xl border border-soft-grey p-5">
        <h3 className="text-sm font-inter font-semibold text-ink-black mb-1">
          Browser Favicon
        </h3>
        <p className="text-xs text-metadata-grey font-inter mb-4">
          The icon that appears in browser tabs. Recommended: 32&times;32 or
          64&times;64 PNG, or a multi-resolution ICO file.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <div className="w-14 h-14 rounded-lg border border-soft-grey bg-paper flex items-center justify-center overflow-hidden shrink-0">
            {faviconPreview ? (
              <img
                src={faviconPreview}
                alt="Favicon preview"
                className="w-8 h-8 object-contain"
              />
            ) : (
              <ImagePlus className="w-5 h-5 text-metadata-grey" />
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer">
              {faviconUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {faviconUploading ? "Uploading..." : "Upload Favicon"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFaviconUpload}
                disabled={faviconUploading}
              />
            </label>
            {faviconPreview && (
              <button
                onClick={handleFaviconClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-inter font-medium hover:bg-red-100 transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Remove Favicon
              </button>
            )}
          </div>
          {faviconSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-inter text-green-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved!
            </span>
          )}
        </div>
        {faviconPreview && (
          <div className="mt-3 p-3 bg-paper rounded-lg">
            <p className="text-[10px] text-metadata-grey font-inter mb-1">
              Preview URL
            </p>
            <p className="text-[11px] font-mono text-ink-black break-all">
              {faviconPreview}
            </p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {fields.map((f) => (
          <div key={f.key}>
            <label className="block text-xs font-inter font-medium text-ink-black mb-1.5">
              {f.label}
            </label>
            <input
              type={"type" in f ? f.type : "text"}
              defaultValue={settings[f.key] || ""}
              placeholder={f.placeholder}
              onChange={(e) => handleChange(f.key, e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black transition-colors"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   PAGE EDITOR TAB (Landing + About) — now with form-based sections
   ═══════════════════════════════════════════════════════════════════ */

function PageEditorTab({ slug, title }: { slug: string; title: string }) {
  const { page, loading, updatePage } = useCMSPage(slug);

  if (loading) return <LoadingSpinner text={`Loading ${title}...`} />;
  if (!page)
    return <p className="text-sm text-metadata-grey">Page not found.</p>;

  const handleSaveSections = async (
    sections: {
      id: string;
      type: string;
      label: string;
      data: Record<string, unknown>;
    }[],
  ) => {
    await updatePage({ sections });
  };

  return (
    <div className="space-y-6">
      {/* Meta fields */}
      <div className="bg-white rounded-xl border border-soft-grey p-5">
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-3">
          Page Meta
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-inter font-medium text-ink-black mb-1.5">
              Meta Title
            </label>
            <input
              defaultValue={page.title}
              onBlur={(e) => updatePage({ title: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-inter font-medium text-ink-black mb-1.5">
              Meta Description
            </label>
            <textarea
              defaultValue={page.meta_description || ""}
              rows={2}
              onBlur={(e) => updatePage({ meta_description: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black transition-colors resize-none"
            />
          </div>
        </div>
      </div>

      <PageSectionEditor
        slug={slug}
        title={title}
        sections={(page.sections || []).map((s) => ({
          id: s.id,
          type: s.type,
          label: s.label,
          data: s.data || {},
        }))}
        onSave={handleSaveSections}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   ARTICLE PREVIEW (renders exactly as public page)
   ═══════════════════════════════════════════════════════════════════ */

function ArticlePreview({
  type,
  draft,
}: {
  type: "blog" | "help";
  draft: Partial<ReturnType<typeof useCMSArticles>["articles"][number]>;
}) {
  const html = draft.content_html || "";
  const cover = draft.cover_image_url || "";
  const title = draft.title || "Untitled";
  const excerpt = draft.excerpt || "";
  const author = draft.author_name || "Easel Team";
  const category = (draft as Record<string, unknown>).category;
  const categoryName =
    category && typeof category === "object" && "name" in category
      ? String((category as Record<string, unknown>).name || "")
      : "";
  const cat = categoryName || (type === "blog" ? "Article" : "Help");
  const readTime = draft.read_time || "5 min read";
  const dateStr = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const authorInitials = author
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  if (type === "blog") {
    return (
      <div className="bg-wk-paper font-inter min-h-[300px] md:min-h-[400px] rounded-xl border border-wk-soft-grey overflow-y-auto max-h-[70vh] md:max-h-[640px]">
        {/* Back link */}
        <div className="pt-8 pb-2 max-w-3xl mx-auto px-4 md:px-6">
          <span className="inline-flex items-center gap-1.5 text-sm font-inter text-wk-meta-grey">
            <ArrowLeft className="w-4 h-4" />
            The Easel Journal
          </span>
        </div>

        {/* Hero */}
        {cover && (
          <div className="max-w-5xl mx-auto px-4 md:px-6 mb-8">
            <div className="relative aspect-[21/9] rounded-wkXl overflow-hidden border border-wk-soft-grey">
              <img
                src={cover}
                alt={title}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-black/5 to-transparent" />
            </div>
          </div>
        )}

        {/* Title + meta */}
        <div className="max-w-3xl mx-auto px-4 md:px-6 mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-wk-green/10 border border-wk-green/20 text-[11px] font-inter font-medium text-wk-green">
              <Tag className="w-3 h-3" />
              {cat}
            </span>
            <span className="text-xs font-inter text-wk-meta-grey flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {readTime}
            </span>
            <span className="text-xs font-inter text-wk-meta-grey">
              {dateStr}
            </span>
          </div>

          <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink leading-[1.08] tracking-tight mb-5">
            {title}
          </h1>

          <div className="flex items-center gap-3 pt-2 border-t border-wk-soft-grey">
            <div className="w-9 h-9 rounded-full bg-wk-paper border border-wk-soft-grey flex items-center justify-center">
              <span className="text-[11px] font-inter font-semibold text-wk-meta-grey">
                {authorInitials}
              </span>
            </div>
            <div>
              <p className="text-sm font-inter font-medium text-wk-ink">
                {author}
              </p>
              <p className="text-xs font-inter text-wk-meta-grey">Easel</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <article className="max-w-3xl mx-auto px-4 md:px-6 pb-12">
          {html ? (
            <div
              className="
                [&_h2]:font-garamond [&_h2]:text-2xl [&_h2]:md:text-3xl [&_h2]:font-semibold [&_h2]:text-wk-ink [&_h2]:leading-tight [&_h2]:mt-12 [&_h2]:mb-5 [&_h2]:md:mt-16 [&_h2]:md:mb-6
                [&_h3]:font-garamond [&_h3]:text-xl [&_h3]:md:text-2xl [&_h3]:font-semibold [&_h3]:text-wk-ink [&_h3]:mt-8 [&_h3]:mb-4
                [&_p]:text-base [&_p]:md:text-lg [&_p]:text-wk-ink/90 [&_p]:leading-[1.75] [&_p]:font-inter [&_p]:mb-6 [&_p]:md:mb-8
                [&_ul]:my-6 [&_ul]:md:my-8 [&_ul]:list-disc [&_ul]:pl-6
                [&_ol]:my-6 [&_ol]:md:my-8 [&_ol]:list-decimal [&_ol]:pl-6
                [&_li]:mb-2 [&_li]:text-base [&_li]:md:text-lg [&_li]:text-wk-ink/90 [&_li]:leading-relaxed [&_li]:font-inter
                [&_blockquote]:my-10 [&_blockquote]:md:my-12 [&_blockquote]:pl-5 [&_blockquote]:md:pl-6 [&_blockquote]:border-l-[3px] [&_blockquote]:border-wk-green
                [&_blockquote_p]:font-garamond [&_blockquote_p]:text-xl [&_blockquote_p]:md:text-2xl [&_blockquote_p]:text-wk-ink [&_blockquote_p]:leading-snug [&_blockquote_p]:italic [&_blockquote_p]:mb-3
                [&_a]:text-wk-green [&_a]:underline [&_a]:hover:no-underline
                [&_strong]:font-semibold
                [&_em]:italic
              "
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <div>
              {excerpt && (
                <p className="text-base md:text-lg text-wk-ink/90 leading-[1.75] font-inter mb-6 md:mb-8">
                  {excerpt}
                </p>
              )}
              <p className="text-base md:text-lg text-wk-ink/90 leading-[1.75] font-inter mb-6 md:mb-8">
                Start writing in the editor above to see your content here.
              </p>
            </div>
          )}
        </article>
      </div>
    );
  }

  // Help preview
  return (
    <div className="bg-wk-paper font-inter min-h-[300px] md:min-h-[400px] rounded-xl border border-wk-soft-grey overflow-y-auto max-h-[70vh] md:max-h-[640px]">
      {/* Header */}
      <header className="bg-wk-paper border-b border-wk-soft-grey">
        <div className="max-w-3xl mx-auto px-4 md:px-6 pt-6 pb-5">
          <nav className="flex items-center gap-2 text-xs text-wk-meta-grey font-inter mb-4">
            <span className="text-wk-meta-grey">Help Center</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-wk-ink">{cat}</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-wk-ink truncate max-w-[180px]">{title}</span>
          </nav>

          <span className="text-[11px] font-inter font-medium text-wk-green uppercase tracking-wider mb-2 block">
            {cat}
          </span>
          <h1 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mb-3">
            {title}
          </h1>
          <p className="text-sm md:text-base text-wk-meta-grey font-inter leading-relaxed max-w-2xl">
            {excerpt}
          </p>

          <div className="flex items-center gap-4 mt-4 text-xs text-wk-meta-grey font-inter">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {readTime} read
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" />
              Updated {dateStr}
            </span>
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-10">
        {html ? (
          <div
            className="
              [&_h2]:font-garamond [&_h2]:text-xl [&_h2]:md:text-2xl [&_h2]:font-semibold [&_h2]:text-wk-ink [&_h2]:leading-tight [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:scroll-mt-24
              [&_h3]:font-garamond [&_h3]:text-lg [&_h3]:md:text-xl [&_h3]:font-semibold [&_h3]:text-wk-ink [&_h3]:mt-8 [&_h3]:mb-3
              [&_p]:text-sm [&_p]:md:text-base [&_p]:text-wk-body-grey [&_p]:leading-[1.75] [&_p]:font-inter [&_p]:mb-5
              [&_ul]:my-5 [&_ul]:md:my-6 [&_ul]:space-y-2.5 [&_ul]:ml-1 [&_ul]:list-disc [&_ul]:pl-5
              [&_ol]:my-5 [&_ol]:md:my-6 [&_ol]:space-y-2.5 [&_ol]:ml-1 [&_ol]:list-decimal [&_ol]:pl-5
              [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:text-wk-body-grey [&_li]:font-inter [&_li]:leading-relaxed
              [&_blockquote]:my-8 [&_blockquote]:pl-4 [&_blockquote]:border-l-2 [&_blockquote]:border-wk-soft-grey [&_blockquote]:italic [&_blockquote]:text-metadata-grey
              [&_a]:text-wk-green [&_a]:underline [&_a]:hover:no-underline
              [&_strong]:font-semibold
              [&_em]:italic
              [&_pre]:bg-wk-ink [&_pre]:rounded-wkLg [&_pre]:p-4 [&_pre]:overflow-x-auto [&_pre]:mb-5
              [&_code]:text-xs [&_code]:font-mono [&_code]:text-white/80 [&_code]:leading-relaxed [&_code]:whitespace-pre-wrap
            "
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <div>
            {excerpt && (
              <p className="text-sm md:text-base text-wk-body-grey font-inter leading-[1.75] mb-5">
                {excerpt}
              </p>
            )}
            <p className="text-sm md:text-base text-wk-body-grey font-inter leading-[1.75] mb-5">
              Start writing in the editor above to see your content here.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   ARTICLE MANAGER (Blog + Help)
   ═══════════════════════════════════════════════════════════════════ */

function ArticleManager({ type }: { type: "blog" | "help" }) {
  const {
    articles,
    categories,
    loading,
    createArticle,
    updateArticle,
    deleteArticle,
    publishArticle,
  } = useCMSArticles(type);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<string | number | null>(null);
  const [draft, setDraft] =
    useState<Partial<ReturnType<typeof useCMSArticles>["articles"][number]>>();
  const [creating, setCreating] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const filtered = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      (a.excerpt || "").toLowerCase().includes(search.toLowerCase()),
  );

  const openEditor = (article: (typeof articles)[number]) => {
    setEditing(article.id);
    setDraft({ ...article });
    setPreviewMode(false);
  };

  const closeEditor = () => {
    setEditing(null);
    setCreating(false);
    setDraft({});
    setPreviewMode(false);
  };

  const handleSave = async () => {
    if (creating) {
      const { error } = await createArticle(draft);
      if (!error) closeEditor();
    } else if (editing) {
      await updateArticle(editing, draft);
      closeEditor();
    }
  };

  const handleDelete = async (id: string | number) => {
    if (!confirm("Delete this article? This cannot be undone.")) return;
    await deleteArticle(id);
  };

  if (loading) return <LoadingSpinner text={`Loading ${type} articles...`} />;

  // Editor modal / inline
  const isEditing = creating || editing !== null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${type} articles...`}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black transition-colors"
          />
        </div>
        <button
          onClick={() => {
            setCreating(true);
            setDraft({
              slug: `new-${type}-${Date.now()}`,
              title: "",
              excerpt: "",
              content: undefined,
              author_name: "Easel Team",
              read_time: "5 min read",
              is_featured: false,
              is_published: false,
              category_id: categories[0]?.id || null,
            });
            setPreviewMode(false);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          New Article
        </button>
      </div>

      {isEditing && (
        <div className="bg-white rounded-xl border border-soft-grey p-5 space-y-4">
          {/* Header with preview toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-garamond text-base font-semibold text-ink-black">
              {creating ? "New Article" : "Edit Article"}
            </h3>
            <div className="flex items-center gap-2">
              {/* Edit / Preview toggle */}
              <div className="flex items-center bg-paper rounded-lg border border-soft-grey p-0.5">
                <button
                  onClick={() => setPreviewMode(false)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors cursor-pointer ${
                    !previewMode
                      ? "bg-white text-ink-black shadow-sm"
                      : "text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => setPreviewMode(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium transition-colors cursor-pointer ${
                    previewMode
                      ? "bg-white text-ink-black shadow-sm"
                      : "text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
              </div>
              <button
                onClick={closeEditor}
                className="text-metadata-grey hover:text-ink-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {previewMode ? (
            <ArticlePreview type={type} draft={draft || {}} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-inter font-medium text-ink-black mb-1">
                    Title
                  </label>
                  <input
                    value={draft.title || ""}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, title: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-inter font-medium text-ink-black mb-1">
                    Slug
                  </label>
                  <input
                    value={draft.slug || ""}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, slug: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-inter font-medium text-ink-black mb-1">
                    Category
                  </label>
                  <select
                    value={draft.category_id || ""}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        category_id: e.target.value
                          ? Number(e.target.value)
                          : null,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-inter font-medium text-ink-black mb-1">
                    Author
                  </label>
                  <input
                    value={draft.author_name || ""}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, author_name: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-inter font-medium text-ink-black mb-1">
                  Excerpt
                </label>
                <textarea
                  value={draft.excerpt || ""}
                  rows={2}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, excerpt: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-ink-black resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-inter font-medium text-ink-black mb-1">
                  Cover Image URL
                </label>
                <input
                  value={draft.cover_image_url || ""}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, cover_image_url: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black"
                />
              </div>

              <div>
                <label className="block text-xs font-inter font-medium text-ink-black mb-1.5">
                  Article Body
                </label>
                <LexicalRichTextEditor
                  initialValue={draft.content || undefined}
                  onChange={(json, html) =>
                    setDraft((p) => ({
                      ...p,
                      content: json,
                      content_html: html,
                    }))
                  }
                  placeholder="Write your article here..."
                  minHeight="360px"
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-inter text-ink-black cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!draft.is_featured}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, is_featured: e.target.checked }))
                    }
                    className="rounded border-soft-grey"
                  />
                  Featured
                </label>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Save Draft
            </button>
            {editing && (
              <button
                onClick={async () => {
                  await publishArticle(editing, !draft.is_published);
                  setDraft((p) => ({ ...p, is_published: !p.is_published }));
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-inter font-medium whitespace-nowrap transition-colors ${
                  draft.is_published
                    ? "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                    : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                }`}
              >
                {draft.is_published ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                {draft.is_published ? "Unpublish" : "Publish"}
              </button>
            )}
            {!previewMode && (
              <button
                onClick={() => setPreviewMode(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-inter font-medium whitespace-nowrap transition-colors bg-paper border border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20 ml-auto"
              >
                <Eye className="w-3.5 h-3.5" />
                Live Preview
              </button>
            )}
            {previewMode && (
              <button
                onClick={() => setPreviewMode(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-inter font-medium whitespace-nowrap transition-colors bg-paper border border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20 ml-auto"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Back to Editor
              </button>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-soft-grey bg-paper/50">
                <th className="px-4 py-2.5 text-[11px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                  Article
                </th>
                <th className="px-4 py-2.5 text-[11px] font-inter font-semibold text-metadata-grey uppercase tracking-wider hidden sm:table-cell">
                  Category
                </th>
                <th className="px-4 py-2.5 text-[11px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-2.5 text-[11px] font-inter font-semibold text-metadata-grey uppercase tracking-wider hidden md:table-cell">
                  Views
                </th>
                <th className="px-4 py-2.5 text-[11px] font-inter font-semibold text-metadata-grey uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soft-grey/60">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-metadata-grey font-inter"
                  >
                    No articles found.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <tr
                    key={a.id}
                    className="hover:bg-paper/30 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {a.cover_image_url && (
                          <img
                            src={a.cover_image_url}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-inter font-medium text-ink-black truncate">
                            {a.title}
                          </p>
                          <p className="text-[11px] text-metadata-grey font-inter truncate">
                            {a.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="text-xs font-inter text-metadata-grey">
                        {a.category?.name || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-inter font-medium ${
                          a.is_published
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {a.is_published ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        {a.is_published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-xs font-inter text-metadata-grey">
                        {a.view_count}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/${type}/${a.slug}`}
                          target="_blank"
                          className="p-1.5 rounded-md hover:bg-paper text-metadata-grey hover:text-ink-black transition-colors"
                          title="Open public page"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => openEditor(a)}
                          className="p-1.5 rounded-md hover:bg-paper text-metadata-grey hover:text-ink-black transition-colors"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="p-1.5 rounded-md hover:bg-red-50 text-metadata-grey hover:text-red-600 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MEDIA UPLOADER
   ═══════════════════════════════════════════════════════════════════ */

function MediaUploader() {
  const [uploading, setUploading] = useState(false);
  const [files, setFiles] = useState<
    { name: string; url: string; created: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  const listFiles = useCallback(async () => {
    setLoading(true);
    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === "cms-media");
    if (!exists) {
      await supabase.storage.createBucket("cms-media", { public: true });
    }
    const { data } = await supabase.storage.from("cms-media").list("");
    if (data) {
      const mapped = await Promise.all(
        data.map(async (f) => {
          const { data: urlData } = supabase.storage
            .from("cms-media")
            .getPublicUrl(f.name);
          return {
            name: f.name,
            url: urlData?.publicUrl || "",
            created: new Date(f.created_at || Date.now()).toLocaleDateString(),
          };
        }),
      );
      setFiles(mapped);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    listFiles();
  }, [listFiles]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `${Date.now()}-${file.name}`;
    await supabase.storage
      .from("cms-media")
      .upload(path, file, { upsert: true });
    await listFiles();
    setUploading(false);
  };

  const handleDelete = async (name: string) => {
    if (!confirm(`Delete ${name}?`)) return;
    await supabase.storage.from("cms-media").remove([name]);
    await listFiles();
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(url);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-garamond text-lg font-semibold text-ink-black">
            Media Library
          </h2>
          <p className="text-xs text-metadata-grey font-inter mt-0.5">
            Upload images for use across landing page, blog, about, and help
            content.
          </p>
        </div>
        <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap cursor-pointer">
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          {uploading ? "Uploading..." : "Upload Image"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
          />
        </label>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading media..." />
      ) : files.length === 0 ? (
        <div className="bg-white rounded-xl border border-soft-grey p-12 text-center">
          <Image className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-inter">
            No media uploaded yet.
          </p>
          <p className="text-xs text-metadata-grey/70 font-inter mt-1">
            Upload images to use in articles, hero sections, and page content.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {files.map((f) => (
            <div
              key={f.name}
              className="bg-white rounded-xl border border-soft-grey overflow-hidden group"
            >
              <div className="aspect-square relative">
                <img
                  src={f.url}
                  alt={f.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/20 md:bg-black/0 md:group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => copyUrl(f.url)}
                      className="p-1.5 bg-white rounded-md text-ink-black hover:bg-paper transition-colors"
                      title="Copy URL"
                    >
                      {copied === f.url ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      ) : (
                        <Edit3 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(f.name)}
                      className="p-1.5 bg-white rounded-md text-ink-black hover:bg-red-50 hover:text-red-600 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-2.5">
                <p className="text-[11px] font-inter text-ink-black truncate">
                  {f.name}
                </p>
                <p className="text-[10px] font-inter text-metadata-grey">
                  {f.created}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════════ */

export default function CMSAdminPage() {
  const [activeTab, setActiveTab] = useState<TabId>("settings");

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Content Management"
        subtitle="Manage site settings, landing page copy, blog posts, help articles, and media."
      />

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-inter font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-ink-black text-white"
                  : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
              {active && <ChevronRight className="w-3 h-3 ml-0.5" />}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === "settings" && <SettingsTab />}
        {activeTab === "branding" && <SiteBrandingTab />}
        {activeTab === "landing" && (
          <PageEditorTab slug="home" title="Landing Page" />
        )}
        {activeTab === "about" && (
          <PageEditorTab slug="about" title="About Page" />
        )}
        {activeTab === "blog" && <ArticleManager type="blog" />}
        {activeTab === "help" && <ArticleManager type="help" />}
        {activeTab === "media" && <MediaUploader />}
      </div>
    </AdminLayout>
  );
}
