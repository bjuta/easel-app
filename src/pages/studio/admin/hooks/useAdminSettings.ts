import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useAdminOrg } from "@/hooks/useAdminOrg";
import { ProfileService } from "@/lib/easel-api";
import * as constants from "../config/adminConstants";

export interface AdminSettingsValues {
  // Matrix & Coverage
  exemplarFloor: number;
  counterExampleFloor: number;
  counterExampleFloorVersion: number;
  strongPositiveMin: number;
  lopsidedThreshold: number;
  disciplineCoverageThreshold: number;

  // Test Bench Scores
  scorePass: number;
  scoreWarning: number;

  // Golden Set Thresholds
  goldenDiffFail: number;
  goldenDiffWarn: number;
  goldenTypoFail: number;
  goldenTypoWarn: number;
  goldenColorFail: number;
  goldenColorWarn: number;
  goldenImgFail: number;
  goldenImgWarn: number;

  // Harness
  harnessTotalChecks: number;
  harnessWarnThreshold: number;

  // Polling Intervals (ms)
  pollDisciplines: number;
  pollLibraryVersions: number;
  pollDesignLibrary: number;
  pollTestBench: number;
  pollLearningLoop: number;
  pollRuntimeRollout: number;
  pollSystemReadiness: number;
}

export interface AuditEntry {
  id: number;
  organization_id: number;
  changed_by: string;
  changed_at: string;
  action: string;
  field_name: string;
  group_name: string | null;
  old_value: number | null;
  new_value: number | null;
  changed_by_name?: string;
  changed_by_avatar?: string;
}

const DEFAULTS: AdminSettingsValues = {
  exemplarFloor: constants.EXEMPLAR_FLOOR,
  counterExampleFloor: constants.COUNTER_EXAMPLE_FLOOR,
  counterExampleFloorVersion: constants.COUNTER_EXAMPLE_FLOOR_VERSION,
  strongPositiveMin: constants.STRONG_POSITIVE_MIN,
  lopsidedThreshold: constants.LOPSIDED_THRESHOLD,
  disciplineCoverageThreshold: constants.DISCIPLINE_COVERAGE_THRESHOLD,

  scorePass: constants.SCORE_PASS,
  scoreWarning: constants.SCORE_WARNING,

  goldenDiffFail: constants.GOLDEN_DIFF_FAIL,
  goldenDiffWarn: constants.GOLDEN_DIFF_WARN,
  goldenTypoFail: constants.GOLDEN_TYPO_FAIL,
  goldenTypoWarn: constants.GOLDEN_TYPO_WARN,
  goldenColorFail: constants.GOLDEN_COLOR_FAIL,
  goldenColorWarn: constants.GOLDEN_COLOR_WARN,
  goldenImgFail: constants.GOLDEN_IMG_FAIL,
  goldenImgWarn: constants.GOLDEN_IMG_WARN,

  harnessTotalChecks: constants.HARNESS_TOTAL_CHECKS,
  harnessWarnThreshold: constants.HARNESS_WARN_THRESHOLD,

  pollDisciplines: constants.POLL_DISCIPLINES,
  pollLibraryVersions: constants.POLL_LIBRARY_VERSIONS,
  pollDesignLibrary: constants.POLL_DESIGN_LIBRARY,
  pollTestBench: constants.POLL_TEST_BENCH,
  pollLearningLoop: constants.POLL_LEARNING_LOOP,
  pollRuntimeRollout: constants.POLL_RUNTIME_ROLLOUT,
  pollSystemReadiness: constants.POLL_SYSTEM_READINESS,
};

