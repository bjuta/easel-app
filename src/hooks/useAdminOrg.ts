import { useEffect, useState, useCallback } from "react";
import { OrganizationService } from "@/lib/easel-api";
import { apiFetch } from "@/lib/easel-api/http";
import { isAdminRole } from "./useAdminRole";

const ACTIVE_ORG_STORAGE_KEYS = [
  "easel.activeOrganizationId",
  "activeOrganizationId",
  "easel_active_organization_id",
  "easel.active_org_id",
];

const ZERO_UUID = "00000000-0000-0000-0000-000000000000";

export interface AdminOrg {
  id: string;
  name: string;
  slug: string | null;
}

interface MeResponse {
  data?: {
    globalRole?: string | null;
    isProductAdmin?: boolean | null;
    activeOrganizationId?: string | number | null;
    memberships?: Array<{
      organizationId?: string | number | null;
      organization_id?: string | number | null;
      organizationName?: string | null;
      role?: string | null;
    }>;
  };
}

function isValidOrgId(value: unknown): value is string | number {
  if (value === null || value === undefined) return false;
  const id = String(value).trim();
  return id.length > 0 && id !== ZERO_UUID && id !== "0" && id !== "null" && id !== "undefined";
}

function readStoredOrgId(): string | null {
  if (typeof window === "undefined") return null;
  for (const key of ACTIVE_ORG_STORAGE_KEYS) {
    const value = window.localStorage.getItem(key) || window.sessionStorage.getItem(key);
    if (isValidOrgId(value)) return String(value);
  }
  return null;
}

function persistOrgId(id: string): void {
  if (typeof window === "undefined" || !isValidOrgId(id)) return;
  for (const key of ACTIVE_ORG_STORAGE_KEYS) {
    window.localStorage.setItem(key, id);
  }
}

export function useAdminOrg() {
  const [org, setOrg] = useState<AdminOrg | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrg = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const me = await apiFetch<MeResponse>("/v1/me");
      const role = me.data?.globalRole ?? null;
      const isAdmin = Boolean(me.data?.isProductAdmin) || isAdminRole(role);

      if (!isAdmin) {
        setOrg(null);
        return;
      }

      const membershipOrgId = me.data?.memberships?.find((membership) =>
        isValidOrgId(membership.organizationId ?? membership.organization_id)
      );

      const canonicalOrgId =
        me.data && isValidOrgId(me.data.activeOrganizationId)
          ? String(me.data.activeOrganizationId)
          : membershipOrgId
          ? String(membershipOrgId.organizationId ?? membershipOrgId.organization_id)
          : readStoredOrgId();

      if (!isValidOrgId(canonicalOrgId)) {
        setOrg(null);
        setError("Select an organization to continue.");
        return;
      }

      persistOrgId(canonicalOrgId);

      const orgsResult = await OrganizationService.getOrganizations();
      const match = orgsResult.data?.find((item) => String(item.id) === canonicalOrgId);

      setOrg({
        id: canonicalOrgId,
        name: match?.name || membershipOrgId?.organizationName || "Easel Organization",
        slug: match?.slug || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin org");
      setOrg(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrg();
  }, [fetchOrg]);

  return { org, loading, error, refresh: fetchOrg };
}
