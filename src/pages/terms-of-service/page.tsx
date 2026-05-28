import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Scale,
  FileText,
  UserCheck,
  CreditCard,
  Ban,
  AlertTriangle,
  MessageSquare,
  ChevronRight,
} from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

/* =====================================================================
   NAV
   ===================================================================== */

function TermsNav() {
  const [scrolled, setScrolled] = useState(false);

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
          ? "bg-white/95 dark:bg-[#1D1D2C]/95 backdrop-blur-md border-b border-wk-line dark:border-white/5 shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          <SiteLogo dark />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-inter text-wk-meta-grey dark:text-white/50 hover:text-wk-ink dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>
      </div>
    </nav>
  );
}

/* =====================================================================
   SECTION
   ===================================================================== */

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}

function Section({ icon, title, children }: SectionProps) {
  return (
    <section className="mb-12 md:mb-16 scroll-mt-28" id={title.toLowerCase().replace(/\s+/g, "-")}>
      <div className="flex items-center gap-3 mb-5">
        <div className="w-9 h-9 rounded-lg bg-[#c45d3a]/10 flex items-center justify-center text-[#c45d3a]">
          {icon}
        </div>
        <h2 className="font-garamond text-xl md:text-2xl font-semibold text-wk-ink dark:text-white">
          {title}
        </h2>
      </div>
      <div className="prose prose-sm max-w-none prose-p:text-wk-meta-grey prose-p:dark:text-white/40 prose-p:font-inter prose-p:leading-relaxed prose-headings:text-wk-ink prose-headings:dark:text-white prose-headings:font-garamond prose-headings:font-semibold prose-a:text-[#c45d3a] prose-a:no-underline hover:prose-a:underline">
        {children}
      </div>
    </section>
  );
}

/* =====================================================================
   TABLE OF CONTENTS
   ===================================================================== */

const SECTIONS = [
  { label: "Acceptance of terms", icon: <FileText className="w-4 h-4" /> },
  { label: "User accounts", icon: <UserCheck className="w-4 h-4" /> },
  { label: "Subscriptions & billing", icon: <CreditCard className="w-4 h-4" /> },
  { label: "Intellectual property", icon: <Scale className="w-4 h-4" /> },
  { label: "Prohibited conduct", icon: <Ban className="w-4 h-4" /> },
  { label: "Limitation of liability", icon: <AlertTriangle className="w-4 h-4" /> },
  { label: "Termination", icon: <Ban className="w-4 h-4" /> },
  { label: "Contact us", icon: <MessageSquare className="w-4 h-4" /> },
];

