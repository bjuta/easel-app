import { useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ArrowRight,
  Lightbulb,
  HelpCircle,
  X,
  Sparkles,
} from "lucide-react";
import {
  searchHelpArticles,
  type HelpArticle,
  type HelpBodyBlock,
} from "@/pages/help/data";

/* =====================================================================
   AUTO-SUGGEST FAQ
   Searches help articles in real-time as the user types their question.
   Shows expandable previews with relevant body excerpts.
   Lets the user mark their question as answered to skip the form.
   ===================================================================== */

interface AutoSuggestFAQProps {
  query: string;
  onResolved: (articleSlug?: string, articleTitle?: string) => void;
  onDismiss: () => void;
  minQueryLength?: number;
  maxResults?: number;
}

function findRelevantExcerpt(
  article: HelpArticle,
  query: string
): { text: string; blockType: string } | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  // Priority: tips/warnings first (they usually contain direct answers)
  // then steps, then headings, then paragraphs, then list items
  const scoredBlocks = article.body.map((block, idx) => {
    let score = 0;
    let text = "";

    switch (block.type) {
      case "paragraph":
        text = block.text;
        score = text.toLowerCase().includes(q) ? 3 : 0;
        break;
      case "heading":
        text = block.text;
        score = text.toLowerCase().includes(q) ? 5 : 0;
        break;
      case "tip":
        text = `${block.title ?? ""} ${block.text}`;
        score = text.toLowerCase().includes(q) ? 8 : 2;
        break;
      case "warning":
        text = `${block.title ?? ""} ${block.text}`;
        score = text.toLowerCase().includes(q) ? 8 : 2;
        break;
      case "step":
        text = `${block.title} ${block.text}`;
        score = text.toLowerCase().includes(q) ? 6 : 1;
        break;
      case "list":
        text = block.items.join(" ");
        score = text.toLowerCase().includes(q) ? 4 : 0;
        break;
      case "code":
        text = block.text;
        score = text.toLowerCase().includes(q) ? 2 : 0;
        break;
      default:
        return { idx, score: 0, text: "", type: block.type };
    }

    return { idx, score, text, type: block.type };
  });

  scoredBlocks.sort((a, b) => b.score - a.score);
  const best = scoredBlocks.find((b) => b.score > 0);
  if (!best || !best.text) return null;

  // Truncate long excerpts
  const maxLen = 280;
  let excerpt = best.text;
  if (excerpt.length > maxLen) {
    // Try to break at a sentence boundary
    const sentenceEnd = excerpt.slice(0, maxLen).lastIndexOf(".");
    if (sentenceEnd > maxLen * 0.6) {
      excerpt = excerpt.slice(0, sentenceEnd + 1);
    } else {
      excerpt = excerpt.slice(0, maxLen).trimEnd() + "…";
    }
  }

  return { text: excerpt, blockType: best.type };
}

function getBlockTypeLabel(type: string): string {
  switch (type) {
    case "tip":
      return "Tip";
    case "warning":
      return "Important";
    case "step":
      return "Step";
    case "heading":
      return "Section";
    case "list":
      return "List";
    case "code":
      return "Code";
    default:
      return "Answer";
  }
}

function getBlockTypeIcon(type: string) {
  switch (type) {
    case "tip":
      return <Lightbulb className="w-3.5 h-3.5 text-wk-gold" />;
    case "warning":
      return <HelpCircle className="w-3.5 h-3.5 text-wk-rust" />;
    case "step":
      return <Sparkles className="w-3.5 h-3.5 text-wk-green" />;
    default:
      return <BookOpen className="w-3.5 h-3.5 text-wk-green" />;
  }
}

