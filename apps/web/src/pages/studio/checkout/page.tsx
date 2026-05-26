import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  Shield,
  CreditCard,
  Loader2,
  AlertCircle,
  Crown,
  Users,
  Building2,
  Zap,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { PlanTier } from "@/hooks/useSubscription";

interface PlanDetails {
  tier: PlanTier;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  description: string;
  icon: React.ElementType;
  highlights: string[];
}

const PLANS: PlanDetails[] = [
  {
    tier: "creator",
    name: "Creator",
    priceMonthly: 19,
    priceAnnual: 190,
    description: "Unlimited creation for solo professionals.",
    icon: Crown,
    highlights: [
      "Unlimited assets",
      "All formats (Feed, Story, Reel, Carousel)",
      "AI copy generation",
      "High-quality export, no watermark",
      "1 brand kit",
      "Version history",
      "Campaign packs",
    ],
  },
  {
    tier: "team",
    name: "Team",
    priceMonthly: 49,
    priceAnnual: 490,
    description: "Built for collaborative creative teams.",
    icon: Users,
    highlights: [
      "Everything in Creator",
      "Up to 5 team members",
      "Approval workflows",
      "Real-time notifications",
      "Unlimited brand kits",
      "Org management",
    ],
  },
  {
    tier: "enterprise",
    name: "Enterprise",
    priceMonthly: 129,
    priceAnnual: 1290,
    description: "Scale across large teams and brands.",
    icon: Building2,
    highlights: [
      "Everything in Team",
      "Up to 20 team members",
      "Priority support",
      "Custom brand onboarding",
      "SLA guarantee",
      "Dedicated account manager",
    ],
  },
];

const VALID_PLANS = PLANS.map((p) => p.tier);

interface PaymentProvider {
  id: number;
  provider: string;
  mode: "test" | "live";
  is_active: boolean;
  currency: string;
}

function ProviderIcon({ provider, className }: { provider: string; className?: string }) {
  if (provider === "lemon_squeezy") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="9" cy="10" r="1" fill="currentColor" />
        <circle cx="15" cy="10" r="1" fill="currentColor" />
      </svg>
    );
  }
  return <CreditCard className={className} />;
}

function ProviderLabel({ provider }: { provider: string }) {
  if (provider === "lemon_squeezy") return "Lemon Squeezy";
  if (provider === "stripe") return "Stripe";
  return provider;
}

