import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  Pencil,
  Library,
  Image,
  FolderOpen,
  Palette,
  Radio,
  LayoutTemplate,
  Building2,
  Receipt,
  ShieldCheck,
  ChevronDown,
  Users,
  Bell,
  BellDot,
  Check,
  Clock,
  Loader2,
  SlidersHorizontal,
  User,
  LogOut,
  X,
  Zap,
  Command,
  AtSign,
  Send,
  CheckCircle2,
  XCircle,
  Search,
  ArrowRight,
  CalendarDays,
  Kanban,
  FileText,
  Share2,
  Crown,
  Crown as UpgradeIcon,
  Menu,
  Sparkles,
} from "lucide-react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { DEFAULT_LOGO_DARK } from "@/contexts/BrandConfigContext";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import PlanBadge from "@/components/feature/PlanBadge";
import { supabase } from "@/lib/supabase";
import { easelClient } from "@/lib/easel-api";
import { useSessionContext } from "@/contexts/SessionContext";
import { useChecklistAutoComplete } from "@/hooks/useChecklistAutoComplete";
import type { PlanTier } from "@/hooks/useSubscription";

// Deferred onboarding checklist auto-complete
function ChecklistAutoCompleteInner({ userId, orgId }: { userId: string | null; orgId: number | null }) {
  useChecklistAutoComplete(userId, orgId);
  return null;
}

/* ═════════════════ Command Palette Items ═════════════════ */
interface CommandItem {
  id: string;
  label: string;
  path: string;
  icon: React.ElementType;
  section: string;
  keywords: string[];
}

const commandItems: CommandItem[] = [
  { id: "dash", label: "Dashboard", path: "/studio", icon: LayoutDashboard, section: "Studio", keywords: ["home", "overview"] },
  { id: "editor", label: "Editor", path: "/studio/editor", icon: Pencil, section: "Studio", keywords: ["create", "design", "canvas"] },
  { id: "library", label: "Library", path: "/studio/library", icon: Library, section: "Studio", keywords: ["assets", "media"] },
  { id: "assets", label: "Asset Manager", path: "/studio/assets", icon: Image, section: "Studio", keywords: ["files", "upload", "images"] },
  { id: "campaigns", label: "Campaigns", path: "/studio/campaigns", icon: FolderOpen, section: "Studio", keywords: ["projects", "marketing"] },
  { id: "brand", label: "Brand Config", path: "/studio/brand-config", icon: Palette, section: "Studio", keywords: ["dna", "identity", "colors"] },
  { id: "sources", label: "Brand Sources", path: "/studio/brand-sources", icon: Radio, section: "Studio", keywords: ["connectors", "import"] },
  { id: "templates", label: "Templates", path: "/studio/templates", icon: LayoutTemplate, section: "Studio", keywords: ["directory", "layouts"] },
  { id: "workflows", label: "Workflows", path: "/studio/workflows", icon: Zap, section: "Studio", keywords: ["automation", "rules"] },
  { id: "pipeline", label: "Pipeline", path: "/studio/pipeline", icon: Kanban, section: "Studio", keywords: ["kanban", "board"] },
  { id: "briefs", label: "Briefs", path: "/studio/briefs", icon: FileText, section: "Studio", keywords: ["requests", "intake"] },
  { id: "calendar", label: "Calendar", path: "/studio/calendar", icon: CalendarDays, section: "Studio", keywords: ["schedule", "events"] },
  { id: "publish", label: "Publish Connectors", path: "/studio/publish-connectors", icon: Share2, section: "Studio", keywords: ["channels", "social", "export"] },
  { id: "orgs", label: "Organization", path: "/studio/organizations", icon: Building2, section: "Account", keywords: ["workspace", "team", "members"] },
  { id: "orders", label: "Order History", path: "/studio/orders", icon: Receipt, section: "Account", keywords: ["billing", "purchases"] },
  { id: "upgrade", label: "Upgrade Plan", path: "/studio/upgrade", icon: UpgradeIcon, section: "Account", keywords: ["pricing", "billing", "plan"] },
  { id: "profile", label: "Your Profile", path: "/studio/profile", icon: User, section: "Account", keywords: ["settings", "account"] },
];

