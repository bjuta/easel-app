import { supabase } from "./supabase";

export type AuditAction =
  | "asset.create"
  | "asset.update"
  | "asset.delete"
  | "asset.export"
  | "asset.publish"
  | "asset.approve"
  | "asset.reject"
  | "asset.archive"
  | "asset.restore"
  | "asset.copy"
  | "asset.comment"
  | "brand.update"
  | "brand.lock"
  | "brand.unlock"
  | "member.invite"
  | "member.remove"
  | "member.role_change"
  | "policy.update"
  | "template.apply"
  | "plugin.enable"
  | "plugin.disable"
  | "plugin.config"
  | "campaign.create"
  | "campaign.update"
  | "campaign.delete"
  | "ai.generate"
  | "settings.update"
  | "settings.reset"
  | "login"
  | "logout";

export type AuditResourceType =
  | "asset"
  | "brand_config"
  | "organization"
  | "member"
  | "campaign"
  | "template"
  | "plugin"
  | "policy"
  | "settings"
  | "approval_request"
  | "session";

export type AuditSeverity = "info" | "warning" | "critical";

export interface AuditLogEntry {
  id?: number;
  organization_id: number;
  actor_id: string;
  actor_role: string;
  action: AuditAction;
  resource_type: AuditResourceType;
  resource_id?: string;
  resource_name?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  severity: AuditSeverity;
  created_at?: string;
}

const ACTION_VERBS: Record<AuditAction, string> = {
  "asset.create": "created",
  "asset.update": "updated",
  "asset.delete": "deleted",
  "asset.export": "exported",
  "asset.publish": "published",
  "asset.approve": "approved",
  "asset.reject": "rejected",
  "asset.archive": "archived",
  "asset.restore": "restored",
  "asset.copy": "copied",
  "asset.comment": "commented on",
  "brand.update": "updated brand",
  "brand.lock": "locked brand",
  "brand.unlock": "unlocked brand",
  "member.invite": "invited",
  "member.remove": "removed",
  "member.role_change": "changed role of",
  "policy.update": "updated policy",
  "template.apply": "applied template",
  "plugin.enable": "enabled plugin",
  "plugin.disable": "disabled plugin",
  "plugin.config": "configured plugin",
  "campaign.create": "created campaign",
  "campaign.update": "updated campaign",
  "campaign.delete": "deleted campaign",
  "ai.generate": "generated with AI",
  "settings.update": "updated settings",
  "settings.reset": "reset settings",
  login: "logged in",
  logout: "logged out",
};

function getClientMeta(): { ip?: string; ua?: string } {
  try {
    return {
      ua: navigator.userAgent,
    };
  } catch {
    return {};
  }
}

/**
 * Write a single audit log entry.
 * Safe to fire-and-forget — failures are logged to console only.
 */
export async function logAudit(
  entry: Omit<AuditLogEntry, "actor_id" | "ip_address" | "user_agent" | "created_at">
): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const actorId = user?.id ?? "anonymous";
    const meta = getClientMeta();

    const { error } = await supabase.from("studio_audit_log").insert({
      organization_id: entry.organization_id,
      actor_id: actorId,
      actor_role: entry.actor_role,
      action: entry.action,
      resource_type: entry.resource_type,
      resource_id: entry.resource_id ?? null,
      resource_name: entry.resource_name ?? null,
      details: entry.details ?? {},
      ip_address: meta.ip ?? null,
      user_agent: meta.ua ?? null,
      severity: entry.severity,
    });

    if (error) {
      console.error("Audit log write failed:", error.message);
    }
  } catch (e) {
    console.error("Audit log exception:", e);
  }
}

/**
 * Convenience builders for common events.
 */