export const FIELD_GROUP_MAP: Record<string, string> = {
  exemplarFloor: "Matrix & Coverage",
  counterExampleFloor: "Matrix & Coverage",
  counterExampleFloorVersion: "Matrix & Coverage",
  strongPositiveMin: "Matrix & Coverage",
  lopsidedThreshold: "Matrix & Coverage",
  disciplineCoverageThreshold: "Matrix & Coverage",
  scorePass: "Test Bench Scores",
  scoreWarning: "Test Bench Scores",
  goldenDiffFail: "Golden Set Diff",
  goldenDiffWarn: "Golden Set Diff",
  goldenTypoFail: "Golden Set Diff",
  goldenTypoWarn: "Golden Set Diff",
  goldenColorFail: "Golden Set Diff",
  goldenColorWarn: "Golden Set Diff",
  goldenImgFail: "Golden Set Diff",
  goldenImgWarn: "Golden Set Diff",
  harnessTotalChecks: "Test Bench Scores",
  harnessWarnThreshold: "Test Bench Scores",
  pollDisciplines: "Polling Intervals",
  pollLibraryVersions: "Polling Intervals",
  pollDesignLibrary: "Polling Intervals",
  pollTestBench: "Polling Intervals",
  pollLearningLoop: "Polling Intervals",
  pollRuntimeRollout: "Polling Intervals",
  pollSystemReadiness: "Polling Intervals",
};

export const FIELD_LABEL_MAP: Record<string, string> = {
  exemplarFloor: "Exemplar Floor",
  counterExampleFloor: "Counter-Example Floor",
  counterExampleFloorVersion: "Counter-Example Floor (Version)",
  strongPositiveMin: "Strong-Positive Minimum",
  lopsidedThreshold: "Lopsided Threshold",
  disciplineCoverageThreshold: "Discipline Coverage Ratio",
  scorePass: "Pass Threshold",
  scoreWarning: "Warning Threshold",
  goldenDiffFail: "Diff Fail",
  goldenDiffWarn: "Diff Warn",
  goldenTypoFail: "Typo Fail",
  goldenTypoWarn: "Typo Warn",
  goldenColorFail: "Color Fail",
  goldenColorWarn: "Color Warn",
  goldenImgFail: "Image Fail",
  goldenImgWarn: "Image Warn",
  harnessTotalChecks: "Total Checks",
  harnessWarnThreshold: "Warn Threshold",
  pollDisciplines: "Disciplines Poll",
  pollLibraryVersions: "Library Versions Poll",
  pollDesignLibrary: "Design Library Poll",
  pollTestBench: "Test Bench Poll",
  pollLearningLoop: "Learning Loop Poll",
  pollRuntimeRollout: "Runtime Rollout Poll",
  pollSystemReadiness: "System Readiness Poll",
};

const SETTING_KEY = "admin_thresholds";

function toSettings(raw: Record<string, unknown>): AdminSettingsValues {
  const num = (k: keyof AdminSettingsValues) => {
    const v = raw[k];
    return typeof v === "number" ? v : DEFAULTS[k];
  };
  return {
    exemplarFloor: num("exemplarFloor"),
    counterExampleFloor: num("counterExampleFloor"),
    counterExampleFloorVersion: num("counterExampleFloorVersion"),
    strongPositiveMin: num("strongPositiveMin"),
    lopsidedThreshold: num("lopsidedThreshold"),
    disciplineCoverageThreshold: num("disciplineCoverageThreshold"),
    scorePass: num("scorePass"),
    scoreWarning: num("scoreWarning"),
    goldenDiffFail: num("goldenDiffFail"),
    goldenDiffWarn: num("goldenDiffWarn"),
    goldenTypoFail: num("goldenTypoFail"),
    goldenTypoWarn: num("goldenTypoWarn"),
    goldenColorFail: num("goldenColorFail"),
    goldenColorWarn: num("goldenColorWarn"),
    goldenImgFail: num("goldenImgFail"),
    goldenImgWarn: num("goldenImgWarn"),
    harnessTotalChecks: num("harnessTotalChecks"),
    harnessWarnThreshold: num("harnessWarnThreshold"),
    pollDisciplines: num("pollDisciplines"),
    pollLibraryVersions: num("pollLibraryVersions"),
    pollDesignLibrary: num("pollDesignLibrary"),
    pollTestBench: num("pollTestBench"),
    pollLearningLoop: num("pollLearningLoop"),
    pollRuntimeRollout: num("pollRuntimeRollout"),
    pollSystemReadiness: num("pollSystemReadiness"),
  };
}

