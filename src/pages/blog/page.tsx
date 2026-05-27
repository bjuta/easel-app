import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  Clock,
  Tag,
  ArrowUpRight,
  Feather,
} from "lucide-react";
import BlogNav from "./components/BlogNav";
import SiteMeta from "@/components/feature/SiteMeta";
import BlogFooter from "./components/BlogFooter";
import ScrollReveal from "@/components/feature/ScrollReveal";
import { ARTICLES, type Article } from "./data";
import { usePublicArticles, usePublicCategories } from "@/hooks/useCMS";

/* ------------------------------------------------------------------ */
/*  HERO                                                              */
/* ------------------------------------------------------------------ */

function BlogHero() {
  return (
    <section className="relative pt-32 pb-16 md:pt-40 md:pb-24 bg-wk-paper">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 right-0 w-[50%] h-full opacity-20">
          <div className="absolute top-[15%] right-[10%] w-80 h-80 rounded-full bg-gradient-to-br from-[#c65031]/8 to-transparent blur-3xl" />
          <div className="absolute bottom-[25%] right-[5%] w-96 h-96 rounded-full bg-gradient-to-br from-[#c45d3a]/6 to-transparent blur-3xl" />
        </div>
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: "radial-gradient(circle, #2a1810 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6">
        <ScrollReveal>
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-wk-green/10 border border-wk-green/25 mb-6">
              <Feather className="w-3.5 h-3.5 text-wk-green" />
              <span className="text-xs font-inter font-medium text-wk-green tracking-wide">
                The Easel Journal
              </span>
            </div>
            <h1 className="font-garamond text-4xl md:text-5xl lg:text-6xl font-semibold text-wk-ink leading-[1.08] tracking-tight mb-6">
              Notes on craft,
              <br />
              <span className="text-wk-green">tools, and taste.</span>
            </h1>
            <p className="text-base md:text-lg text-wk-meta-grey leading-relaxed max-w-xl font-inter">
              Essays, tutorials, and field notes from the team building Easel — and the creative community we serve.
            </p>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  FEATURED ARTICLE                                                   */
/* ------------------------------------------------------------------ */

function FeaturedArticle({ article }: { article: Article }) {
  return (
    <ScrollReveal delay={100}>
      <Link
        to={`/blog/${article.slug}`}
        className="group block"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="relative aspect-[16/10] rounded-wkXl overflow-hidden border border-wk-soft-grey img-zoom-container">
            <img
              src={article.coverImage}
              alt={article.title}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
          </div>

          <div className="py-2">
            <div className="flex items-center gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-wk-green/10 border border-wk-green/20 text-[11px] font-inter font-medium text-wk-green">
                <Tag className="w-3 h-3" />
                {article.category}
              </span>
              <span className="text-xs font-inter text-wk-meta-grey flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {article.readTime}
              </span>
            </div>

            <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mb-4 group-hover:text-wk-green transition-colors duration-300">
              {article.title}
            </h2>

            <p className="text-sm md:text-base text-wk-meta-grey leading-relaxed font-inter mb-6">
              {article.excerpt}
            </p>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-wk-paper border border-wk-soft-grey flex items-center justify-center">
                <span className="text-[10px] font-inter font-semibold text-wk-meta-grey">
                  {article.author
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </span>
              </div>
              <div>
                <p className="text-xs font-inter font-medium text-wk-ink">
                  {article.author}
                </p>
                <p className="text-[11px] font-inter text-wk-meta-grey">
                  {article.date}
                </p>
              </div>
            </div>

            <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-inter font-medium text-wk-green group-hover:gap-2.5 transition-all duration-300">
              Read article
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </Link>
    </ScrollReveal>
  );
}

/* ------------------------------------------------------------------ */
/*  ARTICLE GRID                                                       */
/* ------------------------------------------------------------------ */

function ArticleCard({ article }: { article: Article }) {
  return (
    <ScrollReveal>
      <Link
        to={`/blog/${article.slug}`}
        className="group block"
      >
        <div className="bg-white rounded-wkXl border border-wk-soft-grey overflow-hidden hover-lift-glow transition-all duration-300">
          <div className="relative aspect-[16/10] overflow-hidden bg-wk-paper img-zoom-container">
            <img
              src={article.coverImage}
              alt={article.title}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
          </div>

          <div className="p-5 md:p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[11px] font-inter font-medium text-wk-green">
                {article.category}
              </span>
              <span className="w-1 h-1 rounded-full bg-wk-soft-grey" />
              <span className="text-[11px] font-inter text-wk-meta-grey flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {article.readTime}
              </span>
            </div>

            <h3 className="font-garamond text-lg md:text-xl font-semibold text-wk-ink leading-snug mb-3 group-hover:text-wk-green transition-colors duration-300">
              {article.title}
            </h3>

            <p className="text-sm text-wk-meta-grey leading-relaxed font-inter line-clamp-3 mb-4">
              {article.excerpt}
            </p>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-wk-paper border border-wk-soft-grey flex items-center justify-center">
                  <span className="text-[9px] font-inter font-semibold text-wk-meta-grey">
                    {article.author
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                </div>
                <span className="text-xs font-inter text-wk-meta-grey">
                  {article.date}
                </span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-wk-meta-grey group-hover:text-wk-green transition-colors" />
            </div>
          </div>
        </div>
      </Link>
    </ScrollReveal>
  );
}

/* ------------------------------------------------------------------ */
/*  CATEGORY FILTER                                                    */
/* ------------------------------------------------------------------ */

function CategoryFilter({
  active,
  onChange,
  categories,
}: {
  active: string;
  onChange: (c: string) => void;
  categories: string[];
}) {
  return (
    <div className="flex flex-wrap gap-2 mb-10 md:mb-14">
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          className={`px-3.5 py-1.5 rounded-full text-xs font-inter font-medium transition-all whitespace-nowrap cursor-pointer ${
            active === cat
              ? "bg-wk-ink text-white"
              : "bg-white border border-wk-soft-grey text-wk-meta-grey hover:text-wk-ink hover:border-wk-meta-grey"
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  MAIN LISTING                                                       */
/* ------------------------------------------------------------------ */

function ArticleListing() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [usingCMS, setUsingCMS] = useState(false);

  // Try CMS first
  const { articles: cmsArticles, featured: cmsFeatured, loading } = usePublicArticles("blog");
  const cmsCategories = usePublicCategories("blog");

  // Merge CMS data with fallback
  const [mergedArticles, setMergedArticles] = useState<Article[]>(ARTICLES);
  const [mergedFeatured, setMergedFeatured] = useState<Article | undefined>(ARTICLES.find((a) => a.featured));
  const [mergedCategories, setMergedCategories] = useState<string[]>([
    "All",
    "AI & Creativity",
    "Design Systems",
    "Team Workflow",
    "Copywriting",
    "Case Study",
    "Product Philosophy",
  ]);

  useEffect(() => {
    if (!loading && cmsArticles.length > 0) {
      // CMS has data — convert to Article format
      const converted = cmsArticles.map((a) => ({
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt || "",
        category: a.category?.name || "Uncategorized",
        readTime: a.read_time,
        date: a.published_at
          ? new Date(a.published_at).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })
          : "Draft",
        featured: a.is_featured,
        coverImage: a.cover_image_url || "https://readdy.ai/api/search-image?query=Minimal%20editorial%20blog%20cover%20placeholder%20abstract%20warm%20tones%20texture&width=800&height=450&seq=blog-placeholder&orientation=landscape",
        author: a.author_name,
        authorRole: "Easel",
        body: [],
      }));

      const featured = converted.find((a) => a.featured) || converted[0];
      const rest = converted.filter((a) => !a.featured || a !== featured);

      const cats = ["All", ...new Set(converted.map((a) => a.category))];

      setMergedArticles(rest);
      setMergedFeatured(featured);
      setMergedCategories(cats);
      setUsingCMS(true);
    }
  }, [cmsArticles, cmsFeatured, loading]);

  const featured = mergedFeatured;
  const rest = mergedArticles;

  const filtered =
    activeCategory === "All"
      ? rest
      : rest.filter((a) => a.category === activeCategory);

  return (
    <section className="bg-wk-paper py-8 md:py-12 pb-20 md:pb-32">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Featured */}
        {featured && (
          <div className="mb-16 md:mb-20">
            <span className="wk-label mb-6 block">Featured</span>
            <FeaturedArticle article={featured} />
          </div>
        )}

        {/* Divider */}
        <div className="h-px bg-wk-soft-grey mb-16 md:mb-20" />

        {/* Filter + Grid */}
        <div className="mb-4">
          <ScrollReveal>
            <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink mb-2">
              Latest essays
            </h2>
            <p className="text-sm text-wk-meta-grey font-inter mb-6">
              {filtered.length} article{filtered.length !== 1 ? "s" : ""} in{" "}
              {activeCategory === "All" ? "all categories" : activeCategory}
              {usingCMS && (
                <span className="ml-2 text-wk-green text-[11px]">(CMS)</span>
              )}
            </p>
          </ScrollReveal>
        </div>

        <ScrollReveal delay={80}>
          <CategoryFilter active={activeCategory} onChange={setActiveCategory} categories={mergedCategories} />
        </ScrollReveal>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
            {filtered.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <ScrollReveal>
            <div className="text-center py-16">
              <p className="text-sm text-wk-meta-grey font-inter">
                No articles in this category yet.
              </p>
            </div>
          </ScrollReveal>
        )}

        {/* Newsletter CTA */}
        <ScrollReveal delay={150}>
          <div className="mt-20 md:mt-24 bg-wk-paper-warm rounded-wkXl border border-wk-soft-grey p-8 md:p-12 text-center hover-lift transition-all duration-300">
            <h3 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink mb-3">
              Get the journal in your inbox
            </h3>
            <p className="text-sm text-wk-meta-grey font-inter mb-6 max-w-md mx-auto">
              New essays on craft, tools, and creative culture — delivered every
              two weeks. No spam, no noise.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 px-6 py-3 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap hover-scale"
            >
              Subscribe
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function BlogPage() {
  return (
    <>
      <SiteMeta pageTitle="Blog" pageDescription="Notes on craft, tools, and taste. Essays, tutorials, and field notes from the Easel team and the creative community we serve." />
      <div className="min-h-screen bg-wk-paper font-inter animate-page-enter">
      <BlogNav />
      <BlogHero />
      <ArticleListing />
      <BlogFooter />
    </div>
    </>
  );
}