import { useEffect, useState, useCallback, useMemo } from "react";
import { easelClient } from "@/lib/easel-api";
import { supabase } from "@/lib/supabase";

// ─── Types ───────────────────────────────────────────────────────────

export interface CMSSiteSetting {
  key: string;
  value: { text?: string; url?: string; enabled?: boolean };
  updated_at: string;
}

export interface CMSPage {
  id: number;
  slug: string;
  title: string;
  meta_description: string | null;
  meta_keywords: string | null;
  sections: CMSPageSection[];
  is_published: boolean;
  updated_at: string;
  created_at: string;
}

export interface CMSPageSection {
  id: string;
  type: string;
  label: string;
  data: Record<string, unknown>;
}

export interface CMSArticleCategory {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  icon: string;
  article_type: "blog" | "help";
  sort_order: number;
}

export interface CMSArticle {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  content_html?: string | null;
  category_id: number | null;
  cover_image_url: string | null;
  author_name: string;
  read_time: string;
  is_featured: boolean;
  is_published: boolean;
  published_at: string | null;
  article_type: "blog" | "help";
  view_count: number;
  created_at: string;
  updated_at: string;
  category?: CMSArticleCategory | null;
}

// ─── Logo hook (used site-wide) ─────────────────────────────────────

export function useSiteLogo() {
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [logoDarkUrl, setLogoDarkUrl] = useState<string>("");
  const [brandName, setBrandName] = useState<string>("EASEL");

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("cms_site_settings")
      .select("key, value")
      .in("key", ["logo_url", "logo_dark_url", "brand_name"])
      .then(({ data }) => {
        if (cancelled) return;
        (data || []).forEach((row: CMSSiteSetting) => {
          if (row.key === "logo_url" && row.value?.url) {
            setLogoUrl(row.value.url);
          }
          if (row.key === "logo_dark_url" && row.value?.url) {
            setLogoDarkUrl(row.value.url);
          }
          if (row.key === "brand_name" && row.value?.text) {
            setBrandName(row.value.text);
          }
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { logoUrl, logoDarkUrl, brandName };
}

// ─── Site Meta (titles, descriptions, favicon) ──────────────────────

export function useSiteMeta() {
  const [meta, setMeta] = useState({
    title: "Easel",
    description: "",
    faviconUrl: "",
    ogImage: "",
    brandName: "Easel",
    keywords: "",
  });

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("cms_site_settings")
      .select("key, value")
      .in("key", [
        "seo_default_title",
        "seo_default_description",
        "favicon_url",
        "logo_url",
        "brand_name",
        "seo_keywords",
      ])
      .then(({ data }) => {
        if (cancelled) return;
        const map: Record<string, string> = {};
        (data || []).forEach((row: CMSSiteSetting) => {
          map[row.key] = row.value?.text || row.value?.url || "";
        });
        setMeta({
          title: map.seo_default_title || map.brand_name || "Easel",
          description: map.seo_default_description || "",
          faviconUrl: map.favicon_url || "",
          ogImage: map.logo_url || "",
          brandName: map.brand_name || "Easel",
          keywords: map.seo_keywords || "",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return meta;
}

// ─── Settings ────────────────────────────────────────────────────────

export function useCMSSettings() {
  const [settings, setSettings] = useState<Record<string, string>>();
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    const { data } = await supabase.from("cms_site_settings").select("*");
    const map: Record<string, string> = {};
    (data || []).forEach((s: CMSSiteSetting) => {
      map[s.key] = s.value.text || s.value.url || "";
    });
    setSettings(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = useCallback(
    async (key: string, value: string) => {
      await supabase
        .from("cms_site_settings")
        .upsert({ key, value: { text: value }, updated_at: new Date().toISOString() });
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  return { settings, loading, updateSetting, refresh: fetchSettings };
}

// ─── Pages ───────────────────────────────────────────────────────────

export function useCMSPage(slug: string) {
  const [page, setPage] = useState<CMSPage | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPage = useCallback(async () => {
    const { data } = await supabase
      .from("cms_pages")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (data) {
      setPage({
        ...data,
        sections: Array.isArray(data.sections) ? data.sections : [],
      } as CMSPage);
    }
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  const updatePage = useCallback(
    async (updates: Partial<CMSPage>) => {
      const { error } = await supabase
        .from("cms_pages")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("slug", slug);
      if (!error) fetchPage();
      return !error;
    },
    [slug, fetchPage]
  );

  return { page, loading, updatePage, refresh: fetchPage };
}

// ─── Articles ────────────────────────────────────────────────────────

export function useCMSArticles(type: "blog" | "help") {
  const [articles, setArticles] = useState<CMSArticle[]>([]);
  const [categories, setCategories] = useState<CMSArticleCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    const [{ data: articlesData }, { data: catData }] = await Promise.all([
      supabase
        .from("cms_articles")
        .select("*, category:cms_article_categories(*)")
        .eq("article_type", type)
        .order("created_at", { ascending: false }),
      supabase
        .from("cms_article_categories")
        .select("*")
        .eq("article_type", type)
        .order("sort_order"),
    ]);
    setArticles((articlesData || []) as CMSArticle[]);
    setCategories((catData || []) as CMSArticleCategory[]);
    setLoading(false);
  }, [type]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const createArticle = useCallback(
    async (article: Partial<CMSArticle>) => {
      const { data, error } = await supabase
        .from("cms_articles")
        .insert({
          ...article,
          article_type: type,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (!error) fetchAll();
      return { data, error };
    },
    [type, fetchAll]
  );

  const updateArticle = useCallback(
    async (id: number, updates: Partial<CMSArticle>) => {
      const { error } = await supabase
        .from("cms_articles")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (!error) fetchAll();
      return !error;
    },
    [fetchAll]
  );

  const deleteArticle = useCallback(
    async (id: number) => {
      const { error } = await supabase.from("cms_articles").delete().eq("id", id);
      if (!error) fetchAll();
      return !error;
    },
    [fetchAll]
  );

  const publishArticle = useCallback(
    async (id: number, publish: boolean) => {
      const { error } = await supabase
        .from("cms_articles")
        .update({
          is_published: publish,
          published_at: publish ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (!error) fetchAll();
      return !error;
    },
    [fetchAll]
  );

  return {
    articles,
    categories,
    loading,
    createArticle,
    updateArticle,
    deleteArticle,
    publishArticle,
    refresh: fetchAll,
  };
}

// ─── Public-facing hooks (for public pages) ─────────────────────────

export function usePublicCMSPage(slug: string) {
  const [page, setPage] = useState<CMSPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("cms_pages")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) {
          setPage(
            data
              ? ({
                  ...data,
                  sections: Array.isArray(data.sections) ? data.sections : [],
                } as CMSPage)
              : null
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return { page, loading };
}

export function usePublicArticles(type: "blog" | "help", categorySlug?: string) {
  const [articles, setArticles] = useState<CMSArticle[]>([]);
  const [featured, setFeatured] = useState<CMSArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let query = supabase
      .from("cms_articles")
      .select("*, category:cms_article_categories(*)")
      .eq("article_type", type)
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (categorySlug) {
      query = query.eq("category.slug", categorySlug);
    }

    query.then(({ data }) => {
      if (!cancelled) {
        const list = (data || []) as CMSArticle[];
        setArticles(list.filter((a) => !a.is_featured));
        setFeatured(list.find((a) => a.is_featured) || null);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [type, categorySlug]);

  return { articles, featured, loading };
}

export function usePublicArticle(slug: string, type: "blog" | "help") {
  const [article, setArticle] = useState<CMSArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("cms_articles")
      .select("*, category:cms_article_categories(*)")
      .eq("slug", slug)
      .eq("article_type", type)
      .eq("is_published", true)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) {
          setArticle(data as CMSArticle | null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug, type]);

  return { article, loading };
}

export function usePublicCategories(type: "blog" | "help") {
  const [categories, setCategories] = useState<CMSArticleCategory[]>([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("cms_article_categories")
      .select("*")
      .eq("article_type", type)
      .order("sort_order")
      .then(({ data }) => {
        if (!cancelled) setCategories((data || []) as CMSArticleCategory[]);
      });
    return () => {
      cancelled = true;
    };
  }, [type]);

  return categories;
}

// ─── Public-facing helpers ─────────────────────────────────────────

export function usePageSections(slug: string) {
  const { page, loading } = usePublicCMSPage(slug);

  const sections = useMemo(() => {
    if (!page) return {} as Record<string, Record<string, unknown>>;
    const map: Record<string, Record<string, unknown>> = {};
    (page.sections || []).forEach((s: CMSPageSection) => {
      map[s.id] = s.data || {};
    });
    return map;
  }, [page]);

  return { sections, loading, page };
}

export function getSectionData<T extends Record<string, unknown>>(
  sections: Record<string, Record<string, unknown>>,
  id: string
): T | undefined {
  return sections[id] as T | undefined;
}

// ─── Site Navigation Types & Hooks ─────────────────────────────────

export interface SiteNavLink {
  label: string;
  href: string;
  isExternal?: boolean;
}

export interface SiteNavConfig {
  items: SiteNavLink[];
  cta_label: string;
  cta_href: string;
  show_signin: boolean;
  signin_label: string;
  signin_href: string;
}

export interface SiteFooterLink {
  label: string;
  href: string;
  isExternal?: boolean;
}

export interface SiteFooterColumn {
  title: string;
  links: SiteFooterLink[];
}

export interface SiteSocialLink {
  platform: string;
  icon: string;
  url: string;
}

export interface SiteFooterConfig {
  tagline: string;
  columns: SiteFooterColumn[];
  newsletter_enabled: boolean;
  social_links: SiteSocialLink[];
  copyright: string;
}

const DEFAULT_NAV: SiteNavConfig = {
  items: [
    { label: "Features", href: "/features", isExternal: false },
    { label: "Pricing", href: "/pricing", isExternal: false },
    { label: "About", href: "/about", isExternal: false },
    { label: "Blog", href: "/blog", isExternal: false },
  ],
  cta_label: "Start free trial",
  cta_href: "/auth",
  show_signin: true,
  signin_label: "Sign in",
  signin_href: "/auth?mode=login",
};

const DEFAULT_FOOTER: SiteFooterConfig = {
  tagline: "One studio for your entire content operation. Copy, design, review, export — all in one place.",
  columns: [
    {
      title: "Product",
      links: [
        { label: "Features", href: "/features" },
        { label: "Pricing", href: "/pricing" },
        { label: "Content Studio", href: "/studio" },
        { label: "Campaigns", href: "/studio/campaigns" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", href: "/about" },
        { label: "Blog", href: "/blog" },
        { label: "Careers", href: "/careers" },
        { label: "Press", href: "/press" },
      ],
    },
    {
      title: "Support",
      links: [
        { label: "Help Center", href: "/support" },
        { label: "Contact Us", href: "/support" },
        { label: "Privacy Policy", href: "/privacy-policy" },
        { label: "Terms of Service", href: "/terms-of-service" },
      ],
    },
  ],
  newsletter_enabled: true,
  social_links: [
    { platform: "twitter", icon: "ri-twitter-x-line", url: "" },
    { platform: "instagram", icon: "ri-instagram-line", url: "" },
    { platform: "linkedin", icon: "ri-linkedin-line", url: "" },
  ],
  copyright: "",
};

export function usePublicNav() {
  const [nav, setNav] = useState<SiteNavConfig>(DEFAULT_NAV);
  const [loading, setLoading] = useState(true);

  const fetchNav = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("cms_site_settings")
      .select("value")
      .eq("key", "site_navigation")
      .maybeSingle();
    if (data?.value && typeof data.value === "object" && !Array.isArray(data.value)) {
      const val = data.value as Record<string, unknown>;
      setNav({
        items: Array.isArray(val.items) ? (val.items as SiteNavLink[]) : DEFAULT_NAV.items,
        cta_label: (val.cta_label as string) || DEFAULT_NAV.cta_label,
        cta_href: (val.cta_href as string) || DEFAULT_NAV.cta_href,
        show_signin: typeof val.show_signin === "boolean" ? val.show_signin : DEFAULT_NAV.show_signin,
        signin_label: (val.signin_label as string) || DEFAULT_NAV.signin_label,
        signin_href: (val.signin_href as string) || DEFAULT_NAV.signin_href,
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchNav();
  }, [fetchNav]);

  return { nav, loading, refresh: fetchNav };
}

export function usePublicFooter() {
  const [footer, setFooter] = useState<SiteFooterConfig>(DEFAULT_FOOTER);
  const [loading, setLoading] = useState(true);

  const fetchFooter = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("cms_site_settings")
      .select("value")
      .eq("key", "site_footer")
      .maybeSingle();
    if (data?.value && typeof data.value === "object" && !Array.isArray(data.value)) {
      const val = data.value as Record<string, unknown>;
      setFooter({
        tagline: (val.tagline as string) || DEFAULT_FOOTER.tagline,
        columns: Array.isArray(val.columns) ? (val.columns as SiteFooterColumn[]) : DEFAULT_FOOTER.columns,
        newsletter_enabled: typeof val.newsletter_enabled === "boolean" ? val.newsletter_enabled : DEFAULT_FOOTER.newsletter_enabled,
        social_links: Array.isArray(val.social_links) ? (val.social_links as SiteSocialLink[]) : DEFAULT_FOOTER.social_links,
        copyright: (val.copyright as string) || DEFAULT_FOOTER.copyright,
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchFooter();
  }, [fetchFooter]);

  return { footer, loading, refresh: fetchFooter };
}

export function useSiteBranding() {
  const [nav, setNav] = useState<SiteNavConfig>(DEFAULT_NAV);
  const [footer, setFooter] = useState<SiteFooterConfig>(DEFAULT_FOOTER);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("cms_site_settings")
      .select("key, value")
      .in("key", ["site_navigation", "site_footer"]);

    const navRow = (data || []).find((r: CMSSiteSetting) => r.key === "site_navigation");
    const footerRow = (data || []).find((r: CMSSiteSetting) => r.key === "site_footer");

    if (navRow?.value && typeof navRow.value === "object" && !Array.isArray(navRow.value)) {
      const val = navRow.value as Record<string, unknown>;
      setNav({
        items: Array.isArray(val.items) ? (val.items as SiteNavLink[]) : DEFAULT_NAV.items,
        cta_label: (val.cta_label as string) || DEFAULT_NAV.cta_label,
        cta_href: (val.cta_href as string) || DEFAULT_NAV.cta_href,
        show_signin: typeof val.show_signin === "boolean" ? val.show_signin : DEFAULT_NAV.show_signin,
        signin_label: (val.signin_label as string) || DEFAULT_NAV.signin_label,
        signin_href: (val.signin_href as string) || DEFAULT_NAV.signin_href,
      });
    }

    if (footerRow?.value && typeof footerRow.value === "object" && !Array.isArray(footerRow.value)) {
      const val = footerRow.value as Record<string, unknown>;
      setFooter({
        tagline: (val.tagline as string) || DEFAULT_FOOTER.tagline,
        columns: Array.isArray(val.columns) ? (val.columns as SiteFooterColumn[]) : DEFAULT_FOOTER.columns,
        newsletter_enabled: typeof val.newsletter_enabled === "boolean" ? val.newsletter_enabled : DEFAULT_FOOTER.newsletter_enabled,
        social_links: Array.isArray(val.social_links) ? (val.social_links as SiteSocialLink[]) : DEFAULT_FOOTER.social_links,
        copyright: (val.copyright as string) || DEFAULT_FOOTER.copyright,
      });
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const saveNav = useCallback(async (newNav: SiteNavConfig) => {
    await supabase
      .from("cms_site_settings")
      .upsert({ key: "site_navigation", value: newNav as unknown as Record<string, unknown>, updated_at: new Date().toISOString() });
    setNav(newNav);
  }, []);

  const saveFooter = useCallback(async (newFooter: SiteFooterConfig) => {
    await supabase
      .from("cms_site_settings")
      .upsert({ key: "site_footer", value: newFooter as unknown as Record<string, unknown>, updated_at: new Date().toISOString() });
    setFooter(newFooter);
  }, []);

  return { nav, footer, loading, saveNav, saveFooter, refresh: fetchAll };
}