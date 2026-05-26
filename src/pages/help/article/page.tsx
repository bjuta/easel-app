/* =====================================================================
   HELP ARTICLE — Individual help article page at /help/:slug
   ===================================================================== */

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  BookOpen,
  ChevronRight,
  Clock,
  CalendarDays,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2,
  Lightbulb,
  AlertTriangle,
  Minus,
} from "lucide-react";
import {
  getHelpArticleBySlug,
  getRelatedHelpArticles,
  type HelpBodyBlock,
  type HelpArticle,
} from "../data";
import { usePublicArticle } from "@/hooks/useCMS";

/* =====================================================================
   NAV
   ===================================================================== */

function ArticleNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="bg-wk-paper border-b border-wk-soft-grey sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="text-wk-green text-xl font-bold">&#9670;</span>
            <span className="font-garamond text-lg font-semibold text-wk-ink tracking-tight">
              EASEL
            </span>
          </Link>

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
          <Link to="/" onClick={() => setMobileOpen(false)} className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2">Home</Link>
          <Link to="/features" onClick={() => setMobileOpen(false)} className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2">Features</Link>
          <Link to="/pricing" onClick={() => setMobileOpen(false)} className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2">Pricing</Link>
          <Link to="/blog" onClick={() => setMobileOpen(false)} className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2">Blog</Link>
          <Link to="/support" onClick={() => setMobileOpen(false)} className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2">Support</Link>
          <div className="pt-2 border-t border-wk-soft-grey flex flex-col gap-2">
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="text-sm font-inter font-medium text-wk-ink py-2">Sign in</Link>
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium whitespace-nowrap">Start free trial<ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/* =====================================================================
   BODY BLOCK RENDERER
   ===================================================================== */

function renderBlock(block: HelpBodyBlock, idx: number): React.ReactNode {
  switch (block.type) {
    case "paragraph":
      return (
        <p
          key={idx}
          className="text-sm md:text-base text-wk-body-grey font-inter leading-[1.75] mb-5"
          dangerouslySetInnerHTML={{
            __html: block.text
              .replace(/&rarr;/g, "→")
              .replace(/&larr;/g, "←")
              .replace(/&mdash;/g, "—")
              .replace(/&ldquo;/g, "'")
              .replace(/&rdquo;/g, "'")
              .replace(/&lsquo;/g, "'")
              .replace(/&rsquo;/g, "'")
              .replace(/&amp;/g, "&")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">"),
          }}
        />
      );

    case "heading":
      return (
        <h2
          key={idx}
          className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink leading-tight mt-10 mb-4 scroll-mt-24"
          id={`section-${idx}`}
        >
          {block.text}
        </h2>
      );

    case "tip":
      return (
        <div
          key={idx}
          className="bg-wk-green/5 border border-wk-green/20 rounded-wkLg p-5 mb-5"
        >
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-wkSm bg-wk-green/10 flex items-center justify-center shrink-0 mt-0.5">
              <Lightbulb className="w-4 h-4 text-wk-green" />
            </div>
            <div>
              {block.title && (
                <h4 className="text-sm font-inter font-semibold text-wk-ink mb-1">
                  {block.title}
                </h4>
              )}
              <p className="text-sm text-wk-meta-grey font-inter leading-relaxed">
                {block.text}
              </p>
            </div>
          </div>
        </div>
      );

    case "warning":
      return (
        <div
          key={idx}
          className="bg-wk-rust/5 border border-wk-rust/15 rounded-wkLg p-5 mb-5"
        >
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-wkSm bg-wk-rust/10 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4 text-wk-rust" />
            </div>
            <div>
              {block.title && (
                <h4 className="text-sm font-inter font-semibold text-wk-ink mb-1">
                  {block.title}
                </h4>
              )}
              <p className="text-sm text-wk-meta-grey font-inter leading-relaxed">
                {block.text}
              </p>
            </div>
          </div>
        </div>
      );

    case "list":
      return (
        <ul key={idx} className="space-y-2.5 mb-6 ml-1">
          {block.items.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-wk-body-grey font-inter leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-wk-green mt-2 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );

    case "step":
      return (
        <div key={idx} className="flex gap-4 mb-6">
          <div className="flex flex-col items-center shrink-0">
            <div className="w-8 h-8 rounded-full bg-wk-ink text-white flex items-center justify-center text-xs font-inter font-semibold">
              {block.number}
            </div>
            {idx < 99 && (
              <div className="w-px flex-1 bg-wk-soft-grey mt-2" />
            )}
          </div>
          <div className="pb-2">
            <h4 className="text-sm font-inter font-semibold text-wk-ink mb-1">
              {block.title}
            </h4>
            <p className="text-sm text-wk-meta-grey font-inter leading-relaxed">
              {block.text}
            </p>
          </div>
        </div>
      );

    case "code":
      return (
        <div key={idx} className="mb-5">
          <div className="bg-wk-ink rounded-wkLg p-4 overflow-x-auto">
            <pre className="text-xs font-mono text-white/80 leading-relaxed whitespace-pre-wrap">
              {block.text}
            </pre>
          </div>
          {block.caption && (
            <p className="text-xs text-wk-meta-grey font-inter mt-2 italic">
              {block.caption}
            </p>
          )}
        </div>
      );

    case "divider":
      return (
        <div key={idx} className="flex items-center gap-3 my-8">
          <div className="flex-1 h-px bg-wk-soft-grey" />
          <Minus className="w-4 h-4 text-wk-soft-grey" />
          <div className="flex-1 h-px bg-wk-soft-grey" />
        </div>
      );

    default:
      return null;
  }
}

