import { useState, useEffect, useCallback } from "react";
import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  Copy,
  ExternalLink,
  KeyRound,
  Zap,
  Info,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  StatusBadge,
  LoadingSpinner,
} from "../components/AdminComponents";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";

// ─── Types ───────────────────────────────────────────────────────────────

interface ProviderStatus {
  provider: string;
  configured: boolean;
  keys?: {
    test?: boolean;
    live?: boolean;
  };
  variant_mappings?: boolean;
  missing_variants?: string[];
  message: string;
}

interface PaymentProvider {
  id: number;
  provider: string;
  mode: "test" | "live";
  is_active: boolean;
  webhook_url: string | null;
  currency: string;
  created_at: string;
  updated_at: string;
}

// ─── Components ──────────────────────────────────────────────────────────

function StripeStatusCard({
  status,
  loading,
  onRefresh,
}: {
  status: ProviderStatus | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const connected = status?.configured ?? false;
  const testReady = status?.keys?.test ?? false;
  const liveReady = status?.keys?.live ?? false;

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-6">
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              connected ? "bg-green-50" : "bg-amber-50"
            }`}
          >
            {connected ? (
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-inter font-semibold text-ink-black">
              Stripe
            </h2>
            <p className="text-[10px] text-metadata-grey font-inter">
              Payment processing via Stripe Checkout
            </p>
          </div>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Checking..." : "Check status"}
        </button>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <StatusBadge
          status={connected ? "pass" : "fail"}
          size="sm"
          label={connected ? "Connected" : "Not configured"}
        />
        {testReady && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-inter font-medium">
            <KeyRound className="w-3 h-3" />
            Test keys
          </span>
        )}
        {liveReady && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[10px] font-inter font-medium">
            <ShieldCheck className="w-3 h-3" />
            Live keys
          </span>
        )}
      </div>

      <p className="text-xs text-metadata-grey font-inter leading-relaxed">
        {status?.message || "Checking connection to Stripe..."}
      </p>

      {!connected && (
        <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-amber-800 font-inter leading-relaxed">
              <p className="font-medium mb-1">Setup required</p>
              <p>
                Add your Stripe secret keys via the{" "}
                <strong>Supabase Dashboard</strong> → Project Settings → Edge
                Functions → Secrets. Use{" "}
                <code className="px-1 py-0.5 bg-amber-100 rounded text-[10px] font-mono">
                  STRIPE_TEST_SECRET_KEY
                </code>{" "}
                and{" "}
                <code className="px-1 py-0.5 bg-amber-100 rounded text-[10px] font-mono">
                  STRIPE_LIVE_SECRET_KEY
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LemonSqueezyStatusCard({
  status,
  loading,
  onRefresh,
}: {
  status: ProviderStatus | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const connected = status?.configured ?? false;
  const mapped = status?.variant_mappings ?? false;
  const missing = status?.missing_variants ?? [];

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-6">
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              connected ? "bg-green-50" : "bg-amber-50"
            }`}
          >
            {connected ? (
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-inter font-semibold text-ink-black">
              Lemon Squeezy
            </h2>
            <p className="text-[10px] text-metadata-grey font-inter">
              Simplified payments with automatic tax handling
            </p>
          </div>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Checking..." : "Check status"}
        </button>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <StatusBadge
          status={connected && mapped ? "pass" : "fail"}
          size="sm"
          label={connected && mapped ? "Connected" : connected ? "Needs variants" : "Not configured"}
        />
        {connected && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[10px] font-inter font-medium">
            <KeyRound className="w-3 h-3" />
            API key
          </span>
        )}
        {mapped && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[10px] font-inter font-medium">
            <Zap className="w-3 h-3" />
            Variants mapped
          </span>
        )}
      </div>

      <p className="text-xs text-metadata-grey font-inter leading-relaxed">
        {status?.message || "Checking connection to Lemon Squeezy..."}
      </p>

      {connected && !mapped && missing.length > 0 && (
        <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-amber-800 font-inter leading-relaxed">
              <p className="font-medium mb-1">Missing variant mappings</p>
              <p>Add these to your Edge Function secrets after creating products in Lemon Squeezy:</p>
              <ul className="mt-1 space-y-0.5">
                {missing.map((v) => (
                  <li key={v}>
                    <code className="px-1 py-0.5 bg-amber-100 rounded text-[10px] font-mono">{v}</code>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {!connected && (
        <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-amber-800 font-inter leading-relaxed">
              <p className="font-medium mb-1">Setup required</p>
              <p>
                Add your Lemon Squeezy API key via the{" "}
                <strong>Supabase Dashboard</strong> → Project Settings → Edge
                Functions → Secrets. Use{" "}
                <code className="px-1 py-0.5 bg-amber-100 rounded text-[10px] font-mono">
                  LEMON_SQUEEZY_API_KEY
                </code>{" "}
                and{" "}
                <code className="px-1 py-0.5 bg-amber-100 rounded text-[10px] font-mono">
                  LEMON_SQUEEZY_STORE_ID
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ModeToggle({
  provider,
  onUpdate,
}: {
  provider: PaymentProvider | null;
  onUpdate: (mode: "test" | "live") => void;
}) {
  const current = provider?.mode ?? "test";
  const saving = provider === null;

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-6">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-4 h-4 text-ink-black" />
        <h2 className="text-sm font-inter font-semibold text-ink-black">
          Processing Mode
        </h2>
      </div>
      <p className="text-[11px] text-metadata-grey font-inter mb-4 leading-relaxed">
        Toggle between Test and Live mode. Test mode simulates transactions.
        Live mode processes real payments.
      </p>

      <div className="flex items-center gap-3">
        <button
          onClick={() => onUpdate("test")}
          disabled={saving || current === "test"}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-inter font-medium transition-colors border ${
            current === "test"
              ? "bg-blue-50 border-blue-200 text-blue-700"
              : "border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-paper"
          } disabled:cursor-not-allowed`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          Test Mode
        </button>
        <button
          onClick={() => onUpdate("live")}
          disabled={saving || current === "live"}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-inter font-medium transition-colors border ${
            current === "live"
              ? "bg-green-50 border-green-200 text-green-700"
              : "border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-paper"
          } disabled:cursor-not-allowed`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Live Mode
        </button>
      </div>

      {current === "live" && (
        <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-800 font-inter leading-relaxed">
            <strong>Live mode active.</strong> All transactions will process
            real payments. Ensure your provider keys are configured and your
            account is verified.
          </p>
        </div>
      )}

      {current === "test" && (
        <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-blue-800 font-inter leading-relaxed">
            <strong>Test mode active.</strong> Transactions will be simulated.
            For Stripe, use test card numbers (e.g.{" "}
            <code className="px-1 py-0.5 bg-blue-100 rounded text-[10px] font-mono">
              4242 4242 4242 4242
            </code>
            ) to simulate payments without charging real cards.
          </p>
        </div>
      )}
    </div>
  );
}

function WebhookCard({ webhookUrl, provider }: { webhookUrl: string | null; provider: string }) {
  const [copied, setCopied] = useState(false);
  const url =
    webhookUrl ||
    `${window.location.origin}/functions/v1/${provider === "lemon_squeezy" ? "create-lemon-squeezy-checkout" : "create-stripe-checkout"}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-6">
      <div className="flex items-center gap-2 mb-4">
        <ExternalLink className="w-4 h-4 text-ink-black" />
        <h2 className="text-sm font-inter font-semibold text-ink-black">
          Webhook & Endpoint
        </h2>
      </div>
      <p className="text-[11px] text-metadata-grey font-inter mb-4 leading-relaxed">
        Use this endpoint URL in your payment dashboard or share it with your checkout integration.
      </p>

      <div className="flex items-center gap-2">
        <div className="flex-1 bg-paper rounded-lg px-3 py-2.5 border border-soft-grey text-xs font-mono text-ink-black truncate">
          {url}
        </div>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
        >
          {copied ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy URL
            </>
          )}
        </button>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between py-2 border-b border-soft-grey/50">
          <span className="text-[11px] text-metadata-grey font-inter">
            Checkout endpoint
          </span>
          <span className="text-[11px] font-inter text-ink-black">
            POST /functions/v1/create-stripe-checkout
          </span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-soft-grey/50">
          <span className="text-[11px] text-metadata-grey font-inter">
            Checkout endpoint
          </span>
          <span className="text-[11px] font-inter text-ink-black">
            POST /functions/v1/create-lemon-squeezy-checkout
          </span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-soft-grey/50">
          <span className="text-[11px] text-metadata-grey font-inter">
            Status endpoint (Stripe)
          </span>
          <span className="text-[11px] font-inter text-ink-black">
            GET /functions/v1/create-stripe-checkout
          </span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span className="text-[11px] text-metadata-grey font-inter">
            Status endpoint (Lemon Squeezy)
          </span>
          <span className="text-[11px] font-inter text-ink-black">
            GET /functions/v1/create-lemon-squeezy-checkout
          </span>
        </div>
      </div>
    </div>
  );
}

function ProviderToggle({
  providers,
  onToggle,
}: {
  providers: PaymentProvider[];
  onToggle: (id: number, active: boolean) => void;
}) {
  return (
    <div className="bg-white rounded-xl border border-soft-grey p-6">
      <div className="flex items-center gap-2 mb-4">
        <CreditCard className="w-4 h-4 text-ink-black" />
        <h2 className="text-sm font-inter font-semibold text-ink-black">
          Active Providers
        </h2>
      </div>
      <p className="text-[11px] text-metadata-grey font-inter mb-4 leading-relaxed">
        Enable or disable which payment providers customers can use at checkout.
      </p>

      <div className="space-y-3">
        {providers.map((p) => {
          const isStripe = p.provider === "stripe";
          return (
            <div
              key={p.id}
              className="flex items-center justify-between p-3 rounded-lg border border-soft-grey"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center shrink-0">
                  {isStripe ? (
                    <CreditCard className="w-4 h-4 text-ink-black" />
                  ) : (
                    <Zap className="w-4 h-4 text-ink-black" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-medium text-ink-black capitalize">
                    {p.provider === "lemon_squeezy" ? "Lemon Squeezy" : p.provider}
                  </div>
                  <div className="text-[11px] text-metadata-grey">
                    {p.mode === "live" ? "Live" : "Test"} mode
                  </div>
                </div>
              </div>
              <button
                onClick={() => onToggle(p.id, !p.is_active)}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  p.is_active ? "bg-easel-green" : "bg-soft-grey"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                    p.is_active ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SetupGuide() {
  const steps = [
    {
      label: "Create Stripe or Lemon Squeezy account",
      detail: "Sign up at stripe.com or lemonsqueezy.com and complete verification.",
      done: null,
    },
    {
      label: "Get API keys",
      detail:
        "From your provider dashboard, copy the secret API keys for Test and Live modes.",
      done: null,
    },
    {
      label: "Add to Supabase secrets",
      detail:
        "Dashboard → Project Settings → Edge Functions → Secrets. Add the required secrets for your chosen provider.",
      done: null,
    },
    {
      label: "Map product variants (Lemon Squeezy only)",
      detail:
        "Create products in Lemon Squeezy, then add the variant IDs to Supabase Edge Function secrets.",
      done: null,
    },
    {
      label: "Toggle Live mode",
      detail:
        "Return to this page and switch from Test to Live when you're ready to process real payments.",
      done: null,
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-soft-grey p-6">
      <h2 className="text-sm font-inter font-semibold text-ink-black mb-4">
        Setup Checklist
      </h2>
      <div className="space-y-4">
        {steps.map((step, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-paper flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-[10px] font-inter font-semibold text-metadata-grey">
                {i + 1}
              </span>
            </div>
            <div>
              <p className="text-xs font-inter font-medium text-ink-black">
                {step.label}
              </p>
              <p className="text-[10px] text-metadata-grey font-inter leading-relaxed mt-0.5">
                {step.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function PaymentProvidersPage() {
  const { org } = useAdminOrg();
  const [stripeStatus, setStripeStatus] = useState<ProviderStatus | null>(null);
  const [lemonStatus, setLemonStatus] = useState<ProviderStatus | null>(null);
  const [providers, setProviders] = useState<PaymentProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingStripe, setCheckingStripe] = useState(false);
  const [checkingLemon, setCheckingLemon] = useState(false);
  const [savingMode, setSavingMode] = useState(false);

  const loadProviders = useCallback(async () => {
    if (!org) return;
    const { data } = await supabase
      .from("payment_providers")
      .select("*")
      .eq("organization_id", org.id);

    const existing = (data || []) as PaymentProvider[];
    const required = ["stripe", "lemon_squeezy"];
    const seeded: PaymentProvider[] = [];

    for (const name of required) {
      if (!existing.find((p) => p.provider === name)) {
        const { data: inserted } = await supabase
          .from("payment_providers")
          .insert({
            provider: name,
            mode: "test",
            is_active: name === "stripe",
            currency: "USD",
            organization_id: org.id,
          })
          .select()
          .single();
        if (inserted) seeded.push(inserted as PaymentProvider);
      }
    }

    setProviders([...existing, ...seeded]);
  }, [org]);

  const checkStripe = useCallback(async () => {
    setCheckingStripe(true);
    try {
      const { functions } = supabase;
      const { data, error } = await functions.invoke(
        "create-stripe-checkout",
        { method: "GET" }
      );
      if (error) throw error;
      setStripeStatus(data as ProviderStatus);
    } catch (err) {
      console.error("Stripe status check failed:", err);
      setStripeStatus({
        provider: "stripe",
        configured: false,
        message:
          "Could not reach the Stripe status endpoint. Ensure the edge function is deployed.",
      });
    } finally {
      setCheckingStripe(false);
    }
  }, []);

  const checkLemonSqueezy = useCallback(async () => {
    setCheckingLemon(true);
    try {
      const { functions } = supabase;
      const { data, error } = await functions.invoke(
        "create-lemon-squeezy-checkout",
        { method: "GET" }
      );
      if (error) throw error;
      setLemonStatus(data as ProviderStatus);
    } catch (err) {
      console.error("Lemon Squeezy status check failed:", err);
      setLemonStatus({
        provider: "lemon_squeezy",
        configured: false,
        message:
          "Could not reach the Lemon Squeezy status endpoint. Ensure the edge function is deployed.",
      });
    } finally {
      setCheckingLemon(false);
    }
  }, []);

  const updateMode = useCallback(
    async (mode: "test" | "live") => {
      const stripeProvider = providers.find((p) => p.provider === "stripe");
      if (!stripeProvider || !org) return;
      setSavingMode(true);
      await supabase
        .from("payment_providers")
        .update({ mode, updated_at: new Date().toISOString() })
        .eq("id", stripeProvider.id);
      setProviders((prev) =>
        prev.map((p) => (p.id === stripeProvider.id ? { ...p, mode } : p))
      );
      setSavingMode(false);
    },
    [providers, org]
  );

  const toggleProvider = useCallback(
    async (id: number, active: boolean) => {
      await supabase
        .from("payment_providers")
        .update({ is_active: active, updated_at: new Date().toISOString() })
        .eq("id", id);
      setProviders((prev) =>
        prev.map((p) => (p.id === id ? { ...p, is_active: active } : p))
      );
    },
    []
  );

  const stripeProvider = providers.find((p) => p.provider === "stripe");

  useEffect(() => {
    if (org) {
      loadProviders();
      checkStripe();
      checkLemonSqueezy();
      setLoading(false);
    }
  }, [org, loadProviders, checkStripe, checkLemonSqueezy]);

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Payment Providers"
        subtitle="Configure Stripe and Lemon Squeezy keys, toggle test/live mode, and manage your payment processing setup."
      />

      {loading ? (
        <LoadingSpinner text="Loading payment configuration..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            <StripeStatusCard
              status={stripeStatus}
              loading={checkingStripe}
              onRefresh={checkStripe}
            />
            <LemonSqueezyStatusCard
              status={lemonStatus}
              loading={checkingLemon}
              onRefresh={checkLemonSqueezy}
            />
            <ModeToggle provider={stripeProvider ?? null} onUpdate={updateMode} />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <WebhookCard
              webhookUrl={stripeProvider?.webhook_url ?? null}
              provider="stripe"
            />
            <ProviderToggle providers={providers} onToggle={toggleProvider} />
            <SetupGuide />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}