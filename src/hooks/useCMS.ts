import { useEffect, useState, useCallback, useMemo } from "react";
import { ContentService } from "@/lib/easel-api";

// ─── Types ───────────────────────────────────────────────────────────

export interface CMSSiteSetting {
  id?: string | number;
  key: string;
  value: { text?: string; url?: string; enabled?: boolean } & Record<
    string,
    unknown
  >;
  updated_at: string;
}

export interface CMSPage {
  id: string | number;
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
  id: string | number;
  slug: string;
  name: string;
  description: string | null;
  icon: string;
  article_type: "blog" | "help";
  sort_order: number;
}

export interface CMSArticle {
  id: string | number;
  slug: string;
  title: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  content_html?: string | null;
  category_id: string | number | null;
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

type RawRecord = Record<string, unknown>;

const valueText = (setting?: CMSSiteSetting): string =>
  setting?.value?.text || setting?.value?.url || "";

const settingMap = (
  settings: CMSSiteSetting[] = [],
): Record<string, CMSSiteSetting> =>
  Object.fromEntries(settings.map((setting) => [setting.key, setting]));

const normalizeSetting = (
  row: Partial<CMSSiteSetting> & RawRecord,
): CMSSiteSetting => ({
  id: row.id as string | number | undefined,
  key: String(row.key || ""),
  value:
    row.value && typeof row.value === "object" && !Array.isArray(row.value)
      ? (row.value as CMSSiteSetting["value"])
      : { text: String(row.value || "") },
  updated_at: String(row.updated_at || row.updatedAt || ""),
});

const normalizePage = (row: RawRecord): CMSPage => {
  const content =
    row.content &&
    typeof row.content === "object" &&
    !Array.isArray(row.content)
      ? (row.content as RawRecord)
      : {};
  return {
    id: (row.id as string | number) || "",
    slug: String(row.slug || ""),
    title: String(row.title || ""),
    meta_description: (row.meta_description || row.metaDescription || null) as
      | string
      | null,
    meta_keywords: (row.meta_keywords || row.metaKeywords || null) as
      | string
      | null,
    sections: Array.isArray(row.sections)
      ? (row.sections as CMSPageSection[])
      : Array.isArray(content.sections)
        ? (content.sections as CMSPageSection[])
        : [],
    is_published: Boolean(
      row.is_published ?? row.isPublished ?? row.status === "published",
    ),
    updated_at: String(row.updated_at || row.updatedAt || ""),
    created_at: String(row.created_at || row.createdAt || ""),
  };
};

const normalizeCategory = (row: RawRecord): CMSArticleCategory => {
  const metadata =
    row.metadata &&
    typeof row.metadata === "object" &&
    !Array.isArray(row.metadata)
      ? (row.metadata as RawRecord)
      : {};
  return {
    id: (row.id as string | number) || "",
    slug: String(row.slug || ""),
    name: String(row.name || ""),
    description: (row.description || metadata.description || null) as
      | string
      | null,
    icon: String(row.icon || metadata.icon || ""),
    article_type: (row.article_type ||
      row.articleType ||
      metadata.article_type ||
      "blog") as "blog" | "help",
    sort_order: Number(
      row.sort_order ?? row.sortOrder ?? metadata.sort_order ?? 0,
    ),
  };
};

const normalizeArticle = (
  row: RawRecord,
  categories: CMSArticleCategory[] = [],
): CMSArticle => {
  const metadata =
    row.metadata &&
    typeof row.metadata === "object" &&
    !Array.isArray(row.metadata)
      ? (row.metadata as RawRecord)
      : {};
  const categoryId = (row.category_id ?? row.categoryId ?? null) as
    | string
    | number
    | null;
  return {
    id: (row.id as string | number) || "",
    slug: String(row.slug || ""),
    title: String(row.title || ""),
    excerpt: (row.excerpt || null) as string | null,
    content:
      typeof row.content === "string"
        ? { html: row.content }
        : (row.content as RawRecord) || {},
    content_html: (row.content_html ||
      row.contentHtml ||
      (typeof row.content === "string" ? row.content : null)) as string | null,
    category_id: categoryId,
    cover_image_url: (row.cover_image_url ||
      row.coverImageUrl ||
      row.featured_image ||
      row.featuredImage ||
      null) as string | null,
    author_name: String(
      row.author_name || row.authorName || metadata.author_name || "Easel Team",
    ),
    read_time: String(
      row.read_time || row.readTime || metadata.read_time || "5 min read",
    ),
    is_featured: Boolean(
      row.is_featured ?? row.isFeatured ?? row.featured ?? false,
    ),
    is_published: Boolean(
      row.is_published ?? row.isPublished ?? row.status === "published",
    ),
    published_at: (row.published_at || row.publishedAt || null) as
      | string
      | null,
    article_type: (row.article_type ||
      row.articleType ||
      metadata.article_type ||
      "blog") as "blog" | "help",
    view_count: Number(row.view_count ?? row.viewCount ?? 0),
    created_at: String(row.created_at || row.createdAt || ""),
    updated_at: String(row.updated_at || row.updatedAt || ""),
    category:
      categories.find(
        (category) => String(category.id) === String(categoryId),
      ) ||
      ((row.category as CMSArticleCategory | null) ?? null),
  };
};

const articleApiPayload = (article: Partial<CMSArticle>): RawRecord => ({
  ...article,
  categoryId: article.category_id,
  featured: article.is_featured,
  status: article.is_published ? "published" : "draft",
  featuredImage: article.cover_image_url,
  metadata: {
    article_type: article.article_type,
    author_name: article.author_name,
    read_time: article.read_time,
  },
  content:
    typeof article.content_html === "string"
      ? article.content_html
      : typeof article.content === "string"
        ? article.content
        : article.content_html || "",
});

const loadSettings = async (keys?: string[]): Promise<CMSSiteSetting[]> => {
  const { data } = await ContentService.listSiteSettings(keys);
  return (data || []).map((row) =>
    normalizeSetting(row as unknown as RawRecord),
  );
};

// ─── Logo hook (used site-wide) ─────────────────────────────────────

export function useSiteLogo() {
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [logoDarkUrl, setLogoDarkUrl] = useState<string>("");
  const [brandName, setBrandName] = useState<string>("EASEL");

  useEffect(() => {
    let cancelled = false;
    loadSettings(["logo_url", "logo_dark_url", "brand_name"]).then((rows) => {
      if (cancelled) return;
      const settings = settingMap(rows);
      setLogoUrl(valueText(settings.logo_url));
      setLogoDarkUrl(valueText(settings.logo_dark_url));
      setBrandName(valueText(settings.brand_name) || "EASEL");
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
    loadSettings([
      "seo_default_title",
      "seo_default_description",
      "favicon_url",
      "logo_url",
      "brand_name",
      "seo_keywords",
    ]).then((rows) => {
      if (cancelled) return;
      const settings = settingMap(rows);
      const map = Object.fromEntries(
        Object.entries(settings).map(([key, setting]) => [
          key,
          valueText(setting),
        ]),
      );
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
    const rows = await loadSettings();
    const map: Record<string, string> = {};
    rows.forEach((setting) => {
      map[setting.key] = valueText(setting);
    });
    setSettings(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = useCallback(async (key: string, value: string) => {
    await ContentService.upsertSiteSetting(key, { text: value });
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  return { settings, loading, updateSetting, refresh: fetchSettings };
}

// ─── Pages ───────────────────────────────────────────────────────────

export function useCMSPage(slug: string) {
  const [page, setPage] = useState<CMSPage | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPage = useCallback(async () => {
    const { data } = await ContentService.getPageBySlug(slug);
    setPage(data ? normalizePage(data as unknown as RawRecord) : null);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    fetchPage();
  }, [fetchPage]);

  const updatePage = useCallback(
    async (updates: Partial<CMSPage>) => {
      const result = await ContentService.updatePageBySlug(slug, {
        ...updates,
        content: { sections: updates.sections },
        status: updates.is_published ? "published" : "draft",
        updated_at: new Date().toISOString(),
      });
      if (!result.error) fetchPage();
      return !result.error;
    },
    [slug, fetchPage],
  );

  return { page, loading, updatePage, refresh: fetchPage };
}

// ─── Articles ────────────────────────────────────────────────────────

export function useCMSArticles(type: "blog" | "help") {
  const [articles, setArticles] = useState<CMSArticle[]>([]);
  const [categories, setCategories] = useState<CMSArticleCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    const [articleResult, categoryResult] = await Promise.all([
      ContentService.getArticles({ type }),
      ContentService.getArticleCategories(type),
    ]);
    const normalizedCategories = (categoryResult.data || []).map((row) =>
      normalizeCategory(row as unknown as RawRecord),
    );
    setCategories(normalizedCategories);
    setArticles(
      (articleResult.data || []).map((row) =>
        normalizeArticle(row as unknown as RawRecord, normalizedCategories),
      ),
    );
    setLoading(false);
  }, [type]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const createArticle = useCallback(
    async (article: Partial<CMSArticle>) => {
      const result = await ContentService.createArticle({
        ...articleApiPayload({ ...article, article_type: type }),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (!result.error) fetchAll();
      return result;
    },
    [type, fetchAll],
  );

  const updateArticle = useCallback(
    async (id: string | number, updates: Partial<CMSArticle>) => {
      const result = await ContentService.updateArticle(id, {
        ...articleApiPayload(updates),
        updated_at: new Date().toISOString(),
      });
      if (!result.error) fetchAll();
      return !result.error;
    },
    [fetchAll],
  );

  const deleteArticle = useCallback(
    async (id: string | number) => {
      const result = await ContentService.deleteArticle(id);
      if (!result.error) fetchAll();
      return !result.error;
    },
    [fetchAll],
  );

  const publishArticle = useCallback(
    async (id: string | number, publish: boolean) => {
      const result = await ContentService.updateArticle(id, {
        is_published: publish,
        status: publish ? "published" : "draft",
        published_at: publish ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      });
      if (!result.error) fetchAll();
      return !result.error;
    },
    [fetchAll],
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
    ContentService.getPageBySlug(slug, true).then(({ data }) => {
      if (!cancelled) {
        setPage(data ? normalizePage(data as unknown as RawRecord) : null);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return { page, loading };
}

export function usePublicArticles(
  type: "blog" | "help",
  categorySlug?: string,
) {
  const [articles, setArticles] = useState<CMSArticle[]>([]);
  const [featured, setFeatured] = useState<CMSArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    ContentService.getArticles({ type, categorySlug, published: true }).then(
      ({ data }) => {
        if (!cancelled) {
          const list = (data || []).map((row) =>
            normalizeArticle(row as unknown as RawRecord),
          );
          setArticles(list.filter((article) => !article.is_featured));
          setFeatured(list.find((article) => article.is_featured) || null);
          setLoading(false);
        }
      },
    );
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
    ContentService.getArticle(slug, type).then(({ data }) => {
      if (!cancelled) {
        setArticle(
          data ? normalizeArticle(data as unknown as RawRecord) : null,
        );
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
    ContentService.getArticleCategories(type).then(({ data }) => {
      if (!cancelled)
        setCategories(
          (data || []).map((row) =>
            normalizeCategory(row as unknown as RawRecord),
          ),
        );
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
    (page.sections || []).forEach((section: CMSPageSection) => {
      map[section.id] = section.data || {};
    });
    return map;
  }, [page]);

  return { sections, loading, page };
}

export function getSectionData<T extends Record<string, unknown>>(
  sections: Record<string, Record<string, unknown>>,
  id: string,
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
  tagline:
    "One studio for your entire content operation. Copy, design, review, export — all in one place.",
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
    const settings = settingMap(await loadSettings(["site_navigation"]));
    const value = settings.site_navigation?.value;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      setNav({
        items: Array.isArray(value.items)
          ? (value.items as SiteNavLink[])
          : DEFAULT_NAV.items,
        cta_label: (value.cta_label as string) || DEFAULT_NAV.cta_label,
        cta_href: (value.cta_href as string) || DEFAULT_NAV.cta_href,
        show_signin:
          typeof value.show_signin === "boolean"
            ? value.show_signin
            : DEFAULT_NAV.show_signin,
        signin_label:
          (value.signin_label as string) || DEFAULT_NAV.signin_label,
        signin_href: (value.signin_href as string) || DEFAULT_NAV.signin_href,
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
    const settings = settingMap(await loadSettings(["site_footer"]));
    const value = settings.site_footer?.value;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      setFooter({
        tagline: (value.tagline as string) || DEFAULT_FOOTER.tagline,
        columns: Array.isArray(value.columns)
          ? (value.columns as SiteFooterColumn[])
          : DEFAULT_FOOTER.columns,
        newsletter_enabled:
          typeof value.newsletter_enabled === "boolean"
            ? value.newsletter_enabled
            : DEFAULT_FOOTER.newsletter_enabled,
        social_links: Array.isArray(value.social_links)
          ? (value.social_links as SiteSocialLink[])
          : DEFAULT_FOOTER.social_links,
        copyright: (value.copyright as string) || DEFAULT_FOOTER.copyright,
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
    const settings = settingMap(
      await loadSettings(["site_navigation", "site_footer"]),
    );
    const navValue = settings.site_navigation?.value;
    const footerValue = settings.site_footer?.value;

    if (navValue && typeof navValue === "object" && !Array.isArray(navValue)) {
      setNav({
        items: Array.isArray(navValue.items)
          ? (navValue.items as SiteNavLink[])
          : DEFAULT_NAV.items,
        cta_label: (navValue.cta_label as string) || DEFAULT_NAV.cta_label,
        cta_href: (navValue.cta_href as string) || DEFAULT_NAV.cta_href,
        show_signin:
          typeof navValue.show_signin === "boolean"
            ? navValue.show_signin
            : DEFAULT_NAV.show_signin,
        signin_label:
          (navValue.signin_label as string) || DEFAULT_NAV.signin_label,
        signin_href:
          (navValue.signin_href as string) || DEFAULT_NAV.signin_href,
      });
    }

    if (
      footerValue &&
      typeof footerValue === "object" &&
      !Array.isArray(footerValue)
    ) {
      setFooter({
        tagline: (footerValue.tagline as string) || DEFAULT_FOOTER.tagline,
        columns: Array.isArray(footerValue.columns)
          ? (footerValue.columns as SiteFooterColumn[])
          : DEFAULT_FOOTER.columns,
        newsletter_enabled:
          typeof footerValue.newsletter_enabled === "boolean"
            ? footerValue.newsletter_enabled
            : DEFAULT_FOOTER.newsletter_enabled,
        social_links: Array.isArray(footerValue.social_links)
          ? (footerValue.social_links as SiteSocialLink[])
          : DEFAULT_FOOTER.social_links,
        copyright:
          (footerValue.copyright as string) || DEFAULT_FOOTER.copyright,
      });
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const saveNav = useCallback(async (newNav: SiteNavConfig) => {
    await ContentService.upsertSiteSetting(
      "site_navigation",
      newNav as unknown as CMSSiteSetting["value"],
    );
    setNav(newNav);
  }, []);

  const saveFooter = useCallback(async (newFooter: SiteFooterConfig) => {
    await ContentService.upsertSiteSetting(
      "site_footer",
      newFooter as unknown as CMSSiteSetting["value"],
    );
    setFooter(newFooter);
  }, []);

  return { nav, footer, loading, saveNav, saveFooter, refresh: fetchAll };
}
