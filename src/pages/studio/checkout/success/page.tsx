import { useEffect, useState, useRef } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Loader2,
  ArrowRight,
  Receipt,
  Download,
  Calendar,
  CreditCard,
  Zap,
  Crown,
  Users,
  Building2,
  Clock,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import ConfettiCelebration from "@/components/feature/ConfettiCelebration";

interface OrderDetails {
  id: number;
  planName: string;
  amount: number;
  provider: string;
  billing: string;
  createdAt: string;
  status: string;
  receiptUrl?: string;
}

const PLAN_ICONS: Record<string, React.ElementType> = {
  creator: Crown,
  team: Users,
  enterprise: Building2,
};

export default function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get("session_id");
  const orderIdParam = searchParams.get("order_id");

  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(8);
  const confettiFired = useRef(false);

  // Resolve order from session_id or order_id
  useEffect(() => {
    async function resolveOrder() {
      if (!sessionId && !orderIdParam) {
        setStatus("error");
        setErrorMsg(
          "No session or order ID found in the URL. If you completed payment, it may take a moment to sync."
        );
        return;
      }

      try {
        let orderData: {
          id: number;
          payment_provider: string;
          status: string;
          subtotal_items: number;
          created_at: string;
          checkout_session_id: string | null;
          order_items: Array<{
            product_name: string;
            unit_price: number;
          }>;
        } | null = null;

        if (sessionId) {
          const { data } = await supabase
            .from("order_headers")
            .select("id, payment_provider, status, subtotal_items, created_at, checkout_session_id, order_items(product_name, unit_price)")
            .eq("checkout_session_id", sessionId)
            .maybeSingle();
          orderData = data as typeof orderData;
        }

        // Fallback to order_id if no session match, or if only order_id was provided
        if (!orderData && orderIdParam) {
          const { data } = await supabase
            .from("order_headers")
            .select("id, payment_provider, status, subtotal_items, created_at, checkout_session_id, order_items(product_name, unit_price)")
            .eq("id", orderIdParam)
            .maybeSingle();
          orderData = data as typeof orderData;
        }

        if (!orderData) {
          setStatus("error");
          setErrorMsg(
            "We could not find your order. It may still be processing—check back in a minute or contact support."
          );
          return;
        }

        const firstItem = orderData.order_items?.[0];
        const rawName = firstItem?.product_name || "your plan";
        const planName = rawName.replace(/Plan\s*—.*/, "Plan").trim();
        const billingCycle = rawName.toLowerCase().includes("annual") ? "annual" : "monthly";

        setOrder({
          id: orderData.id,
          planName: rawName || "Easel Plan",
          amount: firstItem?.unit_price ?? orderData.subtotal_items ?? 0,
          provider: orderData.payment_provider,
          billing: billingCycle,
          createdAt: orderData.created_at,
          status: orderData.status,
        });

        // Refresh profile subscription state
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from("profiles")
            .select("plan, plan_status")
            .eq("id", user.id)
            .maybeSingle();
        }

        setStatus("success");
      } catch {
        setStatus("error");
        setErrorMsg("Something went wrong while confirming your payment. Please contact support.");
      }
    }

    resolveOrder();
  }, [sessionId, orderIdParam]);

  // Auto-redirect countdown
  useEffect(() => {
    if (status !== "success") return;
    if (secondsLeft <= 0) {
      navigate("/studio");
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [status, secondsLeft, navigate]);

  // Confetti on success
  useEffect(() => {
    if (status === "success" && !confettiFired.current) {
      confettiFired.current = true;
    }
  }, [status]);

  const PlanIcon = order?.planName
    ? PLAN_ICONS[Object.keys(PLAN_ICONS).find((k) =>
        order.planName.toLowerCase().includes(k)
      ) || "creator"]
    : Crown;

  const formattedAmount = order?.amount
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(order.amount)
    : null;

  const formattedDate = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const providerDisplay =
    order?.provider === "lemon_squeezy"
      ? "Lemon Squeezy"
      : order?.provider === "stripe"
        ? "Stripe"
        : order?.provider || "—";

  return (
    <div className="min-h-screen bg-paper font-inter flex items-start justify-center px-4 py-12 md:py-20">
      <ConfettiCelebration active={status === "success"} />

      <div className="max-w-md w-full">
        {/* Verifying */}
        {status === "verifying" && (
          <div className="text-center mt-12">
            <div className="w-16 h-16 rounded-full bg-paper border border-soft-grey flex items-center justify-center mx-auto mb-6">
              <Loader2 className="w-7 h-7 text-easel-green animate-spin" />
            </div>
            <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
              Confirming your payment...
            </h1>
            <p className="text-sm text-metadata-grey max-w-xs mx-auto">
              Hang tight while we sync your subscription and prepare your receipt.
            </p>
          </div>
        )}

        {/* Success */}
        {status === "success" && order && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Top badge */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-easel-green/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-easel-green" />
              </div>
              <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-1">
                Payment confirmed
              </h1>
              <p className="text-sm text-metadata-grey">
                Welcome to {order.planName.split("—")[0].trim()}. Your studio is upgrading now.
              </p>
            </div>

            {/* Receipt card */}
            <div className="bg-white rounded-2xl border border-soft-grey shadow-sm overflow-hidden mb-6">
              {/* Header stripe */}
              <div className="h-1.5 bg-easel-green" />

              <div className="p-5 md:p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-metadata-grey" />
                    <span className="text-xs font-semibold text-metadata-grey uppercase tracking-wider">
                      Receipt
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-metadata-grey bg-paper px-2 py-0.5 rounded">
                    #{String(order.id).padStart(6, "0")}
                  </span>
                </div>

                {/* Plan row */}
                <div className="flex items-start gap-3 mb-5 pb-5 border-b border-soft-grey">
                  <div className="w-10 h-10 rounded-lg bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                    <PlanIcon className="w-5 h-5 text-easel-green" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-ink-black truncate">
                      {order.planName}
                    </h3>
                    <p className="text-xs text-metadata-grey capitalize">
                      {order.billing} billing &middot; {providerDisplay}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-ink-black">{formattedAmount}</div>
                    <div className="text-[11px] text-metadata-grey">USD</div>
                  </div>
                </div>

                {/* Meta rows */}
                <div className="space-y-3 text-xs text-metadata-grey mb-5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Date
                    </span>
                    <span className="text-ink-black font-medium">{formattedDate}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" />
                      Method
                    </span>
                    <span className="text-ink-black font-medium">{providerDisplay}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Status
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-easel-green bg-easel-green/10 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Paid
                    </span>
                  </div>
                </div>

                {/* Total */}
                <div className="flex items-center justify-between pt-4 border-t border-soft-grey">
                  <span className="text-sm font-medium text-ink-black">Total paid</span>
                  <span className="text-lg font-semibold text-ink-black">{formattedAmount}</span>
                </div>
              </div>
            </div>

            {/* Next steps */}
            <div className="bg-white rounded-xl border border-soft-grey p-5 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-easel-green" />
                <span className="text-xs font-semibold text-ink-black">What happens next</span>
              </div>
              <ul className="space-y-2.5">
                <li className="flex items-start gap-2.5 text-xs text-metadata-grey">
                  <div className="w-5 h-5 rounded-full bg-easel-green/10 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-easel-green" />
                  </div>
                  <span>
                    Your plan upgrade is being applied to your account.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-xs text-metadata-grey">
                  <div className="w-5 h-5 rounded-full bg-easel-green/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Zap className="w-3 h-3 text-easel-green" />
                  </div>
                  <span>
                    Refresh the studio to see your new limits and features.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 text-xs text-metadata-grey">
                  <div className="w-5 h-5 rounded-full bg-easel-green/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Receipt className="w-3 h-3 text-easel-green" />
                  </div>
                  <span>
                    A receipt has been sent to your email.
                  </span>
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <Link
                to="/studio"
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-ink-black text-white text-sm font-inter font-semibold hover:bg-soft-black transition-colors whitespace-nowrap"
              >
                Go to Studio
                <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white border border-soft-grey text-sm font-medium text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Print receipt
                </button>
                <Link
                  to="/studio/orders"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white border border-soft-grey text-sm font-medium text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Order history
                </Link>
              </div>
            </div>

            {/* Countdown */}
            <p className="text-center text-[11px] text-metadata-grey mt-4">
              Redirecting to studio in{" "}
              <span className="font-mono font-medium text-ink-black">{secondsLeft}s</span>
            </p>
          </div>
        )}

        {/* Error */}
        {status === "error" && (
          <div className="text-center mt-12 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="w-16 h-16 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mx-auto mb-5">
              <span className="text-red-500 text-xl font-bold">!</span>
            </div>
            <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
              We could not confirm your payment
            </h1>
            <p className="text-sm text-metadata-grey mb-6 max-w-xs mx-auto">
              {errorMsg || "Please contact support if you believe this is an error."}
            </p>

            <div className="space-y-3 max-w-xs mx-auto">
              <Link
                to="/studio/upgrade"
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-ink-black text-white text-sm font-inter font-semibold hover:bg-soft-black transition-colors whitespace-nowrap"
              >
                Back to plans
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/support"
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-white border border-soft-grey text-sm font-medium text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
              >
                Contact support
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}