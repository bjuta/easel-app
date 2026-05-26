import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  History,
  ArrowRight,
  RotateCcw,
  Pencil,
  Download,
  Loader2,
  SlidersHorizontal,
  Check,
} from "lucide-react";
import {
  useAdminAuditLog,
  AuditEntry,
  FIELD_LABEL_MAP,
  downloadAuditCsv,
  CSV_FIELD_OPTIONS,
  type CsvFieldKey,
} from "../../hooks/useAdminSettings";
import { useAdminOrg } from "@/hooks/useAdminOrg";

interface AuditLogPanelProps {
  onRegisterRefresh?: (refreshFn: () => void) => void;
}

const DEFAULT_FIELDS: CsvFieldKey[] = [
  "changed_at",
  "changed_by_name",
  "action",
  "group_name",
  "field_name",
  "old_value",
  "new_value",
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatAuditValue(v: number | null, key: string): string {
  if (v === null || v === undefined) return "—";
  if (key.toLowerCase().includes("threshold") || key.toLowerCase().includes("ratio") || key.startsWith("score") || key.startsWith("golden")) {
    return `${Math.round(v * 100)}%`;
  }
  if (key.startsWith("poll")) return `${v.toLocaleString()}ms`;
  return v.toLocaleString();
}

function UserBadge({ entry }: { entry: AuditEntry }) {
  const initials = (entry.changed_by_name || "Admin")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex items-center gap-2 min-w-0">
      {entry.changed_by_avatar ? (
        <img
          src={entry.changed_by_avatar}
          alt={entry.changed_by_name || "User"}
          className="w-6 h-6 rounded-full object-cover flex-shrink-0"
        />
      ) : (
        <div className="w-6 h-6 rounded-full bg-paper flex items-center justify-center flex-shrink-0 text-[9px] font-semibold text-ink-black">
          {initials}
        </div>
      )}
      <span className="text-[11px] font-medium text-ink-black truncate">
        {entry.changed_by_name || "Admin"}
      </span>
    </div>
  );
}

function DiffPill({ oldVal, newVal, field }: { oldVal: number | null; newVal: number | null; field: string }) {
  const increased = newVal !== null && oldVal !== null && newVal > oldVal;
  const decreased = newVal !== null && oldVal !== null && newVal < oldVal;

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-medium text-metadata-grey tabular-nums">
        {formatAuditValue(oldVal, field)}
      </span>
      <ArrowRight className="w-3 h-3 text-soft-grey flex-shrink-0" />
      <span
        className={`text-[10px] font-semibold tabular-nums ${
          increased ? "text-green-600" : decreased ? "text-red-600" : "text-ink-black"
        }`}
      >
        {formatAuditValue(newVal, field)}
      </span>
    </div>
  );
}

