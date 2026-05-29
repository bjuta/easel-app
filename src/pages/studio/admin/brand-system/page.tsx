import { useMemo } from "react";
import { CheckCircle2, Moon, Sun, XCircle } from "lucide-react";
import AdminLayout from "../AdminLayout";
import { useTheme } from "@/contexts/ThemeContext";

const surfaceTokens = [
  ["--easel-bg", "#1C1C1E", "#F2F2F7", "Page background"],
  ["--easel-bg-surface", "#2C2C2E", "#FFFFFF", "Cards and panels"],
  ["--easel-bg-raised", "#3A3A3C", "#E5E5EA", "Hover and raised states"],
  ["--easel-bg-overlay", "#48484A", "#D1D1D6", "Modals and overlays"],
];

const textTokens = [
  ["--easel-text", "#F5F5F5", "#1C1C1E", "Primary text"],
  ["--easel-text-muted", "#8E8E93", "#6C6C70", "Captions and metadata"],
  ["--easel-text-faint", "#48484A", "#AEAEB2", "Placeholders only"],
];

const accentTokens = [
  ["--easel-accent", "#8EE4BA", "#8EE4BA", "Brand mint"],
  ["--easel-accent-on", "#1C1C1E", "#1C1C1E", "Text on mint"],
  ["--easel-accent-label", "#8EE4BA", "#0D7A4E", "Accent text"],
  ["--easel-accent-hover", "#A8EDCA", "#70D9A8", "Hover mint"],
];

const borderTokens = [
  ["--easel-border", "rgba(255,255,255,.07)", "rgba(0,0,0,.07)", "Default dividers"],
  ["--easel-border-strong", "rgba(255,255,255,.13)", "rgba(0,0,0,.12)", "Inputs and cards"],
  ["--easel-danger", "#FF6B6B", "#D93025", "Destructive state"],
  ["--easel-warning", "#F5C842", "#B8860B", "Warning state"],
];

const matrix = [
  ["Primary text on page", "--easel-text", "--easel-bg", true],
  ["Muted text on cards", "--easel-text-muted", "--easel-bg-surface", true],
  ["Accent label on page", "--easel-accent-label", "--easel-bg", true],
  ["Mint button label", "--easel-accent-on", "--easel-accent", true],
  ["Faint text as body", "--easel-text-faint", "--easel-bg", false],
];

function cssVar(name: string) {
  return `var(${name})`;
}

