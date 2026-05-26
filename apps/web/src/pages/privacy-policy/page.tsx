import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Shield,
  FileText,
  Lock,
  Eye,
  Cookie,
  Globe,
  MessageSquare,
  ChevronRight,
} from "lucide-react";
import SiteLogo from "@/components/feature/SiteLogo";
import SiteMeta from "@/components/feature/SiteMeta";

/* =====================================================================
   NAV
   ===================================================================== */

function PrivacyNav() {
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
          ? "bg-white/95 dark:bg-[#2a1810]/95 backdrop-blur-md border-b border-wk-line dark:border-white/5 shadow-sm"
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
  { label: "Information we collect", icon: <Eye className="w-4 h-4" /> },
  { label: "How we use your data", icon: <FileText className="w-4 h-4" /> },
  { label: "Data sharing", icon: <Globe className="w-4 h-4" /> },
  { label: "Cookies & tracking", icon: <Cookie className="w-4 h-4" /> },
  { label: "Your rights", icon: <Lock className="w-4 h-4" /> },
  { label: "Security", icon: <Shield className="w-4 h-4" /> },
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

function PrivacyFooter() {
  return (
    <footer className="bg-wk-paper dark:bg-[#2a1810] border-t border-wk-line/60 dark:border-white/5">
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

export default function PrivacyPolicyPage() {
  return (
    <>
      <SiteMeta
        pageTitle="Privacy Policy"
        pageDescription="Easel's privacy policy — how we collect, use, and protect your personal data."
      />
      <div className="min-h-screen bg-wk-paper dark:bg-[#2a1810] font-inter animate-page-enter">
        <PrivacyNav />

        {/* Hero */}
        <section className="pt-32 md:pt-40 pb-12 md:pb-20 bg-wk-paper dark:bg-[#2a1810]">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#c45d3a]/8 border border-[#c45d3a]/15 mb-6">
                <Shield className="w-3.5 h-3.5 text-[#c45d3a]" />
                <span className="text-xs font-inter font-medium text-[#c45d3a] tracking-wide">
                  Legal
                </span>
              </div>
              <h1 className="font-garamond text-3xl md:text-4xl lg:text-5xl font-semibold text-wk-ink dark:text-white leading-tight mb-4">
                Privacy Policy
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
                  Easel ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website and services. Please read this policy carefully. If you do not agree with the terms of this policy, please do not access the site.
                </p>

                <Section icon={<Eye className="w-4 h-4" />} title="Information we collect">
                  <h3>Personal Data</h3>
                  <p>We collect personally identifiable information that you voluntarily provide when registering, expressing interest in our services, or contacting us. This may include your name, email address, phone number, billing information, and organization details.</p>
                  <h3>Usage Data</h3>
                  <p>We automatically collect certain information when you visit or use our services, including your IP address, browser type, operating system, access times, pages viewed, and the referring URL. This helps us understand how our services are used and improve the experience.</p>
                  <h3>Content Data</h3>
                  <p>When you use Easel to create assets, upload images, or generate copy, we store the content you create to enable features like version history, team collaboration, and export. You retain ownership of your original creative work.</p>
                </Section>

                <Section icon={<FileText className="w-4 h-4" />} title="How we use your data">
                  <p>We use the information we collect for the following purposes:</p>
                  <ul>
                    <li>To provide, operate, and maintain our services</li>
                    <li>To process transactions and send related information</li>
                    <li>To respond to your comments, questions, and support requests</li>
                    <li>To send you technical notices, updates, security alerts, and administrative messages</li>
                    <li>To monitor and analyze trends, usage, and activities in connection with our services</li>
                    <li>To detect, investigate, and prevent fraudulent transactions and other illegal activities</li>
                    <li>To personalize and improve the service and deliver content tailored to your interests</li>
                  </ul>
                </Section>

                <Section icon={<Globe className="w-4 h-4" />} title="Data sharing">
                  <p>We may share your information in the following situations:</p>
                  <ul>
                    <li><strong>With service providers:</strong> We may share your information with third-party vendors, service providers, contractors, or agents who perform services on our behalf, such as payment processing, data analysis, email delivery, hosting, and customer service.</li>
                    <li><strong>For business transfers:</strong> We may share or transfer your information in connection with, or during negotiations of, any merger, sale of company assets, financing, or acquisition of all or a portion of our business.</li>
                    <li><strong>With your consent:</strong> We may disclose your personal information for any other purpose with your explicit consent.</li>
                    <li><strong>Legal requirements:</strong> We may disclose your information where required by law or to protect our rights, property, or safety.</li>
                  </ul>
                  <p>We do not sell your personal information to third parties for their marketing purposes.</p>
                </Section>

                <Section icon={<Cookie className="w-4 h-4" />} title="Cookies & tracking">
                  <p>We use cookies and similar tracking technologies to access or store information. Cookies are small files placed on your device that help us recognize your browser and capture certain information.</p>
                  <p>Types of cookies we use:</p>
                  <ul>
                    <li><strong>Essential cookies:</strong> Necessary for the website to function properly</li>
                    <li><strong>Preference cookies:</strong> Remember your settings and preferences</li>
                    <li><strong>Analytics cookies:</strong> Help us understand how visitors interact with our website</li>
                    <li><strong>Marketing cookies:</strong> Used to deliver relevant advertisements</li>
                  </ul>
                  <p>You can set your browser to refuse all or some browser cookies, or to alert you when cookies are being sent. If you disable or refuse cookies, some parts of the site may become inaccessible or not function properly.</p>
                </Section>

                <Section icon={<Lock className="w-4 h-4" />} title="Your rights">
                  <p>Depending on your location, you may have the following rights regarding your personal data:</p>
                  <ul>
                    <li>The right to access the personal data we hold about you</li>
                    <li>The right to request correction of inaccurate data</li>
                    <li>The right to request deletion of your personal data</li>
                    <li>The right to restrict or object to processing</li>
                    <li>The right to data portability</li>
                    <li>The right to withdraw consent at any time</li>
                  </ul>
                  <p>To exercise these rights, please contact us using the information provided below. We will respond to your request within 30 days.</p>
                </Section>

                <Section icon={<Shield className="w-4 h-4" />} title="Security">
                  <p>We implement appropriate technical and organizational measures to protect the security of your personal information. However, no method of transmission over the Internet or electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your personal information, we cannot guarantee its absolute security.</p>
                  <p>We use industry-standard encryption (TLS/SSL) for data in transit and regularly review our security practices to ensure they meet current standards.</p>
                </Section>

                <Section icon={<MessageSquare className="w-4 h-4" />} title="Contact us">
                  <p>If you have questions or concerns about this Privacy Policy or our data practices, please contact us:</p>
                  <p>Email: <a href="mailto:privacy@easelmode.com">privacy@easelmode.com</a></p>
                  <p>Address: Easel, Inc. — Data Protection Officer</p>
                  <p className="mt-4">We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last updated" date.</p>
                </Section>
              </div>
            </div>
          </div>
        </section>

        <PrivacyFooter />
      </div>
    </>
  );
}