function getChangedFields(
  oldVals: AdminSettingsValues,
  newVals: Partial<AdminSettingsValues>
): Array<{ key: string; old: number; new: number }> {
  const changes: Array<{ key: string; old: number; new: number }> = [];
  (Object.keys(newVals) as Array<keyof AdminSettingsValues>).forEach((k) => {
    const nv = newVals[k];
    if (typeof nv === "number" && nv !== oldVals[k]) {
      changes.push({ key: k, old: oldVals[k], new: nv });
    }
  });
  return changes;
}

function isCriticalField(key: string): boolean {
  return !key.startsWith("poll");
}

function formatValueForNotification(v: number, key: string): string {
  if (key.startsWith("poll")) return `${v.toLocaleString()}ms`;
  if (key.startsWith("score") || key.includes("Threshold") || key.includes("Ratio") || key.startsWith("golden")) {
    return `${Math.round(v * 100)}%`;
  }
  return v.toLocaleString();
}

async function writeThresholdNotifications(
  orgId: number,
  changes: Array<{ key: string; old: number; new: number }>,
  actorName: string
) {
  const notifRows = changes.map((c) => {
    const critical = isCriticalField(c.key);
    const label = FIELD_LABEL_MAP[c.key] || c.key;
    const oldStr = formatValueForNotification(c.old, c.key);
    const newStr = formatValueForNotification(c.new, c.key);
    return {
      organization_id: orgId,
      module: "settings",
      type: critical ? "warning" : "info",
      message: `${actorName} changed ${label}: ${oldStr} → ${newStr}`,
      read: false,
    };
  });

  try {
    const { error } = await supabase.from("admin_notifications").insert(notifRows);
    if (error) {
      console.error("Failed to write threshold notifications:", error);
    }
  } catch (e) {
    console.error("Failed to write threshold notifications:", e);
  }
}

