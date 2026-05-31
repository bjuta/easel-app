import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Pencil,
  Library,
  Image,
  FolderOpen,
  Palette,
  Radio,
  LayoutTemplate,
  ShoppingBag,
  Building2,
  Receipt,
  Crown,
  ChevronRight,
  ChevronLeft,
  Kanban,
  Zap,
  Share2,
  FileText,
  CalendarDays,
  X,
  Compass,
} from "lucide-react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { DEFAULT_LOGO_DARK } from "@/contexts/BrandConfigContext";

interface NavLink {
  path: string;
  label: string;
  icon: React.ElementType;
}

const navLinks: NavLink[] = [
  { path: "/studio", label: "Dashboard", icon: LayoutDashboard },
  { path: "/studio/editor", label: "Editor", icon: Pencil },
  { path: "/studio/library", label: "Library", icon: Library },
  { path: "/studio/assets", label: "Assets", icon: Image },
  { path: "/studio/campaigns", label: "Campaigns", icon: FolderOpen },
  { path: "/studio/brand-config", label: "Brand", icon: Palette },
  { path: "/studio/art-direction", label: "Art Direction", icon: Compass },
  { path: "/studio/brand-sources", label: "Sources", icon: Radio },
  { path: "/studio/templates", label: "Templates", icon: LayoutTemplate },
  { path: "/studio/marketplace", label: "Marketplace", icon: ShoppingBag },
  { path: "/studio/workflows", label: "Workflows", icon: Zap },
  { path: "/studio/pipeline", label: "Pipeline", icon: Kanban },
  { path: "/studio/briefs", label: "Briefs", icon: FileText },
  { path: "/studio/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/studio/publish-connectors", label: "Publish", icon: Share2 },
  { path: "/studio/organizations", label: "Organization", icon: Building2 },
  { path: "/studio/orders", label: "Orders", icon: Receipt },
  { path: "/studio/upgrade", label: "Upgrade", icon: Crown },
];

interface StudioSidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function StudioSidebar({ mobileOpen = false, onMobileClose }: StudioSidebarProps) {
  const location = useLocation();
  const { config } = useBrandConfig();
  const isAdminRoute = location.pathname.startsWith("/studio/admin");

  const [expanded, setExpanded] = useState(() => {
    return localStorage.getItem("easel_sidebar_expanded") === "true";
  });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem("easel_sidebar_expanded", String(expanded));
  }, [expanded]);

  if (isAdminRoute) return null;

  const isActive = (path: string) => {
    if (path === "/studio") return location.pathname === "/studio";
    return location.pathname.startsWith(path);
  };

  const widthClass = expanded ? "w-56" : "w-14";

  const SidebarContent = ({ isMobile = false, onClose }: { isMobile?: boolean; onClose?: () => void }) => (
    <>
      {/* Header: brand mark + toggle */}
      <div className={`flex items-center justify-between shrink-0 border-b border-soft-grey ${isMobile ? "h-14 px-3" : "h-12 px-2"}`}>
        <Link
          to="/studio"
          className={`flex items-center gap-2 overflow-hidden transition-all duration-200 ${
            expanded || isMobile ? "max-w-[140px] opacity-100" : "max-w-0 opacity-0"
          }`}
        >
          {config.logo_url_dark ? (
            <img src={config.logo_url_dark} alt={config.brand_name} className="h-4 w-auto shrink-0" />
          ) : (
            <img src={DEFAULT_LOGO_DARK} alt="Easel" className="h-4 w-auto shrink-0" />
          )}
        </Link>

        <div className="flex items-center gap-1 ml-auto">
          {isMobile && onClose && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {!isMobile && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
              aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
              title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            >
              {expanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navLinks.map((link, idx) => {
          const Icon = link.icon;
          const active = isActive(link.path);

          return (
            <Link
              key={link.path}
              to={link.path}
              onClick={onClose}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`relative flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                active
                  ? "bg-ink-black text-white"
                  : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(expanded || isMobile) && <span className="truncate">{link.label}</span>}
              {active && (expanded || isMobile) && <ChevronRight className="w-3 h-3 ml-auto shrink-0" />}

              {/* Tooltip for collapsed mode */}
              {!expanded && !isMobile && hoveredIndex === idx && (
                <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50">
                  <div className="bg-ink-black text-white text-[11px] font-inter font-medium px-2.5 py-1 rounded-md shadow-lg whitespace-nowrap">
                    {link.label}
                  </div>
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom hint */}
      {expanded && !isMobile && (
        <div className="px-3 py-3 border-t border-soft-grey shrink-0">
          <p className="text-[10px] text-metadata-grey font-inter leading-relaxed">
            Press the arrow above to fold the rail into icons.
          </p>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`fixed left-0 top-12 bottom-0 ${widthClass} bg-white border-r border-soft-grey z-40 flex flex-col transition-all duration-200 ease-out hidden md:flex`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile sheet overlay */}
      {mobileOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/20 z-[90] md:hidden"
            onClick={onMobileClose}
          />
          {/* Sheet */}
          <aside className="fixed left-0 top-12 bottom-0 w-64 bg-white border-r border-soft-grey z-[95] flex flex-col md:hidden shadow-xl animate-slide-in-left">
            <SidebarContent isMobile onClose={onMobileClose} />
          </aside>
        </>
      )}
    </>
  );
}
