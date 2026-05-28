import { useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { AdminApiService } from "@/lib/easel-api/admin";
import { VERSION_PREFIX, VERSION_ID_PREFIX } from "../../config/adminConstants";

export interface MatrixRow {
  discipline: string;
  axis: string;
  value: string;
  weight: number;
  source: string;
  confidence: number;
}

export interface MatrixDiffResult {
  added: MatrixRow[];
  removed: MatrixRow[];
  changed: Array<{
    key: string;
    discipline: string;
    axis: string;
    value: string;
    oldWeight: number;
    newWeight: number;
    oldConfidence: number;
    newConfidence: number;
    weightDelta: number;
    confidenceDelta: number;
  }>;
  unchanged: number;
  previousVersionName: string | null;
  previousVersionId: string | null;
}

export interface RatifyResult {
  success: boolean;
  newVersionId: string | null;
  newVersionName: string | null;
  error: string | null;
}

function rowKey(row: MatrixRow): string {
  return `${row.discipline}|${row.axis}|${row.value}`;
}

export function useMatrixRatification(orgId: number | null) {
  const [ratifying, setRatifying] = useState(false);
  const [ratifyError, setRatifyError] = useState<string | null>(null);

  const computeDiff = useCallback(
    async (currentRows: MatrixRow[]): Promise<MatrixDiffResult> => {
      if (!orgId) {
        return {
          added: currentRows,
          removed: [],
          changed: [],
          unchanged: 0,
          previousVersionName: null,
          previousVersionId: null,
        };
      }

      const { data: versions } = await AdminApiService.list<Record<string, unknown>>("admin_library_versions", {
        eq: { organization_id: orgId, status: "active" },
        orderColumn: "published_at",
        orderAscending: false,
        limit: 1,
      });

      const prev = versions?.[0] || null;
      const prevRows: MatrixRow[] = (prev?.matrix_snapshot as MatrixRow[]) || [];
      const prevMap = new Map<string, MatrixRow>();
      prevRows.forEach((r) => prevMap.set(rowKey(r), r));

      const currentMap = new Map<string, MatrixRow>();
      currentRows.forEach((r) => currentMap.set(rowKey(r), r));

      const added: MatrixRow[] = [];
      const removed: MatrixRow[] = [];
      const changed: MatrixDiffResult["changed"] = [];
      let unchanged = 0;

      for (const row of currentRows) {
        const key = rowKey(row);
        const prevRow = prevMap.get(key);
        if (!prevRow) {
          added.push(row);
        } else if (
          Math.abs(prevRow.weight - row.weight) > 0.001 ||
          Math.abs(prevRow.confidence - row.confidence) > 0.001
        ) {
          changed.push({
            key,
            discipline: row.discipline,
            axis: row.axis,
            value: row.value,
            oldWeight: prevRow.weight,
            newWeight: row.weight,
            oldConfidence: prevRow.confidence,
            newConfidence: row.confidence,
            weightDelta: row.weight - prevRow.weight,
            confidenceDelta: row.confidence - prevRow.confidence,
          });
        } else {
          unchanged += 1;
        }
      }

      for (const row of prevRows) {
        if (!currentMap.has(rowKey(row))) {
          removed.push(row);
        }
      }

      return {
        added,
        removed,
        changed,
        unchanged,
        previousVersionName: prev?.name ? String(prev.name) : null,
        previousVersionId: prev?.id ? String(prev.id) : null,
      };
    },
    [orgId]
  );

  const ratify = useCallback(
    async (currentRows: MatrixRow[], note?: string): Promise<RatifyResult> => {
      if (!orgId) {
        return { success: false, newVersionId: null, newVersionName: null, error: "No organization" };
      }

      setRatifying(true);
      setRatifyError(null);

      try {
        // Resolve actual user ID from auth session
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const actorId = session?.user?.id || "system";

        // 1. Fetch last active version for naming
        const { data: versions } = await AdminApiService.list<Record<string, unknown>>("admin_library_versions", {
          eq: { organization_id: orgId },
          orderColumn: "published_at",
          orderAscending: false,
        });
        const previousVersions = versions.filter((version) => ["active", "archived"].includes(String(version.status)));

        const lastVersion = previousVersions?.[0];
        let nextMajor = 1;
        let nextMinor = 0;
        if (lastVersion?.name) {
          const match = String(lastVersion.name).match(/v(\d+)\.(\d+)/);
          if (match) {
            nextMajor = parseInt(match[1], 10);
            nextMinor = parseInt(match[2], 10) + 1;
          }
        }
        const versionName = `${VERSION_PREFIX}${nextMajor}.${nextMinor}`;
        const versionId = `${VERSION_ID_PREFIX}${nextMajor}.${nextMinor}`;

        // 2. Get current atom stats for this org
        const { data: atomsData } = await AdminApiService.list<Record<string, unknown>>("admin_library_atoms", {
          eq: { organization_id: orgId },
        });

        const atoms = atomsData || [];
        const atomCount = atoms.length;
        const counterCount = atoms.filter((a) => a.role === "counter_example").length;

        // 3. Archive previous active
        const { data: activeVersions } = await AdminApiService.list<Record<string, unknown>>("admin_library_versions", {
          eq: { organization_id: orgId, status: "active" },
        });

        if (activeVersions && activeVersions.length > 0) {
          for (const v of activeVersions) {
            await AdminApiService.update("admin_library_versions", String(v.id), { status: "archived" });
          }
        }

        // 4. Insert new version
        const disciplines = Array.from(new Set(currentRows.map((r) => r.discipline)));
        const { error: insertErr } = await AdminApiService.create("admin_library_versions", {
          id: versionId,
          name: versionName,
          status: "active",
          atom_count: atomCount,
          specimen_count: 0,
          counter_example_count: counterCount,
          disciplines,
          matrix_snapshot: currentRows as unknown as Record<string, unknown>,
          created_by: actorId,
          published_at: new Date().toISOString(),
          organization_id: orgId,
        });

        if (insertErr) {
          throw new Error(insertErr);
        }

        // 5. Copy atoms from previous version to new version + promote unversioned atoms
        const prevVersionId = lastVersion?.id;
        if (prevVersionId) {
          const { data: prevAtoms } = await AdminApiService.list<Record<string, unknown>>("admin_library_atoms", {
            eq: { organization_id: orgId, version_id: String(prevVersionId) },
          });

          if (prevAtoms && prevAtoms.length > 0) {
            const newAtoms = prevAtoms.map((atom) => ({
              ...atom,
              id: undefined,
              version_id: versionId,
              created_at: undefined,
            }));
            await AdminApiService.createMany("admin_library_atoms", newAtoms);
          }
        }

        // Also promote any unversioned atoms (version_id IS NULL)
        const { data: unversionedAtoms } = await AdminApiService.list<Record<string, unknown>>("admin_library_atoms", {
          eq: { organization_id: orgId, version_id: null },
        });

        if (unversionedAtoms && unversionedAtoms.length > 0) {
          const promotedAtoms = unversionedAtoms.map((atom) => ({
            ...atom,
            id: undefined,
            version_id: versionId,
            created_at: undefined,
          }));
          await AdminApiService.createMany("admin_library_atoms", promotedAtoms);
        }

        setRatifying(false);
        return { success: true, newVersionId: versionId, newVersionName: versionName, error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Ratification failed";
        setRatifyError(msg);
        setRatifying(false);
        return { success: false, newVersionId: null, newVersionName: null, error: msg };
      }
    },
    [orgId]
  );

  return { computeDiff, ratify, ratifying, ratifyError };
}