function TokenGroup({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <section className="rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] overflow-hidden shadow-[var(--easel-shadow-sm)]">
      <div className="flex items-center justify-between border-b border-[var(--easel-border)] bg-[var(--easel-bg-raised)] px-4 py-3">
        <h3 className="text-sm font-medium text-[var(--easel-text)]">{title}</h3>
        <span className="rounded-full bg-[var(--easel-bg-overlay)] px-2 py-0.5 font-mono text-[10px] text-[var(--easel-text-muted)]">
          dark / light
        </span>
      </div>
      <div>
        {rows.map(([name, dark, light, desc]) => (
          <div
            key={name}
            className="grid grid-cols-[32px_1fr_auto] items-center gap-3 border-b border-[var(--easel-border)] px-4 py-3 last:border-b-0 hover:bg-[var(--easel-bg-raised)]/70"
          >
            <span
              className="h-8 w-8 rounded-[7px] border border-[var(--easel-border-strong)]"
              style={{ background: cssVar(name) }}
              aria-hidden
            />
            <div>
              <p className="font-mono text-xs text-[var(--easel-text)]">{name}</p>
              <p className="text-[11px] text-[var(--easel-text-muted)]">{desc}</p>
            </div>
            <div className="text-right font-mono text-[10px] leading-5 text-[var(--easel-text-muted)]">
              <p>D {dark}</p>
              <p>L {light}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SurfaceCard({ label, token, children }: { label: string; token: string; children: React.ReactNode }) {
  return (
    <div
      className="rounded-xl border border-[var(--easel-border-strong)] p-4"
      style={{ background: cssVar(token), color: token === "--easel-accent" ? "var(--easel-accent-on)" : "var(--easel-text)" }}
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{label}</p>
          <p className="font-mono text-[11px] opacity-60">{token}</p>
        </div>
        <span className="rounded-full border border-current/10 px-2 py-0.5 font-mono text-[10px] opacity-70">live</span>
      </div>
      <p className="text-xs opacity-70">{children}</p>
    </div>
  );
}

export default function BrandSystemPage() {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const modeLabel = useMemo(() => (isDark ? "Dark mode" : "Light mode"), [isDark]);

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[var(--easel-bg)] text-[var(--easel-text)] -m-6 p-4 md:p-8">
        <div className="mx-auto max-w-6xl">
          <header className="mb-10 rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-6 shadow-[var(--easel-shadow-sm)] md:p-8">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--easel-accent-label)]">
                  Developer Reference
                </p>
                <h1 className="font-garamond text-4xl font-medium leading-none tracking-[-0.03em] md:text-6xl">
                  Easel color system<br />
                  <em className="font-normal">dark / light mode</em>
                </h1>
                <p className="mt-4 max-w-2xl text-sm font-light leading-7 text-[var(--easel-text-muted)]">
                  Canonical brand tokens, surface hierarchy, text pairings, and component states for the Easel admin and studio surfaces. This page is intentionally housed inside the founder console so the live product can be checked against the reference.
                </p>
              </div>
              <button
                onClick={toggle}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--easel-border-strong)] bg-[var(--easel-bg-raised)] px-4 py-2 text-sm font-medium text-[var(--easel-text)] transition hover:bg-[var(--easel-bg-overlay)]"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                Preview {isDark ? "light" : "dark"}
              </button>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-3 py-1 text-xs font-medium text-[var(--easel-accent-label)]">
              <span className="h-2 w-2 rounded-full bg-[var(--easel-accent)]" />
              {modeLabel} · mint #8EE4BA active
            </div>
          </header>

          <section className="mb-10 grid gap-4 md:grid-cols-2">
            <TokenGroup title="Surfaces" rows={surfaceTokens} />
            <TokenGroup title="Text" rows={textTokens} />
            <TokenGroup title="Accent" rows={accentTokens} />
            <TokenGroup title="Borders and status" rows={borderTokens} />
          </section>

          <section className="mb-10 rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 shadow-[var(--easel-shadow-sm)]">
            <div className="mb-5 flex items-end justify-between gap-4 border-b border-[var(--easel-border)] pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--easel-accent-label)]">Surface hierarchy</p>
                <h2 className="font-garamond text-3xl font-medium">Every elevation step must feel intentional.</h2>
              </div>
              <span className="hidden rounded-full bg-[var(--easel-bg-raised)] px-3 py-1 font-mono text-[11px] text-[var(--easel-text-muted)] md:inline-flex">
                bg → surface → raised → overlay
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <SurfaceCard label="Page" token="--easel-bg">Lowest elevation. Use for full-page frames and calm admin shells.</SurfaceCard>
              <SurfaceCard label="Surface" token="--easel-bg-surface">Cards, panels, primary dashboard regions, and inspector surfaces.</SurfaceCard>
              <SurfaceCard label="Raised" token="--easel-bg-raised">Hover states, nav rows, grouped controls, code blocks, and secondary panels.</SurfaceCard>
              <SurfaceCard label="Mint" token="--easel-accent">Primary action color. Text on mint is always #1C1C1E.</SurfaceCard>
            </div>
          </section>

          <section className="mb-10 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 shadow-[var(--easel-shadow-sm)]">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--easel-accent-label)]">Component states</p>
              <h2 className="mb-5 font-garamond text-3xl font-medium">Buttons, badges, inputs, cards.</h2>
              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--easel-text-muted)]">Buttons</p>
                  <div className="flex flex-wrap gap-2">
                    <button className="rounded-lg bg-[var(--easel-accent)] px-4 py-2 text-sm font-medium text-[var(--easel-accent-on)] hover:bg-[var(--easel-accent-hover)]">Primary action</button>
                    <button className="rounded-lg border border-[var(--easel-border-strong)] bg-[var(--easel-bg-surface)] px-4 py-2 text-sm font-medium text-[var(--easel-text)] hover:bg-[var(--easel-bg-raised)]">Secondary</button>
                    <button className="rounded-lg px-4 py-2 text-sm font-medium text-[var(--easel-text)] hover:bg-[var(--easel-bg-raised)]">Ghost</button>
                    <button className="rounded-lg border border-[var(--easel-danger)]/25 bg-[var(--easel-danger-dim)] px-4 py-2 text-sm font-medium text-[var(--easel-danger)]">Destructive</button>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--easel-text-muted)]">Badges</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full border border-[rgba(142,228,186,.24)] bg-[var(--easel-accent-dim)] px-3 py-1 text-xs font-medium text-[var(--easel-accent-label)]">Active</span>
                    <span className="rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg-raised)] px-3 py-1 text-xs font-medium text-[var(--easel-text-muted)]">Neutral</span>
                    <span className="rounded-full border border-[var(--easel-warning)]/25 bg-[var(--easel-warning-dim)] px-3 py-1 text-xs font-medium text-[var(--easel-warning)]">Warning</span>
                    <span className="rounded-full border border-[var(--easel-danger)]/25 bg-[var(--easel-danger-dim)] px-3 py-1 text-xs font-medium text-[var(--easel-danger)]">Danger</span>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.12em] text-[var(--easel-text-muted)]">Inputs</p>
                  <div className="grid gap-3 md:grid-cols-3">
                    <input readOnly value="Default input" className="rounded-lg border border-[var(--easel-border-strong)] bg-[var(--easel-bg-surface)] px-3 py-2 text-sm text-[var(--easel-text)] outline-none" />
                    <input readOnly value="Focused state" className="rounded-lg border border-[var(--easel-accent-label)] bg-[var(--easel-bg-surface)] px-3 py-2 text-sm text-[var(--easel-text)] shadow-[0_0_0_3px_var(--easel-accent-glow)] outline-none" />
                    <input readOnly value="Disabled" className="rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-3 py-2 text-sm text-[var(--easel-text-faint)] outline-none" />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 shadow-[var(--easel-shadow-sm)]">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--easel-accent-label)]">Contrast matrix</p>
              <h2 className="mb-5 font-garamond text-3xl font-medium">Pair text with surfaces deliberately.</h2>
              <div className="overflow-hidden rounded-xl border border-[var(--easel-border)]">
                {matrix.map(([label, text, bg, pass]) => (
                  <div key={label as string} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--easel-border)] px-4 py-3 last:border-b-0 hover:bg-[var(--easel-bg-raised)]/60">
                    <div>
                      <p className="text-sm text-[var(--easel-text)]">{label}</p>
                      <p className="font-mono text-[10px] text-[var(--easel-text-muted)]">{text} on {bg}</p>
                    </div>
                    {pass ? <CheckCircle2 className="h-4 w-4 text-[var(--easel-accent-label)]" /> : <XCircle className="h-4 w-4 text-[var(--easel-danger)]" />}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 shadow-[var(--easel-shadow-sm)]">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--easel-accent-label)]">Do</p>
              <ul className="space-y-2 text-sm leading-7 text-[var(--easel-text-muted)]">
                <li>Use mint #8EE4BA as the only primary brand action color.</li>
                <li>Use #0D7A4E for accent text in light mode, not raw mint.</li>
                <li>Use #1C1C1E for all text placed on solid mint.</li>
                <li>Keep admin surfaces quiet, systematic, and token-driven.</li>
              </ul>
            </div>
            <div className="rounded-[18px] border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] p-5 shadow-[var(--easel-shadow-sm)]">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--easel-danger)]">Don't</p>
              <ul className="space-y-2 text-sm leading-7 text-[var(--easel-text-muted)]">
                <li>Do not reintroduce rust, orange, or WAKILISHA-era accent colors into Easel UI.</li>
                <li>Do not use faint text for body copy or controls.</li>
                <li>Do not skip the surface hierarchy by placing cards directly on overlays.</li>
                <li>Do not hard-code light-only admin panels where dark mode should inherit tokens.</li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