/* =====================================================================
   WAS THIS HELPFUL?
   ===================================================================== */

function WasThisHelpful() {
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleFeedback = (val: "up" | "down") => {
    setFeedback(val);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="bg-wk-green/5 border border-wk-green/20 rounded-wkXl p-6 text-center">
        <CheckCircle2 className="w-6 h-6 text-wk-green mx-auto mb-2" />
        <p className="text-sm font-inter font-medium text-wk-ink">
          Thank you for your feedback.
        </p>
        <p className="text-xs text-wk-meta-grey font-inter mt-1">
          {feedback === "up"
            ? "We are glad this article was helpful."
            : "We are sorry this article did not help. We will review it."}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-wk-soft-grey rounded-wkXl p-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-garamond text-base font-semibold text-wk-ink mb-1">
            Was this article helpful?
          </h3>
          <p className="text-xs text-wk-meta-grey font-inter">
            Your feedback helps us improve our documentation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleFeedback("up")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-wkMd border border-wk-soft-grey text-sm font-inter text-wk-ink hover:border-wk-green hover:text-wk-green transition-colors cursor-pointer whitespace-nowrap"
          >
            <ThumbsUp className="w-4 h-4" />
            Yes
          </button>
          <button
            onClick={() => handleFeedback("down")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-wkMd border border-wk-soft-grey text-sm font-inter text-wk-ink hover:border-wk-rust hover:text-wk-rust transition-colors cursor-pointer whitespace-nowrap"
          >
            <ThumbsDown className="w-4 h-4" />
            No
          </button>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   RELATED ARTICLES
   ===================================================================== */

function RelatedArticles({ currentSlug }: { currentSlug: string }) {
  const related = getRelatedHelpArticles(currentSlug, 3);
  if (related.length === 0) return null;

  return (
    <div className="mt-10">
      <h3 className="font-garamond text-lg font-semibold text-wk-ink mb-4">
        Related articles
      </h3>
      <div className="space-y-3">
        {related.map((a) => (
          <Link
            key={a.slug}
            to={`/help/${a.slug}`}
            className="flex items-start gap-3 bg-white rounded-wkLg border border-wk-soft-grey p-4 hover:border-wk-green/25 transition-all duration-200 group"
          >
            <div className="w-8 h-8 rounded-wkSm bg-wk-green/10 flex items-center justify-center text-wk-green shrink-0 mt-0.5 group-hover:bg-wk-green/15 transition-colors">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-inter font-medium text-wk-green uppercase tracking-wider mb-0.5 block">
                {a.category}
              </span>
              <h4 className="text-sm font-inter font-medium text-wk-ink group-hover:text-wk-green transition-colors truncate">
                {a.title}
              </h4>
              <p className="text-xs text-wk-meta-grey font-inter line-clamp-1 mt-0.5">
                {a.excerpt}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* =====================================================================
   ARTICLE PAGE
   ===================================================================== */

export default function HelpArticlePage() {
  const { slug } = useParams<{ slug: string }>();

  // Try CMS first, fall back to static
  const { article: cmsArticle, loading } = usePublicArticle(slug ?? "", "help");
  const staticArticle = getHelpArticleBySlug(slug ?? "");

  const article: HelpArticle | undefined = (() => {
    if (loading) return staticArticle;
    if (cmsArticle) {
      const blocks = (cmsArticle.content?.blocks || []) as HelpBodyBlock[];
      return {
        slug: cmsArticle.slug,
        title: cmsArticle.title,
        excerpt: cmsArticle.excerpt || "",
        category: cmsArticle.category?.name || "Help",
        categorySlug: cmsArticle.category?.slug || "general",
        readTime: cmsArticle.read_time,
        updatedAt: cmsArticle.updated_at
          ? new Date(cmsArticle.updated_at).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })
          : "",
        popular: cmsArticle.is_featured,
        body: blocks,
      };
    }
    return staticArticle;
  })();

  if (!loading && !article) {
    return (
      <div className="min-h-screen bg-wk-paper font-inter">
        <ArticleNav />
        <div className="pt-32 pb-24 text-center">
          <h1 className="font-garamond text-2xl font-semibold text-wk-ink mb-4">Article not found</h1>
          <Link to="/help" className="inline-flex items-center gap-2 px-5 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors">
            <ArrowLeft className="w-4 h-4" />Back to Help Center
          </Link>
        </div>
      </div>
    );
  }

  if (!article) return null;

  return (
    <div className="min-h-screen bg-wk-paper font-inter">
      <ArticleNav />

      {/* Breadcrumbs + Header */}
      <header className="bg-wk-paper border-b border-wk-soft-grey">
        <div className="max-w-3xl mx-auto px-4 md:px-6 pt-8 pb-6">
          <nav className="flex items-center gap-2 text-xs text-wk-meta-grey font-inter mb-6">
            <Link to="/help" className="hover:text-wk-ink transition-colors">Help Center</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/help?category=${article.categorySlug}`} className="hover:text-wk-ink transition-colors">
              {article.category}
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-wk-ink truncate max-w-[180px]">{article.title}</span>
          </nav>

          <span className="text-[11px] font-inter font-medium text-wk-green uppercase tracking-wider mb-3 block">
            {article.category}
          </span>
          <h1 className="font-garamond text-2xl md:text-3xl lg:text-4xl font-semibold text-wk-ink leading-tight mb-4">
            {article.title}
          </h1>
          <p className="text-sm md:text-base text-wk-meta-grey font-inter leading-relaxed max-w-2xl">
            {article.excerpt}
          </p>

          <div className="flex items-center gap-4 mt-5 text-xs text-wk-meta-grey font-inter">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {article.readTime} read
            </span>
            {article.updatedAt && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" />
                Updated {article.updatedAt}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-3xl mx-auto px-4 md:px-6 py-10 md:py-14">
        <article className="mb-12">
          {cmsArticle?.content_html ? (
            <div
              className="
                [&_h2]:font-garamond [&_h2]:text-xl [&_h2]:md:text-2xl [&_h2]:font-semibold [&_h2]:text-wk-ink [&_h2]:leading-tight [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:scroll-mt-24
                [&_h3]:font-garamond [&_h3]:text-lg [&_h3]:md:text-xl [&_h3]:font-semibold [&_h3]:text-wk-ink [&_h3]:mt-8 [&_h3]:mb-3
                [&_p]:text-sm [&_p]:md:text-base [&_p]:text-wk-body-grey [&_p]:leading-[1.75] [&_p]:font-inter [&_p]:mb-5
                [&_ul]:my-5 [&_ul]:md:my-6 [&_ul]:space-y-2.5 [&_ul]:ml-1
                [&_ol]:my-5 [&_ol]:md:my-6 [&_ol]:space-y-2.5 [&_ol]:ml-1 [&_ol]:list-decimal [&_ol]:pl-5
                [&_li]:flex [&_li]:items-start [&_li]:gap-2.5 [&_li]:text-sm [&_li]:text-wk-body-grey [&_li]:font-inter [&_li]:leading-relaxed
                [&_blockquote]:my-8 [&_blockquote]:pl-4 [&_blockquote]:border-l-2 [&_blockquote]:border-wk-soft-grey [&_blockquote]:italic [&_blockquote]:text-metadata-grey
                [&_a]:text-wk-green [&_a]:underline [&_a]:hover:no-underline
                [&_strong]:font-semibold
                [&_em]:italic
                [&_pre]:bg-wk-ink [&_pre]:rounded-wkLg [&_pre]:p-4 [&_pre]:overflow-x-auto [&_pre]:mb-5
                [&_code]:text-xs [&_code]:font-mono [&_code]:text-white/80 [&_code]:leading-relaxed [&_code]:whitespace-pre-wrap
              "
              dangerouslySetInnerHTML={{ __html: cmsArticle.content_html }}
            />
          ) : (
            article.body.map((block, idx) => renderBlock(block, idx))
          )}
        </article>
        <WasThisHelpful />
        <RelatedArticles currentSlug={article.slug} />
      </main>

      {/* Back CTA */}
      <section className="bg-wk-paper-warm border-t border-wk-soft-grey py-10">
        <div className="max-w-3xl mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-garamond text-base font-semibold text-wk-ink mb-1">Still have questions?</h3>
            <p className="text-sm text-wk-meta-grey font-inter">Our support team is here to help.</p>
          </div>
          <Link to="/support" className="inline-flex items-center gap-2 px-5 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap">
            Contact support<ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-wk-paper-warm border-t border-wk-soft-grey">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-wk-green text-lg font-bold">&#9670;</span>
              <span className="font-garamond text-base font-semibold text-wk-ink">EASEL</span>
            </div>
            <div className="flex items-center gap-6">
              <Link to="/about" className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors">About</Link>
              <Link to="/features" className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors">Features</Link>
              <Link to="/pricing" className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors">Pricing</Link>
              <Link to="/blog" className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors">Blog</Link>
              <Link to="/support" className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors">Support</Link>
            </div>
            <p className="text-xs text-wk-meta-grey font-inter">&copy; {new Date().getFullYear()} Easel. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}