import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSessionContext } from "@/contexts/SessionContext";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

export function useAuthGuard(redirectTo = "/auth") {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const { loading, isAuthenticated } = useSessionContext();

  // Also expose organizationId for convenience — pages that call useAuthGuard
  // often also need the org context, so we pull it here to avoid double import.
  let organizationId: number | null = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ctx = useBrandConfig();
    organizationId = ctx.organizationId;
  } catch {
    // BrandConfigContext may not be available outside StudioLayout — ignore
  }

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