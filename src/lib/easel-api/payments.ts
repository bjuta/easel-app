import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

export interface PaymentProvider {
  id: string | number;
  organization_id: string | number | null;
  provider: string;
  is_enabled: boolean;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const PaymentService = {
  async getPaymentProviders(
    orgId?: string | number
  ): Promise<ApiListResult<PaymentProvider>> {
    try {
      const qs = orgId ? `?organizationId=${encodeURIComponent(String(orgId))}` : "";
      return await apiFetch<ApiListResult<PaymentProvider>>(`/v1/payment-providers${qs}`);
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async toggleProvider(
    id: string | number,
    isEnabled: boolean
  ): Promise<ApiResult<PaymentProvider>> {
    try {
      return await apiFetch<ApiResult<PaymentProvider>>(
        `/v1/payment-providers/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { is_enabled: isEnabled } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateProviderConfig(
    id: string | number,
    config: Record<string, unknown>
  ): Promise<ApiResult<PaymentProvider>> {
    try {
      return await apiFetch<ApiResult<PaymentProvider>>(
        `/v1/payment-providers/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: { config } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};