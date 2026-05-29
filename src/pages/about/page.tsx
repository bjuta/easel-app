import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, Feather, Globe, Heart, Menu, PenTool, Quote, Sparkles, Users, X, Zap } from "lucide-react";
import ThemeToggle from "@/components/feature/ThemeToggle";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

function ScrollReveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${className} ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

const NAV_LINKS = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Blog", "/blog"],
];

const VALUES = [
  {
    icon: <PenTool className="h-5 w-5" />,
    title: "Craft over templates",
    body: "Easel should feel like a creative partner, not a pile of interchangeable layouts.",
  },
  {
    icon: <Compass className="h-5 w-5" />,
    title: "Direction before production",
    body: "Campaigns need positioning, audience logic, proof points, and calls to action that belong together.",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "Built for real teams",
    body: "Approvals, variations, source packs, and exports should work the way marketing teams actually ship.",
  },
  {
    icon: <Globe className="h-5 w-5" />,
    title: "Global tools, local character",
    body: "The product should support distinct visual worlds without flattening every brand into SaaS sameness.",
  },
];

function AboutNav() {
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
    <nav className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/90 backdrop-blur-xl" : "bg-transparent"}`}>
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex h-16 items-center justify-between md:h-20">
          <SiteLogo dark />
          <div className="hidden items-center gap-8 md:flex">
            <Link to="/" className="text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Home</Link>
            {NAV_LINKS.map(([label, href]) => (
              <Link key={href} to={href} className="text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">
                {label}
              </Link>
            ))}
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <Link to="/auth?mode=login" className="text-sm font-medium text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Sign in</Link>
            <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">
              Start free trial <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="flex h-9 w-9 items-center justify-center text-[var(--easel-text)] md:hidden">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="space-y-3 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <Link to="/" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Home</Link>
          {NAV_LINKS.map(([label, href]) => (
            <Link key={href} to={href} onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">
              {label}
            </Link>
          ))}
          <div className="flex flex-col gap-2 border-t border-[var(--easel-border)] pt-2">
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-[var(--easel-text)]">Sign in</Link>
            <Link to="/auth" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)]">
              Start free trial <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

function AboutHero() {
  return (
    <section className="relative flex min-h-[92vh] items-end overflow-hidden bg-[var(--easel-bg)]">
      <div className="absolute inset-0">
        <img
          src="https://readdy.ai/api/search-image?query=Interior%20of%20a%20modern%20creative%20agency%20workspace%20with%20open%20floor%20plan%20several%20people%20working%20at%20desks%20with%20large%20monitors%20displaying%20design%20software%20concrete%20floors%20potted%20plants%20near%20floor-to-ceiling%20windows%20natural%20daylight%20filling%20the%20room%20candid%20office%20environment%20shot&width=1600&height=1000&seq=about-hero-real-v1&orientation=landscape"
          alt="Modern creative agency workspace"
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--easel-bg)] via-[color-mix(in_srgb,var(--easel-bg)_72%,transparent)] to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--easel-bg)]/85 via-transparent to-[var(--easel-bg)]/35" />
      </div>
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-32 md:px-6 md:pb-28">
        <div className="max-w-3xl">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-3 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[var(--easel-accent-label)]" />
            <span className="text-xs font-medium tracking-wide text-[var(--easel-accent-label)]">Our Story</span>
          </div>
          <h1 className="mb-8 font-garamond text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--easel-text)] md:text-5xl lg:text-6xl">
            Great creative work deserves tools<br />
            <span className="text-[var(--easel-accent-label)]">that match the ambition behind it.</span>
          </h1>
          <p className="mb-10 max-w-xl text-base leading-relaxed text-[var(--easel-text-muted)] md:text-lg">
            For teams who stay up late getting the headline right. Who believe a single post can carry an entire campaign — and that the tools should not get in the way.
          </p>
          <div className="flex items-center gap-6">
            <div className="h-px flex-1 bg-[var(--easel-border)]" />
            <span className="text-xs uppercase tracking-widest text-[var(--easel-text-muted)]">Scroll to read our story</span>
            <div className="h-px flex-1 bg-[var(--easel-border)]" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <SiteMeta
        pageTitle="About"
        pageDescription="Easel is a brand production studio for teams who care about creative quality and speed."
      />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)] animate-page-enter">
        <AboutNav />
        <AboutHero />

        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-20 md:py-28">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 md:grid-cols-[0.9fr_1.1fr] md:px-6">
            <ScrollReveal>
              <span className="wk-label mb-4 block">Why Easel exists</span>
              <h2 className="font-garamond text-3xl font-semibold leading-tight md:text-5xl">
                Marketing teams should not have to choose between craft and speed.
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={120}>
              <div className="space-y-6 text-base leading-8 text-[var(--easel-text-muted)]">
                <p>
                  Most production tools optimize for speed by sanding off taste. Easel is built around the opposite belief: a modern team needs a system that can move quickly while still respecting art direction, brand memory, and strategic intent.
                </p>
                <p>
                  The product exists to help teams turn source material, campaign thinking, and visual systems into customer-facing assets that feel authored rather than assembled.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <section className="bg-[var(--easel-bg)] py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <ScrollReveal>
              <div className="mx-auto mb-12 max-w-2xl text-center">
                <span className="wk-label mb-3 block">Principles</span>
                <h2 className="font-garamond text-3xl font-semibold leading-tight md:text-4xl">The product has a point of view.</h2>
              </div>
            </ScrollReveal>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((value, index) => (
                <ScrollReveal key={value.title} delay={index * 80}>
                  <div className="h-full rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6 transition-colors hover:bg-[var(--easel-bg-raised)]">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)]">
                      {value.icon}
                    </div>
                    <h3 className="mb-2 font-garamond text-lg font-semibold">{value.title}</h3>
                    <p className="text-sm leading-relaxed text-[var(--easel-text-muted)]">{value.body}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-20 md:py-28">
          <div className="mx-auto max-w-5xl px-4 text-center md:px-6">
            <Quote className="mx-auto mb-6 h-8 w-8 text-[var(--easel-accent-label)]" />
            <ScrollReveal>
              <blockquote className="font-garamond text-3xl font-medium leading-tight md:text-5xl">
                Anyone can be Picasso with a little support.
              </blockquote>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[var(--easel-text-muted)]">
                Easel is that support layer: a system that helps more people make work that feels considered, memorable, and ready to ship.
              </p>
            </ScrollReveal>
          </div>
        </section>

        <section className="bg-[var(--easel-bg)] py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                [<Heart className="h-5 w-5" />, "Taste", "A product that treats aesthetic quality as infrastructure."],
                [<Feather className="h-5 w-5" />, "Voice", "Copy and strategy should connect, not sit in separate boxes."],
                [<Zap className="h-5 w-5" />, "Velocity", "Speed matters most when the output still feels alive."],
              ].map(([icon, title, body]) => (
                <div key={title as string} className="rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6">
                  <div className="mb-4 text-[var(--easel-accent-label)]">{icon}</div>
                  <h3 className="mb-2 font-garamond text-xl font-semibold">{title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--easel-text-muted)]">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <footer className="border-t border-[var(--easel-border)] bg-[var(--easel-bg-surface)] py-10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-6">
            <p className="text-xs text-[var(--easel-text-muted)]">&copy; {new Date().getFullYear()} Easel. All rights reserved.</p>
            <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--easel-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">
              Start free trial <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </footer>
      </div>
    </>
  );
}
