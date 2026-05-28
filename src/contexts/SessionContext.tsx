import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/easel-api/http";

type Membership = { organizationId: string; role: string; status?: string };
type MePayload = {
  userId: string;
  email: string | null;
  globalRole: string | null;
  memberships?: Membership[];
  activeOrganizationId?: string | null;
};

type SessionState = {
  loading: boolean;
  isAuthenticated: boolean;
  me: MePayload | null;
  isProductAdmin: boolean;
  refreshMe: () => Promise<void>;
};

const SessionContext = createContext<SessionState>({
  loading: true,
  isAuthenticated: false,
  me: null,
  isProductAdmin: false,
  refreshMe: async () => {},
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [me, setMe] = useState<MePayload | null>(null);

  const refreshMe = async () => {
    const result = await apiFetch<{ data: MePayload | null }>("/v1/me");
    setMe(result.data ?? null);
  };

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      setLoading(true);
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session) {
        if (mounted) {
          setIsAuthenticated(false);
          setMe(null);
          navigate("/auth", { replace: true });
        }
        return;
      }

      if (mounted) setIsAuthenticated(true);
      try {
        await refreshMe();
      } finally {
        if (mounted) setLoading(false);
      }
    };
    bootstrap();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const value = useMemo(
    () => ({
      loading,
      isAuthenticated,
      me,
      isProductAdmin: me?.globalRole === "product_owner" || me?.globalRole === "product_admin",
      refreshMe,
    }),
    [loading, isAuthenticated, me]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext() {
  return useContext(SessionContext);
}

