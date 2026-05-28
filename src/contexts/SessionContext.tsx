import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/easel-api/http";

type Membership = { organizationId: string; role: string; status?: string };
type MePayload = {
  userId: string;
  email: string | null;
  globalRole: string | null;
  isProductAdmin?: boolean;
  memberships?: Membership[];
  activeOrganizationId?: string | null;
  planLabel?: string | null;
};

type SessionState = {
  loading: boolean;
  isAuthenticated: boolean;
  me: MePayload | null;
  isProductAdmin: boolean;
  activeOrganization: Membership | null;
  activeOrganizationRole: string | null;
  planLabel: string | null;
  refreshMe: () => Promise<void>;
};

const SessionContext = createContext<SessionState>({
  loading: true,
  isAuthenticated: false,
  me: null,
  isProductAdmin: false,
  activeOrganization: null,
  activeOrganizationRole: null,
  planLabel: null,
  refreshMe: async () => {},
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [me, setMe] = useState<MePayload | null>(null);

  const refreshMe = async () => {
    try {
      const result = await apiFetch<{ data: MePayload | null }>("/v1/me");
      setMe(result?.data ?? null);
    } catch {
      // silently fail — me stays as-is
    }
  };

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      setLoading(true);
      try {
        const { data } = await supabase.auth.getSession();
        const session = data.session;
        if (!mounted) return;

        if (!session) {
          setIsAuthenticated(false);
          setMe(null);
          setLoading(false);
          return;
        }

        setIsAuthenticated(true);
        try {
          await refreshMe();
        } catch {
          // non-fatal — user is still authenticated even if /v1/me fails
        }
      } catch {
        if (mounted) {
          setIsAuthenticated(false);
          setMe(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    bootstrap();

    // Keep auth state in sync across tabs / token refresh
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT" || !session) {
        setIsAuthenticated(false);
        setMe(null);
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        setIsAuthenticated(true);
        // Reload /v1/me in background when auth state changes
        refreshMe();
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo(
    () => ({
      loading,
      isAuthenticated,
      me,
      isProductAdmin:
        me?.isProductAdmin ??
        (me?.globalRole === "product_owner" || me?.globalRole === "product_admin"),
      activeOrganization:
        me?.memberships?.find((m) => m.organizationId === me.activeOrganizationId) ??
        me?.memberships?.[0] ??
        null,
      activeOrganizationRole:
        me?.memberships?.find((m) => m.organizationId === me.activeOrganizationId)?.role ??
        me?.memberships?.[0]?.role ??
        null,
      planLabel: me?.planLabel ?? "Starter",
      refreshMe,
    }),
    [loading, isAuthenticated, me]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext() {
  return useContext(SessionContext);
}