import { Link, useParams } from "react-router-dom";
import { useEffect } from "react";
import { ArrowLeft, ArrowUpRight, Clock, Tag } from "lucide-react";
import BlogNav from "../components/BlogNav";
import BlogFooter from "../components/BlogFooter";
import { getArticleBySlug, getRelatedArticles, type Article, type BodyBlock } from "../data";
import { usePublicArticle } from "@/hooks/useCMS";

function BodyBlockRenderer({ block }: { block: BodyBlock }) {
  switch (block.type) {
    case "paragraph":
      return <p className="mb-6 font-inter text-base leading-[1.75] text-[var(--easel-text)] md:mb-8 md:text-lg">{block.text}</p>;
    case "heading":
      return <h2 className="mb-5 mt-12 font-garamond text-2xl font-semibold leading-tight text-[var(--easel-text)] md:mb-6 md:mt-16 md:text-3xl">{block.text}</h2>;
    case "quote":
      return <blockquote className="my-10 border-l-[3px] border-[var(--easel-accent)] pl-5 md:my-12 md:pl-6"><p className="mb-3 font-garamond text-xl italic leading-snug text-[var(--easel-text)] md:text-2xl">&ldquo;{block.text}&rdquo;</p>{block.attribution && <cite className="font-inter text-sm not-italic text-[var(--easel-text-muted)]">— {block.attribution}</cite>}</blockquote>;
    case "image":
      return <figure className="my-10 md:my-12"><div className="overflow-hidden rounded-2xl border border-[var(--easel-border)]"><img src={block.src} alt={block.caption || "Article image"} className="h-auto w-full object-cover" /></div>{block.caption && <figcaption className="mt-3 text-center font-inter text-xs text-[var(--easel-text-muted)]">{block.caption}</figcaption>}</figure>;
    case "list":
      return <ul className="my-6 space-y-3 md:my-8">{block.items.map((item, i) => <li key={i} className="flex items-start gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--easel-accent)]" /><span className="font-inter text-base leading-relaxed text-[var(--easel-text)] md:text-lg">{item}</span></li>)}</ul>;
    default:
      return null;
  }
}

function RelatedCard({ article }: { article: Article }) {
  return (
    <Link to={`/blog/${article.slug}`} className="group block overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] transition-all duration-300 hover:border-[rgba(142,228,186,0.28)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--easel-bg-raised)]"><img src={article.coverImage} alt={article.title} className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]" /><div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" /></div>
      <div className="p-5"><div className="mb-2 flex items-center gap-2"><span className="font-inter text-[11px] font-medium text-[var(--easel-accent-label)]">{article.category}</span><span className="h-1 w-1 rounded-full bg-[var(--easel-border-strong)]" /><span className="flex items-center gap-1 font-inter text-[11px] text-[var(--easel-text-muted)]"><Clock className="h-3 w-3" />{article.readTime}</span></div><h3 className="font-garamond text-lg font-semibold leading-snug text-[var(--easel-text)] transition-colors group-hover:text-[var(--easel-accent-label)]">{article.title}</h3></div>
    </Link>
  );
}