export default function AutoSuggestFAQ({
  query,
  onResolved,
  onDismiss,
  minQueryLength = 4,
  maxResults = 4,
}: AutoSuggestFAQProps) {
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [resolvedSlug, setResolvedSlug] = useState<string | null>(null);

  const results = useMemo(() => {
    if (!query || query.trim().length < minQueryLength) return [];
    return searchHelpArticles(query).slice(0, maxResults);
  }, [query, minQueryLength, maxResults]);

  const toggleExpand = useCallback((slug: string) => {
    setExpandedSlug((prev) => (prev === slug ? null : slug));
  }, []);

  const handleResolved = (slug: string) => {
    const article = results.find((r) => r.slug === slug);
    setResolvedSlug(slug);
    setTimeout(() => {
      onResolved(slug, article?.title);
    }, 800);
  };

  if (!query || query.trim().length < minQueryLength) return null;
  if (results.length === 0) return null;

  return (
    <div className="bg-wk-green/5 border border-wk-green/15 rounded-wkXl p-5 md:p-6 mb-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-wkSm bg-wk-green/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-wk-green" />
          </div>
          <div>
            <h3 className="text-sm font-inter font-semibold text-wk-ink">
              We found {results.length} relevant article{results.length > 1 ? "s" : ""}
            </h3>
            <p className="text-xs text-wk-meta-grey font-inter mt-0.5">
              Based on what you typed — take a look before sending a message
            </p>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="shrink-0 w-7 h-7 flex items-center justify-center rounded-full hover:bg-wk-soft-grey/60 transition-colors cursor-pointer text-wk-meta-grey"
          aria-label="Dismiss suggestions"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Results */}
      <div className="space-y-3">
        {results.map((article) => {
          const isExpanded = expandedSlug === article.slug;
          const isResolved = resolvedSlug === article.slug;
          const excerpt = findRelevantExcerpt(article, query);

          return (
            <div
              key={article.slug}
              className={`bg-white rounded-wkLg border transition-all duration-200 overflow-hidden ${
                isResolved
                  ? "border-wk-green/40"
                  : isExpanded
                    ? "border-wk-green/25 shadow-wkSm"
                    : "border-wk-soft-grey hover:border-wk-green/20"
              }`}
            >
              {/* Article header row */}
              <button
                onClick={() => toggleExpand(article.slug)}
                className="w-full flex items-start justify-between gap-3 p-4 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="text-[11px] font-inter font-medium text-wk-green uppercase tracking-wider mb-1 block">
                    {article.category}
                  </span>
                  <h4 className="text-sm font-inter font-medium text-wk-ink leading-snug">
                    {article.title}
                  </h4>
                  <p className="text-xs text-wk-meta-grey font-inter mt-1 line-clamp-2">
                    {article.excerpt}
                  </p>
                </div>
                <div className="shrink-0 mt-0.5">
                  {isResolved ? (
                    <CheckCircle2 className="w-5 h-5 text-wk-green" />
                  ) : isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-wk-meta-grey" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-wk-meta-grey" />
                  )}
                </div>
              </button>

              {/* Expanded content */}
              {isExpanded && !isResolved && (
                <div className="px-4 pb-4 border-t border-wk-soft-grey/60 pt-3">
                  {excerpt && (
                    <div className="mb-3">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        {getBlockTypeIcon(excerpt.blockType)}
                        <span className="text-[11px] font-inter font-medium text-wk-meta-grey uppercase tracking-wider">
                          {getBlockTypeLabel(excerpt.blockType)}
                        </span>
                      </div>
                      <p className="text-sm text-wk-body-grey font-inter leading-relaxed bg-wk-paper rounded-wkMd p-3">
                        {excerpt.text}
                      </p>
                    </div>
                  )}

                  {/* Quick answer preview from body — first paragraph or tip */}
                  <div className="space-y-2 mb-4">
                    {article.body
                      .filter(
                        (b): b is HelpBodyBlock & { type: "paragraph" | "tip" | "warning" | "step" } =>
                          ["paragraph", "tip", "warning", "step"].includes(b.type)
                      )
                      .slice(0, 2)
                      .map((block, i) => {
                        let text = "";
                        if (block.type === "paragraph") text = block.text;
                        else if (block.type === "tip" || block.type === "warning")
                          text = `${block.title ? block.title + ": " : ""}${block.text}`;
                        else if (block.type === "step")
                          text = `${block.number}. ${block.title}: ${block.text}`;

                        // Highlight matching terms
                        const q = query.toLowerCase().trim();
                        const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));

                        return (
                          <p key={i} className="text-xs text-wk-meta-grey font-inter leading-relaxed">
                            {parts.map((part, pi) =>
                              part.toLowerCase() === q ? (
                                <mark
                                  key={pi}
                                  className="bg-wk-green/15 text-wk-ink rounded-sm px-0.5"
                                >
                                  {part}
                                </mark>
                              ) : (
                                <span key={pi}>{part}</span>
                              )
                            )}
                          </p>
                        );
                      })}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      onClick={() => handleResolved(article.slug)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-wk-green text-wk-ink rounded-wkMd text-xs font-inter font-medium hover:bg-wk-green/80 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      This answered my question
                    </button>
                    <Link
                      to={`/help/${article.slug}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-wk-soft-grey text-wk-ink rounded-wkMd text-xs font-inter font-medium hover:border-wk-green/30 hover:text-wk-green transition-colors whitespace-nowrap"
                    >
                      Read full article
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}

              {/* Resolved state */}
              {isResolved && (
                <div className="px-4 pb-4 border-t border-wk-green/20 pt-3">
                  <div className="flex items-center gap-2 text-wk-green">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-sm font-inter font-medium">
                      Glad we could help!
                    </span>
                  </div>
                  <p className="text-xs text-wk-meta-grey font-inter mt-1">
                    No ticket was created. You can still{" "}
                    <button
                      onClick={() => {
                        setResolvedSlug(null);
                        setExpandedSlug(article.slug);
                      }}
                      className="underline hover:text-wk-ink cursor-pointer"
                    >
                      open this article
                    </button>{" "}
                    again if needed.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer actions */}
      {resolvedSlug === null && (
        <div className="mt-4 pt-3 border-t border-wk-green/10 flex items-center justify-between">
          <p className="text-xs text-wk-meta-grey font-inter">
            None of these match your issue?
          </p>
          <button
            onClick={onDismiss}
            className="text-xs font-inter font-medium text-wk-ink hover:text-wk-green transition-colors cursor-pointer underline"
          >
            Continue with the form below
          </button>
        </div>
      )}
    </div>
  );
}