function TableOfContents() {
  return (
    <div className="sticky top-28">
      <h3 className="text-[11px] font-inter font-semibold text-wk-meta-grey/50 dark:text-white/30 uppercase tracking-wider mb-4">
        Contents
      </h3>
      <ul className="space-y-2">
        {SECTIONS.map((s) => (
          <li key={s.label}>
            <a
              href={`#${s.label.toLowerCase().replace(/\s+/g, "-")}`}
              className="flex items-center gap-2 text-sm font-inter text-wk-meta-grey/70 dark:text-white/35 hover:text-wk-ink dark:hover:text-white transition-colors group"
            >
              <span className="text-[#c45d3a]/60 group-hover:text-[#c45d3a] transition-colors">
                {s.icon}
              </span>
              {s.label}
              <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-wk-meta-grey/40" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* =====================================================================
   FOOTER
   ===================================================================== */

function TermsFooter() {
  return (
    <footer className="bg-wk-paper dark:bg-[#1D1D2C] border-t border-wk-line/60 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-wk-meta-grey/40 dark:text-white/15 font-inter">
          &copy; {new Date().getFullYear()} Easel. All rights reserved.
        </p>
        <div className="flex items-center gap-4">
          <Link to="/terms-of-service" className="text-xs font-inter text-wk-meta-grey/60 hover:text-wk-ink transition-colors">
            Terms of Service
          </Link>
          <Link to="/privacy-policy" className="text-xs font-inter text-wk-meta-grey/60 hover:text-wk-ink transition-colors">
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}

/* =====================================================================
   PAGE
   ===================================================================== */

export default function TermsOfServicePage() {
  return (
    <>
      <SiteMeta
        pageTitle="Terms of Service"
        pageDescription="Easel's terms of service — the rules and guidelines for using our platform."
      />
      <div className="min-h-screen bg-wk-paper dark:bg-[#1D1D2C] font-inter animate-page-enter">
        <TermsNav />

        {/* Hero */}
        <section className="pt-32 md:pt-40 pb-12 md:pb-20 bg-wk-paper dark:bg-[#1D1D2C]">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-6">
                <Scale className="w-3.5 h-3.5 text-[#c45d3a]" />
                <span className="text-xs font-inter font-medium text-[#c45d3a] tracking-wide">
                  Legal
                </span>
              </div>
              <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                Terms of Service
              </h1>
              <p className="text-base text-wk-meta-grey/70 dark:text-white/30 font-inter leading-relaxed">
                Last updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
              </p>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="pb-20 md:pb-32">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-12 lg:gap-16">
              <div className="hidden lg:block">
                <TableOfContents />
              </div>

              <div className="max-w-2xl">
                <p className="text-base text-wk-meta-grey/80 dark:text-white/30 font-inter leading-relaxed mb-10">
                  These Terms of Service ("Terms") govern your access to and use of Easel's website, services, and applications (collectively, the "Services"). By accessing or using the Services, you agree to be bound by these Terms. If you do not agree, you may not access or use the Services.
                </p>

                <Section icon={<FileText className="w-4 h-4" />} title="Acceptance of terms">
                  <p>By creating an account, accessing, or using our Services, you confirm that you are at least 18 years old or have reached the age of majority in your jurisdiction, and that you have the legal capacity to enter into these Terms. If you are using the Services on behalf of an organization, you represent that you have authority to bind that organization to these Terms.</p>
                  <p>We may modify these Terms at any time. We will notify you of material changes by posting the updated Terms on our website and updating the "Last updated" date. Your continued use of the Services after such changes constitutes acceptance of the revised Terms.</p>
                </Section>

                <Section icon={<UserCheck className="w-4 h-4" />} title="User accounts">
                  <p>To access certain features of the Services, you must create an account. You agree to provide accurate, current, and complete information during registration and to update such information to keep it accurate. You are solely responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.</p>
                  <p>You agree to notify us immediately of any unauthorized access to or use of your account. We reserve the right to disable any user account at any time if we believe you have violated these Terms.</p>
                </Section>

                <Section icon={<CreditCard className="w-4 h-4" />} title="Subscriptions & billing">
                  <p>Some of our Services require payment of fees. All fees are quoted in US Dollars unless otherwise stated. You agree to pay all applicable fees in connection with your use of the Services.</p>
                  <p>Subscriptions automatically renew unless cancelled before the renewal date. You may cancel your subscription at any time through your account settings. Refunds are provided in accordance with our refund policy, which is available upon request.</p>
                  <p>We reserve the right to change our fees upon reasonable notice. Such changes will not affect fees for periods already paid.</p>
                </Section>

                <Section icon={<Scale className="w-4 h-4" />} title="Intellectual property">
                  <h3>Your content</h3>
                  <p>You retain all ownership rights to the content you create, upload, or store using our Services ("User Content"). By using our Services, you grant us a limited, non-exclusive license to use, reproduce, and display your User Content solely for the purpose of providing and improving the Services.</p>
                  <h3>Our intellectual property</h3>
                  <p>The Services and their entire contents, features, and functionality (including but not limited to all information, software, text, displays, images, video, and audio) are owned by Easel, its licensors, or other providers and are protected by copyright, trademark, patent, trade secret, and other intellectual property laws.</p>
                  <p>You may not reproduce, distribute, modify, create derivative works of, publicly display, publicly perform, republish, download, store, or transmit any of the material on our Services, except as necessary for your personal, non-commercial use of the Services.</p>
                </Section>

                <Section icon={<Ban className="w-4 h-4" />} title="Prohibited conduct">
                  <p>You agree not to use the Services to:</p>
                  <ul>
                    <li>Violate any applicable law, regulation, or these Terms</li>
                    <li>Infringe upon the rights of others, including intellectual property rights</li>
                    <li>Distribute malware, viruses, or other harmful computer code</li>
                    <li>Interfere with or disrupt the integrity or performance of the Services</li>
                    <li>Attempt to gain unauthorized access to the Services or related systems</li>
                    <li>Harvest or collect email addresses or other contact information of other users</li>
                    <li>Use the Services for any illegal or unauthorized purpose</li>
                    <li>Generate or distribute content that is defamatory, obscene, or hateful</li>
                  </ul>
                </Section>

                <Section icon={<AlertTriangle className="w-4 h-4" />} title="Limitation of liability">
                  <p>To the fullest extent permitted by law, Easel and its affiliates, officers, employees, agents, and licensors shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, use, goodwill, or other intangible losses, resulting from:</p>
                  <ul>
                    <li>Your access to or use of, or inability to access or use, the Services</li>
                    <li>Any conduct or content of any third party on the Services</li>
                    <li>Any content obtained from the Services</li>
                    <li>Unauthorized access, use, or alteration of your transmissions or content</li>
                  </ul>
                  <p>Our total liability to you for all claims arising from or relating to these Terms or the Services shall not exceed the amount you paid to us during the twelve (12) months immediately preceding the event giving rise to liability.</p>
                </Section>

                <Section icon={<Ban className="w-4 h-4" />} title="Termination">
                  <p>We may terminate or suspend your account and access to the Services immediately, without prior notice or liability, for any reason, including if you breach these Terms. Upon termination, your right to use the Services will immediately cease.</p>
                  <p>All provisions of these Terms which by their nature should survive termination shall survive, including intellectual property provisions, warranty disclaimers, indemnity, and limitations of liability.</p>
                </Section>

                <Section icon={<MessageSquare className="w-4 h-4" />} title="Contact us">
                  <p>If you have any questions about these Terms, please contact us:</p>
                  <p>Email: <a href="mailto:legal@easelmode.com">legal@easelmode.com</a></p>
                  <p className="mt-4">These Terms shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to its conflict of law provisions. Any dispute arising from these Terms shall be resolved through binding arbitration in San Francisco, California.</p>
                </Section>
              </div>
            </div>
          </div>
        </section>

        <TermsFooter />
      </div>
    </>
  );
}