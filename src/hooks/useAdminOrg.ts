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

interface Membership {
  organizationId?: string | number | null;
  organization_id?: string | number | null;
  organizationName?: string | null;
  organization_name?: string | null;
  role?: string | null;
}

interface MeResponse {
  data?: {
    globalRole?: string | null;
    isProductAdmin?: boolean | null;
    activeOrganizationId?: string | number | null;
    memberships?: Membership[];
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

function getMembershipId(membership?: Membership): string | null {
  if (!membership) return null;
  const raw = membership.organizationId ?? membership.organization_id;
  return isValidOrgId(raw) ? String(raw) : null;
}

function getMembershipName(membership?: Membership): string | null {
  if (!membership) return null;
  return membership.organizationName ?? membership.organization_name ?? null;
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

      const firstMembershipWithOrg = me.data?.memberships?.find((membership) => getMembershipId(membership));
      const adminMembershipWithOrg = me.data?.memberships?.find(
        (membership) => getMembershipId(membership) && isAdminRole(membership.role)
      );
      const preferredMembership = adminMembershipWithOrg ?? firstMembershipWithOrg;

      const canonicalOrgId =
        me.data && isValidOrgId(me.data.activeOrganizationId)
          ? String(me.data.activeOrganizationId)
          : getMembershipId(preferredMembership) ?? readStoredOrgId();

      if (!isValidOrgId(canonicalOrgId)) {
        setOrg(null);
        setError("Select an organization to continue.");
        return;
      }

      persistOrgId(canonicalOrgId);

      const fallbackOrg: AdminOrg = {
        id: canonicalOrgId,
        name: getMembershipName(preferredMembership) || "Easel Organization",
        slug: null,
      };
      setOrg(fallbackOrg);

      try {
        const orgsResult = await OrganizationService.getOrganizations();
        const match = orgsResult.data?.find((item) => String(item.id) === canonicalOrgId);
        if (match) {
          setOrg({
            id: canonicalOrgId,
            name: match.name || fallbackOrg.name,
            slug: match.slug || null,
          });
        }
      } catch (orgListError) {
        console.warn("[useAdminOrg] Organization list unavailable; using /v1/me org", orgListError);
      }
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
