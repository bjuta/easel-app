import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  BookOpen,
  TrendingDown,
  Sparkles,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LoadingSpinner } from "./AdminComponents";

/* =====================================================================
   AVOIDED TICKETS WIDGET
   Shows support tickets that were deflected by the auto-suggest FAQ.
   ===================================================================== */

interface AvoidedTicket {
  id: number;
  query_text: string | null;
  resolved_article_slug: string | null;
  resolved_article_title: string | null;
  subject: string | null;
  created_at: string;
}

interface DailyCount {
  date: string;
  count: number;
}

interface TopArticle {
  slug: string | null;
  title: string | null;
  count: number;
}

export default function AvoidedTicketsWidget() {
  const [data, setData] = useState<AvoidedTicket[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const { data: rows, error: err } = await supabase
          .from("support_avoided_tickets")
          .select("id, query_text, resolved_article_slug, resolved_article_title, subject, created_at")
          .order("created_at", { ascending: false })
          .limit(200);

        if (cancelled) return;
        if (err) throw err;
        setData(rows || []);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
          setData([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 7);
    const startOfMonth = new Date(startOfToday);
    startOfMonth.setDate(startOfMonth.getDate() - 30);

    const todayCount = data.filter(
      (d) => new Date(d.created_at) >= startOfToday
    ).length;
    const weekCount = data.filter(
      (d) => new Date(d.created_at) >= startOfWeek
    ).length;
    const monthCount = data.filter(
      (d) => new Date(d.created_at) >= startOfMonth
    ).length;
    const totalCount = data.length;

    // Daily counts for last 7 days
    const daily: DailyCount[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const count = data.filter(
        (r) =>
          new Date(r.created_at) >= d && new Date(r.created_at) < next
      ).length;
      daily.push({
        date: d.toLocaleDateString(undefined, { weekday: "short" }),
        count,
      });
    }

    // Top articles
    const articleMap = new Map<string, TopArticle>();
    data.forEach((r) => {
      const slug = r.resolved_article_slug;
      if (!slug) return;
      const existing = articleMap.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        articleMap.set(slug, {
          slug,
          title: r.resolved_article_title,
          count: 1,
        });
      }
    });
    const topArticles = Array.from(articleMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Recent entries (last 5)
    const recent = data.slice(0, 5);

    return {
      todayCount,
      weekCount,
      monthCount,
      totalCount,
      daily,
      topArticles,
      recent,
    };
  }, [data]);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-6">
        <LoadingSpinner text="Loading deflection stats..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-6 text-center">
        <ShieldCheck className="w-6 h-6 text-metadata-grey mx-auto mb-2" />
        <p className="text-xs font-inter text-metadata-grey">{error}</p>
      </div>
    );
  }

  if (!stats || stats.totalCount === 0) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-6 text-center">
        <Sparkles className="w-6 h-6 text-wk-green mx-auto mb-2" />
        <p className="text-xs font-inter font-medium text-ink-black mb-1">
          No deflected tickets yet
        </p>
        <p className="text-[10px] font-inter text-metadata-grey">
          When visitors find answers via auto-suggest, they will appear here.
        </p>
      </div>
    );
  }

  const maxDaily = Math.max(...stats.daily.map((d) => d.count), 1);

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-soft-grey/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-wk-green/10 flex items-center justify-center">
            <TrendingDown className="w-3.5 h-3.5 text-wk-green" />
          </div>
          <div>
            <h3 className="text-sm font-inter font-semibold text-ink-black leading-tight">
              Auto-suggest deflections
            </h3>
            <p className="text-[10px] font-inter text-metadata-grey">
              Tickets avoided because help articles resolved the issue
            </p>
          </div>
        </div>
        <Link
          to="/studio/admin/support-tickets"
          className="inline-flex items-center gap-1 text-[10px] font-inter font-medium text-wk-green hover:text-wk-ink transition-colors whitespace-nowrap"
        >
          View tickets
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="p-5 space-y-6">
        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatPill label="Today" value={stats.todayCount} />
          <StatPill label="This week" value={stats.weekCount} />
          <StatPill label="This month" value={stats.monthCount} />
          <StatPill label="All time" value={stats.totalCount} />
        </div>

        {/* Mini bar chart for last 7 days */}
        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <BarChart3 className="w-3.5 h-3.5 text-metadata-grey" />
            <span className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider">
              Last 7 days
            </span>
          </div>
          <div className="flex items-end gap-2 h-20">
            {stats.daily.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-wk-green/20 rounded-sm relative group"
                  style={{
                    height: `${(d.count / maxDaily) * 100}%`,
                    minHeight: d.count > 0 ? "4px" : "0px",
                  }}
                >
                  {d.count > 0 && (
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-wk-green rounded-sm"
                      style={{
                        height: "100%",
                      }}
                    />
                  )}
                </div>
                <span className="text-[9px] font-inter text-metadata-grey">{d.date}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top articles */}
        {stats.topArticles.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <BookOpen className="w-3.5 h-3.5 text-metadata-grey" />
              <span className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider">
                Top resolving articles
              </span>
            </div>
            <div className="space-y-2">
              {stats.topArticles.map((article) => (
                <div
                  key={article.slug}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-paper/60 hover:bg-paper transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-inter text-ink-black truncate">
                      {article.title || article.slug}
                    </p>
                    <p className="text-[10px] font-inter text-metadata-grey">
                      {article.count} deflection{article.count > 1 ? "s" : ""}
                    </p>
                  </div>
                  <span className="text-xs font-inter font-semibold text-wk-green shrink-0">
                    {Math.round((article.count / stats.totalCount) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent */}
        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-metadata-grey" />
            <span className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider">
              Recent deflections
            </span>
          </div>
          <div className="space-y-2">
            {stats.recent.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2 px-3 py-2 rounded-lg bg-paper/40"
              >
                <div className="w-5 h-5 rounded-full bg-wk-green/10 flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-3 h-3 text-wk-green" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-inter text-ink-black truncate">
                    {item.resolved_article_title || "Unknown article"}
                  </p>
                  <p className="text-[10px] font-inter text-metadata-grey mt-0.5">
                    {item.query_text
                      ? `"${item.query_text.slice(0, 60)}${
                          item.query_text.length > 60 ? "…" : ""
                        }"`
                      : "No query text"}
                  </p>
                  <p className="text-[9px] font-inter text-soft-grey mt-0.5">
                    {timeAgo(item.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center px-3 py-2.5 rounded-lg bg-paper/50 border border-soft-grey/40">
      <p className="text-lg font-inter font-bold text-ink-black">{value}</p>
      <p className="text-[10px] font-inter text-metadata-grey mt-0.5">{label}</p>
    </div>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}