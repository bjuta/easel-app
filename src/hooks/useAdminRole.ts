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

export function useAdminRole(): AdminRoleResult {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      try {
        const result = await apiFetch<{ data?: { globalRole?: string } }>("/v1/me");
        const r = result.data?.globalRole ?? null;
        setRole(r);
      } catch {
        setRole(null);
      } finally {
        setLoading(false);
      }
    }
    check();
  }, []);

  return { role, isAdmin: isAdminRole(role), loading };
}