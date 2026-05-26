import { supabase } from "./supabase";
import { logAudit } from "./auditLog";

export type WorkflowTriggerEvent =
  | { type: "asset_approved"; assetId: string; assetName: string; actorId?: string }
  | { type: "asset_created"; assetId: string; assetName: string; actorId?: string }
  | { type: "asset_exported"; assetId: string; assetName: string; format: string; actorId?: string }
  | { type: "approval_requested"; requestId: string; assetId: string; assetName: string; reviewerEmail: string; actorId?: string }
  | { type: "comment_added"; commentId: string; assetId: string; actorId?: string }
  | { type: "brief_approved"; briefId: string; assetId: string; assetName: string; actorId?: string }
  | { type: "asset_published"; assetId: string; assetName: string; channelKey: string; actorId?: string };

export interface WorkflowRuleRecord {
  id: number;
  organization_id: number;
  name: string;
  enabled: boolean;
  trigger_type: string;
  trigger_config: Record<string, unknown>;
  action_type: string;
  action_config: Record<string, unknown>;
  schedule_config: Record<string, unknown> | null;
  scheduled_at: string | null;
  created_by: string | null;
}

/**
 * Fetch all enabled rules for an organization matching a trigger type.
 */
export async function fetchMatchingRules(
  organizationId: number,
  triggerType: string
): Promise<WorkflowRuleRecord[]> {
  const { data, error } = await supabase
    .from("studio_workflow_rules")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("enabled", true)
    .eq("trigger_type", triggerType);

  if (error) {
    console.error("Failed to fetch workflow rules:", error.message);
    return [];
  }
  return (data || []) as WorkflowRuleRecord[];
}

/**
 * Evaluate whether a trigger event passes a rule's filter conditions.
 */
function evaluateTriggerFilter(
  event: WorkflowTriggerEvent,
  config: Record<string, unknown>
): boolean {
  // No filter config = always match
  if (!config || Object.keys(config).length === 0) return true;

  switch (event.type) {
    case "asset_approved":
    case "asset_created":
    case "asset_exported": {
      const formatFilter = config.format as string | undefined;
      if (formatFilter && event.type === "asset_exported") {
        return event.format === formatFilter;
      }
      return true;
    }
    case "approval_requested": {
      const reviewerFilter = config.reviewer_email_contains as string | undefined;
      if (reviewerFilter) {
        return event.reviewerEmail.toLowerCase().includes(reviewerFilter.toLowerCase());
      }
      return true;
    }
    case "brief_approved": {
      const briefFormatFilter = config.format as string | undefined;
      if (briefFormatFilter) {
        return (event as Record<string, unknown>).assetName ? true : false;
      }
      return true;
    }
    case "asset_published": {
      const channelFilter = config.channel_key as string | undefined;
      if (channelFilter) {
        return event.channelKey === channelFilter;
      }
      return true;
    }
    default:
      return true;
  }
}

/**
 * Execute a single workflow action and return the result.
 */
