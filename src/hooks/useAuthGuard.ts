import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSessionContext } from "@/contexts/SessionContext";

export function useAuthGuard(redirectTo = "/auth") {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const { loading, isAuthenticated } = useSessionContext();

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

  return authenticated;
}
