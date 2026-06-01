import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/easel-api/http";

export const ADMIN_ROLES = new Set([
  "product_owner",
  "product_admin",
  "support_admin",
  "owner",
  "admin",
  "org_admin",
]);

export function isAdminRole(role?: string | null): boolean {
  return !!role && ADMIN_ROLES.has(role);
}

export interface AdminRoleResult {
  role: string | null;
  isAdmin: boolean;
  loading: boolean;
}

interface MeResponse {
  data?: {
    globalRole?: string | null;
    isProductAdmin?: boolean | null;
    activeOrganizationId?: string | number | null;
    memberships?: Array<{ role?: string | null }>;
  };
}

export function useAdminRole(): AdminRoleResult {
  const [role, setRole] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function check() {
      try {
        const result = await apiFetch<MeResponse>("/v1/me");
        if (!mounted) return;

        const r = result.data?.globalRole ?? null;
        const membershipRole = result.data?.memberships?.find((m) => isAdminRole(m.role))?.role ?? null;
        const resolvedRole = r ?? membershipRole;

        setRole(resolvedRole);
        setIsAdmin(Boolean(result.data?.isProductAdmin) || isAdminRole(resolvedRole));
      } catch {
        if (!mounted) return;
        setRole(null);
        setIsAdmin(false);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    check();
    return () => {
      mounted = false;
    };
  }, []);

  return { role, isAdmin, loading };
}
