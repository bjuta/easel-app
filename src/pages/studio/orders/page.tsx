import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  Loader2,
  Receipt,
  ArrowRight,
  Package,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import InvoiceDownloadButton from "@/components/feature/InvoiceDownloadButton";

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  final_price: number;
  subtotal: number;
}

interface Order {
  id: number;
  status: string;
  currency: string;
  subtotal_items: number | null;
  shipping_total: number | null;
  tax_total: number | null;
  discount_price: number | null;
  payment_provider: string;
  checkout_session_id: string | null;
  customer_notes: string | null;
  created_at: string;
  updated_at: string;
  customer_id: string | null;
  recipient: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  } | null;
  order_items: OrderItem[];
}

function formatCurrency(amount: number | null, currency = "USD"): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function orderTotal(order: Order): number {
  const subtotal = order.subtotal_items ?? 0;
  const shipping = order.shipping_total ?? 0;
  const tax = order.tax_total ?? 0;
  const discount = order.discount_price ?? 0;
  return Math.max(0, subtotal + shipping + tax - discount);
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { icon: React.ElementType; label: string; classes: string }
  > = {
    pending_payment: {
      icon: Clock,
      label: "Pending",
      classes: "bg-amber-50 text-amber-700 border-amber-200",
    },
    paid: {
      icon: CheckCircle2,
      label: "Paid",
      classes: "bg-easel-green/10 text-easel-green border-easel-green/20",
    },
    processing: {
      icon: RefreshCw,
      label: "Processing",
      classes: "bg-sky-50 text-sky-700 border-sky-200",
    },
    shipped: {
      icon: Package,
      label: "Shipped",
      classes: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    delivered: {
      icon: CheckCircle2,
      label: "Delivered",
      classes: "bg-easel-green/10 text-easel-green border-easel-green/20",
    },
    cancelled: {
      icon: XCircle,
      label: "Cancelled",
      classes: "bg-red-50 text-red-600 border-red-200",
    },
    refunded: {
      icon: AlertCircle,
      label: "Refunded",
      classes: "bg-warm-grey text-metadata-grey border-soft-grey",
    },
  };

  const c = config[status] || {
    icon: AlertCircle,
    label: status.replace(/_/g, " "),
    classes: "bg-warm-grey text-metadata-grey border-soft-grey",
  };
  const Icon = c.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium font-inter border whitespace-nowrap ${c.classes}`}
    >
      <Icon className="w-3 h-3" />
      {c.label}
    </span>
  );
}

function OrderCard({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      {/* Header row */}
      <div className="px-5 py-4 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-ink-black font-inter">
              Order #{String(order.id).padStart(6, "0")}
            </span>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-[11px] text-metadata-grey font-inter">
            {formatDate(order.created_at)}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="font-garamond text-lg font-semibold text-ink-black">
            {formatCurrency(orderTotal(order), order.currency)}
          </div>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-inter text-metadata-grey hover:text-ink-black transition-colors mt-1"
          >
            {expanded ? "Hide details" : "View details"}
            {expanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-soft-grey">
          {/* Items */}
          <div className="px-5 py-3">
            <h4 className="text-[11px] font-semibold text-metadata-grey uppercase tracking-wider mb-2">
              Items
            </h4>
            <div className="space-y-2">
              {order.order_items?.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-xs font-inter"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                      <Package className="w-3.5 h-3.5 text-metadata-grey" />
                    </div>
                    <span className="text-ink-black truncate">
                      {item.product_name}
                    </span>
                    <span className="text-metadata-grey shrink-0">
                      × {item.quantity}
                    </span>
                  </div>
                  <span className="text-ink-black font-medium shrink-0">
                    {formatCurrency(item.subtotal, order.currency)}
                  </span>
                </div>
              )) || (
                <p className="text-xs text-metadata-grey">No item details available.</p>
              )}
            </div>
          </div>

          {/* Totals */}
          <div className="px-5 py-3 border-t border-soft-grey bg-paper/30">
            <div className="space-y-1.5 text-xs font-inter">
              <div className="flex justify-between">
                <span className="text-metadata-grey">Subtotal</span>
                <span className="text-ink-black">
                  {formatCurrency(order.subtotal_items, order.currency)}
                </span>
              </div>
              {(order.shipping_total ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-metadata-grey">Shipping</span>
                  <span className="text-ink-black">
                    {formatCurrency(order.shipping_total, order.currency)}
                  </span>
                </div>
              )}
              {(order.tax_total ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-metadata-grey">Tax</span>
                  <span className="text-ink-black">
                    {formatCurrency(order.tax_total, order.currency)}
                  </span>
                </div>
              )}
              {(order.discount_price ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-easel-green">Discount</span>
                  <span className="text-easel-green">
                    −{formatCurrency(order.discount_price, order.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-soft-grey">
                <span className="font-semibold text-ink-black">Total</span>
                <span className="font-semibold text-ink-black">
                  {formatCurrency(orderTotal(order), order.currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Meta */}
          <div className="px-5 py-3 border-t border-soft-grey flex items-center justify-between">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-inter text-metadata-grey">
              <span className="inline-flex items-center gap-1">
                <CreditCard className="w-3 h-3" />
                {order.payment_provider}
              </span>
              {order.checkout_session_id && (
                <span className="font-mono text-[10px] opacity-70">
                  Session: {order.checkout_session_id.slice(0, 16)}...
                </span>
              )}
            </div>
            <InvoiceDownloadButton order={order} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchOrders() {
    setLoading(true);
    setError(null);

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;

    if (!userId) {
      setLoading(false);
      setError("You must be signed in to view orders.");
      return;
    }

    const { data, error: fetchErr } = await supabase
      .from("order_headers")
      .select("*, order_items(*)")
      .eq("customer_id", userId)
      .order("created_at", { ascending: false });

    if (fetchErr) {
      setError(fetchErr.message);
    } else {
      setOrders((data || []) as unknown as Order[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchOrders();

    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getUser().then(({ data: userData }) => {
      const userId = userData.user?.id;
      if (!userId) return;

      channel = supabase
        .channel("order-status-updates")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "order_headers",
            filter: `customer_id=eq.${userId}`,
          },
          (payload) => {
            setOrders((prev) => {
              if (payload.eventType === "INSERT") {
                const newOrder = payload.new as unknown as Order;
                // avoid duplicates
                if (prev.some((o) => o.id === newOrder.id)) return prev;
                return [newOrder, ...prev];
              }
              if (payload.eventType === "UPDATE") {
                const updated = payload.new as unknown as Order;
                return prev.map((o) =>
                  o.id === updated.id ? { ...o, ...updated } : o,
                );
              }
              if (payload.eventType === "DELETE") {
                const removed = payload.old as { id: number };
                return prev.filter((o) => o.id !== removed.id);
              }
              return prev;
            });
          },
        )
        .subscribe();
    });

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const totalSpent = orders.reduce(
    (sum, o) => sum + (o.subtotal_items ?? 0),
    0,
  );

  return (
    <div className="min-h-screen bg-paper font-inter">
      {/* Header */}
      <div className="border-b border-soft-grey bg-white">
        <div className="max-w-3xl mx-auto px-4 md:px-6 h-14 flex items-center gap-3">
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-metadata-grey hover:text-ink-black transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Studio
          </Link>
          <span className="text-soft-grey">/</span>
          <span className="text-xs font-medium text-ink-black">Order History</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 md:px-6 py-8">
        {/* Title + stats */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="font-garamond text-2xl font-semibold text-ink-black mb-1">
              Order History
            </h1>
            <p className="text-xs text-metadata-grey">
              View your past payments, invoices, and subscription upgrades.
            </p>
          </div>
          {orders.length > 0 && (
            <div className="text-right shrink-0">
              <p className="text-[11px] text-metadata-grey">Total spent</p>
              <p className="font-garamond text-xl font-semibold text-ink-black">
                {formatCurrency(totalSpent)}
              </p>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600">{error}</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-5 h-5 text-easel-green animate-spin" />
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && orders.length === 0 && (
          <div className="bg-white rounded-xl border border-soft-grey p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-paper border border-soft-grey flex items-center justify-center mx-auto mb-4">
              <Receipt className="w-5 h-5 text-metadata-grey" />
            </div>
            <h2 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              No orders yet
            </h2>
            <p className="text-xs text-metadata-grey max-w-xs mx-auto mb-5">
              Your order history will appear here once you upgrade to a paid plan or make a purchase.
            </p>
            <Link
              to="/studio/upgrade"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
            >
              Explore plans
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Orders list */}
        {!loading && !error && orders.length > 0 && (
          <>
            <div className="space-y-3">
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <p className="text-[11px] text-metadata-grey">
                Showing {orders.length} order{orders.length !== 1 ? "s" : ""}
              </p>
              <button
                onClick={fetchOrders}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-metadata-grey hover:text-ink-black transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}