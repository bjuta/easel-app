import { useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Settings,
  RotateCcw,
  Save,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  GraduationCap,
  FlaskConical,
  Clock,
  Activity,
  Shield,
  FileText,
} from "lucide-react";
import AdminLayout from "../AdminLayout";
import {
  AdminPageHeader,
  StatusBadge,
  LoadingSpinner,
} from "../components/AdminComponents";
import { useAdminSettings } from "../hooks/useAdminSettings";
import { AuditLogPanel } from "./components/AuditLogPanel";
import OrganizationPoliciesPanel from "./components/OrganizationPoliciesPanel";
import { EnterpriseAuditLogPanel } from "./components/EnterpriseAuditLogPanel";

interface FieldGroup {
  id: string;
  label: string;
  icon: React.ElementType;
  description: string;
  fields: FieldDef[];
}

interface FieldDef {
  key: string;
  label: string;
  description: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  isPercent?: boolean;
}

const FIELD_GROUPS: FieldGroup[] = [
  {
    id: "matrix",
    label: "Matrix & Coverage",
    icon: GraduationCap,
    description: "Thresholds used by the Discipline Matrix audit and ratification checks.",
    fields: [
      {
        key: "exemplarFloor",
        label: "Exemplar Floor",
        description: "Minimum total atoms a discipline must define before ratification is allowed.",
        min: 5,
        max: 200,
        step: 1,
      },
      {
        key: "counterExampleFloor",
        label: "Counter-Example Floor",
        description: "Minimum refused / boundary atoms a matrix must contain.",
        min: 0,
        max: 100,
        step: 1,
      },
      {
        key: "counterExampleFloorVersion",
        label: "Counter-Example Floor (Version)",
        description: "Version-level minimum for boundary definitions across the whole library.",
        min: 0,
        max: 200,
        step: 1,
      },
      {
        key: "strongPositiveMin",
        label: "Strong-Positive Minimum",
        description: "Minimum Common + Primary atoms a discipline should have.",
        min: 1,
        max: 100,
        step: 1,
      },
      {
        key: "lopsidedThreshold",
        label: "Lopsided Threshold",
        description: "If any single bucket exceeds this ratio, the distribution is flagged.",
        min: 0.5,
        max: 1,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "disciplineCoverageThreshold",
        label: "Discipline Coverage Ratio",
        description: "Minimum coverage ratio required for a version to be considered well-represented.",
        min: 0.5,
        max: 1,
        step: 0.01,
        isPercent: true,
      },
    ],
  },
  {
    id: "scores",
    label: "Test Bench Scores",
    icon: FlaskConical,
    description: "Pass and warning boundaries for composer QA and harness checks.",
    fields: [
      {
        key: "scorePass",
        label: "Pass Threshold",
        description: "Score at or above this is considered a passing run.",
        min: 0.5,
        max: 1,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "scoreWarning",
        label: "Warning Threshold",
        description: "Score below pass but above this triggers a warning instead of a fail.",
        min: 0.3,
        max: 0.95,
        step: 0.01,
        isPercent: true,
      },
    ],
  },
  {
    id: "golden",
    label: "Golden Set Diff",
    icon: Activity,
    description: "Fail and warning boundaries for golden-set comparison scores.",
    fields: [
      {
        key: "goldenDiffFail",
        label: "Diff Fail",
        description: "Structural / semantic diff ratio that fails the golden comparison.",
        min: 0.05,
        max: 0.5,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenDiffWarn",
        label: "Diff Warn",
        description: "Diff ratio that triggers a warning but not a hard fail.",
        min: 0.02,
        max: 0.3,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenTypoFail",
        label: "Typo Fail",
        description: "Text-levenshtein ratio that fails the golden comparison.",
        min: 0.05,
        max: 0.5,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenTypoWarn",
        label: "Typo Warn",
        description: "Typo ratio that triggers a warning.",
        min: 0.02,
        max: 0.3,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenColorFail",
        label: "Color Fail",
        description: "Color distance ratio that fails the golden comparison.",
        min: 0.05,
        max: 0.5,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenColorWarn",
        label: "Color Warn",
        description: "Color distance ratio that triggers a warning.",
        min: 0.02,
        max: 0.3,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenImgFail",
        label: "Image Fail",
        description: "Image diff ratio that fails the golden comparison.",
        min: 0.05,
        max: 0.5,
        step: 0.01,
        isPercent: true,
      },
      {
        key: "goldenImgWarn",
        label: "Image Warn",
        description: "Image diff ratio that triggers a warning.",
        min: 0.02,
        max: 0.3,
        step: 0.01,
        isPercent: true,
      },
    ],
  },
  {
    id: "polling",
    label: "Polling Intervals",
    icon: Clock,
    description: "How frequently each admin module refreshes live data from the database.",
    fields: [
      {
        key: "pollDisciplines",
        label: "Disciplines",
        description: "Matrix builder and audit tab refresh rate.",
        min: 1000,
        max: 60000,
        step: 500,
        unit: "ms",
      },
      {
        key: "pollLibraryVersions",
        label: "Library Versions",
        description: "Version list and readiness checks refresh rate.",
        min: 1000,
        max: 60000,
        step: 500,
        unit: "ms",
      },
      {
        key: "pollDesignLibrary",
        label: "Design Library",
        description: "Specimen review page refresh rate.",
        min: 1000,
        max: 60000,
        step: 500,
        unit: "ms",
      },
      {
        key: "pollTestBench",
        label: "Test Bench",
        description: "QA run and shadow diff refresh rate.",
        min: 1000,
        max: 60000,
        step: 500,
        unit: "ms",
      },
      {
        key: "pollLearningLoop",
        label: "Learning Loop",
        description: "Telemetry and learner state refresh rate.",
        min: 1000,
        max: 60000,
        step: 500,
        unit: "ms",
      },
      {
        key: "pollRuntimeRollout",
        label: "Runtime Rollout",
        description: "Phase gate and telemetry refresh rate.",
        min: 1000,
        max: 60000,
        step: 500,
        unit: "ms",
      },
      {
        key: "pollSystemReadiness",
        label: "System Readiness",
        description: "Smoke test and readiness checklist refresh rate.",
        min: 1000,
        max: 120000,
        step: 500,
        unit: "ms",
      },
    ],
  },
];

