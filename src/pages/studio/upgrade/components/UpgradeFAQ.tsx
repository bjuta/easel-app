import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";

const FAQ_ITEMS = [
  {
    q: "Can I change my plan at any time?",
    a: "Yes — you can upgrade or downgrade at any time from the billing settings. Upgrades take effect immediately; downgrades apply at the end of your current billing period.",
  },
  {
    q: "What happens to my assets if I downgrade?",
    a: "Your existing assets remain safe. However, features above your new plan tier (e.g. high-quality exports, team access) will be locked until you upgrade again.",
  },
  {
    q: "Is there a free trial for paid plans?",
    a: "Yes — Creator and Team plans include a 14-day free trial, no credit card required. Enterprise trials are available on request.",
  },
  {
    q: "How does the team member seat count work?",
    a: "A \"seat\" is any active member of your organisation. Invites that haven't been accepted yet don't count toward your limit.",
  },
  {
    q: "Can I have multiple brand kits on Creator?",
    a: "Creator includes 1 brand kit. If you need more (e.g. for multiple clients), upgrade to Team or Enterprise which offer unlimited brand kits.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept all major credit cards (Visa, Mastercard, Amex) and bank transfers for Enterprise plans. All transactions are secured via Stripe.",
  },
];

export default function UpgradeFAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <div className="mb-10">
      <h2 className="font-garamond text-2xl font-semibold text-ink-black mb-1 text-center">
        Frequently asked questions
      </h2>
      <p className="text-xs font-inter text-metadata-grey text-center mb-8">
        Have more questions?{" "}
        <Link to="/support" className="text-ink-black underline underline-offset-2 hover:text-easel-green transition-colors">
          Contact support
        </Link>
      </p>

      <div className="max-w-2xl mx-auto space-y-2">
        {FAQ_ITEMS.map((item, i) => (
          <div
            key={i}
            className="rounded-xl border border-soft-grey overflow-hidden"
          >
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full flex items-center justify-between px-5 py-4 text-left group cursor-pointer"
            >
              <span className="text-sm font-inter font-medium text-ink-black group-hover:text-easel-green transition-colors">
                {item.q}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-metadata-grey shrink-0 ml-4 transition-transform duration-200 ${
                  openIdx === i ? "rotate-180" : ""
                }`}
              />
            </button>
            {openIdx === i && (
              <div className="px-5 pb-4">
                <p className="text-xs font-inter text-metadata-grey leading-relaxed">
                  {item.a}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* CTA footer */}
      <div className="mt-12 text-center">
        <p className="text-xs font-inter text-metadata-grey mb-4">
          Ready to unlock everything? Start your free trial today.
        </p>
        <Link
          to="/pricing"
          className="inline-flex items-center gap-2 bg-ink-black text-white text-sm font-inter font-semibold px-6 py-3 rounded-xl hover:bg-ink-black/80 transition-colors whitespace-nowrap"
        >
          View full pricing
        </Link>
      </div>
    </div>
  );
}