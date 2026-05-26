import { useState } from "react";
import {
  CheckCircle2, AlertTriangle, XCircle, Info, Loader2,
  Radio, Wifi, WifiOff, RefreshCw,
} from "lucide-react";

type StatusType = "pass" | "fail" | "warning" | "not_run" | "info";

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  size?: "sm" | "md";
}

const config: Record<StatusType, { icon: React.ElementType; bg: string; text: string; dot: string }> = {
  pass: { icon: CheckCircle2, bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  fail: { icon: XCircle, bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
  warning: { icon: AlertTriangle, bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  not_run: { icon: Info, bg: "bg-gray-50", text: "text-gray-500", dot: "bg-gray-300" },
  info: { icon: Info, bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500" },
};

export function StatusBadge({ status, label, size = "sm" }: StatusBadgeProps) {
  const c = config[status] || config.info;
  const Icon = c.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-inter font-medium ${
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
      } ${c.bg} ${c.text}`}
    >
      <Icon className={`${size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"}`} />
      {label || status.replace("_", " ")}
    </span>
  );
}

interface GateBadgeProps {
  state: string;
  size?: "sm" | "md";
}

const gateColors: Record<string, { bg: string; text: string }> = {
  not_started: { bg: "bg-gray-100", text: "text-gray-500" },
  draft: { bg: "bg-blue-50", text: "text-blue-700" },
  ready: { bg: "bg-emerald-50", text: "text-emerald-700" },
  passed: { bg: "bg-green-50", text: "text-green-700" },
  blocked: { bg: "bg-red-50", text: "text-red-700" },
  paused: { bg: "bg-amber-50", text: "text-amber-700" },
  rolled_back: { bg: "bg-purple-50", text: "text-purple-700" },
  complete: { bg: "bg-emerald-50", text: "text-emerald-700" },
};

export function GateBadge({ state, size = "sm" }: GateBadgeProps) {
  const c = gateColors[state] || gateColors.not_started;
  return (
    <span
      className={`inline-block rounded-full font-inter font-semibold uppercase tracking-wide ${
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
      } ${c.bg} ${c.text}`}
    >
      {state.replace("_", " ")}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: "info" | "warning" | "blocker" | "critical" }) {
  const map = {
    info: "bg-blue-50 text-blue-700",
    warning: "bg-amber-50 text-amber-700",
    blocker: "bg-red-50 text-red-700",
    critical: "bg-red-100 text-red-800 border border-red-200",
  };
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-inter font-semibold uppercase tracking-wide ${map[severity]}`}>
      {severity}
    </span>
  );
}

export function LoadingSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`h-3 bg-soft-grey rounded ${i === 0 ? "w-3/4" : i === 1 ? "w-1/2" : "w-2/3"}`} />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-10 h-10 rounded-full bg-paper border border-soft-grey flex items-center justify-center mb-3">
        <Info className="w-4 h-4 text-metadata-grey" />
      </div>
      <p className="text-sm font-inter font-medium text-ink-black mb-1">{title}</p>
      <p className="text-xs text-metadata-grey font-inter max-w-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSpinner({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <Loader2 className="w-6 h-6 text-metadata-grey animate-spin mb-2" />
      <p className="text-xs text-metadata-grey font-inter">{text}</p>
    </div>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  status,
  lastUpdated,
  primaryAction,
}: {
  title: string;
  subtitle: string;
  status?: React.ReactNode;
  lastUpdated?: string;
  primaryAction?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="font-garamond text-xl font-semibold text-ink-black">{title}</h1>
          {status}
        </div>
        <p className="text-xs text-metadata-grey font-inter">{subtitle}</p>
        {lastUpdated && (
          <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
            Last updated: {new Date(lastUpdated).toLocaleString()}
          </p>
        )}
      </div>
      {primaryAction && <div className="shrink-0">{primaryAction}</div>}
    </div>
  );
}

export function HealthCard({
  label,
  value,
  status,
  trend,
  onClick,
}: {
  label: string;
  value: string | number;
  status?: StatusType;
  trend?: "up" | "down" | "neutral";
  onClick?: () => void;
}) {
  const trendIcon =
    trend === "up" ? "↑" : trend === "down" ? "↓" : "−";
  const trendColor =
    trend === "up" ? "text-green-600" : trend === "down" ? "text-red-500" : "text-metadata-grey";

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-lg border border-soft-grey p-4 ${onClick ? "cursor-pointer hover:border-metadata-grey/30 transition-colors" : ""}`}
    >
      <p className="text-[10px] font-inter text-metadata-grey uppercase tracking-wider mb-1">
        {label}
      </p>
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-inter font-semibold text-ink-black">{value}</span>
        {trend && <span className={`text-xs ${trendColor}`}>{trendIcon}</span>}
      </div>
      {status && <div className="mt-2"><StatusBadge status={status} /></div>}
    </div>
  );
}

export function AuditPanel({
  decisions,
  emptyText = "No decisions yet.",
}: {
  decisions: Array<{ id: string; action: string; actor_id: number; created_at: string; result: string; note?: string }>;
  emptyText?: string;
}) {
  return (
    <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      <div className="px-4 py-3 border-b border-soft-grey flex items-center gap-2">
        <Info className="w-3.5 h-3.5 text-metadata-grey" />
        <h3 className="text-xs font-inter font-semibold text-ink-black">Audit Log</h3>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {decisions.length === 0 ? (
          <p className="text-xs text-metadata-grey font-inter px-4 py-6 text-center">{emptyText}</p>
        ) : (
          <div className="divide-y divide-soft-grey">
            {decisions.map((d) => (
              <div key={d.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-inter font-medium text-ink-black">{d.action}</span>
                  <GateBadge state={d.result} size="sm" />
                </div>
                <p className="text-[10px] text-metadata-grey font-inter mt-0.5">
                  Actor #{d.actor_id} · {new Date(d.created_at).toLocaleString()}
                </p>
                {d.note && (
                  <p className="text-[10px] text-metadata-grey font-inter mt-1 italic bg-paper rounded px-2 py-1">
                    “{d.note}”
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  confirmVariant = "danger",
  requireNote = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: "danger" | "primary" | "warning";
  requireNote?: boolean;
  onConfirm: (note: string) => void;
  onCancel: () => void;
}) {
  const [note, setNote] = useState("");

  if (!open) return null;

  const btnClass =
    confirmVariant === "danger"
      ? "bg-red-600 hover:bg-red-700 text-white"
      : confirmVariant === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white"
      : "bg-ink-black hover:bg-soft-black text-white";

  const disabled = requireNote && !note.trim();

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative bg-white rounded-xl border border-soft-grey shadow-xl max-w-md w-full p-5">
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-2">{title}</h3>
        <p className="text-xs text-metadata-grey font-inter mb-4">{message}</p>

        {requireNote && (
          <div className="mb-4">
            <label className="block text-[10px] font-inter font-semibold text-ink-black uppercase tracking-wide mb-1.5">
              Decision note <span className="text-red-500">*</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-soft-grey px-3 py-2 text-xs font-inter text-ink-black focus:outline-none focus:ring-1 focus:ring-ink-black/20 resize-none"
              rows={3}
              placeholder="Explain why you are taking this action..."
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm(note);
              setNote("");
            }}
            disabled={disabled}
            className={`px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors ${btnClass} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function DetailDrawer({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/20 z-[70] lg:hidden"
          onClick={onClose}
        />
      )}
      <div
        className={`fixed top-0 right-0 bottom-0 z-[80] w-full sm:w-[480px] bg-white border-l border-soft-grey shadow-xl transform transition-transform duration-200 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey">
          <h2 className="font-garamond text-base font-semibold text-ink-black">{title}</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md hover:bg-paper flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto p-5" style={{ height: "calc(100% - 120px)" }}>
          {children}
        </div>
        {footer && (
          <div className="absolute bottom-0 left-0 right-0 border-t border-soft-grey bg-white px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </>
  );
}

export function LiveIndicator({
  isLive,
  isStale,
  lastUpdated,
  onPause,
  onResume,
  onRefresh,
  paused,
}: {
  isLive: boolean;
  isStale: boolean;
  lastUpdated: Date | null;
  onPause: () => void;
  onResume: () => void;
  onRefresh: () => void;
  paused: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white border border-soft-grey">
        {isLive ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            <span className="text-[10px] font-inter font-medium text-green-700">Live</span>
          </>
        ) : paused ? (
          <>
            <WifiOff className="w-3 h-3 text-metadata-grey" />
            <span className="text-[10px] font-inter font-medium text-metadata-grey">Paused</span>
          </>
        ) : isStale ? (
          <>
            <AlertTriangle className="w-3 h-3 text-amber-500" />
            <span className="text-[10px] font-inter font-medium text-amber-700">Stale</span>
          </>
        ) : (
          <>
            <Radio className="w-3 h-3 text-metadata-grey" />
            <span className="text-[10px] font-inter font-medium text-metadata-grey">Idle</span>
          </>
        )}
        {lastUpdated && (
          <span className="text-[10px] text-metadata-grey font-inter border-l border-soft-grey pl-2">
            {lastUpdated.toLocaleTimeString()}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1">
        {paused ? (
          <button
            onClick={onResume}
            className="w-7 h-7 rounded-md flex items-center justify-center text-green-600 hover:bg-green-50 border border-soft-grey transition-colors"
            title="Resume live updates"
          >
            <Wifi className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            onClick={onPause}
            className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:bg-paper border border-soft-grey transition-colors"
            title="Pause live updates"
          >
            <WifiOff className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={onRefresh}
          className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:bg-paper border border-soft-grey transition-colors"
          title="Refresh now"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}