import { Link } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import {
  ArrowRight,
  Menu,
  X,
  MessageSquare,
  Clock,
  BookOpen,
  Mail,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Zap,
  HelpCircle,
  Users,
  FileText,
} from "lucide-react";
import ScrollReveal from "@/components/feature/ScrollReveal";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import { supabase } from "@/lib/supabase";
import AutoSuggestFAQ from "./components/AutoSuggestFAQ";

/* =====================================================================
   SUPPORT NAV
   ===================================================================== */

function SupportNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-wk-paper/95 backdrop-blur-md border-b border-wk-soft-grey shadow-wkSm"
          : "bg-transparent"
      }`}
    >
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
              to="/about"
              className="text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              About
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
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-inter text-wk-meta-grey hover:text-wk-ink transition-colors py-2"
          >
            About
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
   HERO
   ===================================================================== */

function SupportHero() {
  return (
    <section className="relative min-h-[60vh] md:min-h-[70vh] flex items-end overflow-hidden bg-wk-ink">
      <div className="absolute inset-0">
        <img
          src="https://readdy.ai/api/search-image?query=A%20clean%20modern%20customer%20service%20desk%20with%20dual%20computer%20monitors%20displaying%20support%20ticket%20software%20mechanical%20keyboard%20wireless%20mouse%20coffee%20mug%20small%20potted%20succulent%20white%20desk%20surface%20organized%20workspace%20bright%20ambient%20office%20lighting&width=1600&height=900&seq=support-hero-real-v1&orientation=landscape"
          alt="Clean modern customer service desk with dual monitors displaying support software, keyboard, and coffee mug"
          className="w-full h-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-wk-ink via-wk-ink/70 to-wk-ink/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-wk-ink/80 via-transparent to-wk-ink/40" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 md:px-6 w-full pt-32 pb-16 md:pb-24">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-white/80 transition-colors mb-8 font-inter"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </Link>

        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-wk-green/15 border border-wk-green/30 mb-6">
            <HelpCircle className="w-3.5 h-3.5 text-wk-green" />
            <span className="text-xs font-inter font-medium text-wk-green tracking-wide">
              Support Center
            </span>
          </div>

          <h1 className="font-garamond text-4xl md:text-5xl lg:text-6xl font-semibold text-white leading-[1.08] tracking-tight mb-6">
            How can we
            <br />
            <span className="text-wk-green">help you today?</span>
          </h1>

          <p className="text-base md:text-lg text-white/60 leading-relaxed max-w-lg font-inter">
            Troubleshooting an export? Billing question? Want to share feedback? Our team reads every message and replies as fast as we can.
          </p>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   CONTACT FORM
   ===================================================================== */

function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const [subjectValue, setSubjectValue] = useState("");
  const [messageValue, setMessageValue] = useState("");
  const [autoSuggestDismissed, setAutoSuggestDismissed] = useState(false);
  const [autoSuggestResolved, setAutoSuggestResolved] = useState(false);
  const maxChars = 500;

  const subjects = [
    "General inquiry",
    "Billing & subscriptions",
    "Technical issue",
    "Feature request",
    "Account access",
    "Bug report",
    "Partnership",
    "Something else",
  ];

  // Build search query from subject + message for auto-suggest
  const searchQuery = useMemo(() => {
    // If subject is a known topic, map to better search terms
    const subjectBoost: Record<string, string> = {
      "Billing & subscriptions": "billing upgrade downgrade cancel invoice refund plan seat",
      "Technical issue": "export error timeout failed browser canvas rendering glitch bug",
      "Feature request": "feature request idea suggestion improvement new",
      "Account access": "login password reset forgot account access sign in auth",
      "Bug report": "bug issue glitch broken not working error crash",
    };
    const boosted = subjectBoost[subjectValue] ?? subjectValue;
    return `${boosted} ${messageValue}`.trim();
  }, [subjectValue, messageValue]);

  const showAutoSuggest =
    !autoSuggestDismissed &&
    !autoSuggestResolved &&
    (subjectValue || messageValue.trim().length >= 4);

  const handleAutoSuggestResolved = async (slug?: string, title?: string) => {
    setAutoSuggestResolved(true);
    // Log avoided ticket to Supabase
    try {
      await supabase.from("support_avoided_tickets").insert({
        query_text: searchQuery.slice(0, 500),
        resolved_article_slug: slug || null,
        resolved_article_title: title || null,
        subject: subjectValue || null,
        source: "website",
      });
    } catch (err) {
      // Silently fail — user experience shouldn't break if logging fails
      console.error("Avoided ticket log failed:", err);
    }
  };

  const handleAutoSuggestDismiss = () => {
    setAutoSuggestDismissed(true);
  };

  return (
    <section className="bg-wk-paper py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
          {/* Form */}
          <div className="lg:col-span-3">
            <ScrollReveal>
              <span className="wk-label mb-3 block">Get in touch</span>
              <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mb-2">
                Send us a message
              </h2>
              <p className="text-sm text-wk-meta-grey font-inter mb-8">
                Fill out the form below and we will get back to you within 24 hours.
              </p>
            </ScrollReveal>

            {autoSuggestResolved ? (
              <ScrollReveal delay={100}>
                <div className="bg-wk-green/5 border border-wk-green/20 rounded-wkXl p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-wk-green/10 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-6 h-6 text-wk-green" />
                  </div>
                  <h3 className="font-garamond text-xl font-semibold text-wk-ink mb-2">
                    We answered your question
                  </h3>
                  <p className="text-sm text-wk-meta-grey font-inter max-w-sm mx-auto mb-6">
                    Glad the help article solved it. No ticket was created. If you still need assistance, you can send a message below.
                  </p>
                  <button
                    onClick={() => {
                      setAutoSuggestResolved(false);
                      setAutoSuggestDismissed(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
                  >
                    I still need help
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </ScrollReveal>
            ) : submitted ? (
              <ScrollReveal delay={100}>
                <div className="bg-white rounded-wkXl border border-wk-green/30 p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-wk-green/10 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-6 h-6 text-wk-green" />
                  </div>
                  <h3 className="font-garamond text-xl font-semibold text-wk-ink mb-2">
                    Message sent
                  </h3>
                  <p className="text-sm text-wk-meta-grey font-inter max-w-sm mx-auto mb-6">
                    Thank you for reaching out. We have received your message and
                    will respond as soon as possible.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setSubjectValue("");
                      setMessageValue("");
                      setCharCount(0);
                      setAutoSuggestDismissed(false);
                      setAutoSuggestResolved(false);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap"
                  >
                    Send another message
                  </button>
                </div>
              </ScrollReveal>
            ) : (
              <ScrollReveal delay={100}>
                <form
                  data-readdy-form
                  id="contact-form"
                  action="https://readdy.ai/api/form/d8aculnlrku68v2ukp2g"
                  method="POST"
                  className="bg-white rounded-wkXl border border-wk-soft-grey p-6 md:p-8"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const formData = new FormData(form);
                    const data = new URLSearchParams();
                    formData.forEach((value, key) => {
                      data.append(key, value as string);
                    });

                    // Also save to Supabase for in-app tracking
                    const name = formData.get("name") as string;
                    const email = formData.get("email") as string;
                    const subject = formData.get("subject") as string;
                    const message = formData.get("message") as string;

                    const priority = subject?.includes("Technical") || subject?.includes("Bug")
                      ? "high" : "normal";

                    try {
                      await supabase.from("support_tickets").insert({
                        name,
                        email,
                        subject: subject || "General inquiry",
                        message,
                        priority,
                        status: "open",
                        source: "website",
                      });
                    } catch (err) {
                      // Silently fail — form still submits to Readdy
                      console.error("Ticket sync failed:", err);
                    }

                    try {
                      await fetch(form.action, {
                        method: "POST",
                        body: data,
                        headers: {
                          "Content-Type": "application/x-www-form-urlencoded",
                        },
                      });
                    } catch (err) {
                      console.error("Form submit failed:", err);
                    }

                    setSubmitted(true);
                  }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
                    <div>
                      <label
                        htmlFor="name"
                        className="block text-xs font-inter font-medium text-wk-ink mb-1.5"
                      >
                        Full name
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        placeholder="Your name"
                        className="w-full px-3 py-2.5 rounded-wkMd border border-wk-soft-grey bg-wk-paper text-sm font-inter text-wk-ink focus:outline-none focus:border-wk-green transition-colors"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-inter font-medium text-wk-ink mb-1.5"
                      >
                        Email address
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        required
                        placeholder="you@company.com"
                        className="w-full px-3 py-2.5 rounded-wkMd border border-wk-soft-grey bg-wk-paper text-sm font-inter text-wk-ink focus:outline-none focus:border-wk-green transition-colors"
                      />
                    </div>
                  </div>

                  <div className="mb-5">
                    <label
                      htmlFor="subject"
                      className="block text-xs font-inter font-medium text-wk-ink mb-1.5"
                    >
                      What is this about?
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      required
                      value={subjectValue}
                      onChange={(e) => {
                        setSubjectValue(e.target.value);
                        setAutoSuggestDismissed(false);
                      }}
                      className="w-full px-3 py-2.5 rounded-wkMd border border-wk-soft-grey bg-wk-paper text-sm font-inter text-wk-ink focus:outline-none focus:border-wk-green transition-colors appearance-none"
                      style={{ backgroundImage: "none" }}
                    >
                      <option value="" disabled>
                        Select a topic
                      </option>
                      {subjects.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Auto-suggest FAQ — appears as user types */}
                  {showAutoSuggest && (
                    <AutoSuggestFAQ
                      query={searchQuery}
                      onResolved={handleAutoSuggestResolved}
                      onDismiss={handleAutoSuggestDismiss}
                      minQueryLength={4}
                      maxResults={4}
                    />
                  )}

                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="message"
                        className="text-xs font-inter font-medium text-wk-ink"
                      >
                        Message
                      </label>
                      <span
                        className={`text-[11px] font-inter ${
                          charCount > maxChars
                            ? "text-wk-rust"
                            : "text-wk-meta-grey"
                        }`}
                      >
                        {charCount}/{maxChars}
                      </span>
                    </div>
                    <textarea
                      id="message"
                      name="message"
                      required
                      rows={5}
                      maxLength={maxChars}
                      value={messageValue}
                      placeholder="Tell us what you need help with..."
                      onChange={(e) => {
                        setMessageValue(e.target.value);
                        setCharCount(e.target.value.length);
                        if (!autoSuggestDismissed) {
                          setAutoSuggestDismissed(false);
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-wkMd border border-wk-soft-grey bg-wk-paper text-sm font-inter text-wk-ink focus:outline-none focus:border-wk-green transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap hover-scale"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Send message
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              </ScrollReveal>
            )}
          </div>

          {/* Info cards */}
          <div className="lg:col-span-2 space-y-5">
            {[
              {
                icon: <Clock className="w-5 h-5 text-wk-green" />,
                bg: "bg-wk-green/10",
                title: "Response time",
                desc: "We aim to reply to all messages within 24 hours during business days. For Team and Enterprise plans, dedicated support gets priority routing.",
                extra: null,
              },
              {
                icon: <AlertCircle className="w-5 h-5 text-wk-rust" />,
                bg: "bg-wk-rust/10",
                title: "Urgent issue?",
                desc: "If your studio is down or you cannot export critical assets, mark your message as Technical issue and we will escalate it immediately.",
                extra: (
                  <div className="inline-flex items-center gap-1.5 text-xs font-inter text-wk-meta-grey">
                    <Zap className="w-3.5 h-3.5 text-wk-gold" />
                    Escalated tickets get first response within 4 hours
                  </div>
                ),
              },
              {
                icon: <BookOpen className="w-5 h-5 text-wk-sage" />,
                bg: "bg-wk-sage/20",
                title: "Help Center",
                desc: "Browse guides on getting started, AI copy generation, brand configuration, approval workflows, and export settings.",
                extra: (
                  <Link
                    to="/help"
                    className="inline-flex items-center gap-1.5 text-sm font-inter font-medium text-wk-ink hover:text-wk-meta-grey transition-colors"
                  >
                    Browse articles
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ),
              },
              {
                icon: <Mail className="w-5 h-5 text-wk-lilac" />,
                bg: "bg-wk-lilac/15",
                title: "Email us directly",
                desc: "Prefer email? Reach us at:",
                extra: (
                  <a
                    href="mailto:hello@easelmode.com"
                    className="text-sm font-inter font-medium text-wk-ink hover:text-wk-green transition-colors"
                  >
                    hello@easelmode.com
                  </a>
                ),
              },
            ].map((card, idx) => (
              <ScrollReveal key={card.title} delay={idx * 80}>
                <div className="bg-white rounded-wkXl border border-wk-soft-grey p-6 hover-lift-glow">
                  <div className={`w-10 h-10 rounded-wkLg ${card.bg} flex items-center justify-center mb-4`}>
                    {card.icon}
                  </div>
                  <h3 className="font-garamond text-lg font-semibold text-wk-ink mb-1">
                    {card.title}
                  </h3>
                  <p className="text-sm text-wk-meta-grey font-inter leading-relaxed mb-3">
                    {card.desc}
                  </p>
                  {card.extra}
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   QUICK HELP TOPICS
   ===================================================================== */

function QuickHelpSection() {
  const topics = [
    {
      icon: <FileText className="w-4 h-4 text-wk-green" />,
      title: "Getting started",
      desc: "Set up your first brand config, create an asset, and export in under 10 minutes.",
      href: "/help/creating-your-first-brand-config",
    },
    {
      icon: <Zap className="w-4 h-4 text-wk-gold" />,
      title: "AI copy generation",
      desc: "How to generate headlines, sublines, and CTAs that match your brand voice.",
      href: "/help/how-the-ai-strategy-panel-works",
    },
    {
      icon: <Users className="w-4 h-4 text-wk-rust" />,
      title: "Team & approvals",
      desc: "Invite team members, send review links, and manage approval workflows.",
      href: "/help/inviting-team-members-and-managing-permissions",
    },
    {
      icon: <BookOpen className="w-4 h-4 text-wk-sage" />,
      title: "Billing & plans",
      desc: "Upgrade, downgrade, manage seats, and understand what each plan includes.",
      href: "/help/upgrading-downgrading-and-cancelling",
    },
  ];

  return (
    <section className="bg-wk-paper-warm py-16 md:py-24 border-t border-wk-soft-grey">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
            <span className="wk-label mb-3 block">Quick help</span>
            <h2 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink leading-tight mb-3">
              Common topics
            </h2>
            <p className="text-sm text-wk-meta-grey font-inter">
              While we build out our full help center, here is what teams ask
              about most.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {topics.map((t, idx) => (
            <ScrollReveal key={t.title} delay={idx * 80}>
              <Link
                to={t.href}
                className="bg-white rounded-wkXl border border-wk-soft-grey p-6 hover-lift-glow transition-all duration-300 group block"
              >
                <div className="w-9 h-9 rounded-wkSm bg-wk-green/10 flex items-center justify-center mb-4 group-hover:bg-wk-green/15 transition-colors">
                  {t.icon}
                </div>
                <h3 className="font-garamond text-base font-semibold text-wk-ink mb-2">
                  {t.title}
                </h3>
                <p className="text-xs text-wk-meta-grey font-inter leading-relaxed">
                  {t.desc}
                </p>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   CTA
   ===================================================================== */

function SupportCTA() {
  return (
    <section className="bg-wk-ink py-16 md:py-24">
      <div className="max-w-4xl mx-auto px-4 md:px-6 text-center">
        <h2 className="font-garamond text-3xl md:text-4xl font-semibold text-white leading-tight mb-4">
          Your ideas deserve better tools.
        </h2>
        <p className="text-base text-white/60 leading-relaxed mb-8 max-w-lg mx-auto font-inter">
          One studio. No switching. No brand drift. Start shipping work you are proud of — today.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/auth"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-wk-green text-wk-ink rounded-wkMd text-sm font-inter font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Zap className="w-4 h-4" />
            Start your free trial
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/demo"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white/10 text-white border border-white/20 rounded-wkMd text-sm font-inter font-medium hover:bg-white/15 transition-colors whitespace-nowrap"
          >
            Try the interactive demo
          </Link>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   FOOTER
   ===================================================================== */

function SupportFooter() {
  return (
    <footer className="bg-wk-paper-warm border-t border-wk-soft-grey">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <SiteLogo />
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
              to="/help"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Help
            </Link>
            <Link
              to="/blog"
              className="text-xs font-inter text-wk-meta-grey hover:text-wk-ink transition-colors"
            >
              Blog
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

export default function SupportPage() {
  return (
    <>
      <SiteMeta pageTitle="Support" pageDescription="Get help with Easel. Browse guides, submit a support request, or reach our team directly. We reply within 24 hours." />
    <div className="min-h-screen bg-wk-paper font-inter animate-page-enter">
      <SupportNav />
      <SupportHero />
      <ContactForm />
      <QuickHelpSection />
      <SupportCTA />
      <SupportFooter />
    </div>
    </>
  );
}