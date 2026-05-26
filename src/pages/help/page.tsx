/* =====================================================================
   HELP CENTER — LANDING PAGE
   Searchable knowledge base with categories, popular articles, and
   a warm editorial design consistent with the Easel brand.
   ===================================================================== */

import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Search,
  X,
  Menu,
  Rocket,
  Zap,
  Users,
  CreditCard,
  FileOutput,
  Wrench,
  BookOpen,
  HelpCircle,
  Clock,
  MessageSquare,
  ChevronRight,
  Palette,
} from "lucide-react";
import {
  HELP_CATEGORIES,
  HELP_ARTICLES,
  getPopularHelpArticles,
  searchHelpArticles,
  type HelpCategory,
  type HelpArticle,
} from "./data";
import { usePublicArticles, usePublicCategories } from "@/hooks/useCMS";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

/* ── Icon map for categories ── */
const CAT_ICONS: Record<string, React.ReactNode> = {
  Rocket: <Rocket className="w-5 h-5" />,
  Zap: <Zap className="w-5 h-5" />,
  Palette: <Palette className="w-5 h-5" />,
  Users: <Users className="w-5 h-5" />,
  CreditCard: <CreditCard className="w-5 h-5" />,
  FileOutput: <FileOutput className="w-5 h-5" />,
  Wrench: <Wrench className="w-5 h-5" />,
  BookOpen: <BookOpen className="w-5 h-5" />,
};

/* =====================================================================
   NAV
   ===================================================================== */

function HelpNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="bg-wk-paper border-b border-wk-soft-grey sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo />

          <div className="hidden md:flex items-center gap-8">
            <Link
              to="/"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Home
            </Link>
            <Link
              to="/features"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/blog"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Blog
            </Link>
            <Link
              to="/support"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Support
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/auth?mode=login"
              className="text-sm font-inter font-medium text-wk-ink hover:text-wk-meta-grey transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 flex items-center justify-center text-wk-ink cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-wk-paper border-b border-wk-soft-grey px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Home
          </Link>
          <Link
            to="/features"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Features
          </Link>
          <Link
            to="/pricing"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Pricing
          </Link>
          <Link
            to="/blog"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Blog
          </Link>
          <Link
            to="/support"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            Support
          </Link>
          <div className="pt-2 border-t border-wk-soft-grey flex flex-col gap-2">
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-inter font-medium text-wk-ink py-2"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium whitespace-nowrap"
            >
              Start free trial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/* =====================================================================
   HERO WITH SEARCH
   ===================================================================== */

