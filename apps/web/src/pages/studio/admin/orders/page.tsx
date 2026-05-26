import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMobileDetect } from "@/hooks/useMobileDetect";
import {
  Loader2,
  Receipt,
  Search,
  Package,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  DollarSign,
  Users,
  TrendingUp,
  Filter,
  BarChart3,
  CalendarDays,
  X,
} from "lucide-react";
import {
  AreaChart,
  AreaSeries,
  AreaGradient,
  AreaAxisX,
  AreaAxisY,
  AreaGrid,
  ResponsiveChart,
} from "@/components/base/SimpleCharts";
import { supabase } from "@/lib/supabase";
import InvoiceDownloadButton from "@/components/feature/InvoiceDownloadButton";
import AdminLayout from "../AdminLayout";
import { AdminPageHeader, LoadingSpinner } from "../components/AdminComponents";

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  final_price: number | null;
  subtotal: number | null;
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

function OrderDetailView({ order }: { order: Order }) {
  return (
    <div>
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
            <p className="text-xs text-metadata-grey">
              No item details available.
            </p>
          )}
        </div>
      </div>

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

      <div className="px-5 py-3 border-t border-soft-grey">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-inter text-metadata-grey">
          <span className="inline-flex items-center gap-1">
            <CreditCard className="w-3 h-3" />
            {order.payment_provider}
          </span>
          {order.customer_id && (
            <span className="font-mono text-[10px] opacity-70">
              Customer: {order.customer_id.slice(0, 8)}...
            </span>
          )}
          {order.checkout_session_id && (
            <span className="font-mono text-[10px] opacity-70">
              Session: {order.checkout_session_id.slice(0, 16)}...
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface OrderRowProps {
  order: Order;
  isMobile: boolean;
  onSelect?: (order: Order) => void;
}

function OrderRow({ order, isMobile, onSelect }: OrderRowProps) {
  const [expanded, setExpanded] = useState(false);
  const recipientName = order.recipient?.name || order.recipient?.email || "Guest";
  const recipientEmail = order.recipient?.email || "";

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      <div
        className="px-5 py-4 flex items-start justify-between gap-3 cursor-pointer"
        onClick={() => {
          if (isMobile && onSelect) {
            onSelect(order);
          } else {
            setExpanded((v) => !v);
          }
        }}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs font-medium text-ink-black font-inter">
              Order #{String(order.id).padStart(6, "0")}
            </span>
            <StatusBadge status={order.status} />
          </div>
          <div className="flex items-center gap-3 text-[11px] text-metadata-grey font-inter flex-wrap">
            <span>{formatDate(order.created_at)}</span>
            <span className="hidden sm:inline text-soft-grey">·</span>
            <span className="hidden sm:inline">{recipientName}</span>
            {recipientEmail && (
              <>
                <span className="hidden sm:inline text-soft-grey">·</span>
                <span className="hidden sm:inline">{recipientEmail}</span>
              </>
            )}
          </div>
        </div>

        <div className="text-right shrink-0 flex flex-col items-end gap-1">
          <div className="font-garamond text-lg font-semibold text-ink-black">
            {formatCurrency(orderTotal(order), order.currency)}
          </div>
          <div className="flex items-center gap-2">
            <div onClick={(e) => e.stopPropagation()}>
              <InvoiceDownloadButton order={order} />
            </div>
            {!isMobile && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
              >
                {expanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {!isMobile && expanded && <OrderDetailView order={order} />}
    </div>
  );
}

const STATUS_OPTIONS = [
  "all",
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isMobile } = useMobileDetect();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [chartRange, setChartRange] = useState<7 | 30 | 90>(30);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function openDrawer(order: Order) {
    setSelectedOrder(order);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setTimeout(() => setSelectedOrder(null), 300);
  }

  async function fetchOrders() {
    setLoading(true);
    setError(null);

    const { data, error: fetchErr } = await supabase
      .from("order_headers")
      .select("*, order_items(*)")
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

    const channel = supabase
      .channel("admin-orders-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "order_headers",
        },
        (payload) => {
          setOrders((prev) => {
            if (payload.eventType === "INSERT") {
              const newOrder = payload.new as unknown as Order;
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

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;
      const term = search.toLowerCase();
      const matchesSearch =
        !term ||
        String(order.id).includes(term) ||
        order.order_items?.some((item) =>
          item.product_name.toLowerCase().includes(term),
        ) ||
        order.recipient?.name?.toLowerCase().includes(term) ||
        order.recipient?.email?.toLowerCase().includes(term) ||
        order.customer_id?.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce(
      (sum, o) => sum + (orderTotal(o) > 0 ? orderTotal(o) : 0),
      0,
    );
    const paidCount = orders.filter((o) => o.status === "paid" || o.status === "delivered" || o.status === "shipped").length;
    const pendingCount = orders.filter((o) => o.status === "pending_payment").length;
    const uniqueCustomers = new Set(
      orders.map((o) => o.customer_id).filter(Boolean),
    ).size;

    return { totalRevenue, paidCount, pendingCount, uniqueCustomers, totalCount: orders.length };
  }, [orders]);

  const chartData = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - chartRange);
    cutoff.setHours(0, 0, 0, 0);

    const bucket = new Map<string, number>();
    const labelMap = new Map<string, string>();

    // Initialize all days in range with 0
    for (let i = chartRange - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const key = d.toISOString().slice(0, 10);
      const label =
        chartRange <= 7
          ? d.toLocaleDateString("en-US", { weekday: "short" })
          : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      bucket.set(key, 0);
      labelMap.set(key, label);
    }

    orders.forEach((order) => {
      const d = new Date(order.created_at);
      d.setHours(0, 0, 0, 0);
      if (d < cutoff) return;
      const key = d.toISOString().slice(0, 10);
      if (bucket.has(key)) {
        bucket.set(key, (bucket.get(key) || 0) + orderTotal(order));
      }
    });

    const entries = Array.from(bucket.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    return entries.map(([key, value]) => ({
      date: key,
      label: labelMap.get(key) || key,
      revenue: Math.round(value * 100) / 100,
    }));
  }, [orders, chartRange]);

  const totalChartRevenue = useMemo(
    () => chartData.reduce((sum, d) => sum + d.revenue, 0),
    [chartData],
  );

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Orders Dashboard"
        subtitle="View all customer orders, track revenue, and manage payment statuses across the platform."
        primaryAction={
          <button
            onClick={fetchOrders}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-easel-green" />
            <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
              Total Revenue
            </span>
          </div>
          <p className="font-garamond text-xl font-semibold text-ink-black">
            {formatCurrency(stats.totalRevenue)}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <div className="flex items-center gap-2 mb-1">
            <Receipt className="w-4 h-4 text-ink-black" />
            <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
              Total Orders
            </span>
          </div>
          <p className="font-garamond text-xl font-semibold text-ink-black">
            {stats.totalCount}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
              Paid / Shipped
            </span>
          </div>
          <p className="font-garamond text-xl font-semibold text-ink-black">
            {stats.paidCount}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-sky-600" />
            <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
              Unique Customers
            </span>
          </div>
          <p className="font-garamond text-xl font-semibold text-ink-black">
            {stats.uniqueCustomers}
          </p>
        </div>
      </div>

      {/* Revenue chart */}
      <div className="bg-white rounded-xl border border-soft-grey p-5 mb-6">
        <div className="flex items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <BarChart3 className="w-4 h-4 text-ink-black" />
              <h2 className="font-garamond text-base font-semibold text-ink-black">
                Revenue Trends
              </h2>
            </div>
            <p className="text-[11px] text-metadata-grey font-inter">
              {formatCurrency(totalChartRevenue)} in the last {chartRange} days
            </p>
          </div>
          <div className="flex items-center gap-1 bg-paper rounded-lg p-0.5 border border-soft-grey shrink-0">
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                onClick={() => setChartRange(days as 7 | 30 | 90)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-inter font-medium transition-colors whitespace-nowrap ${
                  chartRange === days
                    ? "bg-ink-black text-white"
                    : "text-metadata-grey hover:text-ink-black"
                }`}
              >
                {days === 7 ? "7d" : days === 30 ? "30d" : "90d"}
              </button>
            ))}
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center">
            <CalendarDays className="w-6 h-6 text-metadata-grey mb-2" />
            <p className="text-xs text-metadata-grey font-inter">
              No revenue data yet. Orders will appear here once customers start checking out.
            </p>
          </div>
        ) : (
          <ResponsiveChart height={256}>
            {({ width, height }) => (
              <AreaChart data={chartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 40 }}>
                <AreaGradient id="revenueFill" color="#1a1a1a" />
                <AreaGrid />
                <AreaAxisX dataKey="label" />
                <AreaAxisY tickFormatter={(v) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                <AreaSeries dataKey="revenue" name="Revenue" stroke="#1a1a1a" fill="url(#revenueFill)" />
              </AreaChart>
            )}
          </ResponsiveChart>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
          <input
            type="text"
            placeholder="Search orders, products, customers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-soft-grey bg-white pl-8 pr-3 py-2 text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:ring-1 focus:ring-ink-black/20"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative">
            <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none rounded-lg border border-soft-grey bg-white pl-8 pr-7 py-2 text-xs font-inter text-ink-black focus:outline-none focus:ring-1 focus:ring-ink-black/20 cursor-pointer"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s === "all" ? "All statuses" : s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-metadata-grey pointer-events-none" />
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-100 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Loading orders..." />
      ) : (
        <>
          {!loading && !error && filteredOrders.length === 0 && (
            <div className="bg-white rounded-xl border border-soft-grey p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-paper border border-soft-grey flex items-center justify-center mx-auto mb-4">
                <Receipt className="w-5 h-5 text-metadata-grey" />
              </div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black mb-1">
                No orders found
              </h2>
              <p className="text-xs text-metadata-grey max-w-xs mx-auto">
                Try adjusting your search or status filter. Orders will appear here once customers complete checkout.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                isMobile={isMobile}
                onSelect={isMobile ? openDrawer : undefined}
              />
            ))}
          </div>

          {filteredOrders.length > 0 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-[11px] text-metadata-grey">
                Showing {filteredOrders.length} of {orders.length} order
                {orders.length !== 1 ? "s" : ""}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>
                  {stats.pendingCount} pending, {stats.paidCount} completed
                </span>
              </div>
            </div>
          )}
        </>
      )}
      {/* Mobile order detail drawer */}
      {isMobile && selectedOrder && (
        <div className="fixed inset-0 z-50">
          <div
            className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
              drawerOpen ? "opacity-100" : "opacity-0"
            }`}
            onClick={closeDrawer}
          />
          <div
            className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto transform transition-transform duration-300 ${
              drawerOpen ? "translate-y-0" : "translate-y-full"
            }`}
          >
            <div className="sticky top-0 bg-white z-10 px-5 py-3 border-b border-soft-grey flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-ink-black font-inter">
                  Order #{String(selectedOrder.id).padStart(6, "0")}
                </span>
                <div className="mt-0.5">
                  <StatusBadge status={selectedOrder.status} />
                </div>
              </div>
              <button
                onClick={closeDrawer}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-4">
              <OrderDetailView order={selectedOrder} />
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}