export async function executeAction(
  rule: WorkflowRuleRecord,
  event: WorkflowTriggerEvent
): Promise<{ success: boolean; result?: Record<string, unknown>; error?: string }> {
  try {
    switch (rule.action_type) {
      case "auto_export_variants": {
        const assetId =
          event.type === "asset_approved" ||
          event.type === "asset_created" ||
          event.type === "asset_exported" ||
          event.type === "approval_requested"
            ? event.assetId
            : event.type === "comment_added"
            ? event.assetId
            : null;

        if (!assetId) {
          return { success: false, error: "No asset ID available for variant export" };
        }

        // Fetch the asset to know its current format
        const { data: asset } = await supabase
          .from("studio_assets")
          .select("format, copy_headline, copy_subline, copy_cta, image_url, template_family, color_mode, typography_mode, entity_type, primary_intent, composition_type, logo_position, density, locked_fields, copy_metadata")
          .eq("id", assetId)
          .maybeSingle();

        if (!asset) {
          return { success: false, error: "Asset not found" };
        }

        // Determine variant formats to create based on primary format
        const primaryFormat = (asset.format || "feed") as string;
        const variantFormats = getVariantFormatsFor(primaryFormat);
        const configVariants = (rule.action_config.variants as string[]) || [];
        const formatsToCreate = configVariants.length > 0 ? configVariants : variantFormats;

        const createdVariants: number[] = [];
        for (const fmt of formatsToCreate) {
          if (fmt === primaryFormat) continue;

          const snapshot = {
            format: fmt,
            parent_format: primaryFormat,
            headline: asset.copy_headline,
            subline: asset.copy_subline,
            cta: asset.copy_cta,
            image_url: asset.image_url,
            template_family: asset.template_family,
            color_mode: asset.color_mode,
            typography_mode: asset.typography_mode,
            entity_type: asset.entity_type,
            primary_intent: asset.primary_intent,
            composition_type: asset.composition_type || "editorial_split",
            logo_position: asset.logo_position || "top-left",
            density: asset.density || "Balanced",
            metadata: asset.copy_metadata,
          };

          const { data: inserted, error: insertErr } = await supabase
            .from("studio_format_variants")
            .insert([
              {
                parent_asset_id: parseInt(assetId, 10),
                format: fmt,
                composition_type: asset.composition_type || "editorial_split",
                snapshot: JSON.stringify(snapshot),
              },
            ])
            .select("id")
            .single();

          if (!insertErr && inserted) {
            createdVariants.push(inserted.id);
          }
        }

        return {
          success: true,
          result: { created_variants: createdVariants.length, formats: formatsToCreate },
        };
      }

      case "notify_team": {
        const messageTemplate =
          (rule.action_config.message as string) ||
          `Workflow "${rule.name}" triggered by ${event.type}`;

        const titleTemplate =
          (rule.action_config.title as string) || "Workflow triggered";

        // Fetch org members to notify
        const { data: members } = await supabase
          .from("studio_organization_members")
          .select("user_id, email")
          .eq("organization_id", rule.organization_id);

        const notified: string[] = [];
        for (const m of members || []) {
          if (!m.user_id) continue;
          const { error: notifErr } = await supabase.from("studio_notifications").insert({
            organization_id: rule.organization_id,
            user_id: m.user_id,
            type: "workflow_execution",
            title: titleTemplate,
            body: messageTemplate,
            actor_name: "Workflow",
          });
          if (!notifErr) notified.push(m.user_id);
        }

        return {
          success: true,
          result: { notified_count: notified.length },
        };
      }

      case "move_to_folder": {
        const folderId = rule.action_config.folder_id as number | undefined;
        if (!folderId) {
          return { success: false, error: "No folder_id configured in action" };
        }

        const assetId =
          event.type === "asset_approved" ||
          event.type === "asset_created" ||
          event.type === "asset_exported" ||
          event.type === "approval_requested"
            ? event.assetId
            : null;

        if (!assetId) {
          return { success: false, error: "No asset ID for folder move" };
        }

        const { error: updErr } = await supabase
          .from("studio_assets")
          .update({ folder_id: folderId })
          .eq("id", assetId)
          .eq("organization_id", rule.organization_id);

        if (updErr) {
          return { success: false, error: updErr.message };
        }

        return { success: true, result: { folder_id: folderId } };
      }

      case "create_audit_log": {
        const assetId =
          event.type === "asset_approved" ||
          event.type === "asset_created" ||
          event.type === "asset_exported" ||
          event.type === "approval_requested"
            ? event.assetId
            : event.type === "comment_added"
            ? event.assetId
            : null;

        await logAudit({
          organization_id: rule.organization_id,
          actor_role: "system",
          action: "asset.publish",
          resource_type: "asset",
          resource_id: assetId || "unknown",
          resource_name: (event as Record<string, unknown>).assetName as string || "Unknown",
          details: { workflow_rule_id: rule.id, workflow_rule_name: rule.name, trigger: event.type },
          severity: "info",
        });

        return { success: true, result: { logged: true } };
      }

      case "webhook": {
        const provider = (rule.action_config.provider as string) || "custom";
        const url = rule.action_config.url as string;
        const payloadConfig = (rule.action_config.payload as Record<string, unknown>) || {};
        const customHeaders = rule.action_config.headers as Record<string, string> | undefined;

        if (!url) {
          return { success: false, error: "No webhook URL configured" };
        }

        const assetName = (event as Record<string, unknown>).assetName as string || "Unknown Asset";
        const assetId = "assetId" in event ? event.assetId : "";

        const payload = {
          text: (payloadConfig.text as string) || `Workflow "${rule.name}" triggered for ${assetName}`,
          title: (payloadConfig.title as string) || rule.name,
          asset_name: assetName,
          asset_id: assetId,
          trigger: event.type,
          rule_name: rule.name,
          timestamp: new Date().toISOString(),
          ...payloadConfig,
        };

        const { data, error: fnErr } = await supabase.functions.invoke("send-webhook", {
          body: {
            provider,
            url,
            payload,
            headers: customHeaders,
          },
        });

        if (fnErr) {
          return { success: false, error: fnErr.message };
        }

        return {
          success: data?.success === true,
          result: { webhook_response: data },
          error: data?.success ? undefined : (data?.statusText || "Webhook request failed"),
        };
      }

      case "publish_to_channel": {
        const channelKey = rule.action_config.channel_key as string;
        if (!channelKey) {
          return { success: false, error: "No channel_key configured in publish action" };
        }

        const assetId =
          event.type === "asset_approved" ||
          event.type === "asset_created" ||
          event.type === "asset_exported" ||
          event.type === "approval_requested"
            ? event.assetId
            : null;

        if (!assetId) {
          return { success: false, error: "No asset ID available for publish action" };
        }

        // Find a connector matching the channel key
        const { data: connectors } = await supabase
          .from("studio_publish_connectors")
          .select("id")
          .eq("organization_id", rule.organization_id)
          .eq("channel_key", channelKey)
          .eq("status", "connected")
          .limit(1);

        if (!connectors || connectors.length === 0) {
          return {
            success: false,
            error: `No connected ${channelKey} publish channel found for this organization`,
          };
        }

        const connectorId = connectors[0].id;

        const { data, error: fnErr } = await supabase.functions.invoke("publish-asset", {
          body: {
            asset_id: parseInt(assetId, 10),
            connector_id: connectorId,
            organization_id: rule.organization_id,
            options: (rule.action_config.publish_options as Record<string, unknown>) || {},
          },
        });

        if (fnErr) {
          return { success: false, error: fnErr.message };
        }

        return {
          success: data?.success === true,
          result: { channel_key: channelKey, ...data },
          error: data?.success ? undefined : (data?.error || "Publish failed"),
        };
      }

      default:
        return { success: false, error: `Unknown action type: ${rule.action_type}` };
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, error: msg };
  }
}

