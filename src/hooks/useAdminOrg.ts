import { useEffect, useState, useCallback } from "react";
import { easelClient, OrganizationService } from "@/lib/easel-api";

export interface AdminOrg {
  id: number;
  name: string;
  slug: string | null;
}

export function useAdminOrg() {
  const [org, setOrg] = useState<AdminOrg | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrg = useCallback(async () => {
    setLoading(true);
    setError(null);

    const bypass = localStorage.getItem("easel_demo_bypass") === "true";
    if (bypass) {
      setOrg({ id: 1, name: "Easel Demo Studio", slug: "demo-studio" });
      setLoading(false);
      return;
    }

    const currentUser = await easelClient.getCurrentUser();
    const userId = currentUser?.id;

    if (!userId) {
      setOrg(null);
      setLoading(false);
      return;
    }

    // Get memberships to find admin roles (membership lookup via Supabase is still needed for role checking)
    const { data: memberships } = await easelClient.list<{
      organization_id: number;
      role: string;
      status: string;
    }>("studio_organization_members", {
      eq: { user_id: userId, status: "active" },
      limit: 1,
    });

    const membership = memberships?.[0];
    if (!membership?.role || !["admin", "owner"].includes(membership.role)) {
      setOrg(null);
      setLoading(false);
      return;
    }

    // Organizations are HTTP-only — fetch org data from API, not Supabase nested join
    const { data: orgData, error: orgErr } = await OrganizationService.getOrganization(membership.organization_id);
    if (orgErr || !orgData) {
      setOrg(null);
      setLoading(false);
      return;
    }

    setOrg({
      id: orgData.id,
      name: orgData.name,
      slug: orgData.slug,
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchOrg();
  }, [fetchOrg]);

  return { org, loading, error, refresh: fetchOrg };
}