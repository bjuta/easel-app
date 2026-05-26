import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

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

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;

    if (!userId) {
      setOrg(null);
      setLoading(false);
      return;
    }

    const { data, error: fetchErr } = await supabase
      .from("studio_organization_members")
      .select("organization_id, role, status, studio_organizations!inner(id, name, slug)")
      .eq("user_id", userId)
      .in("role", ["admin", "owner"])
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

    if (fetchErr) {
      setError(fetchErr.message);
      setOrg(null);
    } else if (data && data.studio_organizations) {
      const orgData = data.studio_organizations as unknown as AdminOrg;
      setOrg(orgData);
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