import { useState } from "react";
import { WorkflowRule, getTriggerLabel, getActionLabel } from "@/hooks/useWorkflowRules";
import { Zap, ToggleRight, ToggleLeft, Trash2, Pencil, Loader2, Workflow, AlertCircle, Clock, Webhook } from "lucide-react";

interface Props {
  rules: WorkflowRule[];
  loading: boolean;
  onToggle: (id: number, enabled: boolean) => void;
  onDelete: (id: number) => void;
  onEdit: (rule: WorkflowRule) => void;
}

export default function RuleList({ rules, loading, onToggle, onDelete, onEdit }: Props) {
  const [deletingId, setDeletingId] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 text-metadata-grey animate-spin" />
        <span className="ml-2 text-sm text-metadata-grey font-inter">Loading rules...</span>
      </div>
    );
  }

  if (rules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-12 h-12 rounded-full bg-paper flex items-center justify-center mb-3">
          <Workflow className="w-5 h-5 text-metadata-grey" />
        </div>
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-1">No workflow rules yet</h3>
        <p className="text-xs text-metadata-grey font-inter max-w-xs">
          Create your first rule to automate actions when events happen in your studio.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rules.map((rule) => (
        <div
          key={rule.id}
          className={`group bg-white rounded-lg border transition-all ${
            rule.enabled ? "border-soft-grey" : "border-soft-grey/50 bg-paper/50"
          }`}
        >
          <div className="p-4 flex items-start gap-3">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                rule.enabled ? "bg-amber-50" : "bg-soft-grey/50"
              }`}
            >
              {rule.trigger_type === "time_elapsed" ? (
                <Clock className={`w-4 h-4 ${rule.enabled ? "text-amber-600" : "text-metadata-grey"}`} />
              ) : rule.action_type === "webhook" ? (
                <Webhook className={`w-4 h-4 ${rule.enabled ? "text-amber-600" : "text-metadata-grey"}`} />
              ) : (
                <Zap className={`w-4 h-4 ${rule.enabled ? "text-amber-600" : "text-metadata-grey"}`} />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <h4
                  className={`font-inter text-sm font-semibold ${
                    rule.enabled ? "text-ink-black" : "text-metadata-grey"
                  }`}
                >
                  {rule.name}
                </h4>
                {!rule.enabled && (
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-soft-grey text-metadata-grey font-inter">
                    Disabled
                  </span>
                )}
              </div>
              {rule.description && (
                <p className="text-xs text-metadata-grey font-inter mb-1.5 line-clamp-2">{rule.description}</p>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-inter">
                  {rule.trigger_type === "time_elapsed" ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {getTriggerLabel(rule.trigger_type)}
                      {(() => {
                        const delay = rule.schedule_config?.delay_days;
                        const normalizedDelay = typeof delay === "number" || typeof delay === "string" ? String(delay) : "";
                        return normalizedDelay ? (
                          <span className="opacity-70">· {normalizedDelay}d after {String(rule.schedule_config?.base_event || "").replace(/_/g, " ")}</span>
                        ) : null;
                      })()}
                    </span>
                  ) : (
                    `When: ${getTriggerLabel(rule.trigger_type)}`
                  )}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-metadata-grey">
                  <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                </svg>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-inter">
                  {rule.action_type === "webhook" ? (
                    <span className="inline-flex items-center gap-1">
                      <Webhook className="w-3 h-3" />
                      {getActionLabel(rule.action_type)}
                      {rule.action_config.provider && (
                        <span className="opacity-70">· {String(rule.action_config.provider).charAt(0).toUpperCase() + String(rule.action_config.provider).slice(1)}</span>
                      )}
                    </span>
                  ) : (
                    `Then: ${getActionLabel(rule.action_type)}`
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => onEdit(rule)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors opacity-0 group-hover:opacity-100"
                title="Edit rule"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setDeletingId(rule.id);
                  onDelete(rule.id);
                }}
                disabled={deletingId === rule.id}
                className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50"
                title="Delete rule"
              >
                {deletingId === rule.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => onToggle(rule.id, !rule.enabled)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors ml-1"
                title={rule.enabled ? "Disable rule" : "Enable rule"}
              >
                {rule.enabled ? (
                  <ToggleRight className="w-4 h-4 text-easel-green" />
                ) : (
                  <ToggleLeft className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
