import { useState, useCallback, useMemo } from "react";
import {
  Shield,
  Users,
  Image,
  Download,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  Clock,
  Loader2,
  Save,
  RotateCcw,
} from "lucide-react";
import { useOrgPolicies, type OrgPolicies } from "@/hooks/useOrgPolicies";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { audit } from "@/lib/auditLog";
import { supabase } from "@/lib/supabase";

interface PolicySectionProps {
  title: string;
  icon: React.ElementType;
  description: string;
  children: React.ReactNode;
  badge?: string;
  badgeColor?: string;
}

function PolicySection({
  title,
  icon: Icon,
  description,
  children,
  badge,
  badgeColor,
}: PolicySectionProps) {
  return (
    <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-paper flex items-center justify-center">
            <Icon className="w-4 h-4 text-ink-black" />
          </div>
          <div>
            <h3 className="text-xs font-inter font-semibold text-ink-black">
              {title}
            </h3>
            <p className="text-[10px] text-metadata-grey font-inter">
              {description}
            </p>
          </div>
        </div>
        {badge && (
          <span
            className={`text-[10px] font-medium font-inter px-2 py-0.5 rounded-full ${
              badgeColor || "bg-paper text-metadata-grey"
            }`}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="p-4 space-y-4">{children}</div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium font-inter text-ink-black">
          {label}
        </p>
        {description && (
          <p className="text-[10px] text-metadata-grey font-inter mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      <button
        onClick={() => !disabled && onChange(!checked)}
        className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${
          disabled
            ? "bg-soft-grey cursor-not-allowed"
            : checked
            ? "bg-ink-black"
            : "bg-soft-grey hover:bg-metadata-grey/30"
        }`}
        disabled={disabled}
        aria-checked={checked}
        role="switch"
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function NumberRow({
  label,
  description,
  value,
  onChange,
  min,
  max,
  unit,
  disabled,
}: {
  label: string;
  description?: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  unit?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium font-inter text-ink-black">
            {label}
          </p>
          {description && (
            <p className="text-[10px] text-metadata-grey font-inter mt-0.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <input
            type="number"
            value={value}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
            }}
            disabled={disabled}
            min={min}
            max={max}
            className="w-16 text-right text-xs font-inter font-medium text-ink-black border border-soft-grey rounded-md px-2 py-1 focus:outline-none focus:border-ink-black disabled:bg-paper disabled:text-metadata-grey"
          />
          {unit && (
            <span className="text-[10px] text-metadata-grey font-inter">
              {unit}
            </span>
          )}
        </div>
      </div>
      <div className="relative h-5 flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          disabled={disabled}
          className="w-full h-1.5 appearance-none rounded-full bg-soft-grey accent-ink-black cursor-pointer disabled:cursor-not-allowed"
          style={{
            background: `linear-gradient(to right, #262626 ${
              ((value - min) / (max - min)) * 100
            }%, #e5e7eb ${((value - min) / (max - min)) * 100}%)`,
          }}
        />
      </div>
    </div>
  );
}

function MultiSelectRow({
  label,
  description,
  options,
  selected,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
  disabled?: boolean;
}) {
  const toggle = useCallback(
    (opt: string) => {
      if (disabled) return;
      if (selected.includes(opt)) {
        onChange(selected.filter((s) => s !== opt));
      } else {
        onChange([...selected, opt]);
      }
    },
    [selected, onChange, disabled]
  );

  return (
    <div>
      <div className="mb-2">
        <p className="text-[11px] font-medium font-inter text-ink-black">
          {label}
        </p>
        {description && (
          <p className="text-[10px] text-metadata-grey font-inter mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              onClick={() => toggle(opt)}
              disabled={disabled}
              className={`text-[10px] font-inter font-medium px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                active
                  ? "bg-ink-black text-white"
                  : "bg-paper text-metadata-grey hover:text-ink-black border border-soft-grey"
              } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function OrganizationPoliciesPanel() {
  const { policies, loading, saving, updatePolicy } = useOrgPolicies();
  const { org } = useAdminOrg();
  const [pending, setPending] = useState<Partial<OrgPolicies>>();
  const [dirty, setDirty] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const local = useMemo(() => {
    return { ...policies, ...pending } as OrgPolicies;
  }, [policies, pending]);

  const patch = useCallback(
    <K extends keyof OrgPolicies>(key: K, value: OrgPolicies[K]) => {
      setPending((p) => ({ ...p, [key]: value }));
      setDirty(true);
    },
    []
  );

  const handleSave = useCallback(async () => {
    if (!dirty || !org) return;
    const keys = Object.keys(pending) as Array<keyof OrgPolicies>;
    for (const k of keys) {
      await updatePolicy(k, pending[k] as OrgPolicies[typeof k]);
    }
    // Write audit log
    for (const k of keys) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      let actorRole = "admin";
      if (user?.id) {
        const { data: m } = await supabase
          .from("studio_organization_members")
          .select("role")
          .eq("user_id", user.id)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (m) actorRole = m.role;
      }
      await audit.policy.update(org.id, actorRole, k, policies[k], pending[k] as OrgPolicies[typeof k]);
    }
    setPending({});
    setDirty(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
  }, [dirty, org, pending, policies, updatePolicy]);

  const handleReset = useCallback(() => {
    if (!window.confirm("Discard all pending policy changes?")) return;
    setPending({});
    setDirty(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Loading policies...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-inter font-semibold text-ink-black">
            Organization Policies
          </h2>
          <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
            Rules, limits, and governance controls for {org?.name || "your organization"}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="inline-flex items-center gap-1 text-[10px] font-inter text-amber-600">
              <AlertTriangle className="w-3 h-3" />
              Unsaved changes
            </span>
          )}
          {savedFlash && (
            <span className="inline-flex items-center gap-1 text-[10px] font-inter text-green-600">
              <CheckCircle2 className="w-3 h-3" />
              Saved
            </span>
          )}
          <button
            onClick={handleReset}
            disabled={!dirty}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-inter font-medium transition-colors whitespace-nowrap ${
              dirty && !saving
                ? "bg-ink-black text-white hover:bg-soft-black"
                : "bg-paper text-metadata-grey cursor-not-allowed"
            }`}
          >
            {saving ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Save className="w-3 h-3" />
            )}
            {saving ? "Saving..." : "Save policies"}
          </button>
        </div>
      </div>

      {/* Approval Workflow */}
      <PolicySection
        title="Approval Workflow"
        icon={Shield}
        description="Require sign-off before assets go live or export at high resolution."
        badge={local.approval_workflow.enabled ? "Enabled" : "Disabled"}
        badgeColor={
          local.approval_workflow.enabled
            ? "bg-green-50 text-green-700"
            : "bg-paper text-metadata-grey"
        }
      >
        <ToggleRow
          label="Enable approval workflow"
          description="When enabled, selected actions require at least one approver to proceed."
          checked={local.approval_workflow.enabled}
          onChange={(v) =>
            patch("approval_workflow", {
              ...local.approval_workflow,
              enabled: v,
            })
          }
        />
        {local.approval_workflow.enabled && (
          <>
            <MultiSelectRow
              label="Require approval for"
              description="Actions that trigger an approval request before completion."
              options={["publish", "export_high_res", "export_bulk", "delete", "brand_change"]}
              selected={local.approval_workflow.require_approval_for}
              onChange={(v) =>
                patch("approval_workflow", {
                  ...local.approval_workflow,
                  require_approval_for: v,
                })
              }
            />
            <NumberRow
              label="Minimum approvers"
              description="How many people must approve before the action is authorized."
              value={local.approval_workflow.min_approvers}
              onChange={(v) =>
                patch("approval_workflow", {
                  ...local.approval_workflow,
                  min_approvers: v,
                })
              }
              min={1}
              max={5}
            />
          </>
        )}
      </PolicySection>

      {/* Brand Lock */}
      <PolicySection
        title="Brand Lock"
        icon={Lock}
        description="Prevent unauthorized changes to core brand elements."
        badge={local.brand_lock.locked_fields.length > 0 ? "Locked" : "Open"}
        badgeColor={
          local.brand_lock.locked_fields.length > 0
            ? "bg-blue-50 text-blue-700"
            : "bg-paper text-metadata-grey"
        }
      >
        <MultiSelectRow
          label="Locked brand fields"
          description="Fields that cannot be edited by non-admin members."
          options={[
            "brand_colors",
            "brand_fonts",
            "logo_url",
            "tagline",
            "mission_statement",
            "voice_tone",
          ]}
          selected={local.brand_lock.locked_fields}
          onChange={(v) =>
            patch("brand_lock", { ...local.brand_lock, locked_fields: v })
          }
        />
        <MultiSelectRow
          label="Who can override"
          description="Roles allowed to edit locked fields anyway."
          options={["owner", "admin"]}
          selected={local.brand_lock.allow_edit_by}
          onChange={(v) =>
            patch("brand_lock", { ...local.brand_lock, allow_edit_by: v })
          }
        />
        <ToggleRow
          label="Freeze templates"
          description="Prevent non-admins from creating or editing organization templates."
          checked={local.brand_lock.freeze_templates}
          onChange={(v) =>
            patch("brand_lock", { ...local.brand_lock, freeze_templates: v })
          }
        />
      </PolicySection>

      {/* Asset Retention */}
      <PolicySection
        title="Asset Retention"
        icon={Clock}
        description="Automatic archival and version limits to keep the workspace clean."
      >
        <NumberRow
          label="Auto-archive after"
          description="Days of inactivity before an asset is moved to archive."
          value={local.asset_retention.auto_archive_days}
          onChange={(v) =>
            patch("asset_retention", {
              ...local.asset_retention,
              auto_archive_days: v,
            })
          }
          min={7}
          max={365}
          unit="days"
        />
        <NumberRow
          label="Max versions per asset"
          description="Older versions beyond this count are automatically purged."
          value={local.asset_retention.max_versions}
          onChange={(v) =>
            patch("asset_retention", {
              ...local.asset_retention,
              max_versions: v,
            })
          }
          min={5}
          max={200}
        />
        <ToggleRow
          label="Allow permanent deletion"
          description="When disabled, deleted assets are soft-deleted and recoverable by admins."
          checked={local.asset_retention.allow_permanent_delete}
          onChange={(v) =>
            patch("asset_retention", {
              ...local.asset_retention,
              allow_permanent_delete: v,
            })
          }
        />
      </PolicySection>

      {/* Member Permissions */}
      <PolicySection
        title="Member Permissions"
        icon={Users}
        description="Role configuration and team size limits."
      >
        <NumberRow
          label="Maximum team members"
          description="Hard cap on active organization members."
          value={local.member_permissions.max_members}
          onChange={(v) =>
            patch("member_permissions", {
              ...local.member_permissions,
              max_members: v,
            })
          }
          min={1}
          max={50}
          unit="members"
        />
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium font-inter text-ink-black">
              Default role for new invites
            </p>
            <p className="text-[10px] text-metadata-grey font-inter mt-0.5 leading-relaxed">
              Role automatically assigned when someone accepts an invite.
            </p>
          </div>
          <select
            value={local.member_permissions.default_role}
            onChange={(e) =>
              patch("member_permissions", {
                ...local.member_permissions,
                default_role: e.target.value,
              })
            }
            className="text-[11px] font-inter font-medium text-ink-black border border-soft-grey rounded-md px-2 py-1 focus:outline-none focus:border-ink-black bg-white"
          >
            {local.member_permissions.roles.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </PolicySection>

      {/* Export Governance */}
      <PolicySection
        title="Export Governance"
        icon={Download}
        description="Controls on what, how, and at what quality assets can leave the studio."
      >
        <ToggleRow
          label="Require watermark on all exports"
          description="Every exported image will include the organization watermark automatically."
          checked={local.export_governance.watermark_required}
          onChange={(v) =>
            patch("export_governance", {
              ...local.export_governance,
              watermark_required: v,
            })
          }
        />
        <NumberRow
          label="Max export resolution"
          description="Longest edge in pixels. Higher resolutions require approval if set."
          value={local.export_governance.max_export_resolution}
          onChange={(v) =>
            patch("export_governance", {
              ...local.export_governance,
              max_export_resolution: v,
            })
          }
          min={500}
          max={8000}
          unit="px"
        />
        <MultiSelectRow
          label="Allowed export formats"
          description="File formats members are permitted to export."
          options={["png", "jpg", "pdf", "svg", "webp"]}
          selected={local.export_governance.allowed_formats}
          onChange={(v) =>
            patch("export_governance", {
              ...local.export_governance,
              allowed_formats: v,
            })
          }
        />
        <ToggleRow
          label="Require approval for bulk export"
          description="Exporting more than 5 assets at once triggers an approval request."
          checked={local.export_governance.require_approval_for_bulk}
          onChange={(v) =>
            patch("export_governance", {
              ...local.export_governance,
              require_approval_for_bulk: v,
            })
          }
        />
      </PolicySection>
    </div>
  );
}