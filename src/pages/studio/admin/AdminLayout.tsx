import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  GraduationCap,
  FlaskConical,
  BrainCircuit,
  ShieldCheck,
  ChevronRight,
  Settings,
  Receipt,
  CreditCard,
  Activity,
  X,
  Menu,
  FileText,
  Ticket,
  Palette,
  Database,
} from "lucide-react";
import { useAdminRole } from "@/hooks/useAdminRole";
import { getStoredAccessToken } from "@/lib/easel-api/authToken";
import NotificationBell from "./components/NotificationBell";

interface AdminNavItem {
  path: string;
  label: string;
  icon: React.ElementType;
}

const adminNav: AdminNavItem[] = [
  { path: "/studio/admin", label: "Overview", icon: LayoutDashboard },
  { path: "/studio/admin/training-data", label: "Learning Loop", icon: Database },
  { path: "/studio/admin/brand-system", label: "Brand System", icon: Palette },
  { path: "/studio/admin/cms", label: "CMS", icon: FileText },
  { path: "/studio/admin/disciplines", label: "Training", icon: GraduationCap },
  { path: "/studio/admin/test-bench", label: "Quality", icon: FlaskConical },
  { path: "/studio/admin/learning-loop", label: "Operations", icon: Activity },
  { path: "/studio/admin/settings", label: "Settings", icon: Settings },
  { path: "/studio/admin/orders", label: "Orders", icon: Receipt },
  { path: "/studio/admin/payment-providers", label: "Payments", icon: CreditCard },
  { path: "/studio/admin/payment-history", label: "History", icon: Receipt },
  { path: "/studio/admin/support-tickets", label: "Tickets", icon: Ticket },
];

// Secondary pages accessible from primary pages — not in main nav
const secondaryPaths = [
  "/studio/admin/design-library",
  "/studio/admin/library-versions",
  "/studio/admin/runtime-rollout",
  "/studio/admin/decommission",
  "/studio/admin/system-readiness",
  "/studio/admin/cms",
  "/studio/admin/training-data",
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAdmin, loading: roleLoading } = useAdminRole();
  const hasApiSession = Boolean(getStoredAccessToken());

  if (roleLoading && !hasApiSession) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-6">
        <div className="text-center">
          <ShieldCheck className="w-10 h-10 text-wk-rust mx-auto mb-4" />
          <p className="text-sm text-metadata-grey">Checking admin access...</p>
        </div>
      </div>
    );
  }

  // Do not hard-block an authenticated API session on a transient /v1/me/admin-role
  // hydration miss. The backend still enforces real admin authorization on every
  // /v1/admin route, so this keeps the shell usable while API calls settle.
  if (!isAdmin && !hasApiSession) {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <ShieldCheck className="w-10 h-10 text-wk-rust mx-auto mb-4" />
          <h1 className="font-garamond text-xl font-semibold text-ink-black mb-2">
            Admin Access Required
          </h1>
          <p className="text-sm text-metadata-grey mb-6">
            You do not have the required role to access the Easel admin console.
            Contact your organization administrator for access.
          </p>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
          >
            Back to Studio
          </Link>
        </div>
      </div>
    );
  }

  const isActive = (path: string) => {
    if (path === "/studio/admin") return location.pathname === path;
    // Also mark active for secondary paths under this primary
    if (path === "/studio/admin/disciplines") {
      return location.pathname.startsWith("/studio/admin/disciplines") ||
        location.pathname.startsWith("/studio/admin/design-library") ||
        location.pathname.startsWith("/studio/admin/library-versions");
    }
    if (path === "/studio/admin/test-bench") {
      return location.pathname.startsWith("/studio/admin/test-bench") ||
        location.pathname.startsWith("/studio/admin/system-readiness");
    }
    if (path === "/studio/admin/learning-loop") {
      return location.pathname.startsWith("/studio/admin/learning-loop") ||
        location.pathname.startsWith("/studio/admin/runtime-rollout") ||
        location.pathname.startsWith("/studio/admin/decommission");
    }
    if (path === "/studio/admin/cms") {
      return location.pathname === "/studio/admin/cms";
    }
    if (path === "/studio/admin/brand-system") {
      return location.pathname === "/studio/admin/brand-system";
    }
    if (path === "/studio/admin/training-data") {
      return location.pathname === "/studio/admin/training-data";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-paper font-inter text-ink-black dark:bg-paper dark:text-ink-black">
      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-52 bg-white border-r border-soft-grey pt-12 pb-6 flex flex-col overflow-y-auto transition-transform duration-200 lg:translate-x-0 dark:bg-wk-softBlack dark:border-wk-line ${
            mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
        >
          <div className="px-4 py-3 border-b border-soft-grey mb-2 flex items-center justify-between dark:border-wk-line">
            <p className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
              Founder Console
            </p>
            <NotificationBell />
          </div>

          <nav className="flex-1 px-3 space-y-0.5">
            {adminNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-easel-green text-[var(--easel-accent-on)]"
                      : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 dark:hover:bg-wk-charcoal"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {active && <ChevronRight className="w-3 h-3 ml-auto shrink-0" />}
                </Link>
              );
            })}
          </nav>

          <div className="px-4 pt-3 border-t border-soft-grey dark:border-wk-line">
            <p className="text-[10px] text-metadata-grey font-inter">
              {secondaryPaths.includes(location.pathname) && (
                <Link
                  to="/studio/admin"
                  className="inline-flex items-center gap-1 text-ink-black hover:underline mb-1"
                >
                  <X className="w-3 h-3" />
                  Back to Command Center
                </Link>
              )}
            </p>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-black/20 z-30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Mobile top bar — sticky */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-soft-grey px-4 h-12 flex items-center justify-between dark:bg-wk-softBlack dark:border-wk-line">
          <p className="text-xs font-inter font-semibold text-ink-black">Founder Console</p>
          <button
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors"
          >
            <Menu className="w-3.5 h-3.5" />
            Menu
          </button>
        </div>

        {/* Main content */}
        <main className="flex-1 lg:ml-52 min-h-[calc(100vh-3rem)] pt-12 lg:pt-0">
          {/* Mobile toggle — replaced by sticky top bar, remove old one */}
          <div className="hidden lg:hidden px-4 pt-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors"
            >
              <Menu className="w-3.5 h-3.5" />
              Admin Menu
            </button>
          </div>

          <div className="px-4 md:px-6 py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
