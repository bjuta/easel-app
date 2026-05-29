import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Clock, Feather, Tag } from "lucide-react";
import BlogNav from "./components/BlogNav";
import BlogFooter from "./components/BlogFooter";
import SiteMeta from "@/components/feature/SiteMeta";
import ScrollReveal from "@/components/feature/ScrollReveal";
import { ARTICLES, type Article } from "./data";
import { usePublicArticles, usePublicCategories } from "@/hooks/useCMS";

function BlogHero() {
  return (
    <section className="relative overflow-hidden bg-[var(--easel-bg)] pb-16 pt-32 md:pb-24 md:pt-40">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute right-[10%] top-[15%] h-80 w-80 rounded-full bg-[var(--easel-accent-glow)] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, var(--easel-text) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 md:px-6">
        <ScrollReveal>
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.25)] bg-[var(--easel-accent-dim)] px-3 py-1.5">
              <Feather className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
              <span className="font-inter text-xs font-medium tracking-wide text-[var(--easel-accent-label)]">The Easel Journal</span>
            </div>
            <h1 className="mb-6 font-garamond text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--easel-text)] md:text-5xl lg:text-6xl">
              Notes on craft,<br />
              <span className="text-[var(--easel-accent-label)]">tools, and taste.</span>
            </h1>
            <p className="max-w-xl font-inter text-base leading-relaxed text-[var(--easel-text-muted)] md:text-lg">
              Essays, tutorials, and field notes from the team building Easel — and the creative community we serve.
            </p>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

function FeaturedArticle({ article }: { article: Article }) {
  return (
    <ScrollReveal delay={100}>
      <Link to={`/blog/${article.slug}`} className="group block">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]">
            <img src={article.coverImage} alt={article.title} className="absolute inset-0 h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
          </div>
          <div className="py-2">
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-2.5 py-1 font-inter text-[11px] font-medium text-[var(--easel-accent-label)]">
                <Tag className="h-3 w-3" /> {article.category}
              </span>
              <span className="flex items-center gap-1 font-inter text-xs text-[var(--easel-text-muted)]"><Clock className="h-3 w-3" /> {article.readTime}</span>
            </div>
            <h2 className="mb-4 font-garamond text-2xl font-semibold leading-tight text-[var(--easel-text)] transition-colors group-hover:text-[var(--easel-accent-label)] md:text-3xl">{article.title}</h2>
            <p className="mb-6 font-inter text-sm leading-relaxed text-[var(--easel-text-muted)] md:text-base">{article.excerpt}</p>
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg-raised)]">
                <span className="font-inter text-[10px] font-semibold text-[var(--easel-text-muted)]">{article.author.split(" ").map((n) => n[0]).slice(0, 2).join("")}</span>
              </div>
              <div>
                <p className="font-inter text-xs font-medium text-[var(--easel-text)]">{article.author}</p>
                <p className="font-inter text-[11px] text-[var(--easel-text-muted)]">{article.date}</p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-[var(--easel-accent-label)] transition-all group-hover:gap-2.5">Read article <ArrowUpRight className="h-4 w-4" /></div>
          </div>
        </div>
      </Link>
    </ScrollReveal>
  );
}

function ArticleCard({ article }: { article: Article }) {
  return (
    <ScrollReveal>
      <Link to={`/blog/${article.slug}`} className="group block">
        <div className="overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] transition-all duration-300 hover-lift-glow">
          <div className="relative aspect-[16/10] overflow-hidden bg-[var(--easel-bg-raised)]">
            <img src={article.coverImage} alt={article.title} className="absolute inset-0 h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
          </div>
          <div className="p-5 md:p-6">
            <div className="mb-3 flex items-center gap-3">
              <span className="font-inter text-[11px] font-medium text-[var(--easel-accent-label)]">{article.category}</span>
              <span className="h-1 w-1 rounded-full bg-[var(--easel-border-strong)]" />
              <span className="flex items-center gap-1 font-inter text-[11px] text-[var(--easel-text-muted)]"><Clock className="h-3 w-3" /> {article.readTime}</span>
            </div>
            <h3 className="mb-3 font-garamond text-lg font-semibold leading-snug text-[var(--easel-text)] transition-colors group-hover:text-[var(--easel-accent-label)] md:text-xl">{article.title}</h3>
            <p className="mb-4 line-clamp-3 font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{article.excerpt}</p>
            <div className="flex items-center justify-between">
              <span className="font-inter text-xs text-[var(--easel-text-muted)]">{article.date}</span>
              <ArrowUpRight className="h-4 w-4 text-[var(--easel-text-muted)] transition-colors group-hover:text-[var(--easel-accent-label)]" />
            </div>
          </div>
        </div>
      </Link>
    </ScrollReveal>
  );
}

