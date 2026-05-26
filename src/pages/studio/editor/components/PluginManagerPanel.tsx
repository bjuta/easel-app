import { useState } from "react";
import { usePlugins, type PluginInstance } from "@/hooks/usePlugins";
import { getPluginByKey, type StudioPlugin, type PluginConfigField } from "@/lib/pluginSystem";
import {
  Droplets,
  QrCode,
  Frame,
  AtSign,
  Waves,
  BadgeCheck,
  Plug,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Save,
  AlertTriangle,
  Loader2,
  Search,
  ToggleLeft,
  ToggleRight,
  Info,
  X,
  Zap,
  SlidersHorizontal,
} from "lucide-react";

const ICON_MAP: Record<string, React.ElementType> = {
  Droplets,
  QrCode,
  Frame,
  AtSign,
  Waves,
  BadgeCheck,
  Plug,
};

function getIcon(name: string) {
  return ICON_MAP[name] || Plug;
}

const CATEGORY_STYLES: Record<string, { dot: string; bg: string; text: string; border: string }> = {
  overlay: { dot: "bg-amber-500", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  export: { dot: "bg-sky-500", bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
  ai: { dot: "bg-purple-500", bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  integration: { dot: "bg-emerald-500", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  utility: { dot: "bg-wk-metaGrey", bg: "bg-wk-softGrey/60", text: "text-wk-metaGrey", border: "border-wk-softGrey" },
};

interface PluginManagerPanelProps {
  assetId: string | null;
}

function ConfigFieldEditor({
  field,
  value,
  onChange,
}: {
  field: PluginConfigField;
  value: string | number | boolean;
  onChange: (val: string | number | boolean) => void;
}) {
  switch (field.type) {
    case "boolean":
      return (
        <button
          onClick={() => onChange(!value)}
          className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg border border-wk-softGrey bg-white hover:border-wk-green/30 transition-colors cursor-pointer"
        >
          {value ? (
            <ToggleRight className="w-5 h-5 text-wk-green" />
          ) : (
            <ToggleLeft className="w-5 h-5 text-wk-metaGrey" />
          )}
          <span className="text-xs font-inter font-medium text-wk-ink">
            {value ? "Enabled" : "Disabled"}
          </span>
        </button>
      );
    case "select":
      return (
        <select
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:ring-2 focus:ring-wk-green/20 focus:border-wk-green bg-white appearance-none cursor-pointer"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a7e72' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
            backgroundRepeat: "no-repeat",
            backgroundPosition: "right 10px center",
            paddingRight: "2rem",
          }}
        >
          {field.options?.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    case "range":
      return (
        <div className="space-y-2">
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step || 1}
            value={Number(value)}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full accent-wk-green h-1.5 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, var(--wk-green) 0%, var(--wk-green) ${((Number(value) - (field.min || 0)) / ((field.max || 100) - (field.min || 0))) * 100}%, var(--wk-soft-grey) ${((Number(value) - (field.min || 0)) / ((field.max || 100) - (field.min || 0))) * 100}%, var(--wk-soft-grey) 100%)`,
            }}
          />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-wk-metaGrey font-inter">{field.min}</span>
            <span className="text-xs font-inter font-semibold text-wk-ink tabular-nums bg-wk-softGrey/50 px-2 py-0.5 rounded-md">
              {value}
            </span>
            <span className="text-[10px] text-wk-metaGrey font-inter">{field.max}</span>
          </div>
        </div>
      );
    case "color":
      return (
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="color"
              value={String(value)}
              onChange={(e) => onChange(e.target.value)}
              className="w-9 h-9 rounded-lg cursor-pointer border-2 border-wk-softGrey hover:border-wk-green/40 transition-colors"
              style={{ padding: 0 }}
            />
          </div>
          <input
            type="text"
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-mono text-wk-ink focus:outline-none focus:ring-2 focus:ring-wk-green/20 focus:border-wk-green bg-white"
          />
        </div>
      );
    case "number":
      return (
        <input
          type="number"
          min={field.min}
          max={field.max}
          step={field.step || 1}
          value={Number(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:ring-2 focus:ring-wk-green/20 focus:border-wk-green bg-white"
        />
      );
    default:
      return (
        <input
          type="text"
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-wk-softGrey text-xs font-inter text-wk-ink focus:outline-none focus:ring-2 focus:ring-wk-green/20 focus:border-wk-green bg-white"
        />
      );
  }
}

function PluginCard({
  instance,
  plugin,
  onToggle,
  onUpdateConfig,
  onReset,
}: {
  instance: PluginInstance;
  plugin: StudioPlugin;
  onToggle: () => void;
  onUpdateConfig: (key: string, value: string | number | boolean) => void;
  onReset: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const Icon = getIcon(plugin.icon);
  const catStyle = CATEGORY_STYLES[plugin.category] || CATEGORY_STYLES.utility;

  const hasConfigChanges = plugin.configFields.some(
    (f) => instance.config[f.key] !== undefined && instance.config[f.key] !== f.defaultValue
  );

  return (
    <div
      className={`relative rounded-xl border transition-all duration-200 ${
        instance.enabled
          ? "border-wk-green/30 bg-gradient-to-br from-wk-green/[0.03] to-white shadow-sm"
          : "border-wk-softGrey bg-white hover:border-wk-metaGrey/30"
      }`}
    >
      {/* Main row */}
      <div className="flex items-start gap-3 p-4">
        {/* Icon */}
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            instance.enabled
              ? "bg-wk-green/10 text-wk-green"
              : "bg-wk-softGrey/50 text-wk-metaGrey group-hover:text-wk-ink"
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-inter font-semibold text-wk-ink leading-snug">
              {plugin.name}
            </h4>
            <span
              className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-inter font-medium capitalize ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`} />
              {plugin.category}
            </span>
            {instance.enabled && hasConfigChanges && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-wk-green/10 text-wk-green font-inter font-medium border border-wk-green/20">
                <Zap className="w-2.5 h-2.5" />
                Custom
              </span>
            )}
          </div>
          <p className="text-xs text-wk-metaGrey font-inter mt-1 leading-relaxed">
            {plugin.description}
          </p>
        </div>

        {/* Toggle */}
        <button
          onClick={onToggle}
          className={`shrink-0 relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer ${
            instance.enabled ? "bg-wk-green" : "bg-wk-softGrey"
          }`}
          title={instance.enabled ? "Disable plugin" : "Enable plugin"}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
              instance.enabled ? "left-[22px]" : "left-0.5"
            }`}
          />
        </button>
      </div>

      {/* Expanded config area */}
      {instance.enabled && (
        <div className="px-4 pb-4 border-t border-wk-softGrey/50">
          {/* Actions bar */}
          <div className="flex items-center justify-between py-3">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1.5 text-xs font-inter font-medium text-wk-metaGrey hover:text-wk-ink transition-colors cursor-pointer"
            >
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {expanded ? "Hide settings" : `Settings (${plugin.configFields.length})`}
            </button>
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 text-xs font-inter text-wk-metaGrey hover:text-red-500 transition-colors cursor-pointer"
              title="Reset to defaults"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          {/* Config fields */}
          {expanded && (
            <div className="space-y-4 pt-1 pb-1">
              {plugin.configFields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-inter font-semibold text-wk-ink">
                      {field.label}
                    </label>
                    {field.description && (
                      <span
                        className="text-[10px] text-wk-metaGrey font-inter cursor-help"
                        title={field.description}
                      >
                        <Info className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <ConfigFieldEditor
                    field={field}
                    value={instance.config[field.key] ?? field.defaultValue}
                    onChange={(val) => onUpdateConfig(field.key, val)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Config summary chips — only when collapsed */}
          {!expanded && (
            <div className="flex flex-wrap gap-1.5 pb-1">
              {plugin.configFields.map((field) => {
                const currentVal = instance.config[field.key] ?? field.defaultValue;
                const isDefault = instance.config[field.key] === undefined || instance.config[field.key] === field.defaultValue;
                const displayVal = field.type === "boolean"
                  ? (currentVal ? "On" : "Off")
                  : field.type === "color"
                    ? ""
                    : String(currentVal).substring(0, 24);
                return (
                  <span
                    key={field.key}
                    className={`inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-md border font-inter ${
                      isDefault
                        ? "bg-wk-softGrey/30 text-wk-metaGrey border-wk-softGrey"
                        : "bg-wk-green/[0.06] text-wk-green border-wk-green/20"
                    }`}
                  >
                    {field.type === "color" && (
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-wk-softGrey inline-block"
                        style={{ backgroundColor: String(currentVal) }}
                      />
                    )}
                    <span className="text-wk-metaGrey">{field.label}:</span>
                    <span className="font-medium">{displayVal}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PluginManagerPanel({ assetId }: PluginManagerPanelProps) {
  const {
    instances,
    loading,
    saving,
    error,
    togglePlugin,
    updateConfig,
    resetConfig,
    savePlugins,
    allPlugins,
  } = usePlugins(assetId);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const categories = Array.from(new Set(allPlugins.map((p) => p.category)));

  const filtered = instances.filter((inst) => {
    const plugin = getPluginByKey(inst.pluginKey);
    if (!plugin) return false;
    const matchesSearch =
      !searchQuery ||
      plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plugin.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !categoryFilter || plugin.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const enabledCount = instances.filter((i) => i.enabled).length;
  const hasUnsaved = false;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="space-y-4 mb-5">
        {/* Title row */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xs font-inter font-bold text-wk-metaGrey uppercase tracking-widest">
              Plugin Manager
            </h3>
            <p className="text-[11px] text-wk-metaGrey font-inter mt-1">
              <span className="font-semibold text-wk-ink">{enabledCount}</span> active
              <span className="mx-1.5 text-wk-softGrey">|</span>
              <span className="font-semibold text-wk-ink">{allPlugins.length}</span> available
            </p>
          </div>
          <button
            onClick={savePlugins}
            disabled={saving || !assetId}
            className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-inter font-semibold bg-wk-ink text-white hover:bg-wk-charcoal transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Saving
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                Save
              </>
            )}
          </button>
        </div>

        {/* Search + clear */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-wk-metaGrey pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plugins..."
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-wk-softGrey text-xs font-inter text-wk-ink placeholder:text-wk-metaGrey/60 focus:outline-none focus:ring-2 focus:ring-wk-green/20 focus:border-wk-green bg-white transition-shadow"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full bg-wk-softGrey/50 hover:bg-wk-softGrey text-wk-metaGrey hover:text-wk-ink transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Category filter pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setCategoryFilter(null)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-inter font-semibold transition-all border cursor-pointer ${
              categoryFilter === null
                ? "bg-wk-ink text-white border-wk-ink shadow-sm"
                : "bg-white text-wk-metaGrey border-wk-softGrey hover:text-wk-ink hover:border-wk-metaGrey/30"
            }`}
          >
            All
          </button>
          {categories.map((cat) => {
            const catStyle = CATEGORY_STYLES[cat] || CATEGORY_STYLES.utility;
            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(categoryFilter === cat ? null : cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-inter font-semibold transition-all border cursor-pointer capitalize ${
                  categoryFilter === cat
                    ? `${catStyle.bg} ${catStyle.text} ${catStyle.border} shadow-sm`
                    : "bg-white text-wk-metaGrey border-wk-softGrey hover:text-wk-ink hover:border-wk-metaGrey/30"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`} />
                {cat}
              </button>
            );
          })}
          {categoryFilter && (
            <button
              onClick={() => setCategoryFilter(null)}
              className="text-[10px] text-wk-metaGrey hover:text-wk-ink font-inter cursor-pointer ml-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Unsaved indicator */}
      {!assetId && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-inter font-semibold text-amber-800">No asset selected</p>
            <p className="text-[11px] text-amber-700 font-inter mt-0.5 leading-relaxed">
              Save this asset first to persist plugin settings across sessions.
            </p>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs font-inter text-red-700 leading-relaxed">{error}</p>
        </div>
      )}

      {/* Plugin list */}
      <div className="flex-1 overflow-y-auto studio-scroll -mx-1 px-1 space-y-2.5 pb-2">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-wk-metaGrey" />
            <p className="text-xs font-inter text-wk-metaGrey">Loading plugins...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-12 h-12 rounded-2xl bg-wk-softGrey/50 flex items-center justify-center">
              <Plug className="w-6 h-6 text-wk-metaGrey" />
            </div>
            <p className="text-xs font-inter text-wk-metaGrey font-medium">
              {searchQuery || categoryFilter ? "No plugins match your filters" : "No plugins available"}
            </p>
            {(searchQuery || categoryFilter) && (
              <button
                onClick={() => { setSearchQuery(""); setCategoryFilter(null); }}
                className="text-[11px] text-wk-green font-inter font-medium hover:underline cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          filtered.map((inst) => {
            const plugin = getPluginByKey(inst.pluginKey);
            if (!plugin) return null;
            return (
              <PluginCard
                key={inst.pluginKey}
                instance={inst}
                plugin={plugin}
                onToggle={() => togglePlugin(inst.pluginKey)}
                onUpdateConfig={(key, val) => updateConfig(inst.pluginKey, key, val)}
                onReset={() => resetConfig(inst.pluginKey)}
              />
            );
          })
        )}
      </div>

      {/* Footer summary */}
      {!loading && filtered.length > 0 && (
        <div className="mt-3 pt-3 border-t border-wk-softGrey flex items-center justify-between text-[10px] text-wk-metaGrey font-inter">
          <span>
            {filtered.length} plugin{filtered.length !== 1 ? "s" : ""}
            {searchQuery && <> matching &ldquo;{searchQuery}&rdquo;</>}
          </span>
          <span>
            {enabledCount} active &middot; {instances.length - enabledCount} inactive
          </span>
        </div>
      )}
    </div>
  );
}