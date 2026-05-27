import { useState, useEffect, useCallback } from "react";
import { easelClient } from "@/lib/easel-api";
import { useAdminOrg } from "./useAdminOrg";

export interface ApprovalWorkflowPolicy {
  enabled: boolean;
  require_approval_for: string[];
  min_approvers: number;
}

export interface BrandLockPolicy {
  locked_fields: string[];
  allow_edit_by: string[];
  freeze_templates: boolean;
}

export interface AssetRetentionPolicy {
  auto_archive_days: number;
  max_versions: number;
  allow_permanent_delete: boolean;
}

export interface MemberPermissionsPolicy {
  roles: string[];
  default_role: string;
  max_members: number;
}

export interface ExportGovernancePolicy {
  watermark_required: boolean;
  max_export_resolution: number;
  allowed_formats: string[];
  require_approval_for_bulk: boolean;
}

export interface OrgPolicies {
  approval_workflow: ApprovalWorkflowPolicy;
  brand_lock: BrandLockPolicy;
  asset_retention: AssetRetentionPolicy;
  member_permissions: MemberPermissionsPolicy;
  export_governance: ExportGovernancePolicy;
}

const DEFAULT_POLICIES: OrgPolicies = {
  approval_workflow: {
    enabled: false,
    require_approval_for: ["publish", "export_high_res"],
    min_approvers: 1,
  },
  brand_lock: {
    locked_fields: ["brand_colors", "brand_fonts", "logo_url"],
    allow_edit_by: ["owner", "admin"],
    freeze_templates: false,
  },
  asset_retention: {
    auto_archive_days: 90,
    max_versions: 50,
    allow_permanent_delete: false,
  },
  member_permissions: {
    roles: ["owner", "admin", "editor", "viewer", "approver"],
    default_role: "editor",
    max_members: 5,
  },
  export_governance: {
    watermark_required: false,
    max_export_resolution: 3000,
    allowed_formats: ["png", "jpg", "pdf"],
    require_approval_for_bulk: true,
  },
};

function mergeWithDefaults(raw: Record<string, unknown>): OrgPolicies {
  const result: OrgPolicies = { ...DEFAULT_POLICIES };
  for (const key of Object.keys(DEFAULT_POLICIES) as Array<keyof OrgPolicies>) {
    const val = raw[key];
    if (val && typeof val === "object") {
      result[key] = { ...DEFAULT_POLICIES[key], ...(val as Record<string, unknown>) } as never;
    }
  }
  return result;
}

export function useOrgPolicies() {
  const { org } = useAdminOrg();
  const [policies, setPolicies] = useState<OrgPolicies>(DEFAULT_POLICIES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!org) {
      setPolicies(DEFAULT_POLICIES);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await easelClient.list<{ policy_key: string; policy_value: Record<string, unknown> }>(
      "studio_org_policies",
      { eq: { organization_id: org.id } }
    );

    if (data) {
      const map: Record<string, unknown> = {};
      data.forEach((row) => {
        map[row.policy_key] = row.policy_value;
      });
      setPolicies(mergeWithDefaults(map));
    }
    setLoading(false);
  }, [org]);

  useEffect(() => {
    load();
  }, [load]);

  const updatePolicy = useCallback(
    async <K extends keyof OrgPolicies>(
      key: K,
      value: OrgPolicies[K]
    ) => {
      if (!org) return;
      setSaving(true);

      const currentUser = await easelClient.getCurrentUser();

      // Check existing policy
      const { data: existingData } = await easelClient.list<{ id: number }>(
        "studio_org_policies",
        { eq: { organization_id: org.id, policy_key: key }, limit: 1 }
      );

      const payload = {
        organization_id: org.id,
        policy_key: key,
        policy_value: value as unknown as Record<string, unknown>,
        enforced_by: currentUser?.id ?? null,
        enforced_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      let error: string | null = null;
      if (existingData[0]) {
        const result = await easelClient.update("studio_org_policies", existingData[0].id, payload);
        error = result.error;
      } else {
        const result = await easelClient.create("studio_org_policies", payload);
        error = result.error;
      }

      if (error) {
        console.error("Failed to update policy:", error);
      } else {
        setPolicies((prev) => ({ ...prev, [key]: value }));
      }
      setSaving(false);
    },
    [org]
  );

  return { policies, loading, saving, updatePolicy, refresh: load };
}