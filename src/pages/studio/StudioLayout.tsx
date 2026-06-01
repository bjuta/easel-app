import { Outlet, useLocation } from "react-router-dom";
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
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/studio/admin");
  const { organizationId } = useBrandConfig();
  const { loading: sessionLoading } = useSessionContext();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const sidebarWidth = useSidebarWidth();

  useEffect(() => {
    markStudioVisited();
  }, []);

  if (authReady === null) {
    return <StudioPageSkeleton />;
  }

  if (sessionLoading) {
    return <StudioPageSkeleton />;
  }

  if (authReady === false) {
    return null;
  }

  // Admin routes must never be blocked by the parent studio shell. The dedicated
  // admin pages and backend endpoints handle authorization and graceful empty
  // states. Keeping a second parent-level gate here caused valid product owners
  // to be redirected or shown stale access-denied UI when /v1/me hydration lagged.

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