export const audit = {
  asset: {
    create: (orgId: number, role: string, assetId: string, assetName: string, details?: Record<string, unknown>) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.create", resource_type: "asset", resource_id: assetId, resource_name: assetName, details, severity: "info" }),
    update: (orgId: number, role: string, assetId: string, assetName: string, changes: Record<string, unknown>) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.update", resource_type: "asset", resource_id: assetId, resource_name: assetName, details: { changes }, severity: "info" }),
    delete: (orgId: number, role: string, assetId: string, assetName: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.delete", resource_type: "asset", resource_id: assetId, resource_name: assetName, severity: "warning" }),
    export: (orgId: number, role: string, assetId: string, assetName: string, format: string, quality?: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.export", resource_type: "asset", resource_id: assetId, resource_name: assetName, details: { format, quality }, severity: "info" }),
    publish: (orgId: number, role: string, assetId: string, assetName: string, channel?: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.publish", resource_type: "asset", resource_id: assetId, resource_name: assetName, details: { channel }, severity: "info" }),
    approve: (orgId: number, role: string, assetId: string, assetName: string, requestId?: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.approve", resource_type: "asset", resource_id: assetId, resource_name: assetName, details: { request_id: requestId }, severity: "info" }),
    reject: (orgId: number, role: string, assetId: string, assetName: string, reason?: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.reject", resource_type: "asset", resource_id: assetId, resource_name: assetName, details: { reason }, severity: "warning" }),
    comment: (orgId: number, role: string, assetId: string, assetName: string, details?: Record<string, unknown>) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "asset.update", resource_type: "asset", resource_id: assetId, resource_name: assetName, details: { comment: details || {} }, severity: "info" }),
  },
  brand: {
    update: (orgId: number, role: string, configId: string, changes: Record<string, unknown>) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "brand.update", resource_type: "brand_config", resource_id: configId, details: { changes }, severity: "info" }),
    lock: (orgId: number, role: string, lockedFields: string[]) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "brand.lock", resource_type: "brand_config", details: { locked_fields: lockedFields }, severity: "info" }),
    unlock: (orgId: number, role: string, unlockedFields: string[]) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "brand.unlock", resource_type: "brand_config", details: { unlocked_fields: unlockedFields }, severity: "info" }),
  },
  member: {
    invite: (orgId: number, role: string, email: string, invitedRole: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "member.invite", resource_type: "member", resource_name: email, details: { invited_role: invitedRole }, severity: "info" }),
    remove: (orgId: number, role: string, userId: string, userName: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "member.remove", resource_type: "member", resource_id: userId, resource_name: userName, severity: "warning" }),
    roleChange: (orgId: number, role: string, userId: string, userName: string, from: string, to: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "member.role_change", resource_type: "member", resource_id: userId, resource_name: userName, details: { from_role: from, to_role: to }, severity: "warning" }),
  },
  policy: {
    update: (orgId: number, role: string, policyKey: string, oldValue: unknown, newValue: unknown) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "policy.update", resource_type: "policy", resource_id: policyKey, details: { old_value: oldValue, new_value: newValue }, severity: "info" }),
  },
  plugin: {
    enable: (orgId: number, role: string, pluginKey: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "plugin.enable", resource_type: "plugin", resource_id: pluginKey, severity: "info" }),
    disable: (orgId: number, role: string, pluginKey: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "plugin.disable", resource_type: "plugin", resource_id: pluginKey, severity: "info" }),
    config: (orgId: number, role: string, pluginKey: string, config: Record<string, unknown>) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "plugin.config", resource_type: "plugin", resource_id: pluginKey, details: config, severity: "info" }),
  },
  campaign: {
    create: (orgId: number, role: string, campaignId: string, campaignName: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "campaign.create", resource_type: "campaign", resource_id: campaignId, resource_name: campaignName, severity: "info" }),
    update: (orgId: number, role: string, campaignId: string, campaignName: string, changes: Record<string, unknown>) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "campaign.update", resource_type: "campaign", resource_id: campaignId, resource_name: campaignName, details: { changes }, severity: "info" }),
    delete: (orgId: number, role: string, campaignId: string, campaignName: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "campaign.delete", resource_type: "campaign", resource_id: campaignId, resource_name: campaignName, severity: "warning" }),
  },
  ai: {
    generate: (orgId: number, role: string, assetId: string, promptType: string, model?: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "ai.generate", resource_type: "asset", resource_id: assetId, details: { prompt_type: promptType, model }, severity: "info" }),
  },
  settings: {
    update: (orgId: number, role: string, settingKey: string, oldValue: unknown, newValue: unknown) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "settings.update", resource_type: "settings", resource_id: settingKey, details: { old_value: oldValue, new_value: newValue }, severity: "info" }),
    reset: (orgId: number, role: string, settingKey: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "settings.reset", resource_type: "settings", resource_id: settingKey, severity: "warning" }),
  },
  session: {
    login: (orgId: number, role: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "login", resource_type: "session", severity: "info" }),
    logout: (orgId: number, role: string) =>
      logAudit({ organization_id: orgId, actor_role: role, action: "logout", resource_type: "session", severity: "info" }),
  },
};

export function humanizeAction(action: AuditAction): string {
  return ACTION_VERBS[action] || action;
}

export function actionIcon(action: AuditAction): string {
  if (action.startsWith("asset.")) return "ri-image-line";
  if (action.startsWith("brand.")) return "ri-palette-line";
  if (action.startsWith("member.")) return "ri-user-line";
  if (action.startsWith("policy.")) return "ri-shield-line";
  if (action.startsWith("plugin.")) return "ri-plug-line";
  if (action.startsWith("campaign.")) return "ri-megaphone-line";
  if (action.startsWith("ai.")) return "ri-sparkling-line";
  if (action.startsWith("settings.")) return "ri-settings-3-line";
  if (action === "login" || action === "logout") return "ri-login-box-line";
  return "ri-file-list-line";
}

export function severityColor(severity: AuditSeverity): string {
  switch (severity) {
    case "critical":
      return "text-red-600 bg-red-50";
    case "warning":
      return "text-amber-600 bg-amber-50";
    default:
      return "text-metadata-grey bg-paper";
  }
}