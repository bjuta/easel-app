import { useState, useEffect } from "react";
import { WorkflowRule, TriggerType, ActionType } from "@/hooks/useWorkflowRules";
import { X, Loader2, Zap, ChevronDown, Folder, Bell, FileOutput, ScrollText, AlertCircle, Clock, Webhook, Globe } from "lucide-react";

interface Props {
  rule: WorkflowRule | null;
  organizationId: number;
  onSave: (rule: Omit<WorkflowRule, "id" | "created_at" | "updated_at">) => Promise<void | WorkflowRule>;
  onUpdate: (id: number, updates: Partial<WorkflowRule>) => Promise<void>;
  onClose: () => void;
}

const TRIGGER_OPTIONS: { value: TriggerType; label: string; icon: React.ElementType }[] = [
  { value: "asset_approved", label: "Asset is approved", icon: FileOutput },
  { value: "asset_created", label: "Asset is created", icon: FileOutput },
  { value: "asset_exported", label: "Asset is exported", icon: FileOutput },
  { value: "approval_requested", label: "Approval is requested", icon: Bell },
  { value: "comment_added", label: "Comment is added", icon: ScrollText },
  { value: "time_elapsed", label: "Time elapsed after event", icon: Clock },
];

const ACTION_TYPES = [
  { value: "auto_export_variants", label: "Auto-export format variants", icon: "ri-image-line" },
  { value: "notify_team", label: "Notify team members", icon: "ri-notification-3-line" },
  { value: "move_to_folder", label: "Move to folder", icon: "ri-folder-transfer-line" },
  { value: "create_audit_log", label: "Create audit log entry", icon: "ri-shield-check-line" },
  { value: "webhook", label: "Send webhook", icon: "ri-webhook-line" },
  { value: "publish_to_channel", label: "Publish to channel", icon: "ri-share-forward-line" },
];

const ACTION_OPTIONS: { value: ActionType; label: string; icon: React.ElementType }[] = [
  { value: "auto_export_variants", label: "Auto-export format variants", icon: FileOutput },
  { value: "notify_team", label: "Notify team members", icon: Bell },
  { value: "move_to_folder", label: "Move to folder", icon: Folder },
  { value: "create_audit_log", label: "Create audit log entry", icon: ScrollText },
  { value: "webhook", label: "Send webhook", icon: Webhook },
];

const BASE_EVENT_OPTIONS: { value: TriggerType; label: string }[] = [
  { value: "asset_approved", label: "Asset is approved" },
  { value: "asset_created", label: "Asset is created" },
  { value: "asset_exported", label: "Asset is exported" },
  { value: "approval_requested", label: "Approval is requested" },
  { value: "comment_added", label: "Comment is added" },
];

const WEBHOOK_PROVIDERS: { value: string; label: string }[] = [
  { value: "slack", label: "Slack" },
  { value: "discord", label: "Discord" },
  { value: "custom", label: "Custom endpoint" },
];

