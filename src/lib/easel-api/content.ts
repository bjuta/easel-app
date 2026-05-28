import { apiFetch } from "./http";
import type { ApiResult, ApiListResult } from "./types";

export interface CMSSiteSettings {
  id: string | number;
  organization_id: string | number;
  site_name: string;
  site_description: string | null;
  primary_color: string | null;
  logo_url: string | null;
  favicon_url: string | null;
  custom_css: string | null;
  created_at: string;
  updated_at: string;
}

export interface CMSPage {
  id: string | number;
  organization_id: string | number;
  title: string;
  slug: string;
  content: Record<string, unknown>;
  status: string;
  meta_title: string | null;
  meta_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CMSArticle {
  id: string | number;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  category_id: string | number | null;
  status: string;
  featured_image: string | null;
  created_at: string;
  updated_at: string;
}

export interface CMSArticleCategory {
  id: string | number;
  name: string;
  slug: string;
  created_at: string;
}

export interface ContentCalendarEvent {
  id: string | number;
  organization_id: string | number;
  title: string;
  description: string | null;
  event_date: string;
  asset_id: string | number | null;
  status: string;
  created_at: string;
}

export interface BriefRequest {
  id: string | number;
  organization_id: string | number;
  requester_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  requested_formats: string[] | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : "Network request failed";
}

export const ContentService = {
  // === CMS Site Settings ===

  async getSiteSettings(
    orgId: string | number
  ): Promise<ApiResult<CMSSiteSettings>> {
    try {
      const result = await apiFetch<ApiListResult<CMSSiteSettings>>(
        `/v1/cms/site-settings?organizationId=${encodeURIComponent(String(orgId))}`
      );
      return { data: result.data?.[0] || null, error: result.error };
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateSiteSettings(
    orgId: string | number,
    data: Partial<CMSSiteSettings>
  ): Promise<ApiResult<CMSSiteSettings>> {
    try {
      const result = await apiFetch<ApiListResult<CMSSiteSettings>>(
        `/v1/cms/site-settings?organizationId=${encodeURIComponent(String(orgId))}`
      );
      const existing = result.data?.[0];
      if (existing) {
        return await apiFetch<ApiResult<CMSSiteSettings>>(
          `/v1/cms/site-settings/${encodeURIComponent(String(existing.id))}`,
          { method: "PATCH", body: data }
        );
      }
      return await apiFetch<ApiResult<CMSSiteSettings>>(
        "/v1/cms/site-settings",
        { method: "POST", body: { ...data, organization_id: orgId } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === CMS Pages ===

  async getPages(
    orgId: string | number
  ): Promise<ApiListResult<CMSPage>> {
    try {
      return await apiFetch<ApiListResult<CMSPage>>(
        `/v1/cms/pages?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getPage(
    pageId: string | number
  ): Promise<ApiResult<CMSPage>> {
    try {
      return await apiFetch<ApiResult<CMSPage>>(
        `/v1/cms/pages/${encodeURIComponent(String(pageId))}`
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createPage(data: {
    organization_id: string | number;
    title: string;
    slug: string;
    content?: Record<string, unknown>;
  }): Promise<ApiResult<CMSPage>> {
    try {
      return await apiFetch<ApiResult<CMSPage>>(
        "/v1/cms/pages",
        { method: "POST", body: { ...data, content: data.content || {}, status: "draft" } }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updatePage(
    pageId: string | number,
    data: Partial<CMSPage>
  ): Promise<ApiResult<CMSPage>> {
    try {
      return await apiFetch<ApiResult<CMSPage>>(
        `/v1/cms/pages/${encodeURIComponent(String(pageId))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deletePage(pageId: string | number): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/cms/pages/${encodeURIComponent(String(pageId))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === CMS Articles ===

  async getArticles(
    categoryId?: string | number
  ): Promise<ApiListResult<CMSArticle>> {
    try {
      const qs = new URLSearchParams();
      qs.append("status", "published");
      if (categoryId) qs.append("category_id", String(categoryId));
      return await apiFetch<ApiListResult<CMSArticle>>(
        `/v1/cms/articles?${qs.toString()}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getArticle(
    slug: string
  ): Promise<ApiResult<CMSArticle>> {
    try {
      const result = await apiFetch<ApiListResult<CMSArticle>>(
        `/v1/cms/articles?slug=${encodeURIComponent(slug)}&status=published`
      );
      return { data: result.data?.[0] || null, error: result.error };
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async getArticleCategories(): Promise<ApiListResult<CMSArticleCategory>> {
    try {
      return await apiFetch<ApiListResult<CMSArticleCategory>>("/v1/cms/article-categories");
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  // === Content Calendar ===

  async getCalendarEvents(
    orgId: string | number
  ): Promise<ApiListResult<ContentCalendarEvent>> {
    try {
      return await apiFetch<ApiListResult<ContentCalendarEvent>>(
        `/v1/content-calendar-events?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async createCalendarEvent(data: {
    organization_id: string | number;
    title: string;
    event_date: string;
    description?: string;
    asset_id?: string | number;
  }): Promise<ApiResult<ContentCalendarEvent>> {
    try {
      return await apiFetch<ApiResult<ContentCalendarEvent>>(
        "/v1/content-calendar-events",
        {
          method: "POST",
          body: {
            ...data,
            description: data.description || null,
            asset_id: data.asset_id || null,
            status: "scheduled",
          },
        }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateCalendarEvent(
    id: string | number,
    data: Partial<ContentCalendarEvent>
  ): Promise<ApiResult<ContentCalendarEvent>> {
    try {
      return await apiFetch<ApiResult<ContentCalendarEvent>>(
        `/v1/content-calendar-events/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async deleteCalendarEvent(id: string | number): Promise<ApiResult<null>> {
    try {
      return await apiFetch<ApiResult<null>>(
        `/v1/content-calendar-events/${encodeURIComponent(String(id))}`,
        { method: "DELETE" }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  // === Brief Requests ===

  async getBriefRequests(
    orgId: string | number
  ): Promise<ApiListResult<BriefRequest>> {
    try {
      return await apiFetch<ApiListResult<BriefRequest>>(
        `/v1/brief-requests?organizationId=${encodeURIComponent(String(orgId))}`
      );
    } catch (err) {
      return { data: [], error: safeError(err) };
    }
  },

  async getBriefRequest(
    id: string | number
  ): Promise<ApiResult<BriefRequest>> {
    try {
      return await apiFetch<ApiResult<BriefRequest>>(
        `/v1/brief-requests/${encodeURIComponent(String(id))}`
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async createBriefRequest(data: {
    organization_id: string | number;
    title: string;
    description?: string;
    priority?: string;
    requested_formats?: string[];
    due_date?: string;
  }): Promise<ApiResult<BriefRequest>> {
    try {
      return await apiFetch<ApiResult<BriefRequest>>(
        "/v1/brief-requests",
        {
          method: "POST",
          body: {
            ...data,
            priority: data.priority || "medium",
            requested_formats: data.requested_formats || [],
            due_date: data.due_date || null,
            status: "pending",
          },
        }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },

  async updateBriefRequest(
    id: string | number,
    data: Partial<BriefRequest>
  ): Promise<ApiResult<BriefRequest>> {
    try {
      return await apiFetch<ApiResult<BriefRequest>>(
        `/v1/brief-requests/${encodeURIComponent(String(id))}`,
        { method: "PATCH", body: data }
      );
    } catch (err) {
      return { data: null, error: safeError(err) };
    }
  },
};