export function useAdminSettings() {
  const { org } = useAdminOrg();
  const [values, setValues] = useState<AdminSettingsValues>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!org) {
      setValues(DEFAULTS);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await supabase
        .from("admin_settings")
        .select("setting_value")
        .eq("organization_id", org.id)
        .eq("setting_key", SETTING_KEY)
        .maybeSingle();

      if (data?.setting_value) {
        setValues(toSettings(data.setting_value as Record<string, unknown>));
      } else {
        setValues(DEFAULTS);
      }
    } catch (e) {
      console.warn("admin_settings table not available; using defaults.", e);
      setValues(DEFAULTS);
    }
    setLoading(false);
  }, [org]);

  useEffect(() => {
    load();
  }, [load]);

  const updateSetting = useCallback(
    async (patch: Partial<AdminSettingsValues>) => {
      if (!org) return;
      const changed = getChangedFields(values, patch);
      const next = { ...values, ...patch };
      try {
        const { error } = await supabase.from("admin_settings").upsert(
          {
            organization_id: org.id,
            setting_key: SETTING_KEY,
            setting_value: next as unknown as Record<string, unknown>,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "organization_id,setting_key" }
        );
        if (error) {
          console.error("Failed to update admin setting:", error);
          return;
        }
      } catch (e) {
        console.error("Failed to update admin setting:", e);
        return;
      }
      setValues(next);

      if (changed.length > 0) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const uid = user?.id ?? "unknown";

        // Resolve actor name for notifications
        let actorName = "An admin";
        if (uid !== "unknown") {
          const { data: profile } = await ProfileService.getProfile(uid);
          actorName = profile?.display_name || profile?.full_name || "An admin";
        }

        // Write audit entries
        const auditRows = changed.map((c) => ({
          organization_id: org.id,
          changed_by: uid,
          action: "update",
          field_name: c.key,
          group_name: FIELD_GROUP_MAP[c.key] ?? null,
          old_value: c.old,
          new_value: c.new,
        }));
        try {
          const { error: auditErr } = await supabase
            .from("admin_settings_audit")
            .insert(auditRows);
          if (auditErr) {
            console.error("Failed to write audit log:", auditErr);
          }
        } catch (e) {
          console.error("Failed to write audit log:", e);
        }

        // Write cross-admin notifications
        await writeThresholdNotifications(org.id, changed, actorName);
      }
    },
    [org, values]
  );

  const resetToDefaults = useCallback(async () => {
    if (!org) return;
    const changed = getChangedFields(values, DEFAULTS);
    try {
      const { error } = await supabase.from("admin_settings").upsert(
        {
          organization_id: org.id,
          setting_key: SETTING_KEY,
          setting_value: DEFAULTS as unknown as Record<string, unknown>,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "organization_id,setting_key" }
      );
      if (error) {
        console.error("Failed to reset admin settings:", error);
        return;
      }
    } catch (e) {
      console.error("Failed to reset admin settings:", e);
      return;
    }
    setValues(DEFAULTS);

    if (changed.length > 0) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const uid = user?.id ?? "unknown";

      let actorName = "An admin";
      if (uid !== "unknown") {
        const { data: profile } = await ProfileService.getProfile(uid);
        actorName = profile?.display_name || profile?.full_name || "An admin";
      }

      const auditRows = changed.map((c) => ({
        organization_id: org.id,
        changed_by: uid,
        action: "reset",
        field_name: c.key,
        group_name: FIELD_GROUP_MAP[c.key] ?? null,
        old_value: c.old,
        new_value: c.new,
      }));
      try {
        const { error: auditErr } = await supabase
          .from("admin_settings_audit")
          .insert(auditRows);
        if (auditErr) {
          console.error("Failed to write audit log on reset:", auditErr);
        }
      } catch (e) {
        console.error("Failed to write audit log on reset:", e);
      }

      await writeThresholdNotifications(
        org.id,
        changed.map((c) => ({ ...c, key: c.key })),
        actorName
      );
    }
  }, [org, values]);

  // Legacy helpers that mirror the old constant names so existing code
  // can destructure them without knowing about the hook shape.
  const legacy = useMemo(
    () => ({
      EXEMPLAR_FLOOR: values.exemplarFloor,
      COUNTER_EXAMPLE_FLOOR: values.counterExampleFloor,
      COUNTER_EXAMPLE_FLOOR_VERSION: values.counterExampleFloorVersion,
      STRONG_POSITIVE_MIN: values.strongPositiveMin,
      LOPSIDED_THRESHOLD: values.lopsidedThreshold,
      DISCIPLINE_COVERAGE_THRESHOLD: values.disciplineCoverageThreshold,
      SCORE_PASS: values.scorePass,
      SCORE_WARNING: values.scoreWarning,
      GOLDEN_DIFF_FAIL: values.goldenDiffFail,
      GOLDEN_DIFF_WARN: values.goldenDiffWarn,
      GOLDEN_TYPO_FAIL: values.goldenTypoFail,
      GOLDEN_TYPO_WARN: values.goldenTypoWarn,
      GOLDEN_COLOR_FAIL: values.goldenColorFail,
      GOLDEN_COLOR_WARN: values.goldenColorWarn,
      GOLDEN_IMG_FAIL: values.goldenImgFail,
      GOLDEN_IMG_WARN: values.goldenImgWarn,
      HARNESS_TOTAL_CHECKS: values.harnessTotalChecks,
      HARNESS_WARN_THRESHOLD: values.harnessWarnThreshold,
    }),
    [values]
  );

  return {
    settings: values,
    legacy,
    loading,
    updateSetting,
    resetToDefaults,
    refresh: load,
  };
}

export function useAdminAuditLog(limit = 50) {
  const { org } = useAdminOrg();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!org) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("admin_settings_audit")
        .select("*")
        .eq("organization_id", org.id)
        .order("changed_at", { ascending: false })
        .limit(limit);

      if (error) {
        console.error("Failed to load audit log:", error);
        setEntries([]);
        setLoading(false);
        return;
      }

      // Enrich with profile names / avatars
      const uids = [...new Set((data ?? []).map((e) => e.changed_by).filter(Boolean))];
      let profileMap: Record<string, { name: string; avatar: string | null }> = {};
      if (uids.length > 0) {
        const profiles = await Promise.all(uids.map((uid) => ProfileService.getProfile(uid)));
        profileMap = Object.fromEntries(
          profiles.filter((result) => result.data).map((result) => [
            result.data!.id,
            {
              name: result.data!.display_name || result.data!.full_name || "Admin",
              avatar: result.data!.avatar_url || null,
            },
          ])
        );
      }

      const enriched = (data ?? []).map((e) => ({
        ...e,
        changed_by_name: profileMap[e.changed_by]?.name ?? "Admin",
        changed_by_avatar: profileMap[e.changed_by]?.avatar ?? null,
      }));

      setEntries(enriched);
    } catch (e) {
      console.warn("admin_settings_audit table not available.", e);
      setEntries([]);
    }
    setLoading(false);
  }, [org, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return { entries, loading, refresh: load, FIELD_LABEL_MAP, FIELD_GROUP_MAP };
}

