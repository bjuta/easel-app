import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  ArrowUpDown,
  AlertCircle,
  RotateCcw,
  Loader2,
  Receipt,
  DollarSign,
  User,
  ExternalLink,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  StatusBadge,
  LoadingSpinner,
} from "../components/AdminComponents";
import { supabase } from "@/lib/supabase";

// ─── Types ───────────────────────────────────────────────────────────────

interface OrderHeader {
  id: number;
  customer_id: string | null;
  status: string;
  payment_provider: string;
  checkout_session_id: string | null;
  payment_id: string | null;
  currency: string;
  subtotal_items: number | null;
  shipping_total: number | null;
  tax_total: number | null;
  discount_price: number | null;
  customer_notes: string | null;
  admin_notes: string | null;
  recipient: Record<string, string> | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  customer?: { email: string; full_name: string | null } | null;
}

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  final_price: number | null;
  subtotal: number | null;
}

type StatusFilter = "all" | "pending_payment" | "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";
type SortField = "created_at" | "subtotal_items" | "status";
type SortDir = "asc" | "desc";

// ─── Helpers ───────────────────────────────────────────────────────────

function formatCurrency(amount: number | null, currency = "USD"): string {
  if (amount === null || amount === undefined) return "\u2014";
  const symbol = currency === "USD" ? "$" : currency;
  return `${symbol}${amount.toFixed(2)}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusMeta(status: string): {
  badge: "pass" | "fail" | "warning" | "not_run" | "info";
  icon: React.ElementType;
  label: string;
} {
  const map: Record<string, { badge: "pass" | "fail" | "warning" | "not_run" | "info"; icon: React.ElementType; label: string }> = {
    pending_payment: { badge: "warning", icon: Clock, label: "Pending" },
    paid: { badge: "pass", icon: CheckCircle2, label: "Paid" },
    processing: { badge: "info", icon: Loader2, label: "Processing" },
    shipped: { badge: "info", icon: CheckCircle2, label: "Shipped" },
    delivered: { badge: "pass", icon: CheckCircle2, label: "Delivered" },
    cancelled: { badge: "fail", icon: XCircle, label: "Cancelled" },
    refunded: { badge: "fail", icon: RotateCcw, label: "Refunded" },
  };
  return map[status] || { badge: "info", icon: AlertCircle, label: status };
}

// ─── Components ──────────────────────────────────────────────────────────

function OrderDetailDrawer({
  order,
  open,
  onClose,
}: {
  order: OrderHeader | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!open || !order) return null;

  const total =
    (order.subtotal_items ?? 0) +
    (order.shipping_total ?? 0) +
    (order.tax_total ?? 0) -
    (order.discount_price ?? 0);

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-[70]" onClick={onClose} />
      <div className="fixed top-0 right-0 bottom-0 z-[80] w-full sm:w-[520px] bg-white border-l border-soft-grey shadow-xl flex flex-col animate-scale-in-soft">
        <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-ink-black" />
            <h2 className="font-garamond text-base font-semibold text-ink-black">
              Order #{order.id}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md hover:bg-paper flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors"
          >
            \u2715
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Status */}
          <div className="flex items-center gap-3">
            <StatusBadge
              status={statusMeta(order.status).badge}
              label={statusMeta(order.status).label}
              size="md"
            />
            <span className="text-[11px] text-metadata-grey font-inter">
              {formatDate(order.created_at)}
            </span>
          </div>

          {/* Customer */}
          <div className="bg-paper rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-inter font-semibold text-ink-black flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              Customer
            </h3>
            <div className="text-xs text-metadata-grey font-inter space-y-1">
              <p className="text-ink-black font-medium">
                {order.recipient?.name || order.customer?.full_name || "Guest"}
              </p>
              <p>{order.recipient?.email || order.customer?.email || "\u2014"}</p>
              {order.customer_id && (
                <p className="text-[10px] font-mono mt-1">UID: {order.customer_id.slice(0, 12)}...</p>
              )}
            </div>
          </div>

          {/* Items */}
          <div>
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              Items
            </h3>
            {(order.order_items?.length ?? 0) === 0 ? (
              <p className="text-xs text-metadata-grey font-inter">No items recorded.</p>
            ) : (
              <div className="rounded-lg border border-soft-grey overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-paper border-b border-soft-grey">
                    <tr>
                      <th className="text-left px-3 py-2 font-inter font-medium text-metadata-grey">Product</th>
                      <th className="text-right px-3 py-2 font-inter font-medium text-metadata-grey">Qty</th>
                      <th className="text-right px-3 py-2 font-inter font-medium text-metadata-grey">Price</th>
                      <th className="text-right px-3 py-2 font-inter font-medium text-metadata-grey">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-grey">
                    {order.order_items?.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 font-inter text-ink-black">{item.product_name}</td>
                        <td className="px-3 py-2 font-inter text-ink-black text-right">{item.quantity}</td>
                        <td className="px-3 py-2 font-inter text-metadata-grey text-right">
                          {formatCurrency(item.unit_price)}
                        </td>
                        <td className="px-3 py-2 font-inter text-ink-black text-right font-medium">
                          {formatCurrency(item.subtotal ?? item.unit_price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment details */}
          <div>
            <h3 className="text-xs font-inter font-semibold text-ink-black mb-3 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              Payment
            </h3>
            <div className="bg-paper rounded-lg p-4 space-y-2 text-xs font-inter">
              <div className="flex justify-between">
                <span className="text-metadata-grey">Provider</span>
                <span className="text-ink-black capitalize">{order.payment_provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-metadata-grey">Subtotal</span>
                <span className="text-ink-black">{formatCurrency(order.subtotal_items)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-metadata-grey">Shipping</span>
                <span className="text-ink-black">{formatCurrency(order.shipping_total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-metadata-grey">Tax</span>
                <span className="text-ink-black">{formatCurrency(order.tax_total)}</span>
              </div>
              {order.discount_price ? (
                <div className="flex justify-between">
                  <span className="text-metadata-grey">Discount</span>
                  <span className="text-green-600">-{formatCurrency(order.discount_price)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-2 border-t border-soft-grey">
                <span className="font-semibold text-ink-black">Total</span>
                <span className="font-semibold text-ink-black">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          {/* Session & IDs */}
          {(order.checkout_session_id || order.payment_id) && (
            <div className="bg-paper rounded-lg p-4 space-y-2">
              <h3 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
                Reference IDs
              </h3>
              {order.checkout_session_id && (
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-metadata-grey">Session</span>
                  <span className="text-ink-black">{order.checkout_session_id.slice(0, 20)}...</span>
                </div>
              )}
              {order.payment_id && (
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-metadata-grey">Payment</span>
                  <span className="text-ink-black">{order.payment_id.slice(0, 20)}...</span>
                </div>
              )}
            </div>
          )}

          {/* Admin notes */}
          {order.admin_notes && (
            <div className="bg-paper rounded-lg p-4">
              <h3 className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-1">
                Admin Notes
              </h3>
              <p className="text-xs text-ink-black font-inter italic">{order.admin_notes}</p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="border-t border-soft-grey px-5 py-4 bg-white flex items-center gap-2">
          {order.status === "paid" && (
            <button
              disabled
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey cursor-not-allowed whitespace-nowrap"
              title="Stripe not connected \u2014 refund unavailable"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Issue refund
            </button>
          )}
          {order.checkout_session_id && (
            <a
              href={`https://dashboard.stripe.com/payments/${order.payment_id || ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View in Stripe
            </a>
          )}
        </div>
      </div>
    </>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function PaymentHistoryPage() {
  const [orders, setOrders] = useState<OrderHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedOrder, setSelectedOrder] = useState<OrderHeader | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    paid: 0,
    pending: 0,
    refunded: 0,
    revenue: 0,
  });

  const fetchOrders = useCallback(async () => {
    setRefreshing(true);
    try {
      const { data, error } = await supabase
        .from("order_headers")
        .select("*, order_items(*), customer:profiles(id, email, full_name)")
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;

      const mapped = (data || []).map((o: Record<string, unknown>) => ({
        ...o,
        customer: o.customer
          ? { email: (o.customer as { email?: string }).email ?? "", full_name: (o.customer as { full_name?: string }).full_name ?? null }
          : null,
      })) as OrderHeader[];

      setOrders(mapped);

      const revenue = mapped
        .filter((o) => o.status === "paid")
        .reduce((sum, o) => sum + (o.subtotal_items ?? 0), 0);

      setStats({
        total: mapped.length,
        paid: mapped.filter((o) => o.status === "paid").length,
        pending: mapped.filter((o) => o.status === "pending_payment").length,
        refunded: mapped.filter((o) => o.status === "refunded").length,
        revenue,
      });
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filtered = useMemo(() => {
    let result = [...orders];

    if (statusFilter !== "all") {
      result = result.filter((o) => o.status === statusFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          String(o.id).includes(q) ||
          (o.customer?.email ?? "").toLowerCase().includes(q) ||
          (o.recipient?.name ?? "").toLowerCase().includes(q) ||
          (o.customer_notes ?? "").toLowerCase().includes(q) ||
          (o.order_items ?? []).some((i) => i.product_name.toLowerCase().includes(q)),
      );
    }

    result.sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      if (sortField === "created_at") {
        aVal = new Date(a.created_at).getTime();
        bVal = new Date(b.created_at).getTime();
      } else if (sortField === "subtotal_items") {
        aVal = a.subtotal_items ?? 0;
        bVal = b.subtotal_items ?? 0;
      } else {
        aVal = a.status;
        bVal = b.status;
      }

      if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [orders, statusFilter, search, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const statusFilters: { value: StatusFilter; label: string; count?: number }[] = [
    { value: "all", label: "All", count: stats.total },
    { value: "pending_payment", label: "Pending", count: stats.pending },
    { value: "paid", label: "Paid", count: stats.paid },
    { value: "processing", label: "Processing" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "refunded", label: "Refunded", count: stats.refunded },
  ];

  const openDrawer = (order: OrderHeader) => {
    setSelectedOrder(order);
    setDrawerOpen(true);
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Payment History"
        subtitle="View all transactions, track revenue, and manage order statuses across the platform."
        primaryAction={
          <button
            onClick={fetchOrders}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Total Orders</p>
          <p className="text-xl font-inter font-bold text-ink-black">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Paid</p>
          <p className="text-xl font-inter font-bold text-green-700">{stats.paid}</p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Pending</p>
          <p className="text-xl font-inter font-bold text-amber-700">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">Revenue</p>
          <p className="text-xl font-inter font-bold text-ink-black flex items-center gap-1">
            <DollarSign className="w-4 h-4" />
            {formatCurrency(stats.revenue)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
          {statusFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-inter font-medium transition-colors whitespace-nowrap ${
                statusFilter === f.value
                  ? "bg-ink-black text-white"
                  : "bg-white border border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-paper"
              }`}
            >
              {f.label}
              {f.count !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${statusFilter === f.value ? "bg-white/20" : "bg-paper"}`}>
                  {f.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 lg:ml-auto">
          <div className="relative flex-1 lg:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search orders..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:ring-1 focus:ring-ink-black/20"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner text="Loading payment history..." />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg border border-soft-grey p-10 text-center">
          <Receipt className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
          <p className="text-sm font-inter font-medium text-ink-black mb-1">No orders found</p>
          <p className="text-xs text-metadata-grey font-inter">
            {search || statusFilter !== "all"
              ? "Try adjusting your filters."
              : "Orders will appear here once customers complete checkout."}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-paper border-b border-soft-grey">
                <tr>
                  <th className="text-left px-4 py-3 font-inter font-semibold text-metadata-grey">Order</th>
                  <th className="text-left px-4 py-3 font-inter font-semibold text-metadata-grey">Customer</th>
                  <th className="text-left px-4 py-3 font-inter font-semibold text-metadata-grey">Product</th>
                  <th className="text-left px-4 py-3 font-inter font-semibold text-metadata-grey cursor-pointer" onClick={() => toggleSort("status")}>
                    <span className="inline-flex items-center gap-1">
                      Status
                      <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                  <th className="text-left px-4 py-3 font-inter font-semibold text-metadata-grey">Provider</th>
                  <th className="text-right px-4 py-3 font-inter font-semibold text-metadata-grey cursor-pointer" onClick={() => toggleSort("subtotal_items")}>
                    <span className="inline-flex items-center gap-1">
                      Amount
                      <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                  <th className="text-right px-4 py-3 font-inter font-semibold text-metadata-grey cursor-pointer" onClick={() => toggleSort("created_at")}>
                    <span className="inline-flex items-center gap-1">
                      Date
                      <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-grey">
                {filtered.map((order) => {
                  const meta = statusMeta(order.status);
                  const Icon = meta.icon;
                  const item = order.order_items?.[0];
                  const itemCount = order.order_items?.length ?? 0;

                  return (
                    <tr
                      key={order.id}
                      onClick={() => openDrawer(order)}
                      className="hover:bg-paper/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-inter text-ink-black font-medium whitespace-nowrap">
                        #{order.id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-inter text-ink-black">
                          {order.recipient?.name || order.customer?.full_name || "Guest"}
                        </div>
                        <div className="text-[10px] text-metadata-grey font-inter">
                          {order.customer?.email || order.recipient?.email || "\u2014"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-inter text-ink-black">
                          {item?.product_name || "\u2014"}
                        </div>
                        {itemCount > 1 && (
                          <div className="text-[10px] text-metadata-grey font-inter">
                            +{itemCount - 1} more item{itemCount - 1 > 1 ? "s" : ""}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon className={`w-3 h-3 ${meta.badge === "pass" ? "text-green-600" : meta.badge === "fail" ? "text-red-500" : meta.badge === "warning" ? "text-amber-600" : "text-metadata-grey"}`} />
                          <span className={`text-[11px] font-inter font-medium ${meta.badge === "pass" ? "text-green-700" : meta.badge === "fail" ? "text-red-700" : meta.badge === "warning" ? "text-amber-700" : "text-metadata-grey"}`}>
                            {meta.label}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-inter text-metadata-grey capitalize whitespace-nowrap">
                        {order.payment_provider}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-inter text-ink-black font-medium whitespace-nowrap">
                        {formatCurrency(order.subtotal_items, order.currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-[11px] font-inter text-metadata-grey whitespace-nowrap">
                        {formatDate(order.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OrderDetailDrawer
        order={selectedOrder}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </AdminLayout>
  );
}