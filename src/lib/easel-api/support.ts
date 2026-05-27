import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";

export interface SupportTicket {
  id: number;
  organization_id: number | null;
  user_id: string | null;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

export interface AvoidedTicket {
  id: number;
  organization_id: number | null;
  query_text: string;
  suggested_answer: string;
  was_helpful: boolean;
  created_at: string;
}

export const SupportService = {
  // === Support Tickets ===

  async getTickets(
    orgId?: number
  ): Promise<ApiListResult<SupportTicket>> {
    const eq: Record<string, string | number | boolean | null> = {};
    if (orgId) eq.organization_id = orgId;

    return easelClient.list<SupportTicket>("support_tickets", {
      eq,
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async getTicket(
    id: number
  ): Promise<ApiResult<SupportTicket>> {
    return easelClient.get<SupportTicket>("support_tickets", id);
  },

  async createTicket(data: {
    organization_id?: number;
    subject: string;
    description: string;
    priority?: string;
    category?: string;
  }): Promise<ApiResult<SupportTicket>> {
    const uid = await easelClient.getCurrentUserId();
    return easelClient.create<SupportTicket>("support_tickets", {
      ...data,
      user_id: uid,
      organization_id: data.organization_id || null,
      priority: data.priority || "medium",
      category: data.category || null,
      status: "open",
    });
  },

  async updateTicket(
    id: number,
    data: Partial<SupportTicket>
  ): Promise<ApiResult<SupportTicket>> {
    return easelClient.update<SupportTicket>(
      "support_tickets",
      id,
      data as Record<string, unknown>
    );
  },

  // === Avoided Tickets (AI-deflected) ===

  async getAvoidedTickets(
    orgId?: number
  ): Promise<ApiListResult<AvoidedTicket>> {
    const eq: Record<string, string | number | boolean | null> = {};
    if (orgId) eq.organization_id = orgId;

    return easelClient.list<AvoidedTicket>("support_avoided_tickets", {
      eq,
      orderColumn: "created_at",
      orderAscending: false,
    });
  },
};