function getVariantFormatsFor(primary: string): string[] {
  const map: Record<string, string[]> = {
    feed: ["story", "portrait", "banner"],
    story: ["feed", "portrait"],
    portrait: ["feed", "story"],
    banner: ["feed", "portrait"],
    carousel: ["feed", "story"],
  };
  return map[primary] || ["feed", "story"];
}

/**
 * Create scheduled jobs for time_elapsed rules that match an event.
 */
async function createScheduledJobsForEvent(
  organizationId: number,
  event: WorkflowTriggerEvent
): Promise<void> {
  const { data: rules, error } = await supabase
    .from("studio_workflow_rules")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("enabled", true)
    .eq("trigger_type", "time_elapsed");

  if (error || !rules || rules.length === 0) return;

  for (const rule of rules as WorkflowRuleRecord[]) {
    const baseEvent = rule.trigger_config.base_event as string;
    if (baseEvent !== event.type) continue;

    const delayDays = (rule.trigger_config.delay_days as number) || 1;
    const scheduledAt = new Date(Date.now() + delayDays * 24 * 60 * 60 * 1000);

    const assetId = "assetId" in event ? event.assetId : null;

    await supabase.from("studio_scheduled_jobs").insert({
      rule_id: rule.id,
      organization_id: organizationId,
      asset_id: assetId ? parseInt(assetId, 10) : null,
      trigger_event: event.type,
      scheduled_at: scheduledAt.toISOString(),
      status: "pending",
    });
  }
}