/* ═════════════════ Page title lookup ═════════════════ */
function getPageTitle(path: string): string {
  if (path === "/studio") return "Dashboard";
  if (path.startsWith("/studio/editor")) return "Editor";
  if (path.startsWith("/studio/library")) return "Library";
  if (path.startsWith("/studio/assets")) return "Asset Manager";
  if (path.startsWith("/studio/campaigns")) return "Campaigns";
  if (path.startsWith("/studio/brand-config")) return "Brand Config";
  if (path.startsWith("/studio/brand-sources")) return "Brand Sources";
  if (path.startsWith("/studio/templates")) return "Templates";
  if (path.startsWith("/studio/workflows")) return "Workflows";
  if (path.startsWith("/studio/pipeline")) return "Pipeline";
  if (path.startsWith("/studio/briefs")) return "Briefs";
  if (path.startsWith("/studio/calendar")) return "Calendar";
  if (path.startsWith("/studio/publish-connectors")) return "Publish Connectors";
  if (path.startsWith("/studio/organizations")) return "Organization";
  if (path.startsWith("/studio/orders")) return "Orders";
  if (path.startsWith("/studio/upgrade")) return "Upgrade";
  if (path.startsWith("/studio/profile")) return "Profile";
  if (path.startsWith("/studio/notifications")) return "Notifications";
  if (path.startsWith("/studio/approvals")) return "Approvals";
  if (path.startsWith("/studio/admin")) return "Admin";
  if (path.startsWith("/studio/checkout")) return "Checkout";
  return "Studio";
}

interface StudioNotification {
  id: number;
  type: string;
  title: string;
  body: string | null;
  actor_email: string | null;
  actor_name: string | null;
  request_id: number | null;
  asset_id: number | null;
  read: boolean;
  created_at: string;
  metadata: Record<string, unknown> | null;
}

interface StudioNavbarProps {
  onMenuClick?: () => void;
}

