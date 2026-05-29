import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Mail,
  Menu,
  MessageSquare,
  X,
  Zap,
} from "lucide-react";
import ScrollReveal from "@/components/feature/ScrollReveal";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import ThemeToggle from "@/components/feature/ThemeToggle";
import AutoSuggestFAQ from "./components/AutoSuggestFAQ";

function SupportNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [["Home", "/"], ["About", "/about"], ["Features", "/features"], ["Pricing", "/pricing"], ["Blog", "/blog"]];

  return (
    <nav className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/92 shadow-[var(--easel-shadow-sm)] backdrop-blur-xl" : "bg-transparent"}`}>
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
          <button onClick={() => setMobileOpen(!mobileOpen)} className="flex h-9 w-9 items-center justify-center text-[var(--easel-text)] md:hidden">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="space-y-3 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)] px-4 py-4 md:hidden">
          {links.map(([label, href]) => <Link key={href} to={href} onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">{label}</Link>)}
          <div className="flex flex-col gap-2 border-t border-[var(--easel-border)] pt-2">
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-[var(--easel-text)]">Sign in</Link>
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)]">Start free trial <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
      )}
    </nav>
  );
}

function SupportHero() {
  return (
    <section className="relative flex min-h-[60vh] items-end overflow-hidden bg-[var(--easel-bg)] md:min-h-[70vh]">
      <div className="absolute inset-0">
        <img src="https://readdy.ai/api/search-image?query=A%20clean%20modern%20customer%20service%20desk%20with%20dual%20computer%20monitors%20displaying%20support%20ticket%20software%20mechanical%20keyboard%20wireless%20mouse%20coffee%20mug%20small%20potted%20succulent%20white%20desk%20surface%20organized%20workspace%20bright%20ambient%20office%20lighting&width=1600&height=900&seq=support-hero-real-v1&orientation=landscape" alt="Clean support workspace" className="h-full w-full object-cover object-center opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--easel-bg)] via-[color-mix(in_srgb,var(--easel-bg)_78%,transparent)] to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--easel-bg)]/85 via-transparent to-[var(--easel-bg)]/40" />
      </div>
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-32 md:px-6 md:pb-24">
        <Link to="/" className="mb-8 inline-flex items-center gap-1.5 text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </Link>
        <div className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.3)] bg-[var(--easel-accent-dim)] px-3 py-1.5">
            <HelpCircle className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
            <span className="text-xs font-medium tracking-wide text-[var(--easel-accent-label)]">Support Center</span>
          </div>
          <h1 className="mb-6 font-garamond text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--easel-text)] md:text-5xl lg:text-6xl">How can we<br /><span className="text-[var(--easel-accent-label)]">help you today?</span></h1>
          <p className="max-w-lg text-base leading-relaxed text-[var(--easel-text-muted)] md:text-lg">Troubleshooting an export? Billing question? Want to share feedback? Our team reads every message.</p>
        </div>
      </div>
    </section>
  );
}

function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [subjectValue, setSubjectValue] = useState("");
  const [messageValue, setMessageValue] = useState("");
  const [autoSuggestDismissed, setAutoSuggestDismissed] = useState(false);
  const [autoSuggestResolved, setAutoSuggestResolved] = useState(false);
  const searchQuery = useMemo(() => `${subjectValue} ${messageValue}`.trim(), [subjectValue, messageValue]);
  const showAutoSuggest = !autoSuggestDismissed && !autoSuggestResolved && searchQuery.length > 10;
  const subjects = ["General inquiry", "Billing & subscriptions", "Technical issue", "Feature request", "Account access", "Bug report", "Partnership", "Something else"];

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[rgba(142,228,186,0.3)] bg-[var(--easel-accent-dim)] p-8 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-10 w-10 text-[var(--easel-accent-label)]" />
        <h3 className="mb-2 font-garamond text-2xl font-semibold text-[var(--easel-text)]">Message received</h3>
        <p className="text-sm text-[var(--easel-text-muted)]">We will get back to you soon.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6 md:p-8">
      <h2 className="mb-2 font-garamond text-2xl font-semibold">Contact support</h2>
      <p className="mb-6 text-sm text-[var(--easel-text-muted)]">Tell us what is happening and we will route it to the right person.</p>
      {showAutoSuggest && <div className="mb-5"><AutoSuggestFAQ query={searchQuery} onDismiss={() => setAutoSuggestDismissed(true)} onResolved={() => setAutoSuggestResolved(true)} /></div>}
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }}>
        <label className="block"><span className="mb-2 block text-sm font-medium">Subject</span><select value={subjectValue} onChange={(e) => setSubjectValue(e.target.value)} required className="w-full rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-3 py-2.5 text-sm text-[var(--easel-text)] outline-none focus:border-[var(--easel-accent)]"><option value="">Select a topic</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="block"><span className="mb-2 block text-sm font-medium">Message</span><textarea value={messageValue} onChange={(e) => setMessageValue(e.target.value)} required rows={7} maxLength={500} placeholder="Describe the issue, request, or idea..." className="w-full resize-y rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-3 py-2.5 text-sm text-[var(--easel-text)] outline-none placeholder:text-[var(--easel-text-faint)] focus:border-[var(--easel-accent)]" /></label>
        <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[var(--easel-accent)] px-5 py-3 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">Send message <ArrowRight className="h-4 w-4" /></button>
      </form>
    </div>
  );
}

export default function SupportPage() {
  return (
    <>
      <SiteMeta pageTitle="Support" pageDescription="Get help with Easel. Contact support, browse help resources, and troubleshoot issues." />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <SupportNav />
        <SupportHero />
        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-12 md:py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 md:grid-cols-3 md:px-6">
            {[
              [<Clock className="h-5 w-5" />, "Average reply", "Under 24 hours on business days."],
              [<BookOpen className="h-5 w-5" />, "Help center", "Guides for exports, billing, teams, and setup."],
              [<Mail className="h-5 w-5" />, "Email", "hello@easelmode.com"],
            ].map(([icon, title, body]) => <div key={title as string} className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg)] p-6"><div className="mb-4 text-[var(--easel-accent-label)]">{icon}</div><h3 className="mb-2 font-garamond text-lg font-semibold">{title}</h3><p className="text-sm text-[var(--easel-text-muted)]">{body}</p></div>)}
          </div>
        </section>
        <section className="py-16 md:py-24">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 md:grid-cols-[1fr_1.1fr] md:px-6">
            <ScrollReveal><div><span className="wk-label mb-3 block">Write to us</span><h2 className="mb-4 font-garamond text-3xl font-semibold">We are here to help.</h2><p className="text-sm leading-relaxed text-[var(--easel-text-muted)]">Use the form and we will help with account access, billing, technical problems, or feedback.</p><Link to="/help" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--easel-accent-label)]">Browse help articles <ArrowRight className="h-4 w-4" /></Link></div></ScrollReveal>
            <ScrollReveal delay={100}><ContactForm /></ScrollReveal>
          </div>
        </section>
        <section className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-16 md:py-24">
          <div className="mx-auto max-w-5xl px-4 text-center md:px-6"><Zap className="mx-auto mb-4 h-6 w-6 text-[var(--easel-accent-label)]" /><h2 className="mb-3 font-garamond text-3xl font-semibold">Need faster help?</h2><p className="mx-auto max-w-xl text-sm text-[var(--easel-text-muted)]">Paid workspaces get priority support from inside the studio.</p></div>
        </section>
      </div>
    </>
  );
}