function ProviderDescription({ provider }: { provider: string }) {
  if (provider === "lemon_squeezy") return "Automatic tax handling & VAT";
  if (provider === "stripe") return "Credit or debit card";
  return "";
}

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [billing, setBilling] = useState<"monthly" | "annual">(
    searchParams.get("billing") === "monthly" ? "monthly" : "annual",
  );
  const [selectedPlan, setSelectedPlan] = useState<PlanTier | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string>("stripe");
  const [providers, setProviders] = useState<PaymentProvider[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Parse plan from URL
  useEffect(() => {
    const planParam = searchParams.get("plan") as PlanTier;
    if (VALID_PLANS.includes(planParam)) {
      setSelectedPlan(planParam);
    }
  }, [searchParams]);

  // Auth check
  useEffect(() => {
    async function checkAuth() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        const params = new URLSearchParams(searchParams);
        params.set("redirect", `/studio/checkout?${params.toString()}`);
        navigate(`/auth?${params.toString()}`, { replace: true });
        return;
      }
      setUserEmail(session.user.email || null);
      setUserId(session.user.id);
      setAuthChecked(true);
    }
    checkAuth();
  }, [navigate, searchParams]);

  // Load active payment providers
  useEffect(() => {
    async function loadProviders() {
      const { data } = await supabase
        .from("payment_providers")
        .select("*")
        .eq("is_active", true)
        .order("provider");
      if (data && data.length > 0) {
        setProviders(data as PaymentProvider[]);
        // Default to first active provider if current selection isn't active
        const activeIds = data.map((p) => p.provider);
        if (!activeIds.includes(selectedProvider)) {
          setSelectedProvider(data[0].provider);
        }
      }
    }
    loadProviders();
  }, [selectedProvider]);

  const plan = PLANS.find((p) => p.tier === selectedPlan);
  const price = plan ? (billing === "monthly" ? plan.priceMonthly : plan.priceAnnual) : 0;
  const savings = billing === "annual" && plan ? plan.priceMonthly * 12 - plan.priceAnnual : 0;

  const handleCheckout = useCallback(async () => {
    if (!plan || !userEmail || !userId) return;
    setLoading(true);
    setError(null);

    try {
      const basePath = (window as unknown as { __BASE_PATH__?: string }).__BASE_PATH__ || "";
      const origin = window.location.origin;
      const prefix = basePath ? `/${basePath.replace(/^\//, "")}` : "";

      const successUrl = `${origin}${prefix}/studio/checkout/success`;
      const cancelUrl = `${origin}${prefix}/studio/checkout?plan=${plan.tier}&billing=${billing}`;

      // Create order in Supabase
      const { data: orderData, error: orderErr } = await supabase
        .from("order_headers")
        .insert({
          customer_id: userId,
          status: "pending_payment",
          currency: "USD",
          payment_provider: selectedProvider,
          subtotal_items: price,
          shipping_total: 0,
          tax_total: 0,
          discount_price: 0,
          customer_notes: `Plan upgrade: ${plan.name} (${billing}) via ${selectedProvider}`,
          recipient: { name: userEmail, email: userEmail },
        })
        .select("id")
        .single();

      if (orderErr || !orderData?.id) {
        throw new Error(orderErr?.message || "Failed to create order");
      }

      // Create order item
      const { error: itemErr } = await supabase.from("order_items").insert({
        order_id: orderData.id,
        product_id: plan.tier,
        product_name: `${plan.name} Plan — ${billing === "annual" ? "Annual" : "Monthly"}`,
        quantity: 1,
        unit_price: price,
        final_price: price,
        subtotal: price,
      });

      if (itemErr) {
        console.warn("Failed to create order item:", itemErr.message);
      }

      // Fetch provider mode from payment_providers
      const { data: providerData } = await supabase
        .from("payment_providers")
        .select("mode")
        .eq("provider", selectedProvider)
        .eq("is_active", true)
        .maybeSingle();

      const mode = providerData?.mode ?? "test";

      // Determine edge function
      const edgeFunction = selectedProvider === "lemon_squeezy"
        ? "create-lemon-squeezy-checkout"
        : "create-stripe-checkout";

      // Call edge function to create checkout session
      const providerSuccessUrl = selectedProvider === "lemon_squeezy"
        ? `${successUrl}?order_id=${orderData.id}`
        : `${successUrl}?session_id={CHECKOUT_SESSION_ID}&order_id=${orderData.id}`;

      const { data: edgeData, error: edgeErr } = await supabase.functions.invoke(
        edgeFunction,
        {
          body: {
            provider: selectedProvider,
            plan: plan.tier,
            billing,
            customerEmail: userEmail,
            successUrl: providerSuccessUrl,
            cancelUrl,
            orderId: orderData.id,
            mode,
          },
        },
      );

      if (edgeErr || !edgeData?.url) {
        throw new Error(
          edgeErr?.message || edgeData?.error || "Payment session creation failed",
        );
      }

      // Update order with checkout session ID
      await supabase
        .from("order_headers")
        .update({ checkout_session_id: edgeData.sessionId })
        .eq("id", orderData.id);

      // Redirect to provider checkout
      window.location.href = edgeData.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }, [plan, billing, userEmail, userId, price, selectedProvider]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-easel-green animate-spin" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <AlertCircle className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
          <h2 className="font-garamond text-xl font-semibold text-ink-black mb-2">
            Select a plan
          </h2>
          <p className="text-sm text-metadata-grey mb-6">
            Choose a plan to continue with checkout.
          </p>
          <div className="space-y-3">
            {PLANS.map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.tier}
                  onClick={() => navigate(`/studio/checkout?plan=${p.tier}&billing=annual`)}
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-white border border-soft-grey hover:border-easel-green/40 transition-colors text-left"
                >
                  <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-metadata-grey" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-ink-black">{p.name}</div>
                    <div className="text-xs text-metadata-grey">{p.description}</div>
                  </div>
                  <div className="ml-auto text-sm font-semibold text-ink-black">
                    ${p.priceAnnual}<span className="text-xs text-metadata-grey font-normal">/yr</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const Icon = plan.icon;
  const activeProviders = providers.filter((p) => p.is_active);

  return (
    <div className="min-h-screen bg-paper font-inter">
      {/* Header */}
      <div className="border-b border-soft-grey bg-white">
        <div className="max-w-xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
          <Link
            to="/studio/upgrade"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-metadata-grey hover:text-ink-black transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to plans
          </Link>
          <span className="text-xs font-medium text-metadata-grey">Secure checkout</span>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 md:px-6 py-10">
        {/* Plan card */}
        <div className="bg-white rounded-xl border border-soft-grey p-5 mb-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-paper border border-soft-grey flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-easel-green" />
            </div>
            <div>
              <h1 className="font-garamond text-lg font-semibold text-ink-black">
                {plan.name} Plan
              </h1>
              <p className="text-xs text-metadata-grey">{plan.description}</p>
            </div>
          </div>

          <ul className="space-y-2 mb-5">
            {plan.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 text-xs text-ink-black">
                <Check className="w-3.5 h-3.5 text-easel-green shrink-0 mt-0.5" />
                {h}
              </li>
            ))}
          </ul>

          {/* Billing toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-paper border border-soft-grey mb-5">
            <button
              onClick={() => setBilling("monthly")}
              className={`flex-1 py-2 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                billing === "monthly"
                  ? "bg-white text-ink-black shadow-sm border border-soft-grey"
                  : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBilling("annual")}
              className={`flex-1 py-2 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                billing === "annual"
                  ? "bg-white text-ink-black shadow-sm border border-soft-grey"
                  : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              Annual {savings > 0 && <span className="text-easel-green">(save ${savings})</span>}
            </button>
          </div>

          {/* Price breakdown */}
          <div className="border-t border-soft-grey pt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-metadata-grey">{plan.name} — {billing === "annual" ? "Annual" : "Monthly"}</span>
              <span className="font-medium text-ink-black">${price}.00</span>
            </div>
            {billing === "annual" && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-metadata-grey">Equivalent monthly</span>
                <span className="font-medium text-ink-black">${(price / 12).toFixed(2)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm font-semibold pt-2 border-t border-soft-grey">
              <span className="text-ink-black">Total due today</span>
              <span className="text-ink-black">${price}.00</span>
            </div>
          </div>
        </div>

        {/* Provider selector */}
        {activeProviders.length > 0 && (
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
              Payment method
            </h3>
            <div className="space-y-2">
              {activeProviders.map((p) => {
                const isSelected = selectedProvider === p.provider;
                return (
                  <button
                    key={p.provider}
                    onClick={() => setSelectedProvider(p.provider)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors text-left ${
                      isSelected
                        ? "bg-white border-2 border-easel-green/30"
                        : "bg-paper/50 border-soft-grey hover:bg-white"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center shrink-0">
                      <ProviderIcon provider={p.provider} className="w-4 h-4 text-ink-black" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-ink-black">
                        <ProviderLabel provider={p.provider} />
                      </div>
                      <div className="text-[11px] text-metadata-grey">
                        <ProviderDescription provider={p.provider} />
                      </div>
                    </div>
                    {isSelected && (
                      <div className="flex items-center gap-1 text-[11px] text-easel-green font-medium">
                        <Shield className="w-3 h-3" />
                        Selected
                      </div>
                    )}
                    {p.mode === "test" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                        Test
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600">{error}</p>
          </div>
        )}

        {/* CTA */}
        <button
          onClick={handleCheckout}
          disabled={loading || activeProviders.length === 0}
          className="w-full py-3 rounded-xl bg-ink-black text-white text-sm font-inter font-semibold hover:bg-soft-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Preparing secure checkout...
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4" />
              Pay ${price}.00 — Continue
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-metadata-grey mt-3 flex items-center justify-center gap-1">
          <Shield className="w-3 h-3" />
          Encrypted checkout. We never store your card details.
        </p>

        <p className="text-center text-[11px] text-metadata-grey mt-4">
          Questions?{" "}
          <Link to="/support" className="text-easel-green hover:underline">
            Contact support
          </Link>
        </p>
      </div>
    </div>
  );
}