export default function StudioNavbar({ onMenuClick }: StudioNavbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    config,
    organizations,
    organizationId,
    setActiveOrganization,
    user,
  } = useBrandConfig();
  const { profile } = useProfile();
  const { isProductAdmin, me, activeOrganizationRole, planLabel } = useSessionContext();
  const { effectivePlan } = useSubscription(organizationId);

  const [mountChecklist, setMountChecklist] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMountChecklist(true), 2000);
    return () => clearTimeout(t);
  }, []);

  const activeOrg = organizations.find((o) => o.id === organizationId);
  const hasMultipleOrgs = organizations.length > 1;
  const isAdmin = isProductAdmin;
  const roleLabel = useMemo(() => {
    if (me?.globalRole === "product_owner") return "Product Owner";
    if (me?.globalRole === "product_admin") return "Product Admin";
    if (me?.globalRole === "support_admin") return "Support Admin";
    const role = activeOrg?.role ?? activeOrganizationRole;
    if (!role) return "No organization role";
    return `Organization ${role.charAt(0).toUpperCase()}${role.slice(1)}`;
  }, [activeOrg?.role, activeOrganizationRole, me?.globalRole]);
  const normalizedPlan = useMemo<PlanTier>(() => {
    const value = (planLabel || effectivePlan || "starter").toLowerCase();
    if (value === "enterprise") return "enterprise";
    if (value === "team") return "team";
    if (value === "creator" || value === "pro") return "creator";
    return "starter";
  }, [effectivePlan, planLabel]);
  const pageTitle = getPageTitle(location.pathname);

  // ── Org switcher ──
  const [orgSwitcherOpen, setOrgSwitcherOpen] = useState(false);
  const orgSwitcherRef = useRef<HTMLDivElement>(null);

  // ── Command palette ──
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  // ── Notifications ──
  const [notifs, setNotifs] = useState<StudioNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [newPing, setNewPing] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // ── User menu ──
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // ── Onboarding recovery ──
  const [onboardingIncomplete, setOnboardingIncomplete] = useState(() => {
    const completed = localStorage.getItem("easel_onboarding_completed") === "true";
    return !completed;
  });
  const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
    return localStorage.getItem("easel_onboarding_dismissed") === "true";
  });
  const [onboardingSkipped, setOnboardingSkipped] = useState(() => {
    return localStorage.getItem("easel_onboarding_skipped") === "true";
  });

  useEffect(() => {
    function handleProgress(e: Event) {
      const detail = (e as CustomEvent).detail as { incomplete: boolean };
      setOnboardingIncomplete(detail.incomplete);
    }
    window.addEventListener("easel-onboarding-progress", handleProgress);
    return () => window.removeEventListener("easel-onboarding-progress", handleProgress);
  }, []);

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === "easel_onboarding_dismissed") {
        setOnboardingDismissed(e.newValue === "true");
      }
      if (e.key === "easel_onboarding_skipped") {
        setOnboardingSkipped(e.newValue === "true");
      }
      if (e.key === "easel_onboarding_completed") {
        setOnboardingIncomplete(e.newValue !== "true");
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const unreadCount = notifs.filter((n) => !n.read).length;

  const [badgePulse, setBadgePulse] = useState(false);
  const prevUnreadRef = useRef(unreadCount);

  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setBadgePulse(true);
      const t = setTimeout(() => setBadgePulse(false), 600);
      prevUnreadRef.current = unreadCount;
      return () => clearTimeout(t);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  const fetchNotifs = useCallback(async () => {
    if (!organizationId) return;
    setNotifLoading(true);
    const { data } = await easelClient.list<StudioNotification>(
      "studio_notifications",
      {
        eq: { organization_id: organizationId },
        orderColumn: "created_at",
        orderAscending: false,
        limit: 20,
      }
    );
    setNotifs(data || []);
    setNotifLoading(false);
  }, [organizationId]);

  useEffect(() => {
    if (!notifOpen) return;
    fetchNotifs();
  }, [notifOpen, fetchNotifs]);

  // Realtime notifs (only when panel open)
  useEffect(() => {
    if (!organizationId || !notifOpen) return;
    const channel = supabase
      .channel(`notifs-org-${organizationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "studio_notifications",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const newNotif = payload.new as StudioNotification;
          setNotifs((prev) => {
            if (prev.some((n) => n.id === newNotif.id)) return prev;
            return [newNotif, ...prev].slice(0, 20);
          });
          if (!newNotif.read) {
            setNewPing(true);
            setTimeout(() => setNewPing(false), 3000);
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [organizationId, notifOpen]);

  // ── Global shortcuts ──
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;
      if (isInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setOrgSwitcherOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Focus cmd input when palette opens
  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 50);
    } else {
      setCmdQuery("");
      setCmdIndex(0);
    }
  }, [cmdOpen]);

  // ── Command palette keyboard nav ──
  const filteredCommands = useMemo(() => {
    if (!cmdQuery.trim()) return commandItems;
    const q = cmdQuery.toLowerCase();
    return commandItems.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.includes(q)) ||
        c.section.toLowerCase().includes(q),
    );
  }, [cmdQuery]);

  useEffect(() => {
    if (!cmdOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setCmdOpen(false);
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setCmdIndex((i) => (filteredCommands.length > 0 ? (i + 1) % filteredCommands.length : 0));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setCmdIndex((i) =>
          filteredCommands.length > 0
            ? (i - 1 + filteredCommands.length) % filteredCommands.length
            : 0,
        );
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const item = filteredCommands[cmdIndex];
        if (item) {
          navigate(item.path);
          setCmdOpen(false);
        }
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [cmdOpen, filteredCommands, cmdIndex, navigate]);

  // ── Close dropdowns on outside click / Escape ──
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
      if (orgSwitcherRef.current && !orgSwitcherRef.current.contains(e.target as Node)) setOrgSwitcherOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setUserMenuOpen(false);
        setOrgSwitcherOpen(false);
        setCmdOpen(false);
      }
    }
    if (notifOpen || userMenuOpen || orgSwitcherOpen || cmdOpen) {
      document.addEventListener("mousedown", handleClick);
      document.addEventListener("keydown", handleKey);
      return () => {
        document.removeEventListener("mousedown", handleClick);
        document.removeEventListener("keydown", handleKey);
      };
    }
  }, [notifOpen, userMenuOpen, orgSwitcherOpen, cmdOpen]);

  async function markAsRead(ids: number[]) {
    if (!ids.length) return;
    await Promise.all(
      ids.map((id) =>
        easelClient.update("studio_notifications", id, { read: true })
      )
    );
    setNotifs((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
  }

  async function markAllRead() {
    const unread = notifs.filter((n) => !n.read).map((n) => n.id);
    await markAsRead(unread);
  }

  function notifLink(n: StudioNotification) {
    const commentId = n.metadata?.comment_id ?? null;
    if (n.request_id) return `/studio/approvals/${n.request_id}`;
    if (n.asset_id) {
      if (commentId) return `/studio/editor?asset=${n.asset_id}&comment=${commentId}`;
      return `/studio/editor?asset=${n.asset_id}`;
    }
    return "/studio/approvals";
  }

  function notifTimeAgo(date: string) {
    const diff = Date.now() - new Date(date).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "Just now";
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    return `${Math.floor(h / 24)}d`;
  }

  async function handleSignOut() {
    sessionStorage.removeItem("easel_session_active");
    await supabase.auth.signOut();
    window.location.href = "/auth?mode=login";
  }

  const userDisplayName =
    profile?.display_name || profile?.full_name || "";
  const userInitials = userDisplayName
    ? userDisplayName.split(" ").map((w) => w.charAt(0)).slice(0, 2).join("").toUpperCase()
    : "?";

  // Group filtered commands by section
  const groupedCommands = useMemo(() => {
    const groups: Record<string, CommandItem[]> = {};
    for (const item of filteredCommands) {
      if (!groups[item.section]) groups[item.section] = [];
      groups[item.section].push(item);
    }
    return groups;
  }, [filteredCommands]);

  // Flat list for index mapping
  const flatCommands = useMemo(() => {
    const flat: CommandItem[] = [];
    for (const section of Object.keys(groupedCommands)) {
      flat.push(...groupedCommands[section]);
    }
    return flat;
  }, [groupedCommands]);

  // Find which item is currently highlighted in flat list
  const highlightedItem = flatCommands[cmdIndex] || flatCommands[0];

  return (
    <>
      {/* ════════════════ NAVBAR ════════════════ */}
      <nav className="sticky top-0 z-50 bg-paper/95 backdrop-blur-sm border-b border-soft-grey">
        <div className="flex items-center justify-between px-4 h-12">

          {/* LEFT: Mobile hamburger + Logo + Org + Page title */}
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile hamburger — toggles sidebar overlay */}
            {onMenuClick && (
              <button
                onClick={onMenuClick}
                className="md:hidden flex items-center justify-center w-8 h-8 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors shrink-0"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}

            {/* Logo */}
            <Link to="/studio" className="flex items-center gap-2 shrink-0">
              {config.logo_url_dark ? (
                <img src={config.logo_url_dark} alt={config.brand_name} className="h-5 w-auto" />
              ) : (
                <img src={DEFAULT_LOGO_DARK} alt="Easel" className="h-5 w-auto" />
              )}
            </Link>

            {/* Org switcher */}
            {organizations.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 ml-1 pl-2 border-l border-soft-grey">
                <Building2 className="w-3 h-3 text-metadata-grey" />
                {hasMultipleOrgs ? (
                  <div className="relative" ref={orgSwitcherRef}>
                    <button
                      onClick={() => setOrgSwitcherOpen((v) => !v)}
                      className={`flex items-center gap-1 text-xs font-inter transition-colors px-2 py-1 rounded-md ${
                        orgSwitcherOpen
                          ? "bg-soft-grey/50 text-ink-black"
                          : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
                      }`}
                    >
                      <span className="max-w-[120px] truncate">{activeOrg?.name || "Select org"}</span>
                      <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${orgSwitcherOpen ? "rotate-180" : ""}`} />
                    </button>

                    {orgSwitcherOpen && (
                      <div className="absolute top-full left-0 mt-1.5 w-56 bg-white rounded-xl border border-soft-grey shadow-lg z-50 overflow-hidden animate-scale-in-soft">
                        <div className="px-3 py-2 border-b border-soft-grey">
                          <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey font-medium">
                            Your workspaces
                          </p>
                        </div>
                        <div className="py-1 max-h-64 overflow-y-auto">
                          {organizations.map((org) => (
                            <button
                              key={org.id}
                              onClick={() => {
                                setActiveOrganization(org.id);
                                setOrgSwitcherOpen(false);
                              }}
                              className={`w-full text-left px-3 py-2.5 text-xs font-inter transition-colors flex items-center gap-2 ${
                                org.id === organizationId
                                  ? "bg-easel-green/5 text-easel-green font-medium"
                                  : "text-metadata-grey hover:text-ink-black hover:bg-paper"
                              }`}
                            >
                              <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-[10px] font-bold border ${
                                org.id === organizationId
                                  ? "bg-easel-green text-white border-easel-green"
                                  : "bg-paper text-metadata-grey border-soft-grey"
                              }`}>
                                {org.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <span className="block truncate">{org.name}</span>
                                <span className="block text-[10px] opacity-60 normal-case truncate">{org.role}</span>
                              </div>
                              {org.id === organizationId && <Check className="w-3 h-3 ml-auto shrink-0" />}
                            </button>
                          ))}
                        </div>
                        <div className="border-t border-soft-grey py-1">
                          <button
                            onClick={() => {
                              setOrgSwitcherOpen(false);
                              navigate("/studio/organizations");
                            }}
                            className="w-full text-left px-3 py-2 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors flex items-center gap-2"
                          >
                            <Users className="w-3.5 h-3.5" />
                            Manage organizations
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-inter text-metadata-grey max-w-[120px] truncate">{activeOrg?.name}</span>
                )}
              </div>
            )}

            {/* Page title breadcrumb */}
            <div className="hidden lg:flex items-center gap-2 ml-2 text-metadata-grey">
              <span className="text-[10px]">/</span>
              <span className="text-xs font-inter font-medium text-ink-black">{pageTitle}</span>
            </div>
          </div>

          {/* CENTER: Command search trigger */}
          <div className="flex-1 flex justify-center px-4 max-w-xl">
            <button
              onClick={() => setCmdOpen(true)}
              className="w-full max-w-md flex items-center gap-2 px-3 py-1.5 rounded-lg border border-soft-grey bg-white text-metadata-grey hover:border-metadata-grey/40 hover:text-ink-black transition-colors text-xs font-inter"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Search pages, assets, commands…</span>
              <span className="sm:hidden">Search…</span>
              <span className="ml-auto hidden sm:inline-flex items-center gap-0.5 text-[10px] text-metadata-grey/40 font-mono px-1 py-0.5 rounded bg-soft-grey/30 select-none">
                <Command className="w-2.5 h-2.5" />K
              </span>
            </button>
          </div>

          {/* RIGHT: Admin badge + Notifications + User */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Admin badge */}
            {isAdmin && (
              <Link
                to="/studio/admin"
                className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-inter font-medium transition-colors ${
                  location.pathname.startsWith("/studio/admin")
                    ? "bg-ink-black text-white"
                    : "text-easel-green hover:text-ink-black hover:bg-soft-grey/30"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}

            {/* Onboarding recovery */}
            {onboardingIncomplete && !onboardingSkipped && onboardingDismissed && (
              <button
                onClick={() => {
                  localStorage.removeItem("easel_onboarding_dismissed");
                  window.dispatchEvent(new CustomEvent("easel-onboarding-open"));
                  setOnboardingDismissed(false);
                }}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-easel-green/10 text-easel-green rounded-md text-[11px] font-inter font-medium hover:bg-easel-green/20 transition-colors pulse-soft"
              >
                <Sparkles className="w-3 h-3" />
                Get Started
              </button>
            )}

            {/* Notification bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  if (!notifOpen) fetchNotifs();
                }}
                className={`relative flex items-center justify-center w-8 h-8 rounded-md text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors ${
                  newPing ? "ring-2 ring-easel-green ring-offset-1" : ""
                }`}
              >
                {unreadCount > 0 ? <BellDot className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                {unreadCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[16px] h-4 flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1 shadow-sm border border-white transition-transform duration-300 ${
                      badgePulse ? "scale-125" : "scale-100"
                    }`}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl border border-soft-grey shadow-lg z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-soft-grey">
                    <h3 className="font-garamond text-sm font-semibold text-ink-black">Notifications</h3>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="inline-flex items-center gap-1 text-[11px] font-medium text-metadata-grey hover:text-ink-black transition-colors">
                        <Check className="w-3 h-3" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto">
                    {notifLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-4 h-4 animate-spin text-metadata-grey" />
                      </div>
                    ) : notifs.length === 0 ? (
                      <div className="text-center py-8">
                        <Bell className="w-5 h-5 text-soft-grey mx-auto mb-2" />
                        <p className="text-xs text-metadata-grey">No notifications yet</p>
                      </div>
                    ) : (
                      notifs.map((n) => (
                        <Link
                          key={n.id}
                          to={notifLink(n)}
                          onClick={() => {
                            if (!n.read) markAsRead([n.id]);
                            setNotifOpen(false);
                          }}
                          className={`flex items-start gap-3 px-4 py-3 hover:bg-paper/50 transition-colors border-b border-soft-grey last:border-0 ${n.read ? "opacity-70" : ""}`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                              n.type === "review_approved"
                                ? "bg-easel-green/10 text-easel-green"
                                : n.type === "review_rejected"
                                ? "bg-red-50 text-red-500"
                                : n.type === "mention"
                                ? "bg-sky-50 text-sky-600"
                                : n.type === "approval_request"
                                ? "bg-violet-50 text-violet-600"
                                : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {n.type === "review_approved" && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {n.type === "review_rejected" && <XCircle className="w-3.5 h-3.5" />}
                            {n.type === "mention" && <AtSign className="w-3.5 h-3.5" />}
                            {n.type === "approval_request" && <Send className="w-3.5 h-3.5" />}
                            {n.type !== "review_approved" && n.type !== "review_rejected" && n.type !== "mention" && n.type !== "approval_request" && (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-ink-black leading-snug">{n.title}</p>
                            {n.body && <p className="text-[11px] text-metadata-grey mt-0.5 truncate">{n.body}</p>}
                            <p className="text-[10px] text-metadata-grey mt-1">{notifTimeAgo(n.created_at)}</p>
                          </div>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-easel-green shrink-0 mt-1" />}
                        </Link>
                      ))
                    )}
                  </div>

                  <div className="border-t border-soft-grey px-4 py-2.5 flex items-center justify-between">
                    <Link to="/studio/notifications" onClick={() => setNotifOpen(false)} className="text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors inline-flex items-center gap-1">
                      <SlidersHorizontal className="w-3 h-3" />
                      Settings
                    </Link>
                    <Link to="/studio/approvals" onClick={() => setNotifOpen(false)} className="text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors">
                      View all approvals
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User avatar dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md hover:bg-soft-grey/50 transition-colors pl-1 pr-2 py-1"
              >
                <div className="w-7 h-7 rounded-full overflow-hidden bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={userDisplayName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-semibold text-metadata-grey font-inter">{userInitials}</span>
                  )}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-ink-black font-inter max-w-[80px] truncate">
                  {userDisplayName || "Account"}
                </span>
                <ChevronDown className="w-3 h-3 text-metadata-grey hidden sm:inline" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl border border-soft-grey shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-soft-grey flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                      {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt={userDisplayName} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs font-semibold text-metadata-grey font-inter">{userInitials}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink-black truncate">{userDisplayName || "Account"}</p>
                      <p className="text-[11px] text-metadata-grey truncate">{roleLabel}</p>
                      <div className="mt-1">
                        <PlanBadge plan={normalizedPlan} size="sm" />
                      </div>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link to="/studio/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors">
                      <User className="w-3.5 h-3.5" />
                      Your Profile
                    </Link>
                    <Link to="/studio/notifications" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors">
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Notification Settings
                    </Link>
                    <Link to="/studio/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors">
                      <Receipt className="w-3.5 h-3.5" />
                      Order History
                    </Link>
                    <Link to="/studio/upgrade" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-inter text-wk-rust hover:bg-wk-rust/5 transition-colors font-semibold">
                      <Zap className="w-3.5 h-3.5" />
                      Upgrade Plan
                    </Link>
                    <Link to="/pricing" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors">
                      <Building2 className="w-3.5 h-3.5" />
                      Plans &amp; Billing
                    </Link>
                  </div>

                  <div className="border-t border-soft-grey py-1">
                    <button onClick={handleSignOut} className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-inter text-red-600 hover:bg-red-50 transition-colors">
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* ═════════════════ COMMAND PALETTE MODAL ═════════════════ */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center pt-24 bg-black/20 backdrop-blur-sm"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-xl border border-soft-grey shadow-xl overflow-hidden animate-scale-in-soft"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search input */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-soft-grey">
              <Search className="w-4 h-4 text-metadata-grey shrink-0" />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setCmdIndex(0);
                }}
                placeholder="Search pages, assets, commands…"
                className="flex-1 text-sm font-inter text-ink-black placeholder:text-metadata-grey/50 bg-transparent outline-none"
              />
              {cmdQuery && (
                <button
                  onClick={() => { setCmdQuery(""); cmdInputRef.current?.focus(); }}
                  className="text-metadata-grey hover:text-ink-black transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="hidden sm:inline-flex items-center text-[10px] text-metadata-grey/40 font-mono px-1.5 py-0.5 rounded bg-soft-grey/30 select-none">
                Esc
              </span>
            </div>

            {/* Results */}
            <div className="max-h-[60vh] overflow-y-auto py-1">
              {filteredCommands.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Search className="w-5 h-5 text-soft-grey mx-auto mb-2" />
                  <p className="text-xs text-metadata-grey font-inter">No results for &quot;{cmdQuery}&quot;</p>
                </div>
              ) : (
                Object.entries(groupedCommands).map(([section, items]) => (
                  <div key={section}>
                    <div className="px-4 py-1.5">
                      <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey/60 font-semibold">
                        {section}
                      </p>
                    </div>
                    {items.map((item) => {
                      const isHighlighted = highlightedItem?.id === item.id;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            navigate(item.path);
                            setCmdOpen(false);
                          }}
                          onMouseEnter={() => {
                            const idx = flatCommands.findIndex((c) => c.id === item.id);
                            if (idx >= 0) setCmdIndex(idx);
                          }}
                          className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors ${
                            isHighlighted ? "bg-easel-green/5" : "hover:bg-paper/50"
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border ${
                            isHighlighted
                              ? "bg-easel-green/10 border-easel-green/20 text-easel-green"
                              : "bg-paper border-soft-grey text-metadata-grey"
                          }`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-inter font-medium ${isHighlighted ? "text-ink-black" : "text-metadata-grey"}`}>
                              {item.label}
                            </p>
                            <p className="text-[11px] text-metadata-grey/60 font-inter">{item.path}</p>
                          </div>
                          {isHighlighted && <ArrowRight className="w-3.5 h-3.5 text-easel-green shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Footer hint */}
            <div className="border-t border-soft-grey px-4 py-2 bg-paper/50 flex items-center justify-between">
              <p className="text-[10px] text-metadata-grey font-inter flex items-center gap-3">
                <span className="flex items-center gap-1"><span className="font-mono text-metadata-grey/60">↑↓</span> navigate</span>
                <span className="flex items-center gap-1"><span className="font-mono text-metadata-grey/60">↵</span> select</span>
              </p>
              <p className="text-[10px] text-metadata-grey font-inter">
                {filteredCommands.length} result{filteredCommands.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        </div>
      )}

      {mountChecklist && (
        <ChecklistAutoCompleteInner userId={user?.id ?? null} orgId={organizationId ?? null} />
      )}
    </>
  );
}
