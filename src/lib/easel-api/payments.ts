import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";

export interface PaymentProvider {
  id: number;
  organization_id: number | null;
  provider: string;
  is_enabled: boolean;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export const PaymentService = {
  async getPaymentProviders(
    orgId?: number
  ): Promise<ApiListResult<PaymentProvider>> {
    const eq: Record<string, string | number | boolean | null> = {};
    if (orgId) eq.organization_id = orgId;

    return easelClient.list<PaymentProvider>("payment_providers", { eq });
  },

  async toggleProvider(
    id: number,
    isEnabled: boolean
  ): Promise<ApiResult<PaymentProvider>> {
    return easelClient.update<PaymentProvider>("payment_providers", id, {
      is_enabled: isEnabled,
    });
  },

  async updateProviderConfig(
    id: number,
    config: Record<string, unknown>
  ): Promise<ApiResult<PaymentProvider>> {
    return easelClient.update<PaymentProvider>("payment_providers", id, {
      config,
    });
  },
};