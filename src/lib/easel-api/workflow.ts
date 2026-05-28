import { StudioSettingsService } from "./studio-settings";
import type { ApiListResult } from "./types";

export const WorkflowService = {
  async getRules(orgId: string | number): Promise<ApiListResult<Record<string, unknown>>> {
    const result = await StudioSettingsService.getWorkflowRules(orgId);
    return { ...result, data: (result.data || []) as unknown as Record<string, unknown>[] };
  },

  async getRule(ruleId: string | number, orgId?: string | number): Promise<{ data: Record<string, unknown> | null; error?: string | null }> {
    const result = orgId ? await this.getRules(orgId) : { data: [] as Record<string, unknown>[] };
    return { data: (result.data || []).find((rule) => String(rule.id) === String(ruleId)) || null, error: result.error };
  },
};
