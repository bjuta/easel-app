import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/easel-api/http";
import { isAdminRole } from "./useAdminRole";

export function useIsProductAdmin() {
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      try {
        const result = await apiFetch<{ data?: { globalRole?: string } }>("/v1/me");
        const role = result.data?.globalRole;
        setIsAdmin(isAdminRole(role));
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }
    check();
  }, []);

  return { isAdmin, loading };
}