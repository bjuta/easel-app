import { useEffect, useState, useCallback } from "react";
import { easelClient } from "@/lib/easel-api";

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

    // ── QA bypass mode: return a synthetic org so admin pages load ──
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

    const { data: memberships } = await easelClient.list<{
      organization_id: number;
      role: string;
      status: string;
      studio_organizations: { id: number; name: string; slug: string };
    }>("studio_organization_members", {
      eq: { user_id: userId, status: "active" },
      limit: 1,
    });

    const membership = memberships?.[0];
    if (membership?.role && ["admin", "owner"].includes(membership.role) && membership.studio_organizations) {
      setOrg(membership.studio_organizations);
    } else {
      setOrg(null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchOrg();
  }, [fetchOrg]);

  return { org, loading, error, refresh: fetchOrg };
}