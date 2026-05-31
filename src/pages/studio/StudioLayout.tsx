import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Suspense, useEffect, useState } from "react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { StudioNotificationProvider } from "@/contexts/StudioNotificationContext";
import { useScheduledJobs } from "@/hooks/useScheduledJobs";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { markStudioVisited } from "@/lib/prefetch";
import OnboardingMiniWidget from "@/components/feature/OnboardingMiniWidget";
import StudioNavbar from "@/components/feature/StudioNavbar";
import StudioSidebar from "@/components/feature/StudioSidebar";
import { StudioPageSkeleton } from "@/components/base/StudioPageSkeleton";
import { useSessionContext } from "@/contexts/SessionContext";

/* Only mount the scheduled-jobs poller once auth is confirmed */
function ScheduledJobsPoller({ organizationId }: { organizationId: number | null }) {
  useScheduledJobs(organizationId);
  return null;
}

export default function StudioLayout() {
  return (
    <BrandConfigProvider>
      <StudioLayoutShell />
    </BrandConfigProvider>
  );
}

/* Read sidebar expanded state from localStorage — mirrors StudioSidebar logic */
function useSidebarWidth(): string {
  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("easel_sidebar_expanded") === "true";
    }
    return false;
  });

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === "easel_sidebar_expanded") {
        setSidebarExpanded(e.newValue === "true");
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Also poll every 200ms while mounted to catch in-page toggles (same tab)
  useEffect(() => {
    const interval = setInterval(() => {
      const val = localStorage.getItem("easel_sidebar_expanded") === "true";
      setSidebarExpanded((prev) => (prev !== val ? val : prev));
    }, 200);
    return () => clearInterval(interval);
  }, []);

  return sidebarExpanded ? "14rem" : "3.5rem"; // w-56 : w-14
}

function StudioLayoutShell() {
  const { authenticated: authReady } = useAuthGuard();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/studio/admin");
  const { organizationId } = useBrandConfig();
  const { isProductAdmin, loading: sessionLoading } = useSessionContext();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const sidebarWidth = useSidebarWidth();

  useEffect(() => {
    markStudioVisited();
  }, []);

  useEffect(() => {
    if (!sessionLoading && isAdminRoute && !isProductAdmin) {
      navigate('/studio', { replace: true });
    }
  }, [isAdminRoute, isProductAdmin, navigate, sessionLoading]);

  if (authReady === null) {
    return <StudioPageSkeleton />;
  }

  if (sessionLoading) {
    return <StudioPageSkeleton />;
  }

  if (isAdminRoute && !isProductAdmin) {
    return null;
  }

  if (authReady === false) {
    return null;
  }

  // Admin routes: AdminLayout handles its own internal sidebar spacing

  return (
    <StudioNotificationProvider>
      <StudioNavbar onMenuClick={() => setMobileSidebarOpen(true)} />
      {!isAdminRoute && (
        <StudioSidebar
          mobileOpen={mobileSidebarOpen}
          onMobileClose={() => setMobileSidebarOpen(false)}
        />
      )}
      <OnboardingMiniWidget />
      <div
        className="min-h-screen pt-12 transition-[margin-left] duration-200 ease-out"
        style={
          isAdminRoute
            ? undefined
            : { marginLeft: `max(0px, min(${sidebarWidth}, 100vw - 200px))` }
        }
      >
        <Suspense fallback={<StudioPageSkeleton />}>
          <Outlet />
        </Suspense>
      </div>
      <ScheduledJobsPoller organizationId={organizationId} />
    </StudioNotificationProvider>
  );
}
