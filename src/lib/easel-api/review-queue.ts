import { easelClient } from "./client";
import { easelApiConfig } from "./config";
import { apiFetch } from "./http";
import type { ReviewStatus, ApiResult, ApiListResult } from "./types";

export const ReviewQueueService = {
  // === Review Queue ===

  async getReviewQueue(
    orgId: number,
    status?: ReviewStatus
  ): Promise<ApiListResult<Record<string, unknown>>> {
    if (easelApiConfig.isReviewQueueHttp) {
      const params = new URLSearchParams({ organizationId: String(orgId) });
      if (status) {
        params.set("status", status);
      }

      try {
        return await apiFetch<ApiListResult<Record<string, unknown>>>(
          `/v1/review-queue?${params.toString()}`
        );
      } catch {
        return { data: [], error: "Could not load review queue.", count: 0 };
      }
    }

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
    if (easelApiConfig.isReviewQueueHttp) {
      try {
        return await apiFetch<ApiResult<Record<string, unknown>>>(
          `/v1/review-queue/${requestId}`
        );
      } catch {
        return { data: null, error: "Could not load review item." };
      }
    }

    return easelClient.get("studio_approval_requests", requestId);
  },

  async approveArtwork(
    requestId: number,
    assetId: number,
    reviewerId: string
  ): Promise<ApiResult<Record<string, unknown>>> {
    if (easelApiConfig.isReviewQueueHttp) {
      try {
        return await apiFetch<ApiResult<Record<string, unknown>>>(
          `/v1/review-queue/${requestId}/approve`,
          {
            method: "POST",
            body: { assetId, reviewerId },
          }
        );
      } catch {
        return { data: null, error: "Could not approve review item." };
      }
    }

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
    if (easelApiConfig.isReviewQueueHttp) {
      try {
        return await apiFetch<ApiResult<Record<string, unknown>>>(
          `/v1/review-queue/${requestId}/reject`,
          {
            method: "POST",
            body: { assetId, reason, reviewerId },
          }
        );
      } catch {
        return { data: null, error: "Could not reject review item." };
      }
    }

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
    if (easelApiConfig.isReviewQueueHttp) {
      try {
        return await apiFetch<ApiResult<Record<string, unknown>>>(
          `/v1/review-queue/${requestId}/request-revision`,
          {
            method: "POST",
            body: { assetId, reason: revisionNotes, notes: revisionNotes, reviewerId },
          }
        );
      } catch {
        return { data: null, error: "Could not request revision." };
      }
    }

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
    if (easelApiConfig.isReviewQueueHttp) {
      try {
        return await apiFetch<ApiListResult<Record<string, unknown>>>(
          `/v1/review-queue/${requestId}/comments`
        );
      } catch {
        return { data: [], error: "Could not load review comments.", count: 0 };
      }
    }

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
    if (easelApiConfig.isReviewQueueHttp) {
      try {
        return await apiFetch<ApiResult<Record<string, unknown>>>(
          `/v1/review-queue/${requestId}/comments`,
          {
            method: "POST",
            body: { authorId: userId, body },
          }
        );
      } catch {
        return { data: null, error: "Could not save review comment." };
      }
    }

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
