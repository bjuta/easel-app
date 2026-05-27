import { easelClient } from "./client";
import type { ReviewStatus, ApiResult, ApiListResult } from "./types";

export const ReviewQueueService = {
  // === Review Queue ===

  async getReviewQueue(
    orgId: number,
    status?: ReviewStatus
  ): Promise<ApiListResult<Record<string, unknown>>> {
    const eq: Record<string, string | number | boolean | null> = {
      organization_id: orgId,
    };
    if (status) eq.status = status;

    return easelClient.list("studio_approval_requests", {
      eq,
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async getReviewItem(
    requestId: number
  ): Promise<ApiResult<Record<string, unknown>>> {
    return easelClient.get("studio_approval_requests", requestId);
  },

  async approveArtwork(
    requestId: number,
    assetId: number,
    reviewerId: string
  ): Promise<ApiResult<Record<string, unknown>>> {
    await easelClient.update("studio_approval_requests", requestId, {
      status: "approved",
      reviewer_id: reviewerId,
    });

    return easelClient.update("studio_assets", assetId, {
      pipeline_stage: "approved",
      approval_status: "approved",
    });
  },

  async rejectArtwork(
    requestId: number,
    assetId: number,
    reason: string,
    reviewerId: string
  ): Promise<ApiResult<Record<string, unknown>>> {
    await easelClient.update("studio_approval_requests", requestId, {
      status: "rejected",
      notes: reason,
      reviewer_id: reviewerId,
    });

    return easelClient.update("studio_assets", assetId, {
      approval_status: "rejected",
      rejection_reason: reason,
    });
  },

  async requestRevision(
    requestId: number,
    assetId: number,
    revisionNotes: string,
    reviewerId: string
  ): Promise<ApiResult<Record<string, unknown>>> {
    await easelClient.update("studio_approval_requests", requestId, {
      status: "needs_revision",
      notes: revisionNotes,
      reviewer_id: reviewerId,
    });

    return easelClient.update("studio_assets", assetId, {
      approval_status: "needs_revision",
      review_notes: revisionNotes,
    });
  },

  // === Review Comments ===

  async getComments(
    requestId: number
  ): Promise<ApiListResult<Record<string, unknown>>> {
    return easelClient.list("studio_approval_comments", {
      eq: { request_id: requestId },
      orderColumn: "created_at",
      orderAscending: true,
    });
  },

  async addComment(
    requestId: number,
    userId: string,
    body: string
  ): Promise<ApiResult<Record<string, unknown>>> {
    return easelClient.create("studio_approval_comments", {
      request_id: requestId,
      user_id: userId,
      body,
    });
  },

  // === Rejection Reasons (pre-defined, from brief) ===

  getRejectionReasons(): string[] {
    return [
      "Wrong tone",
      "Off-brand",
      "Weak hierarchy",
      "Poor CTA",
      "Too much text",
      "Wrong design school",
      "Bad image crop",
      "Wrong logo use",
      "Weak campaign fit",
      "Export issue",
      "Not premium enough",
      "Too generic",
    ];
  },

  // === Review Stats ===

  async getReviewStats(
    orgId: number
  ): Promise<ApiResult<Record<string, number>>> {
    const { data } = await easelClient.list<{ status: string }>(
      "studio_approval_requests",
      { eq: { organization_id: orgId } }
    );

    const stats: Record<string, number> = {
      pending: 0,
      approved: 0,
      rejected: 0,
      needs_revision: 0,
      total: data.length,
    };

    for (const item of data) {
      if (stats[item.status] !== undefined) {
        stats[item.status] += 1;
      }
    }

    return { data: stats, error: null };
  },
};