export default function RuleEditor({ rule, organizationId, onSave, onUpdate, onClose }: Props) {
  const isEditing = !!rule;

  const [name, setName] = useState(rule?.name || "");
  const [description, setDescription] = useState(rule?.description || "");
  const [triggerType, setTriggerType] = useState<TriggerType>((rule?.trigger_type as TriggerType) || "asset_approved");
  const [actionType, setActionType] = useState<ActionType>((rule?.action_type as ActionType) || "auto_export_variants");
  const [triggerConfig, setTriggerConfig] = useState<Record<string, unknown>>(rule?.trigger_config || {});
  const [actionConfig, setActionConfig] = useState<Record<string, unknown>>(rule?.action_config || {});
  const [scheduleConfig, setScheduleConfig] = useState<Record<string, unknown>>(rule?.schedule_config || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when rule prop changes
  useEffect(() => {
    if (rule) {
      setName(rule.name);
      setDescription(rule.description || "");
      setTriggerType(rule.trigger_type as TriggerType);
      setActionType(rule.action_type as ActionType);
      setTriggerConfig(rule.trigger_config || {});
      setActionConfig(rule.action_config || {});
      setScheduleConfig(rule.schedule_config || {});
    } else {
      setName("");
      setDescription("");
      setTriggerType("asset_approved");
      setActionType("auto_export_variants");
      setTriggerConfig({});
      setActionConfig({});
      setScheduleConfig({});
    }
  }, [rule?.id]);

  async function handleSubmit() {
    if (!name.trim()) {
      setError("Rule name is required");
      return;
    }

    if (triggerType === "time_elapsed") {
      const baseEvent = scheduleConfig.base_event as string;
      const delayDays = parseInt((scheduleConfig.delay_days as string) || "0", 10);
      if (!baseEvent) {
        setError("Please select a base event for the scheduled trigger");
        return;
      }
      if (!delayDays || delayDays < 1) {
        setError("Delay must be at least 1 day");
        return;
      }
    }

    if (actionType === "webhook") {
      const url = actionConfig.url as string;
      if (!url || !url.startsWith("http")) {
        setError("Please enter a valid webhook URL");
        return;
      }
    }

    setSaving(true);
    setError(null);

    try {
      const payload: Omit<WorkflowRule, "id" | "created_at" | "updated_at"> = {
        organization_id: organizationId,
        name: name.trim(),
        description: description.trim() || null,
        enabled: true,
        trigger_type: triggerType,
        action_type: actionType,
        trigger_config: triggerConfig,
        action_config: actionConfig,
        schedule_config: triggerType === "time_elapsed" ? scheduleConfig : null,
        scheduled_at: null,
        created_by: null,
      };

      if (isEditing && rule) {
        await onUpdate(rule.id, payload);
      } else {
        await onSave(payload);
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save rule");
    } finally {
      setSaving(false);
    }
  }

  function updateTriggerConfig(key: string, value: unknown) {
    setTriggerConfig((prev) => ({ ...prev, [key]: value }));
  }

  function updateActionConfig(key: string, value: unknown) {
    setActionConfig((prev) => ({ ...prev, [key]: value }));
  }

  function updateScheduleConfig(key: string, value: unknown) {
    setScheduleConfig((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-xl w-full max-w-lg shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-soft-grey sticky top-0 bg-white rounded-t-xl">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center">
              <Zap className="w-4 h-4 text-amber-600" />
            </div>
            <h2 className="font-garamond text-lg font-semibold text-ink-black">
              {isEditing ? "Edit Workflow Rule" : "New Workflow Rule"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Rule Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Auto-export on approval"
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="What does this rule do?"
              maxLength={200}
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
            />
            <div className="text-right text-[10px] text-metadata-grey mt-1">{description.length}/200</div>
          </div>

          {/* Trigger */}
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              When this happens...
            </label>
            <div className="space-y-1.5">
              {TRIGGER_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = triggerType === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setTriggerType(opt.value)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      selected
                        ? "border-easel-green bg-easel-green/5"
                        : "border-soft-grey hover:border-metadata-grey"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${selected ? "text-easel-green" : "text-metadata-grey"}`} />
                    <span className={`text-sm font-inter ${selected ? "text-ink-black font-medium" : "text-metadata-grey"}`}>
                      {opt.label}
                    </span>
                    {selected && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="ml-auto text-easel-green shrink-0">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time elapsed config */}
          {triggerType === "time_elapsed" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  After this event <span className="text-red-500">*</span>
                </label>
                <select
                  value={(scheduleConfig.base_event as string) || ""}
                  onChange={(e) => updateScheduleConfig("base_event", e.target.value || undefined)}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                >
                  <option value="">Select an event...</option>
                  {BASE_EVENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Wait <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={(scheduleConfig.delay_days as string) || ""}
                    onChange={(e) => updateScheduleConfig("delay_days", e.target.value ? parseInt(e.target.value, 10) : undefined)}
                    placeholder="e.g., 90"
                    className="w-24 px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  />
                  <span className="text-sm text-metadata-grey font-inter">days</span>
                </div>
                <p className="text-[11px] text-metadata-grey font-inter mt-1">
                  e.g., auto-archive assets 90 days after approval.
                </p>
              </div>
            </div>
          )}

          {/* Trigger filters */}
          {triggerType === "asset_exported" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey">
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                Only for format (optional)
              </label>
              <select
                value={(triggerConfig.format as string) || ""}
                onChange={(e) => updateTriggerConfig("format", e.target.value || undefined)}
                className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
              >
                <option value="">Any format</option>
                <option value="feed">Feed</option>
                <option value="story">Story</option>
                <option value="portrait">Portrait</option>
                <option value="banner">Banner</option>
                <option value="carousel">Carousel</option>
              </select>
            </div>
          )}

          {triggerType === "approval_requested" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey">
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                Reviewer email contains (optional)
              </label>
              <input
                type="text"
                value={(triggerConfig.reviewer_email_contains as string) || ""}
                onChange={(e) => updateTriggerConfig("reviewer_email_contains", e.target.value || undefined)}
                placeholder="e.g., @client.com"
                className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
            </div>
          )}

          {/* Action */}
          <div>
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
              Then do this...
            </label>
            <div className="space-y-1.5">
              {ACTION_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = actionType === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setActionType(opt.value)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      selected
                        ? "border-violet-300 bg-violet-50"
                        : "border-soft-grey hover:border-metadata-grey"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${selected ? "text-violet-600" : "text-metadata-grey"}`} />
                    <span className={`text-sm font-inter ${selected ? "text-ink-black font-medium" : "text-metadata-grey"}`}>
                      {opt.label}
                    </span>
                    {selected && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="ml-auto text-violet-600 shrink-0">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action config */}
          {actionType === "auto_export_variants" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey space-y-3">
              <label className="block text-xs font-medium text-ink-black font-inter">
                Variants to create
              </label>
              <div className="flex flex-wrap gap-2">
                {["feed", "story", "portrait", "banner", "carousel"].map((fmt) => {
                  const selected = ((actionConfig.variants as string[]) || []).includes(fmt);
                  return (
                    <button
                      key={fmt}
                      onClick={() => {
                        const current = ((actionConfig.variants as string[]) || []) as string[];
                        const next = selected
                          ? current.filter((f) => f !== fmt)
                          : [...current, fmt];
                        updateActionConfig("variants", next.length > 0 ? next : undefined);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-inter font-medium border transition-colors ${
                        selected
                          ? "bg-violet-50 border-violet-200 text-violet-700"
                          : "bg-white border-soft-grey text-metadata-grey hover:border-metadata-grey"
                      }`}
                    >
                      {fmt.charAt(0).toUpperCase() + fmt.slice(1)}
                    </button>
                  );
                })}
              </div>
              {!(actionConfig.variants as string[])?.length && (
                <p className="text-[11px] text-metadata-grey font-inter">
                  Leave empty to auto-select based on the asset's primary format.
                </p>
              )}
            </div>
          )}

          {actionType === "notify_team" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Notification title
                </label>
                <input
                  type="text"
                  value={(actionConfig.title as string) || ""}
                  onChange={(e) => updateActionConfig("title", e.target.value || undefined)}
                  placeholder="e.g., Asset approved"
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Message
                </label>
                <textarea
                  value={(actionConfig.message as string) || ""}
                  onChange={(e) => updateActionConfig("message", e.target.value || undefined)}
                  rows={2}
                  placeholder="e.g., An asset was just approved and is ready for export."
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                />
              </div>
            </div>
          )}

          {actionType === "move_to_folder" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey">
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                Target folder ID
              </label>
              <input
                type="number"
                value={(actionConfig.folder_id as number) || ""}
                onChange={(e) => updateActionConfig("folder_id", e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="Folder ID number"
                className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
              <p className="text-[11px] text-metadata-grey font-inter mt-1">
                Find folder IDs in the asset library sidebar.
              </p>
            </div>
          )}

          {actionType === "publish_to_channel" && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-black font-inter mb-1.5">
                  Channel to publish to
                </label>
                <select
                  value={(actionConfig.channel_key as string) || ""}
                  onChange={(e) => updateActionConfig("channel_key", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                >
                  <option value="">Select a channel...</option>
                  <option value="wordpress">WordPress</option>
                  <option value="shopify">Shopify</option>
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="facebook">Facebook</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="webhook">Custom Webhook</option>
                </select>
              </div>
              <p className="text-[11px] text-metadata-grey font-inter leading-relaxed">
                Requires a connected publish channel in Publish Connectors. If no matching channel is connected, the action will fail gracefully and log the error.
              </p>
            </div>
          )}

          {actionType === "webhook" && (
            <div className="bg-paper rounded-lg p-3 border border-soft-grey space-y-3">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Provider <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {WEBHOOK_PROVIDERS.map((provider) => {
                    const selected = (actionConfig.provider as string) === provider.value;
                    return (
                      <button
                        key={provider.value}
                        onClick={() => updateActionConfig("provider", provider.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-inter font-medium border transition-colors ${
                          selected
                            ? "bg-violet-50 border-violet-200 text-violet-700"
                            : "bg-white border-soft-grey text-metadata-grey hover:border-metadata-grey"
                        }`}
                      >
                        {provider.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Webhook URL <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-metadata-grey shrink-0" />
                  <input
                    type="url"
                    value={(actionConfig.url as string) || ""}
                    onChange={(e) => updateActionConfig("url", e.target.value)}
                    placeholder="https://hooks.slack.com/services/..."
                    className="flex-1 px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  />
                </div>
                <p className="text-[11px] text-metadata-grey font-inter mt-1">
                  {((actionConfig.provider as string) || "custom") === "slack"
                    ? "Paste your Slack incoming webhook URL here."
                    : (actionConfig.provider as string) === "discord"
                    ? "Paste your Discord webhook URL here."
                    : "Paste any HTTP endpoint that accepts POST requests."}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                  Message text
                </label>
                <textarea
                  value={((actionConfig.payload as Record<string, unknown>)?.text as string) || ""}
                  onChange={(e) => {
                    const currentPayload = (actionConfig.payload as Record<string, unknown>) || {};
                    updateActionConfig("payload", { ...currentPayload, text: e.target.value || undefined });
                  }}
                  rows={2}
                  placeholder="e.g., Asset {{asset_name}} has been approved and is ready for publishing."
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                />
              </div>
              {(actionConfig.provider as string) === "custom" && (
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Custom headers (JSON)
                  </label>
                  <textarea
                    value={(actionConfig.headers as string) || ""}
                    onChange={(e) => updateActionConfig("headers", e.target.value || undefined)}
                    rows={2}
                    placeholder='{"Authorization": "Bearer token"}'
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none font-mono"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Zap className="w-3.5 h-3.5" />
              )}
              {isEditing ? "Save Changes" : "Create Rule"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