function CategoryFilter({ active, onChange, categories }: { active: string; onChange: (c: string) => void; categories: string[] }) {
  return (
    <div className="mb-10 flex flex-wrap gap-2 md:mb-14">
      {categories.map((cat) => (
        <button key={cat} onClick={() => onChange(cat)} className={`cursor-pointer rounded-full px-3.5 py-1.5 font-inter text-xs font-medium transition-all whitespace-nowrap ${active === cat ? "bg-[var(--easel-accent)] text-[var(--easel-accent-on)]" : "border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] text-[var(--easel-text-muted)] hover:border-[var(--easel-border-strong)] hover:text-[var(--easel-text)]"}`}>
          {cat}
        </button>
      ))}
    </div>
  );
}

function ArticleListing() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [usingCMS, setUsingCMS] = useState(false);
  const { articles: cmsArticles, loading } = usePublicArticles("blog");
  const cmsCategories = usePublicCategories("blog");
  const [mergedArticles, setMergedArticles] = useState<Article[]>(ARTICLES);
  const [mergedFeatured, setMergedFeatured] = useState<Article | undefined>(ARTICLES.find((a) => a.featured));
  const [mergedCategories, setMergedCategories] = useState<string[]>(["All", "AI & Creativity", "Design Systems", "Team Workflow", "Copywriting", "Case Study", "Product Philosophy"]);

  useEffect(() => {
    if (!loading && cmsArticles.length > 0) {
      const converted = cmsArticles.map((a) => ({
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt || "",
        category: a.category?.name || "Uncategorized",
        readTime: a.read_time,
        date: a.published_at ? new Date(a.published_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "Draft",
        featured: a.is_featured,
        coverImage: a.cover_image_url || "https://readdy.ai/api/search-image?query=Minimal%20editorial%20blog%20cover%20placeholder%20abstract%20warm%20tones%20texture&width=800&height=450&seq=blog-placeholder&orientation=landscape",
        author: a.author_name,
        authorRole: "Easel",
        body: [],
      }));
      const featured = converted.find((a) => a.featured) || converted[0];
      setMergedFeatured(featured);
      setMergedArticles(converted.filter((a) => a !== featured));
      setMergedCategories(cmsCategories.length > 0 ? ["All", ...cmsCategories.map((c) => c.name)] : ["All", ...new Set(converted.map((a) => a.category))]);
      setUsingCMS(true);
    }
  }, [cmsArticles, cmsCategories, loading]);

  const filtered = activeCategory === "All" ? mergedArticles : mergedArticles.filter((a) => a.category === activeCategory);

  return (
    <section className="bg-[var(--easel-bg)] py-8 pb-20 md:py-12 md:pb-32">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        {mergedFeatured && <div className="mb-16 md:mb-20"><span className="wk-label mb-6 block">Featured</span><FeaturedArticle article={mergedFeatured} /></div>}
        <div className="mb-16 h-px bg-[var(--easel-border)] md:mb-20" />
        <ScrollReveal>
          <h2 className="mb-2 font-garamond text-2xl font-semibold text-[var(--easel-text)] md:text-3xl">Latest essays</h2>
          <p className="mb-6 font-inter text-sm text-[var(--easel-text-muted)]">{filtered.length} article{filtered.length !== 1 ? "s" : ""} in {activeCategory === "All" ? "all categories" : activeCategory}{usingCMS && <span className="ml-2 text-[11px] text-[var(--easel-accent-label)]">(CMS)</span>}</p>
        </ScrollReveal>
        <CategoryFilter active={activeCategory} onChange={setActiveCategory} categories={mergedCategories} />
        {filtered.length > 0 ? <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3">{filtered.map((article) => <ArticleCard key={article.slug} article={article} />)}</div> : <div className="py-16 text-center"><p className="font-inter text-sm text-[var(--easel-text-muted)]">No articles in this category yet.</p></div>}
        <ScrollReveal delay={150}>
          <div className="mt-20 rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-8 text-center transition-all duration-300 hover-lift md:mt-24 md:p-12">
            <h3 className="mb-3 font-garamond text-2xl font-semibold text-[var(--easel-text)] md:text-3xl">Get the journal in your inbox</h3>
            <p className="mx-auto mb-6 max-w-md font-inter text-sm text-[var(--easel-text-muted)]">New essays on craft, tools, and creative culture — delivered every two weeks.</p>
            <Link to="/auth" className="inline-flex items-center gap-2 rounded-lg bg-[var(--easel-accent)] px-6 py-3 font-inter text-sm font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)] whitespace-nowrap">Subscribe <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export default function BlogPage() {
  return (
    <>
      <SiteMeta pageTitle="Blog" pageDescription="Notes on craft, tools, and taste. Essays, tutorials, and field notes from the Easel team and the creative community we serve." />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <BlogNav />
        <BlogHero />
        <ArticleListing />
        <BlogFooter />
      </div>
    </>
  );
}
