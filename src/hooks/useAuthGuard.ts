import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSessionContext } from "@/contexts/SessionContext";

function readPersistedActiveOrganizationId(): string | null {
  if (typeof window === "undefined") return null;

  return (
    window.localStorage.getItem("easel.activeOrganizationId") ||
    window.localStorage.getItem("activeOrganizationId") ||
    window.localStorage.getItem("easel_active_organization_id") ||
    window.sessionStorage.getItem("easel.activeOrganizationId") ||
    window.sessionStorage.getItem("activeOrganizationId") ||
    window.sessionStorage.getItem("easel_active_organization_id")
  );
}

export function useAuthGuard(redirectTo = "/auth") {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const { loading, isAuthenticated, activeOrganizationId } = useSessionContext();

  const organizationId =
    activeOrganizationId != null
      ? String(activeOrganizationId)
      : readPersistedActiveOrganizationId();

  useEffect(() => {
    if (loading) {
      setAuthenticated(null);
      return;
    }

    if (!isAuthenticated) {
      navigate(redirectTo, { replace: true });
      setAuthenticated(false);
      return;
    }

    setAuthenticated(true);
  }, [isAuthenticated, loading, navigate, redirectTo]);

  return { authenticated, organizationId };
}
