import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";

export interface Discipline {
  id: number;
  name: string;
  description: string | null;
  status: string;
  weight_config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface MatrixRow {
  id: number;
  discipline_id: number;
  row_key: string;
  values: Record<string, unknown>;
  created_at: string;
}

export interface TestShadowDiff {
  id: number;
  test_type: string;
  expected: Record<string, unknown>;
  actual: Record<string, unknown>;
  diff: Record<string, unknown>;
  status: string;
  created_at: string;
}

export const DisciplineService = {
  // === Disciplines ===

  async getDisciplines(): Promise<ApiListResult<Discipline>> {
    return easelClient.list<Discipline>("admin_disciplines", {
      orderColumn: "name",
      orderAscending: true,
    });
  },

  async getDiscipline(
    id: number
  ): Promise<ApiResult<Discipline>> {
    return easelClient.get<Discipline>("admin_disciplines", id);
  },

  async updateDiscipline(
    id: number,
    data: Partial<Discipline>
  ): Promise<ApiResult<Discipline>> {
    return easelClient.update<Discipline>(
      "admin_disciplines",
      id,
      data as Record<string, unknown>
    );
  },

  // === Matrix Rows ===

  async getMatrixRows(
    disciplineId: number
  ): Promise<ApiListResult<MatrixRow>> {
    return easelClient.list<MatrixRow>("admin_matrix_rows", {
      eq: { discipline_id: disciplineId },
      orderColumn: "row_key",
      orderAscending: true,
    });
  },

  async updateMatrixRow(
    id: number,
    values: Record<string, unknown>
  ): Promise<ApiResult<MatrixRow>> {
    return easelClient.update<MatrixRow>("admin_matrix_rows", id, {
      values,
    });
  },

  // === Shadow Diffs ===

  async getShadowDiffs(): Promise<ApiListResult<TestShadowDiff>> {
    return easelClient.list<TestShadowDiff>("admin_test_shadow_diffs", {
      orderColumn: "created_at",
      orderAscending: false,
      limit: 50,
    });
  },
};