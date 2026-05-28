import { useEffect, useState, useCallback } from "react";
import { OrganizationService } from "@/lib/easel-api";
import { apiFetch } from "@/lib/easel-api/http";

export interface AdminOrg { id: number; name: string; slug: string | null; }

export function useAdminOrg() {
  const [org, setOrg] = useState<AdminOrg | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrg = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const me = await apiFetch<{ data?: { globalRole?: string } }>("/v1/me");
      const role = me.data?.globalRole;
      const isAdmin = role === "product_owner" || role === "product_admin";
      if (!isAdmin) { setOrg(null); setLoading(false); return; }
      const { data } = await OrganizationService.getOrganizations();
      const first = data?.[0];
      setOrg(first ? { id: first.id, name: first.name, slug: first.slug } : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin org");
      setOrg(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOrg(); }, [fetchOrg]);
  return { org, loading, error, refresh: fetchOrg };
}
