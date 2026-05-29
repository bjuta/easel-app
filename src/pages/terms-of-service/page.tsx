import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Ban, CreditCard, FileText, MessageSquare, Scale, UserCheck } from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";
import ThemeToggle from "@/components/feature/ThemeToggle";

const sections = [
  ["Acceptance of terms", <FileText className="h-4 w-4" />, "By using Easel, you agree to these terms and any policies referenced here."],
  ["User accounts", <UserCheck className="h-4 w-4" />, "You are responsible for your account, workspace activity, access credentials, and invited team members."],
  ["Subscriptions & billing", <CreditCard className="h-4 w-4" />, "Paid plans are billed according to the selected subscription terms. Taxes and plan limits may apply."],
  ["Intellectual property", <Scale className="h-4 w-4" />, "You keep ownership of your content. Easel owns the platform, software, design system, and product IP."],
  ["Prohibited conduct", <Ban className="h-4 w-4" />, "Do not misuse the platform, violate laws, infringe rights, disrupt systems, or attempt unauthorized access."],
  ["Limitation of liability", <AlertTriangle className="h-4 w-4" />, "To the fullest extent allowed by law, Easel is not liable for indirect or consequential damages."],
  ["Termination", <Ban className="h-4 w-4" />, "We may suspend or terminate access for violations, risk, non-payment, or platform abuse."],
  ["Contact us", <MessageSquare className="h-4 w-4" />, "Questions about these terms can be sent to legal@easelmode.com."],
];

export default function TermsOfServicePage() {
  return (
    <>
      <SiteMeta pageTitle="Terms of Service" pageDescription="The rules and guidelines for using Easel." />
      <div className="min-h-screen bg-[var(--easel-bg)] font-inter text-[var(--easel-text)]">
        <nav className="sticky top-0 z-50 border-b border-[var(--easel-border)] bg-[var(--easel-bg-surface)]/92 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:h-20 md:px-6">
            <SiteLogo dark />
            <div className="flex items-center gap-3"><ThemeToggle /><Link to="/" className="inline-flex items-center gap-1.5 text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"><ArrowLeft className="h-4 w-4" />Back to home</Link></div>
          </div>
        </nav>
        <main className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 md:grid-cols-[260px_1fr] md:px-6 md:py-24">
          <aside className="hidden md:block"><div className="sticky top-28"><h3 className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">Contents</h3><ul className="space-y-2">{sections.map(([title, icon]) => <li key={title as string}><a href={`#${String(title).toLowerCase().replace(/\s+/g, "-")}`} className="flex items-center gap-2 text-sm text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"><span className="text-[var(--easel-accent-label)]">{icon}</span>{title}</a></li>)}</ul></div></aside>
          <article>
            <div className="mb-12"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgba(142,228,186,0.22)] bg-[var(--easel-accent-dim)] px-3 py-1.5 text-xs font-medium text-[var(--easel-accent-label)]"><Scale className="h-3.5 w-3.5" />Legal</div><h1 className="mb-4 font-garamond text-4xl font-semibold md:text-5xl">Terms of Service</h1><p className="max-w-2xl text-sm leading-7 text-[var(--easel-text-muted)]">Last updated May 2026. These terms explain the rules for using Easel and related services.</p></div>
            <div className="space-y-12">{sections.map(([title, icon, body]) => <section key={title as string} id={String(title).toLowerCase().replace(/\s+/g, "-")} className="scroll-mt-28"><div className="mb-4 flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--easel-accent-dim)] text-[var(--easel-accent-label)]">{icon}</div><h2 className="font-garamond text-2xl font-semibold">{title}</h2></div><p className="max-w-3xl text-sm leading-7 text-[var(--easel-text-muted)]">{body}</p></section>)}</div>
          </article>
        </main>
      </div>
    </>
  );
}
