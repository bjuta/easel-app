import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Ticket,
  Search,
  Filter,
  Mail,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  RefreshCw,
  MessageSquare,
  ArrowLeft,
  Loader2,
  Inbox,
  Tag,
  Calendar,
  User,
  ArrowRight,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  LoadingSpinner,
} from "../components/AdminComponents";
import { supabase } from "@/lib/supabase";

/* ── Types ── */
interface SupportTicket {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  source: string;
  created_at: string;
  updated_at: string;
}

type TicketStatus = "all" | "open" | "in_progress" | "resolved" | "closed";
type TicketPriority = "all" | "low" | "normal" | "high" | "urgent";

/* ── Priority badge ── */
function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, { text: string; bg: string; border: string; dot: string }> = {
    urgent: { text: "text-red-700", bg: "bg-red-50", border: "border-red-200", dot: "bg-red-500" },
    high: { text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", dot: "bg-amber-500" },
    normal: { text: "text-slate-700", bg: "bg-slate-50", border: "border-slate-200", dot: "bg-slate-400" },
    low: { text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", dot: "bg-emerald-400" },
  };
  const style = map[priority] || map.normal;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-inter font-medium uppercase tracking-wider ${style.bg} ${style.text} ${style.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {priority}
    </span>
  );
}

/* ── Status badge ── */
function TicketStatusBadge({ status }: { status: string }) {
  const map: Record<string, { text: string; bg: string; border: string }> = {
    open: { text: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
    in_progress: { text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
    resolved: { text: "text-green-700", bg: "bg-green-50", border: "border-green-200" },
    closed: { text: "text-metadata-grey", bg: "bg-paper", border: "border-soft-grey" },
  };
  const style = map[status] || map.open;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-inter font-medium capitalize ${style.bg} ${style.text} ${style.border}`}>
      {status === "open" && <AlertCircle className="w-3 h-3" />}
      {status === "in_progress" && <Clock className="w-3 h-3" />}
      {status === "resolved" && <CheckCircle2 className="w-3 h-3" />}
      {status === "closed" && <XCircle className="w-3 h-3" />}
      {status.replace("_", " ")}
    </span>
  );
}

/* ── Ticket detail drawer ── */
function TicketDetail({
  ticket,
  onClose,
  onStatusChange,
  onPriorityChange,
}: {
  ticket: SupportTicket;
  onClose: () => void;
  onStatusChange: (id: number, status: string) => void;
  onPriorityChange: (id: number, priority: string) => void;
}) {
  const statusOptions: SupportTicket["status"][] = ["open", "in_progress", "resolved", "closed"];
  const priorityOptions: SupportTicket["priority"][] = ["low", "normal", "high", "urgent"];

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[480px] bg-white border-l border-soft-grey z-50 flex flex-col animate-slide-in-right">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-sm font-inter font-semibold text-ink-black">Ticket #{ticket.id}</h2>
            <p className="text-[11px] text-metadata-grey font-inter">
              {new Date(ticket.created_at).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <TicketStatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Sender info */}
        <div className="bg-paper rounded-lg border border-soft-grey p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-ink-black text-white flex items-center justify-center text-xs font-inter font-semibold">
              {ticket.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-inter font-medium text-ink-black">{ticket.name}</p>
              <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
                <Mail className="w-3 h-3" />
                {ticket.email}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-metadata-grey font-inter">
            <span className="flex items-center gap-1">
              <Tag className="w-3 h-3" />
              {ticket.subject}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(ticket.created_at).toLocaleDateString()}
            </span>
            <span className="flex items-center gap-1 capitalize">
              <User className="w-3 h-3" />
              {ticket.source}
            </span>
          </div>
        </div>

        {/* Message */}
        <div>
          <h3 className="text-xs font-inter font-semibold text-ink-black mb-2 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            Message
          </h3>
          <div className="bg-paper rounded-lg border border-soft-grey p-4">
            <p className="text-sm font-inter text-ink-black whitespace-pre-wrap leading-relaxed">
              {ticket.message}
            </p>
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div className="border-t border-soft-grey p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-1.5">
              Status
            </label>
            <select
              value={ticket.status}
              onChange={(e) => onStatusChange(ticket.id, e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-metadata-grey/60 cursor-pointer"
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-1.5">
              Priority
            </label>
            <select
              value={ticket.priority}
              onChange={(e) => onPriorityChange(ticket.id, e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-metadata-grey/60 cursor-pointer"
            >
              {priorityOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
        <a
          href={`mailto:${ticket.email}?subject=Re: ${encodeURIComponent(ticket.subject)} (Ticket #${ticket.id})`}
          className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors whitespace-nowrap"
        >
          <Mail className="w-3.5 h-3.5" />
          Reply via email
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

/* ── Main page ── */
export default function AdminSupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TicketStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority>("all");
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  const fetchTickets = useCallback(async () => {
    setRefreshing(true);
    let query = supabase
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }
    if (priorityFilter !== "all") {
      query = query.eq("priority", priorityFilter);
    }

    const { data, error } = await query;
    if (error) {
      console.error("Failed to fetch tickets:", error);
    } else {
      setTickets((data || []) as SupportTicket[]);
    }
    setLoading(false);
    setRefreshing(false);
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    fetchTickets();
    // Realtime subscription
    const channel = supabase
      .channel("support-tickets-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_tickets" },
        () => fetchTickets()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTickets]);

  const handleStatusChange = async (id: number, status: string) => {
    const { error } = await supabase
      .from("support_tickets")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) console.error("Failed to update status:", error);
    else {
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: status as SupportTicket["status"] } : t))
      );
      if (selectedTicket?.id === id) {
        setSelectedTicket((prev) => (prev ? { ...prev, status: status as SupportTicket["status"] } : null));
      }
    }
  };

  const handlePriorityChange = async (id: number, priority: string) => {
    const { error } = await supabase
      .from("support_tickets")
      .update({ priority, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) console.error("Failed to update priority:", error);
    else {
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, priority: priority as SupportTicket["priority"] } : t))
      );
      if (selectedTicket?.id === id) {
        setSelectedTicket((prev) => (prev ? { ...prev, priority: priority as SupportTicket["priority"] } : null));
      }
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.message.toLowerCase().includes(q)
    );
  });

  const counts = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    in_progress: tickets.filter((t) => t.status === "in_progress").length,
    resolved: tickets.filter((t) => t.status === "resolved").length,
    closed: tickets.filter((t) => t.status === "closed").length,
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Support Tickets"
        subtitle="Incoming support requests from the website form and studio. Manage, prioritize, and respond."
        status={
          <button
            onClick={fetchTickets}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Open", value: counts.open, icon: AlertCircle, color: "text-blue-600" },
          { label: "In Progress", value: counts.in_progress, icon: Clock, color: "text-amber-600" },
          { label: "Resolved", value: counts.resolved, icon: CheckCircle2, color: "text-green-600" },
          { label: "Total", value: counts.all, icon: Inbox, color: "text-ink-black" },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-lg border border-soft-grey p-4 flex items-center gap-3">
            <stat.icon className={`w-5 h-5 ${stat.color}`} />
            <div>
              <p className="text-lg font-inter font-bold text-ink-black">{stat.value}</p>
              <p className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, subject..."
            className="w-full sm:w-72 pl-9 pr-4 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-metadata-grey/60"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey bg-white">
            <Filter className="w-3.5 h-3.5 text-metadata-grey" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TicketStatus)}
              className="text-xs font-inter text-ink-black bg-transparent border-0 focus:outline-none cursor-pointer"
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey bg-white">
            <ChevronDown className="w-3.5 h-3.5 text-metadata-grey" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TicketPriority)}
              className="text-xs font-inter text-ink-black bg-transparent border-0 focus:outline-none cursor-pointer"
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ticket list */}
      {loading ? (
        <LoadingSpinner text="Loading tickets..." />
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-xl border border-soft-grey p-12 text-center">
          <Inbox className="w-10 h-10 text-metadata-grey/40 mx-auto mb-3" />
          <p className="text-sm font-inter font-medium text-metadata-grey mb-1">
            {search || statusFilter !== "all" || priorityFilter !== "all"
              ? "No tickets match your filters"
              : "No support tickets yet"}
          </p>
          <p className="text-xs text-metadata-grey/60 font-inter">
            {search || statusFilter !== "all" || priorityFilter !== "all"
              ? "Try adjusting your search or filters"
              : "Tickets submitted through the contact form will appear here"}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
          <div className="divide-y divide-soft-grey/60">
            {filteredTickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className="w-full text-left px-5 py-4 hover:bg-paper/50 transition-colors group cursor-pointer"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-inter font-semibold text-ink-black">
                        {ticket.name}
                      </span>
                      <span className="text-[11px] text-metadata-grey font-inter">{ticket.email}</span>
                    </div>
                    <h3 className="text-sm font-inter font-medium text-ink-black mb-1 group-hover:text-green-700 transition-colors">
                      {ticket.subject}
                    </h3>
                    <p className="text-xs text-metadata-grey font-inter line-clamp-2 leading-relaxed">
                      {ticket.message}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <TicketStatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                      <span className="text-[11px] text-metadata-grey/60 font-inter">
                        {new Date(ticket.created_at).toLocaleDateString()} ·{" "}
                        {new Date(ticket.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-metadata-grey/30 shrink-0 mt-1 group-hover:text-metadata-grey transition-colors" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Detail drawer */}
      {selectedTicket && (
        <>
          <div
            className="fixed inset-0 bg-black/20 z-40"
            onClick={() => setSelectedTicket(null)}
          />
          <TicketDetail
            ticket={selectedTicket}
            onClose={() => setSelectedTicket(null)}
            onStatusChange={handleStatusChange}
            onPriorityChange={handlePriorityChange}
          />
        </>
      )}
    </AdminLayout>
  );
}