function HelpHero({
  query,
  setQuery,
}: {
  query: string;
  setQuery: (q: string) => void;
}) {
  return (
    <section className="relative bg-wk-ink overflow-hidden">
      <div className="absolute inset-0">
        <img
          src="https://readdy.ai/api/search-image?query=A%20bright%20modern%20university%20library%20interior%20with%20long%20wooden%20study%20tables%20students%20working%20on%20laptops%20tall%20white%20bookshelves%20along%20the%20walls%20large%20windows%20letting%20in%20natural%20daylight%20clean%20architectural%20lines%20open%20reading%20space&width=1600&height=700&seq=help-hero-real-v1&orientation=landscape"
          alt="Bright modern university library interior with students working at long wooden tables and tall white bookshelves"
          className="w-full h-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-wk-ink via-wk-ink/80 to-wk-ink/50" />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 md:px-6 pt-24 pb-16 md:pt-32 md:pb-24 text-center">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white/80 transition-colors mb-8 font-inter"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </Link>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-wk-green/15 border border-wk-green/30 mb-6">
          <BookOpen className="w-3.5 h-3.5 text-wk-green" />
          <span className="text-xs font-inter font-medium text-wk-green tracking-wide">
            Help Center
          </span>
        </div>

        <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-white leading-[1.1] tracking-tight mb-4">
          What can we help you
          <br />
          <span className="text-wk-green">find today?</span>
        </h1>

        <p className="text-base md:text-lg text-white/60 leading-relaxed max-w-lg mx-auto mb-10 font-inter">
          Browse guides, troubleshooting steps, and best practices — or search everything at once.
        </p>

        <div className="relative max-w-xl mx-auto">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-wk-meta-grey">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles, topics, or keywords..."
            className="w-full pl-12 pr-4 py-4 bg-white rounded-wkXl text-sm font-inter text-wk-ink placeholder:text-wk-meta-grey/60 focus:outline-none focus:ring-2 focus:ring-wk-green/40 border-0 shadow-wkMd"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   SEARCH RESULTS
   ===================================================================== */

function SearchResults({ query, results }: { query: string; results: HelpArticle[] }) {
  if (!query.trim()) return null;

  return (
    <section className="bg-wk-paper py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-garamond text-xl font-semibold text-wk-ink">
            {results.length === 0 ? "No results" : `${results.length} result${results.length > 1 ? "s" : ""}`}
          </h2>
          <span className="text-xs text-wk-meta-grey font-inter">
            for &ldquo;{query}&rdquo;
          </span>
        </div>

        {results.length === 0 ? (
          <div className="bg-white rounded-wkXl border border-wk-soft-grey p-8 text-center">
            <HelpCircle className="w-8 h-8 text-wk-meta-grey mx-auto mb-3" />
            <p className="text-sm text-wk-meta-grey font-inter mb-1">
              No articles matched your search.
            </p>
            <p className="text-xs text-wk-meta-grey/70 font-inter">
              Try broader keywords like &ldquo;export&rdquo; or &ldquo;team&rdquo;.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((a) => (
              <Link
                key={a.slug}
                to={`/help/${a.slug}`}
                className="block bg-white rounded-wkLg border border-wk-soft-grey p-5 hover:border-wk-green/30 transition-all duration-200 group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-inter font-medium text-wk-green uppercase tracking-wider mb-1 block">
                      {a.category}
                    </span>
                    <h3 className="font-garamond text-lg font-semibold text-wk-ink mb-1 group-hover:text-wk-green transition-colors">
                      {a.title}
                    </h3>
                    <p className="text-sm text-wk-meta-grey font-inter leading-relaxed line-clamp-2">
                      {a.excerpt}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-wk-meta-grey/40 shrink-0 mt-1 group-hover:text-wk-green transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* =====================================================================
   CATEGORIES
   ===================================================================== */

function CategoryGrid({ categories }: { categories: HelpCategory[] }) {
  return (
    <section className="bg-wk-paper py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="wk-label mb-3 block">Browse by topic</span>
          <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mb-3">
            Knowledge categories
          </h2>
          <p className="text-sm text-wk-meta-grey font-inter">
            Pick a topic to explore all articles in that area.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/help?category=${cat.slug}`}
              className="group bg-white rounded-wkXl border border-wk-soft-grey p-6 hover:border-wk-green/25 transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-wkLg bg-wk-green/10 flex items-center justify-center text-wk-green group-hover:bg-wk-green/15 transition-colors">
                  {CAT_ICONS[cat.icon] || <BookOpen className="w-5 h-5" />}
                </div>
                <span className="text-xs font-inter text-wk-meta-grey bg-wk-paper px-2 py-1 rounded-full">
                  {cat.articleCount} articles
                </span>
              </div>
              <h3 className="font-garamond text-lg font-semibold text-wk-ink mb-2 group-hover:text-wk-green transition-colors">
                {cat.name}
              </h3>
              <p className="text-sm text-wk-meta-grey font-inter leading-relaxed">
                {cat.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   POPULAR ARTICLES
   ===================================================================== */

function PopularArticles({ articles }: { articles: HelpArticle[] }) {
  return (
    <section className="bg-wk-paper-warm py-12 md:py-16 border-t border-wk-soft-grey">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="wk-label mb-3 block">Most read</span>
            <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight">
              Popular articles
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.map((a) => (
            <Link
              key={a.slug}
              to={`/help/${a.slug}`}
              className="group flex items-start gap-4 bg-white rounded-wkLg border border-wk-soft-grey p-5 hover:border-wk-green/25 transition-all duration-200"
            >
              <div className="w-8 h-8 rounded-wkSm bg-wk-green/10 flex items-center justify-center text-wk-green shrink-0 mt-0.5 group-hover:bg-wk-green/15 transition-colors">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-inter font-medium text-wk-green uppercase tracking-wider mb-1 block">
                  {a.category}
                </span>
                <h3 className="font-garamond text-base font-semibold text-wk-ink mb-1 group-hover:text-wk-green transition-colors truncate">
                  {a.title}
                </h3>
                <p className="text-xs text-wk-meta-grey font-inter line-clamp-2">
                  {a.excerpt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   ALL ARTICLES LIST
   ===================================================================== */

function AllArticles({ articles }: { articles: HelpArticle[] }) {
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const catParam = searchParams.get("category");

  // Group articles by category
  const grouped = useMemo(() => {
    const map: Record<string, HelpArticle[]> = {};
    articles.forEach((a) => {
      if (!map[a.categorySlug]) map[a.categorySlug] = [];
      map[a.categorySlug].push(a);
    });
    return map;
  }, [articles]);

  // Auto-open if category param
  useEffect(() => {
    if (catParam) setOpenCat(catParam);
  }, [catParam]);

  return (
    <section className="bg-wk-paper py-12 md:py-16">
      <div className="max-w-4xl mx-auto px-4 md:px-6">
        <span className="wk-label mb-3 block">Full index</span>
        <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mb-8">
          All help articles
        </h2>

        <div className="space-y-6">
          {Object.entries(grouped).map(([catSlug, catArticles]) => {
            const isOpen = openCat === catSlug;
            return (
              <div
                key={catSlug}
                className="bg-white rounded-wkXl border border-wk-soft-grey overflow-hidden"
              >
                <button
                  onClick={() => setOpenCat(isOpen ? null : catSlug)}
                  className="w-full flex items-center justify-between p-5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-wkSm bg-wk-green/10 flex items-center justify-center text-wk-green">
                      {CAT_ICONS[catArticles[0]?.category || "BookOpen"] || <BookOpen className="w-4 h-4" />}
                    </div>
                    <div>
                      <h3 className="font-garamond text-base font-semibold text-wk-ink">
                        {catArticles[0]?.category || catSlug}
                      </h3>
                      <p className="text-xs text-wk-meta-grey font-inter">
                        {catArticles.length} article{catArticles.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-5 h-5 text-wk-meta-grey transition-transform duration-200 ${
                      isOpen ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-wk-soft-grey divide-y divide-wk-soft-grey">
                    {catArticles.map((a) => (
                      <Link
                        key={a.slug}
                        to={`/help/${a.slug}`}
                        className="flex items-center justify-between p-4 hover:bg-wk-paper/60 transition-colors group"
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-inter font-medium text-wk-ink group-hover:text-wk-green transition-colors truncate">
                            {a.title}
                          </h4>
                          <p className="text-xs text-wk-meta-grey font-inter line-clamp-1 mt-0.5">
                            {a.excerpt}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-4">
                          <Clock className="w-3.5 h-3.5 text-wk-meta-grey/50" />
                          <span className="text-xs text-wk-meta-grey font-inter whitespace-nowrap">
                            {a.readTime}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   CTA / STILL NEED HELP
   ===================================================================== */

function StillNeedHelp() {
  return (
    <section className="bg-wk-ink py-16 md:py-24">
      <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
        <MessageSquare className="w-10 h-10 text-wk-green mx-auto mb-5" />
        <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-white leading-tight mb-3">
          Can&apos;t find what you need?
        </h2>
        <p className="text-base text-white/60 leading-relaxed mb-8 max-w-md mx-auto font-inter">
          Our support team reads every message and replies within 24 hours.
          For urgent issues, mark your message as Technical and we escalate
          within 4 hours.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/support"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-wk-green text-wk-ink rounded-wkMd text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4" />
            Contact support
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/blog"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white/10 text-white border border-white/20 rounded-wkMd text-sm font-inter font-medium hover:bg-white/15 transition-colors whitespace-nowrap"
          >
            Read the journal
          </Link>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   FOOTER
   ===================================================================== */

function HelpFooter() {
  return (
    <footer className="bg-wk-paper-warm border-t border-wk-soft-grey">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <SiteLogo size="sm" />
          <div className="flex items-center gap-6">
            <Link
              to="/about"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              About
            </Link>
            <Link
              to="/features"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/blog"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Blog
            </Link>
            <Link
              to="/support"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Support
            </Link>
          </div>
          <p className="text-xs text-wk-meta-grey font-inter">
            &copy; {new Date().getFullYear()} Easel. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* =====================================================================
   PAGE
   ===================================================================== */

export default function HelpPage() {
  const [query, setQuery] = useState("");
  const [usingCMS, setUsingCMS] = useState(false);
  const [cmsCategories, setCmsCategories] = useState<HelpCategory[]>([]);
  const [cmsArticles, setCmsArticles] = useState<HelpArticle[]>([]);

  // Fetch CMS data
  const { articles: cmsRawArticles, featured: _cmsFeatured, loading } = usePublicArticles("help");
  const cmsRawCategories = usePublicCategories("help");

  useEffect(() => {
    if (!loading && cmsRawArticles.length > 0) {
      const mappedArticles: HelpArticle[] = cmsRawArticles.map((a) => ({
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt || "",
        category: a.category?.name || "Uncategorized",
        categorySlug: a.category?.slug || "uncategorized",
        readTime: a.read_time,
        updatedAt: a.updated_at
          ? new Date(a.updated_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "",
        popular: a.is_featured,
        body: [],
      }));

      const mappedCategories: HelpCategory[] = cmsRawCategories.map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description || "",
        icon: c.icon || "BookOpen",
        articleCount: mappedArticles.filter((a) => a.categorySlug === c.slug).length,
      }));

      setCmsArticles(mappedArticles);
      setCmsCategories(mappedCategories);
      setUsingCMS(true);
    }
  }, [cmsRawArticles, cmsRawCategories, loading]);

  // Use CMS data if available, otherwise fallback to hardcoded
  const categories = usingCMS ? cmsCategories : HELP_CATEGORIES;
  const articles = usingCMS ? cmsArticles : HELP_ARTICLES;

  // Search across current dataset
  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return articles.filter((a) => {
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [query, articles]);

  const popular = getPopularHelpArticles(6);
  const displayPopular = usingCMS ? articles.filter((a) => a.popular).slice(0, 6) : popular;

  return (
    <>
      <SiteMeta pageTitle="Help Center" pageDescription="Browse guides, troubleshooting steps, and best practices for Easel. Find answers to your questions about content creation, brand configurations, team approvals, and more." />
    <div className="min-h-screen bg-wk-paper font-inter">
      <HelpNav />
      <HelpHero query={query} setQuery={setQuery} />
      {query.trim() ? (
        <SearchResults query={query} results={searchResults} />
      ) : (
        <>
          <CategoryGrid categories={categories} />
          <PopularArticles articles={displayPopular} />
          <AllArticles articles={articles} />
        </>
      )}
      <StillNeedHelp />
      <HelpFooter />
    </div>
    </>
  );
}