import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Menu, Search, X } from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import ThemeToggle from "@/components/feature/ThemeToggle";
import { HELP_ARTICLES, HELP_CATEGORIES, searchHelpArticles } from "./data";

function HelpNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const links = [["Home", "/"], ["Features", "/features"], ["Pricing", "/pricing"], ["Blog", "/blog"], ["Support", "/support"]];
  return (
    <nav className="sticky top-0 z-50 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/92 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex h-16 items-center justify-between md:h-20">
          <SiteLogo />
          <div className="hidden items-center gap-8 md:flex">
            {links.map(([label, href]) => <Link key={href} to={href} className="text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">{label}</Link>)}
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <Link to="/auth?mode=login" className="text-sm font-medium text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Sign in</Link>
            <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">Start free trial <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="flex h-9 w-9 items-center justify-center text-[var(--easel-text)] md:hidden">{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      {mobileOpen && <div className="space-y-3 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)] px-4 py-4 md:hidden">{links.map(([label, href]) => <Link key={href} to={href} onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">{label}</Link>)}</div>}
    </nav>
  );
}

export default function HelpPage() {
  const [query, setQuery] = useState("");
  const articles = useMemo(() => query.trim() ? searchHelpArticles(query).slice(0, 12) : HELP_ARTICLES.filter((article) => article.popular).slice(0, 8), [query]);
  return (
    <>
      <SiteMeta pageTitle="Help Center" pageDescription="Browse Easel guides, setup notes, and product answers." />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <HelpNav />
        <section className="relative overflow-hidden py-20 md:py-28">
          <div className="absolute left-1/2 top-0 h-96 w-[720px] -translate-x-1/2 rounded-full bg-[var(--easel-accent-glow)] blur-3xl" />
          <div className="relative mx-auto max-w-4xl px-4 text-center md:px-6">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.25)] bg-[var(--easel-accent-dim)] px-3 py-1.5"><BookOpen className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" /><span className="text-xs font-medium text-[var(--easel-accent-label)]">Help Center</span></div>
            <h1 className="mb-4 font-garamond text-4xl font-semibold leading-tight md:text-5xl">What can we help you <span className="text-[var(--easel-accent-label)]">find today?</span></h1>
            <p className="mx-auto mb-10 max-w-lg text-base text-[var(--easel-text-muted)] md:text-lg">Browse guides, common questions, and best practices, or search everything at once.</p>
            <div className="relative mx-auto max-w-xl"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--easel-text-muted)]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles, topics, or keywords..." className="w-full rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-4 pl-12 pr-12 text-sm text-[var(--easel-text)] outline-none placeholder:text-[var(--easel-text-faint)] focus:border-[var(--easel-accent)]" />{query && <button onClick={() => setQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--easel-text-muted)]"><X className="h-4 w-4" /></button>}</div>
          </div>
        </section>
        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mb-10"><span className="wk-label mb-3 block">Categories</span><h2 className="font-garamond text-2xl font-semibold md:text-3xl">Browse by topic</h2></div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">{HELP_CATEGORIES.map((category) => <div key={category.slug} className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg)] p-6"><h3 className="mb-2 font-garamond text-lg font-semibold">{category.name}</h3><p className="mb-4 text-sm leading-relaxed text-[var(--easel-text-muted)]">{category.description}</p><span className="text-[11px] text-[var(--easel-text-muted)]">{category.articleCount} articles</span></div>)}</div>
          </div>
        </section>
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-5xl px-4 md:px-6">
            <div className="mb-10"><span className="wk-label mb-3 block">{query ? "Search results" : "Popular articles"}</span><h2 className="font-garamond text-2xl font-semibold md:text-3xl">{query ? `${articles.length} result${articles.length === 1 ? "" : "s"}` : "Start here"}</h2></div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{articles.map((article) => <Link key={article.slug} to={`/help/${article.slug}`} className="group block rounded-xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 transition-all hover:border-[rgba(142,228,186,0.28)] hover:bg-[var(--easel-bg-raised)]"><div className="mb-2 flex items-center gap-2"><span className="rounded-full bg-[var(--easel-accent-dim)] px-2 py-0.5 text-[11px] font-semibold text-[var(--easel-accent-label)]">{article.category}</span><span className="text-[11px] text-[var(--easel-text-muted)]">{article.readTime}</span></div><h3 className="mb-2 font-garamond text-lg font-semibold group-hover:text-[var(--easel-accent-label)]">{article.title}</h3><p className="text-sm leading-relaxed text-[var(--easel-text-muted)]">{article.excerpt}</p></Link>)}</div>
          </div>
        </section>
        <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16"><div className="mx-auto max-w-3xl px-4 text-center md:px-6"><h2 className="mb-3 font-garamond text-3xl font-semibold">Still stuck?</h2><p className="mb-6 text-sm text-[var(--easel-text-muted)]">Send us a note and we will help you get unstuck.</p><Link to="/support" className="inline-flex items-center gap-2 rounded-lg bg-[var(--easel-accent)] px-5 py-3 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">Contact support <ArrowRight className="h-4 w-4" /></Link></div></section>
      </div>
    </>
  );
}