// ─── CSV Export ─────────────────────────────────────────

export type CsvFieldKey =
  | "id"
  | "organization_id"
  | "changed_at"
  | "changed_by_name"
  | "changed_by"
  | "action"
  | "group_name"
  | "field_name"
  | "old_value"
  | "new_value";

export const CSV_FIELD_OPTIONS: { key: CsvFieldKey; label: string }[] = [
  { key: "id", label: "Row ID" },
  { key: "organization_id", label: "Organization ID" },
  { key: "changed_at", label: "Date & Time" },
  { key: "changed_by_name", label: "User Name" },
  { key: "changed_by", label: "User ID" },
  { key: "action", label: "Action" },
  { key: "group_name", label: "Group" },
  { key: "field_name", label: "Field" },
  { key: "old_value", label: "Old Value" },
  { key: "new_value", label: "New Value" },
];

function escapeCsv(val: string): string {
  const s = String(val ?? "");
  if (s.includes('"') || s.includes(",") || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function getCellValue(entry: AuditEntry, key: CsvFieldKey): string {
  switch (key) {
    case "id":
      return String(entry.id);
    case "organization_id":
      return String(entry.organization_id);
    case "changed_at":
      return new Date(entry.changed_at).toLocaleString();
    case "changed_by_name":
      return entry.changed_by_name || entry.changed_by || "";
    case "changed_by":
      return entry.changed_by || "";
    case "action":
      return entry.action;
    case "group_name":
      return entry.group_name || "";
    case "field_name":
      return FIELD_LABEL_MAP[entry.field_name] || entry.field_name;
    case "old_value":
      return entry.old_value !== null && entry.old_value !== undefined ? String(entry.old_value) : "";
    case "new_value":
      return entry.new_value !== null && entry.new_value !== undefined ? String(entry.new_value) : "";
    default:
      return "";
  }
}

function buildCsv(rows: AuditEntry[], fields: CsvFieldKey[]): string {
  const headers = fields.map((k) => CSV_FIELD_OPTIONS.find((o) => o.key === k)?.label ?? k);
  const lines = [headers.map(escapeCsv).join(",")];
  for (const r of rows) {
    lines.push(fields.map((k) => escapeCsv(getCellValue(r, k))).join(","));
  }
  return lines.join("\n");
}

export async function downloadAuditCsv(orgId: number, fields?: CsvFieldKey[]): Promise<boolean> {
  const selectedFields = fields?.length ? fields : (["changed_at", "changed_by_name", "action", "group_name", "field_name", "old_value", "new_value"] as CsvFieldKey[]);

  try {
    const { data, error } = await supabase
      .from("admin_settings_audit")
      .select("*")
      .eq("organization_id", orgId)
      .order("changed_at", { ascending: false })
      .limit(5000);

    if (error || !data) {
      console.error("Failed to fetch audit entries for CSV:", error);
      return false;
    }

    // Enrich with names
    const uids = [...new Set(data.map((e) => e.changed_by).filter(Boolean))];
    let profileMap: Record<string, string> = {};
    if (uids.length > 0) {
      const profiles = await Promise.all(uids.map((uid) => ProfileService.getProfile(uid)));
      profileMap = Object.fromEntries(
        profiles.filter((result) => result.data).map((result) => [
          result.data!.id,
          result.data!.display_name || result.data!.full_name || "Admin",
        ])
      );
    }

    const enriched = data.map((e) => ({
      ...e,
      changed_by_name: profileMap[e.changed_by] || e.changed_by,
    })) as AuditEntry[];

    const csv = buildCsv(enriched, selectedFields);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `threshold-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch (e) {
    console.error("Failed to download audit CSV:", e);
    return false;
  }
}