export default function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [slug]);
  const { article: cmsArticle, loading } = usePublicArticle(slug ?? "", "blog");
  const staticArticle = getArticleBySlug(slug ?? "");
  const article: Article | undefined = (() => {
    if (loading) return staticArticle;
    if (cmsArticle) {
      const blocks = (cmsArticle.content?.blocks || []) as BodyBlock[];
      return { slug: cmsArticle.slug, title: cmsArticle.title, excerpt: cmsArticle.excerpt || "", category: cmsArticle.category?.name || "Uncategorized", readTime: cmsArticle.read_time, date: cmsArticle.published_at ? new Date(cmsArticle.published_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "", featured: cmsArticle.is_featured, coverImage: cmsArticle.cover_image_url || "", author: cmsArticle.author_name, authorRole: "Easel", body: blocks };
    }
    return staticArticle;
  })();

  const related = article ? getRelatedArticles(article.slug) : [];

  if (!loading && !article) {
    return <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)]"><BlogNav /><div className="pb-24 pt-32 text-center"><h1 className="mb-4 font-garamond text-3xl font-semibold md:text-4xl">Article not found</h1><p className="mb-6 text-sm text-[var(--easel-text-muted)]">We could not find the article you are looking for.</p><Link to="/blog" className="inline-flex items-center gap-2 rounded-lg bg-[var(--easel-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)]"><ArrowLeft className="h-4 w-4" />Back to the journal</Link></div><BlogFooter /></div>;
  }
  if (!article) return null;

  const authorInitials = article.author.split(" ").map((n) => n[0]).slice(0, 2).join("");

  return (
    <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)]">
      <BlogNav />
      <div className="mx-auto max-w-3xl px-4 pb-4 pt-28 md:px-6 md:pt-36"><Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]"><ArrowLeft className="h-4 w-4" />The Easel Journal</Link></div>
      <div className="mx-auto mb-10 max-w-5xl px-4 md:mb-14 md:px-6"><div className="relative aspect-[21/9] overflow-hidden rounded-2xl border border-[var(--easel-border)] md:aspect-[21/8]"><img src={article.coverImage} alt={article.title} className="absolute inset-0 h-full w-full object-cover object-center" /><div className="absolute inset-0 bg-gradient-to-t from-black/25 via-black/5 to-transparent" /></div></div>
      <div className="mx-auto mb-12 max-w-3xl px-4 md:mb-16 md:px-6"><div className="mb-5 flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-2.5 py-1 text-[11px] font-medium text-[var(--easel-accent-label)]"><Tag className="h-3 w-3" />{article.category}</span><span className="flex items-center gap-1 text-xs text-[var(--easel-text-muted)]"><Clock className="h-3 w-3" />{article.readTime}</span><span className="text-xs text-[var(--easel-text-muted)]">{article.date}</span></div><h1 className="mb-6 font-garamond text-3xl font-semibold leading-[1.08] tracking-tight md:text-4xl lg:text-5xl">{article.title}</h1><div className="flex items-center gap-3 border-t border-[var(--easel-border)] pt-2"><div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg-surface)]"><span className="text-[11px] font-semibold text-[var(--easel-text-muted)]">{authorInitials}</span></div><div><p className="text-sm font-medium">{article.author}</p><p className="text-xs text-[var(--easel-text-muted)]">{article.authorRole}</p></div></div></div>
      <article className="mx-auto max-w-3xl px-4 pb-16 md:px-6 md:pb-24">{cmsArticle?.content_html ? <div className="[&_a]:text-[var(--easel-accent-label)] [&_blockquote]:border-l-[3px] [&_blockquote]:border-[var(--easel-accent)] [&_blockquote]:pl-6 [&_h2]:font-garamond [&_h2]:text-3xl [&_h2]:font-semibold [&_li]:text-[var(--easel-text)] [&_p]:font-inter [&_p]:text-lg [&_p]:leading-[1.75] [&_p]:text-[var(--easel-text)]" dangerouslySetInnerHTML={{ __html: cmsArticle.content_html }} /> : article.body.map((block, i) => <BodyBlockRenderer key={i} block={block} />)}</article>
      {related.length > 0 && <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-14 md:py-20"><div className="mx-auto max-w-7xl px-4 md:px-6"><div className="mb-8 flex items-center justify-between"><h2 className="font-garamond text-2xl font-semibold md:text-3xl">More from the journal</h2><Link to="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-[var(--easel-accent-label)] transition-all hover:gap-2">View all<ArrowUpRight className="h-4 w-4" /></Link></div><div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3">{related.map((item) => <RelatedCard key={item.slug} article={item} />)}</div></div></section>}
      <BlogFooter />
    </div>
  );
}
