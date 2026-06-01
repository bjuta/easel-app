import { apiFetch } from "./http";
import type { ApiListResult, ApiResult } from "./types";

const ADMIN_ENDPOINTS = {
  admin_library_versions: "/v1/admin/library-versions",
  admin_specimens: "/v1/admin/specimens",
  admin_library_atoms: "/v1/admin/library-atoms",
  admin_disciplines: "/v1/admin/disciplines",
  admin_matrix_rows: "/v1/admin/matrix-rows",
  admin_golden_set_runs: "/v1/admin/golden-set-runs",
  admin_notifications: "/v1/admin/notifications",
  admin_test_harness: "/v1/admin/test-harness",
  admin_test_reviews: "/v1/admin/test-reviews",
  admin_test_shadow_diffs: "/v1/admin/test-shadow-diffs",
  admin_rollout_phases: "/v1/admin/rollout-phases",
  admin_learning_loop: "/v1/admin/learning-loop",
} as const;

const ZERO_UUID = "00000000-0000-0000-0000-000000000000";

type AdminTable = keyof typeof ADMIN_ENDPOINTS;

type Primitive = string | number | boolean | null | undefined;

interface ListOptions {
  eq?: Record<string, Primitive>;
  orderColumn?: string;
  orderAscending?: boolean;
  limit?: number;
  offset?: number;
  search?: string;
}

function camelToSnakeKey(key: string): string {
  return key.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
}

function snakeToCamelKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());
}

function isValidOrganizationId(value: Primitive): value is string | number {
  if (value === null || value === undefined) return false;
  const normalized = String(value).trim();
  return (
    normalized.length > 0 &&
    normalized !== ZERO_UUID &&
    normalized !== "0" &&
    normalized !== "null" &&
    normalized !== "undefined"
  );
}

function cleanEq(eq?: Record<string, Primitive>): Record<string, Primitive> | undefined {
  if (!eq) return undefined;
  const next = { ...eq };
  const organizationId = next.organization_id ?? next.organizationId;

  if (organizationId !== undefined && !isValidOrganizationId(organizationId)) {
    delete next.organization_id;
    delete next.organizationId;
  }

  return next;
}

function toSnakeRecord<T>(value: T): T {
  if (Array.isArray(value)) return value.map(toSnakeRecord) as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
      camelToSnakeKey(key),
      toSnakeRecord(entry),
    ])
  ) as T;
}

function toCamelRecord<T>(value: T): T {
  if (Array.isArray(value)) return value.map(toCamelRecord) as T;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
      snakeToCamelKey(key),
      toCamelRecord(entry),
    ])
  ) as T;
}

function normalizeForApi(payload: Record<string, unknown>): Record<string, unknown> {
  return toCamelRecord(payload);
}

function normalizeFromApi<T>(payload: T): T {
  return toSnakeRecord(payload);
}

function getEndpoint(table: AdminTable): string {
  return ADMIN_ENDPOINTS[table];
}

function matchesEq(row: Record<string, unknown>, eq: Record<string, Primitive>): boolean {
  return Object.entries(eq).every(([key, expected]) => {
    if (expected === undefined) return true;
    const actual = row[key] ?? row[snakeToCamelKey(key)] ?? row[camelToSnakeKey(key)];
    if (expected === null) return actual === null || actual === undefined;
    return String(actual) === String(expected);
  });
}

function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  const aTime = typeof a === "string" ? Date.parse(a) : Number.NaN;
  const bTime = typeof b === "string" ? Date.parse(b) : Number.NaN;
  if (!Number.isNaN(aTime) && !Number.isNaN(bTime)) return aTime - bTime;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

export const AdminApiService = {
  async list<T>(
    table: AdminTable,
    options: ListOptions = {}
  ): Promise<ApiListResult<T>> {
    try {
      const params = new URLSearchParams();
      const eq = cleanEq(options.eq);

      if (options.limit) params.set("limit", String(options.limit));
      if (options.offset) params.set("offset", String(options.offset));
      if (options.search) params.set("search", options.search);

      const organizationId = eq?.organization_id ?? eq?.organizationId;
      if (isValidOrganizationId(organizationId)) {
        params.set("organizationId", String(organizationId));
      }

      const response = await apiFetch<ApiListResult<Record<string, unknown>>>(
        `${getEndpoint(table)}${params.toString() ? `?${params}` : ""}`
      );

      let rows = (response.data || []).map(normalizeFromApi) as T[];
      if (eq) {
        rows = rows.filter((row) => matchesEq(row as Record<string, unknown>, eq));
      }
      if (options.orderColumn) {
        const key = options.orderColumn;
        rows = [...rows].sort((a, b) => compareValues((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
        if (options.orderAscending === false) rows.reverse();
      }
      if (options.limit && response.data.length > options.limit) rows = rows.slice(0, options.limit);

      return { data: rows, error: response.error, count: rows.length };
    } catch (error) {
      return { data: [], error: error instanceof Error ? error.message : "Failed to load admin records", count: 0 };
    }
  },

  async create<T>(
    table: AdminTable,
    payload: Record<string, unknown>
  ): Promise<ApiResult<T>> {
    try {
      const response = await apiFetch<ApiResult<Record<string, unknown>>>(getEndpoint(table), {
        method: "POST",
        body: normalizeForApi(payload),
      });
      return { data: response.data ? (normalizeFromApi(response.data) as T) : null, error: response.error };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : "Failed to create admin record" };
    }
  },

  async createMany<T>(
    table: AdminTable,
    payloads: Record<string, unknown>[]
  ): Promise<ApiListResult<T>> {
    const data: T[] = [];
    for (const payload of payloads) {
      const result = await AdminApiService.create<T>(table, payload);
      if (result.error) return { data, error: result.error, count: data.length };
      if (result.data) data.push(result.data);
    }
    return { data, error: null, count: data.length };
  },

  async update<T>(
    table: AdminTable,
    id: string | number,
    payload: Record<string, unknown>
  ): Promise<ApiResult<T>> {
    try {
      const response = await apiFetch<ApiResult<Record<string, unknown>>>(
        `${getEndpoint(table)}/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: normalizeForApi(payload) }
      );
      return { data: response.data ? (normalizeFromApi(response.data) as T) : null, error: response.error };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : "Failed to update admin record" };
    }
  },

  async delete(table: AdminTable, id: string | number): Promise<ApiResult<null>> {
    try {
      await apiFetch(`${getEndpoint(table)}/${encodeURIComponent(String(id))}`, { method: "DELETE" });
      return { data: null, error: null };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : "Failed to delete admin record" };
    }
  },
};


export const AdminService = AdminApiService;
export type AdminSettings = Record<string, unknown>;
export type AdminRolloutPhase = Record<string, unknown>;
export type AdminLearningLoop = Record<string, unknown>;
export type AdminLibraryVersion = Record<string, unknown>;