function formatValue(v: number, isPercent?: boolean): string {
  if (isPercent) return `${Math.round(v * 100)}%`;
  return v.toLocaleString();
}

function ThresholdSlider({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: number;
  onChange: (v: number) => void;
}) {
  const pct = ((value - field.min) / (field.max - field.min)) * 100;

  return (
    <div className="group">
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-inter font-medium text-ink-black">
          {field.label}
        </label>
        <span className="text-[10px] font-inter font-semibold text-metadata-grey tabular-nums bg-paper px-1.5 py-0.5 rounded">
          {formatValue(value, field.isPercent)}
        </span>
      </div>
      <p className="text-[10px] text-metadata-grey font-inter mb-2 leading-relaxed">
        {field.description}
      </p>
      <div className="relative h-5 flex items-center">
        <input
          type="range"
          min={field.min}
          max={field.max}
          step={field.step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full h-1.5 appearance-none rounded-full bg-soft-grey accent-ink-black cursor-pointer"
          style={{
            background: `linear-gradient(to right, #262626 ${pct}%, #e5e7eb ${pct}%)`,
          }}
        />
      </div>
    </div>
  );
}

export default function AdminSettingsPage() {
  const { settings, loading, updateSetting, resetToDefaults } = useAdminSettings();
  const [pending, setPending] = useState<Partial<typeof settings>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [activeTab, setActiveTab] = useState<"thresholds" | "governance">("thresholds");

  const localValue = useCallback(
    (key: keyof typeof settings) => {
      return key in pending ? (pending[key] as number) : settings[key as keyof typeof settings];
    },
    [pending, settings]
  );

  const handleChange = useCallback(
    (key: keyof typeof settings, val: number) => {
      setPending((p) => ({ ...p, [key]: val }));
      setDirty(true);
    },
    []
  );

  const auditLogRef = useRef<(() => void) | null>(null);

  const handleSave = useCallback(async () => {
    if (!dirty) return;
    setSaving(true);
    await updateSetting(pending);
    setPending({});
    setDirty(false);
    setSaving(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
    // Refresh the audit log so new entries appear immediately
    auditLogRef.current?.();
  }, [dirty, pending, updateSetting]);

  const handleReset = useCallback(async () => {
    if (!window.confirm("Reset every threshold back to platform defaults? This affects all admin modules immediately."))
      return;
    setSaving(true);
    await resetToDefaults();
    setPending({});
    setDirty(false);
    setSaving(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 2000);
    auditLogRef.current?.();
  }, [resetToDefaults]);

  const hasChanges = dirty || Object.keys(pending).length > 0;

  if (loading) {
    return (
      <AdminLayout>
        <AdminPageHeader
          title="Admin Settings"
          subtitle="Tune thresholds, scores, and polling intervals without touching code."
        />
        <LoadingSpinner text="Loading settings..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AdminPageHeader
        title="Admin Settings"
        subtitle="Tune thresholds, scores, and governance controls without touching code. Changes apply organization-wide immediately."
        status={
          activeTab === "thresholds" && hasChanges ? (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-inter font-medium bg-amber-50 text-amber-700">
              <AlertTriangle className="w-3 h-3" />
              Unsaved changes
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-inter font-medium bg-green-50 text-green-700">
              <CheckCircle2 className="w-3 h-3" />
              In sync
            </span>
          )
        }
        primaryAction={
          activeTab === "thresholds" ? (
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to defaults
              </button>
              <button
                onClick={handleSave}
                disabled={!hasChanges || saving}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                  hasChanges && !saving
                    ? "bg-ink-black text-white hover:bg-soft-black"
                    : "bg-paper text-metadata-grey cursor-not-allowed"
                }`}
              >
                {saving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Saving...
                  </>
                ) : savedFlash ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saved
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    Save changes
                  </>
                )}
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Tab bar */}
      <div className="flex items-center gap-1 mb-6 border-b border-soft-grey">
        <button
          onClick={() => setActiveTab("thresholds")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-inter font-medium transition-colors border-b-2 ${
            activeTab === "thresholds"
              ? "text-ink-black border-ink-black"
              : "text-metadata-grey border-transparent hover:text-ink-black"
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          Thresholds
        </button>
        <button
          onClick={() => setActiveTab("governance")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-inter font-medium transition-colors border-b-2 ${
            activeTab === "governance"
              ? "text-ink-black border-ink-black"
              : "text-metadata-grey border-transparent hover:text-ink-black"
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          Governance
        </button>
      </div>

      {activeTab === "thresholds" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main settings groups */}
          <div className="lg:col-span-2 space-y-6">
            {FIELD_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.id}
                  className="bg-white rounded-lg border border-soft-grey overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-soft-grey flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-paper flex items-center justify-center">
                      <Icon className="w-4 h-4 text-ink-black" />
                    </div>
                    <div>
                      <h2 className="text-xs font-inter font-semibold text-ink-black">
                        {group.label}
                      </h2>
                      <p className="text-[10px] text-metadata-grey font-inter">
                        {group.description}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 space-y-5">
                    {group.fields.map((field) => (
                      <ThresholdSlider
                        key={field.key}
                        field={field}
                        value={localValue(field.key as keyof typeof settings) as number}
                        onChange={(v) =>
                          handleChange(field.key as keyof typeof settings, v)
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sidebar: Where these are used */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-ink-black" />
                <h3 className="text-xs font-inter font-semibold text-ink-black">
                  Scope
                </h3>
              </div>
              <p className="text-[10px] text-metadata-grey font-inter mb-3 leading-relaxed">
                These settings are stored per-organization in Supabase. Every admin module reads them on mount and falls back to compiled defaults if no override exists.
              </p>
              <div className="space-y-2">
                {FIELD_GROUPS.map((g) => (
                  <Link
                    key={g.id}
                    to={`/studio/admin/${g.id === "matrix" ? "disciplines" : g.id === "scores" || g.id === "golden" ? "test-bench" : g.id === "polling" ? "system-readiness" : ""}`}
                    className="flex items-center justify-between px-3 py-2 rounded-md bg-paper hover:bg-soft-grey/30 transition-colors group"
                  >
                    <span className="text-[11px] font-inter text-ink-black">
                      {g.label}
                    </span>
                    <ChevronRight className="w-3 h-3 text-soft-grey group-hover:text-ink-black transition-colors" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg border border-soft-grey p-4">
              <h3 className="text-xs font-inter font-semibold text-ink-black mb-2">
                Production defaults rationale
              </h3>
              <div className="space-y-2 text-[10px] text-metadata-grey font-inter leading-relaxed">
                <p>
                  <strong className="text-ink-black">Exemplar floor raised to 40</strong> — production matrices need deeper coverage than a 25-atom minimum.
                </p>
                <p>
                  <strong className="text-ink-black">Strong-positive minimum set to 20</strong> — prevents ratifying disciplines with only a handful of confident exemplars.
                </p>
                <p>
                  <strong className="text-ink-black">Lopsided threshold tightened to 75%</strong> — catches single-bucket skew earlier.
                </p>
                <p>
                  <strong className="text-ink-black">Golden-set diff fail lowered to 20%</strong> — stricter regression catching for production composer runs.
                </p>
              </div>
            </div>
            <AuditLogPanel onRegisterRefresh={(fn) => { auditLogRef.current = fn; }} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <OrganizationPoliciesPanel />
          </div>
          <div className="space-y-4">
            <EnterpriseAuditLogPanel limit={80} />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}