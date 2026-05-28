import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Suspense, useEffect, useState } from "react";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { StudioNotificationProvider } from "@/contexts/StudioNotificationContext";
import { useScheduledJobs } from "@/hooks/useScheduledJobs";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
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
  const authReady = useAuthGuard();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/studio/admin");
  const { organizationId } = useBrandConfig();
  const { isProductAdmin, loading: sessionLoading } = useSessionContext();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

  return (
    <StudioNotificationProvider>
      <StudioNavbar onMenuClick={() => setMobileSidebarOpen(true)} />
      <StudioSidebar
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />
      <OnboardingMiniWidget />
      <div className={`min-h-screen pt-12 ${isAdminRoute ? "" : "md:ml-14"}`}>
        <Suspense fallback={<StudioPageSkeleton />}>
          <Outlet />
        </Suspense>
      </div>
      <ScheduledJobsPoller organizationId={organizationId} />
    </StudioNotificationProvider>
  );
}