/**
 * Main entry point: evaluate all matching rules for an event and execute their actions.
 * Records each execution in studio_workflow_executions.
 * Also creates scheduled jobs for time_elapsed rules.
 */
export async function runWorkflowEngine(
  organizationId: number,
  event: WorkflowTriggerEvent
): Promise<void> {
  // 1. Process immediate rules
  const rules = await fetchMatchingRules(organizationId, event.type);
  if (rules.length > 0) {
    for (const rule of rules) {
      if (!evaluateTriggerFilter(event, rule.trigger_config)) continue;

      // Insert pending execution record
      const { data: execRecord } = await supabase
        .from("studio_workflow_executions")
        .insert({
          rule_id: rule.id,
          organization_id: organizationId,
          trigger_event: event.type,
          trigger_resource_type:
            event.type === "asset_approved" ||
            event.type === "asset_created" ||
            event.type === "asset_exported"
              ? "asset"
              : event.type === "approval_requested"
              ? "approval_request"
              : "comment",
          trigger_resource_id:
            "assetId" in event ? event.assetId : "requestId" in event ? (event as Record<string, unknown>).requestId as string : (event as Record<string, unknown>).commentId as string,
          status: "running",
        })
        .select("id")
        .single();

      const execId = execRecord?.id;

      // Execute the action
      const result = await executeAction(rule, event);

      // Update execution record
      if (execId) {
        await supabase
          .from("studio_workflow_executions")
          .update({
            status: result.success ? "completed" : "failed",
            action_result: result.result || {},
            error_message: result.error || null,
            completed_at: new Date().toISOString(),
          })
          .eq("id", execId);
      }

      // Fire-and-forget audit log for the workflow run itself
      try {
        await logAudit({
          organization_id: organizationId,
          actor_role: "system",
          action: result.success ? "asset.publish" : "settings.update",
          resource_type: "asset",
          resource_id: "assetId" in event ? event.assetId : "unknown",
          resource_name: (event as Record<string, unknown>).assetName as string || "Unknown",
          details: {
            workflow_rule_id: rule.id,
            workflow_rule_name: rule.name,
            workflow_action: rule.action_type,
            trigger: event.type,
            execution_status: result.success ? "completed" : "failed",
            execution_error: result.error || null,
          },
          severity: result.success ? "info" : "warning",
        });
      } catch {
        // Ignore audit log failures
      }
    }
  }

  // 2. Create scheduled jobs for time_elapsed rules tied to this event type
  await createScheduledJobsForEvent(organizationId, event);
}

/**
 * Convenience wrappers for common trigger events.
 */
export const workflowTriggers = {
  assetApproved: (organizationId: number, assetId: string, assetName: string, actorId?: string) =>
    runWorkflowEngine(organizationId, { type: "asset_approved", assetId, assetName, actorId }),

  assetCreated: (organizationId: number, assetId: string, assetName: string, actorId?: string) =>
    runWorkflowEngine(organizationId, { type: "asset_created", assetId, assetName, actorId }),

  assetExported: (organizationId: number, assetId: string, assetName: string, format: string, actorId?: string) =>
    runWorkflowEngine(organizationId, { type: "asset_exported", assetId, assetName, format, actorId }),

  approvalRequested: (organizationId: number, requestId: string, assetId: string, assetName: string, reviewerEmail: string, actorId?: string) =>
    runWorkflowEngine(organizationId, { type: "approval_requested", requestId, assetId, assetName, reviewerEmail, actorId }),

  briefApproved: (organizationId: number, briefId: string, assetId: string, assetName: string, actorId?: string) =>
    runWorkflowEngine(organizationId, { type: "brief_approved", briefId, assetId, assetName, actorId }),

  assetPublished: (organizationId: number, assetId: string, assetName: string, channelKey: string, actorId?: string) =>
    runWorkflowEngine(organizationId, { type: "asset_published", assetId, assetName, channelKey, actorId }),
};