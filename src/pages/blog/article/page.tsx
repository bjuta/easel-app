/* =====================================================================
   BLOG ARTICLE PAGE — Full editorial article reader at /blog/:slug.
   ===================================================================== */

import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Clock, Tag, ArrowUpRight } from "lucide-react";
import BlogNav from "../components/BlogNav";
import BlogFooter from "../components/BlogFooter";
import { getArticleBySlug, getRelatedArticles, type Article, type BodyBlock } from "../data";
import { usePublicArticle } from "@/hooks/useCMS";

/* ------------------------------------------------------------------ */
/*  BODY BLOCK RENDERER                                                */
/* ------------------------------------------------------------------ */

function BodyBlockRenderer({ block }: { block: BodyBlock }) {
  switch (block.type) {
    case "paragraph":
      return (
        <p className="text-base md:text-lg text-wk-ink/90 leading-[1.75] font-inter mb-6 md:mb-8">
          {block.text}
        </p>
      );

    case "heading":
      return (
        <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mt-12 mb-5 md:mt-16 md:mb-6">
          {block.text}
        </h2>
      );

    case "quote":
      return (
        <blockquote className="my-10 md:my-12 pl-5 md:pl-6 border-l-[3px] border-wk-green">
          <p className="font-garamond text-xl md:text-2xl text-wk-ink leading-snug italic mb-3">
            &ldquo;{block.text}&rdquo;
          </p>
          {block.attribution && (
            <cite className="text-sm font-inter text-wk-meta-grey not-italic">
              — {block.attribution}
            </cite>
          )}
        </blockquote>
      );

    case "image":
      return (
        <figure className="my-10 md:my-12">
          <div className="rounded-wkXl overflow-hidden border border-wk-soft-grey">
            <img
              src={block.src}
              alt={block.caption || "Article image"}
              className="w-full h-auto object-cover"
            />
          </div>
          {block.caption && (
            <figcaption className="mt-3 text-xs font-inter text-wk-meta-grey text-center">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    case "list":
      return (
        <ul className="my-6 md:my-8 space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-wk-green shrink-0" />
              <span className="text-base md:text-lg text-wk-ink/90 leading-relaxed font-inter">
                {item}
              </span>
            </li>
          ))}
        </ul>
      );

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/*  RELATED ARTICLE CARD                                               */
/* ------------------------------------------------------------------ */

function RelatedCard({ article }: { article: Article }) {
  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group block bg-white rounded-wkXl border border-wk-soft-grey overflow-hidden hover:border-wk-green/25 transition-all duration-300"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-wk-paper">
        <img
          src={article.coverImage}
          alt={article.title}
          className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
      </div>
      <div className="p-5">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[11px] font-inter font-medium text-wk-green">
            {article.category}
          </span>
          <span className="w-1 h-1 rounded-full bg-wk-soft-grey" />
          <span className="text-[11px] font-inter text-wk-meta-grey flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {article.readTime}
          </span>
        </div>
        <h3 className="font-garamond text-lg font-semibold text-wk-ink leading-snug group-hover:text-wk-green transition-colors duration-300">
          {article.title}
        </h3>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/*  ARTICLE PAGE                                                       */
/* ------------------------------------------------------------------ */

export default function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  // Try CMS article first, fallback to static data
  const { article: cmsArticle, loading } = usePublicArticle(slug ?? "", "blog");
  const staticArticle = getArticleBySlug(slug ?? "");

  const article: Article | undefined = (() => {
    if (loading) return staticArticle; // show static while loading
    if (cmsArticle) {
      // Convert CMS article to Article format
      const blocks = (cmsArticle.content?.blocks || []) as BodyBlock[];
      return {
        slug: cmsArticle.slug,
        title: cmsArticle.title,
        excerpt: cmsArticle.excerpt || "",
        category: cmsArticle.category?.name || "Uncategorized",
        readTime: cmsArticle.read_time,
        date: cmsArticle.published_at
          ? new Date(cmsArticle.published_at).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })
          : "",
        featured: cmsArticle.is_featured,
        coverImage: cmsArticle.cover_image_url || "",
        author: cmsArticle.author_name,
        authorRole: "Easel",
        body: blocks,
      };
    }
    return staticArticle;
  })();

  const related = article ? getRelatedArticles(article.slug) : [];

  if (!loading && !article) {
    return (
      <div className="min-h-screen bg-wk-paper font-inter">
        <BlogNav />
        <div className="pt-32 pb-24 text-center">
          <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-wk-ink mb-4">
            Article not found
          </h1>
          <p className="text-sm text-wk-meta-grey font-inter mb-6">
            We could not find the article you are looking for.
          </p>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to the journal
          </Link>
        </div>
        <BlogFooter />
      </div>
    );
  }

  if (!article) return null;

  const authorInitials = article.author
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="min-h-screen bg-wk-paper font-inter">
      <BlogNav />

      {/* Back link */}
      <div className="pt-28 md:pt-36 pb-4 max-w-3xl mx-auto px-4 md:px-6">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          The Easel Journal
        </Link>
      </div>

      {/* Hero image */}
      <div className="max-w-5xl mx-auto px-4 md:px-6 mb-10 md:mb-14">
        <div className="relative aspect-[21/9] md:aspect-[21/8] rounded-wkXl overflow-hidden border border-wk-soft-grey">
          <img
            src={article.coverImage}
            alt={article.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-black/5 to-transparent" />
        </div>
      </div>

      {/* Title + meta */}
      <div className="max-w-3xl mx-auto px-4 md:px-6 mb-12 md:mb-16">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-wk-green/10 border border-wk-green/20 text-[11px] font-inter font-medium text-wk-green">
            <Tag className="w-3 h-3" />
            {article.category}
          </span>
          <span className="text-xs font-inter text-wk-meta-grey flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {article.readTime}
          </span>
          <span className="text-xs font-inter text-wk-meta-grey">
            {article.date}
          </span>
        </div>

        <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink leading-[1.08] tracking-tight mb-6">
          {article.title}
        </h1>

        <div className="flex items-center gap-3 pt-2 border-t border-wk-soft-grey">
          <div className="w-9 h-9 rounded-full bg-wk-paper border border-wk-soft-grey flex items-center justify-center">
            <span className="text-[11px] font-inter font-semibold text-wk-meta-grey">
              {authorInitials}
            </span>
          </div>
          <div>
            <p className="text-sm font-inter font-medium text-wk-ink">
              {article.author}
            </p>
            <p className="text-xs font-inter text-wk-meta-grey">
              {article.authorRole}
            </p>
          </div>
        </div>
      </div>

      {/* Article body */}
      <article className="max-w-3xl mx-auto px-4 md:px-6 pb-16 md:pb-24">
        {cmsArticle?.content_html ? (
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
            dangerouslySetInnerHTML={{ __html: cmsArticle.content_html }}
          />
        ) : (
          article.body.map((block, i) => (
            <BodyBlockRenderer key={i} block={block} />
          ))
        )}
      </article>

      {/* Related articles */}
      {related.length > 0 && (
        <section className="bg-wk-paper-warm border-t border-wk-soft-grey py-14 md:py-20">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink">
                More from the journal
              </h2>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1 text-sm font-inter font-medium text-wk-green hover:gap-2 transition-all duration-300"
              >
                View all
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
              {related.map((r) => (
                <RelatedCard key={r.slug} article={r} />
              ))}
            </div>
          </div>
        </section>
      )}

      <BlogFooter />
    </div>
  );
}