export function AuditLogPanel({ onRegisterRefresh }: AuditLogPanelProps) {
  const { entries, loading, refresh } = useAdminAuditLog(40);
  const { org } = useAdminOrg();
  const [exporting, setExporting] = useState(false);
  const [fieldPickerOpen, setFieldPickerOpen] = useState(false);
  const [selectedFields, setSelectedFields] = useState<CsvFieldKey[]>(DEFAULT_FIELDS);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (onRegisterRefresh) {
      onRegisterRefresh(refresh);
    }
  }, [onRegisterRefresh, refresh]);

  // Close field picker on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setFieldPickerOpen(false);
      }
    }
    if (fieldPickerOpen) {
      document.addEventListener("mousedown", handleClick);
      return () => document.removeEventListener("mousedown", handleClick);
    }
  }, [fieldPickerOpen]);

  const grouped = useMemo(() => {
    const map: Record<string, AuditEntry[]> = {};
    entries.forEach((e) => {
      const dateKey = new Date(e.changed_at).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(e);
    });
    return map;
  }, [entries]);

  const handleExport = useCallback(async () => {
    if (!org) return;
    setExporting(true);
    await downloadAuditCsv(org.id, selectedFields);
    setExporting(false);
  }, [org, selectedFields]);

  const toggleField = useCallback((key: CsvFieldKey) => {
    setSelectedFields((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }, []);

  return (
    <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      <div className="px-4 py-3 border-b border-soft-grey flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-ink-black" />
          <h3 className="text-xs font-inter font-semibold text-ink-black">Audit Log</h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Field picker popover */}
          <div className="relative" ref={pickerRef}>
            <button
              onClick={() => setFieldPickerOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
              title="Choose CSV columns"
            >
              <SlidersHorizontal className="w-3 h-3" />
              Columns
              <span className="inline-flex items-center justify-center min-w-[14px] h-[14px] px-1 rounded-full bg-paper text-[9px] font-semibold text-ink-black">
                {selectedFields.length}
              </span>
            </button>

            {fieldPickerOpen && (
              <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-lg border border-soft-grey shadow-lg z-50 py-2 px-1">
                <p className="px-2.5 pb-1.5 text-[10px] font-semibold text-metadata-grey font-inter uppercase tracking-wide">
                  Export Columns
                </p>
                <div className="divide-y divide-soft-grey/40">
                  {CSV_FIELD_OPTIONS.map((opt) => {
                    const checked = selectedFields.includes(opt.key);
                    return (
                      <label
                        key={opt.key}
                        className="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:bg-paper/50 rounded transition-colors"
                      >
                        <div
                          className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center transition-colors ${
                            checked
                              ? "bg-ink-black border-ink-black"
                              : "border-soft-grey bg-white"
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5 text-white" />}
                        </div>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => toggleField(opt.key)}
                        />
                        <span className="text-[11px] font-inter text-ink-black">
                          {opt.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <div className="px-2.5 pt-2 flex items-center justify-between">
                  <button
                    onClick={() => setSelectedFields(DEFAULT_FIELDS)}
                    className="text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
                  >
                    Reset default
                  </button>
                  <button
                    onClick={() => setFieldPickerOpen(false)}
                    className="text-[10px] font-inter font-medium text-ink-black hover:text-metadata-grey transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleExport}
            disabled={exporting || entries.length === 0 || selectedFields.length === 0}
            className="inline-flex items-center gap-1 text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Download full audit trail as CSV"
          >
            {exporting ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Download className="w-3 h-3" />
            )}
            CSV
          </button>
          <button
            onClick={refresh}
            className="text-[10px] font-inter text-metadata-grey hover:text-ink-black transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="max-h-[520px] overflow-y-auto">
        {loading ? (
          <div className="px-4 py-6 flex items-center justify-center gap-2 text-[11px] text-metadata-grey font-inter">
            <span className="w-3.5 h-3.5 border-2 border-soft-grey border-t-ink-black rounded-full animate-spin" />
            Loading history...
          </div>
        ) : entries.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <History className="w-5 h-5 text-soft-grey mx-auto mb-2" />
            <p className="text-[11px] text-metadata-grey font-inter">No threshold changes yet.</p>
            <p className="text-[10px] text-soft-grey font-inter mt-1">
              Changes are logged automatically when anyone saves new values.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-soft-grey/60">
            {Object.entries(grouped).map(([date, items]) => (
              <div key={date}>
                <div className="px-4 py-1.5 bg-paper/50">
                  <span className="text-[10px] font-semibold text-metadata-grey font-inter uppercase tracking-wide">
                    {date}
                  </span>
                </div>
                {items.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-4 py-3 hover:bg-paper/30 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <UserBadge entry={entry} />
                          <span className="text-[10px] text-soft-grey font-inter">
                            {timeAgo(entry.changed_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {entry.action === "reset" ? (
                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium bg-blue-50 text-blue-700">
                              <RotateCcw className="w-2.5 h-2.5" />
                              Reset
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium bg-amber-50 text-amber-700">
                              <Pencil className="w-2.5 h-2.5" />
                              Changed
                            </span>
                          )}
                          <span className="text-[11px] font-medium text-ink-black">
                            {FIELD_LABEL_MAP[entry.field_name] || entry.field_name}
                          </span>
                        </div>
                        {entry.group_name && (
                          <p className="text-[10px] text-soft-grey font-inter mt-0.5">
                            {entry.group_name}
                          </p>
                        )}
                        <div className="mt-1.5">
                          <DiffPill
                            oldVal={entry.old_value}
                            newVal={entry.new_value}
                            field={entry.field_name}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}