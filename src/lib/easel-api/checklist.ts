import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";

export interface OnboardingChecklistItem {
  id: number;
  organization_id: number;
  item_key: string;
  label: string;
  completed: boolean;
  completed_by: string | null;
  completed_at: string | null;
  created_at: string;
}

export const ChecklistService = {
  async getChecklistItems(
    orgId: number
  ): Promise<ApiListResult<OnboardingChecklistItem>> {
    return easelClient.list<OnboardingChecklistItem>(
      "studio_onboarding_checklists",
      {
        eq: { organization_id: orgId },
        orderColumn: "created_at",
        orderAscending: true,
      }
    );
  },

  async completeChecklistItem(
    itemId: number
  ): Promise<ApiResult<OnboardingChecklistItem>> {
    const uid = await easelClient.getCurrentUserId();
    return easelClient.update<OnboardingChecklistItem>(
      "studio_onboarding_checklists",
      itemId,
      {
        completed: true,
        completed_by: uid,
        completed_at: new Date().toISOString(),
      }
    );
  },
};