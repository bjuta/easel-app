import { easelClient } from "./client";
import type { ApiResult, ApiListResult } from "./types";

export interface CMSSiteSettings {
  id: number;
  organization_id: number;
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
  id: number;
  organization_id: number;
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
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  category_id: number | null;
  status: string;
  featured_image: string | null;
  created_at: string;
  updated_at: string;
}

export interface CMSArticleCategory {
  id: number;
  name: string;
  slug: string;
  created_at: string;
}

export interface ContentCalendarEvent {
  id: number;
  organization_id: number;
  title: string;
  description: string | null;
  event_date: string;
  asset_id: number | null;
  status: string;
  created_at: string;
}

export interface BriefRequest {
  id: number;
  organization_id: number;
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

export const ContentService = {
  // === CMS Site Settings ===

  async getSiteSettings(
    orgId: number
  ): Promise<ApiResult<CMSSiteSettings>> {
    const { data } = await easelClient.list<CMSSiteSettings>(
      "cms_site_settings",
      { eq: { organization_id: orgId }, limit: 1 }
    );
    return { data: data[0] || null, error: null };
  },

  async updateSiteSettings(
    orgId: number,
    data: Partial<CMSSiteSettings>
  ): Promise<ApiResult<CMSSiteSettings>> {
    const { data: existing } = await easelClient.list<CMSSiteSettings>(
      "cms_site_settings",
      { eq: { organization_id: orgId }, limit: 1 }
    );

    if (existing[0]) {
      return easelClient.update<CMSSiteSettings>(
        "cms_site_settings",
        existing[0].id,
        data as Record<string, unknown>
      );
    }

    return easelClient.create<CMSSiteSettings>("cms_site_settings", {
      ...data,
      organization_id: orgId,
    });
  },

  // === CMS Pages ===

  async getPages(
    orgId: number
  ): Promise<ApiListResult<CMSPage>> {
    return easelClient.list<CMSPage>("cms_pages", {
      eq: { organization_id: orgId },
      orderColumn: "updated_at",
      orderAscending: false,
    });
  },

  async getPage(
    pageId: number
  ): Promise<ApiResult<CMSPage>> {
    return easelClient.get<CMSPage>("cms_pages", pageId);
  },

  async createPage(data: {
    organization_id: number;
    title: string;
    slug: string;
    content?: Record<string, unknown>;
  }): Promise<ApiResult<CMSPage>> {
    return easelClient.create<CMSPage>("cms_pages", {
      ...data,
      content: data.content || {},
      status: "draft",
    });
  },

  async updatePage(
    pageId: number,
    data: Partial<CMSPage>
  ): Promise<ApiResult<CMSPage>> {
    return easelClient.update<CMSPage>(
      "cms_pages",
      pageId,
      data as Record<string, unknown>
    );
  },

  async deletePage(pageId: number): Promise<ApiResult<null>> {
    return easelClient.delete("cms_pages", pageId);
  },

  // === CMS Articles ===

  async getArticles(
    categoryId?: number
  ): Promise<ApiListResult<CMSArticle>> {
    const eq: Record<string, string | number | boolean | null> = {
      status: "published",
    };
    if (categoryId) eq.category_id = categoryId;

    return easelClient.list<CMSArticle>("cms_articles", {
      eq,
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async getArticle(
    slug: string
  ): Promise<ApiResult<CMSArticle>> {
    const { data } = await easelClient.list<CMSArticle>("cms_articles", {
      eq: { slug, status: "published" },
      limit: 1,
    });
    return { data: data[0] || null, error: null };
  },

  async getArticleCategories(): Promise<ApiListResult<CMSArticleCategory>> {
    return easelClient.list<CMSArticleCategory>("cms_article_categories", {
      orderColumn: "name",
      orderAscending: true,
    });
  },

  // === Content Calendar ===

  async getCalendarEvents(
    orgId: number
  ): Promise<ApiListResult<ContentCalendarEvent>> {
    return easelClient.list<ContentCalendarEvent>(
      "studio_content_calendar_events",
      {
        eq: { organization_id: orgId },
        orderColumn: "event_date",
        orderAscending: true,
      }
    );
  },

  async createCalendarEvent(data: {
    organization_id: number;
    title: string;
    event_date: string;
    description?: string;
    asset_id?: number;
  }): Promise<ApiResult<ContentCalendarEvent>> {
    return easelClient.create<ContentCalendarEvent>(
      "studio_content_calendar_events",
      {
        ...data,
        description: data.description || null,
        asset_id: data.asset_id || null,
        status: "scheduled",
      }
    );
  },

  async updateCalendarEvent(
    id: number,
    data: Partial<ContentCalendarEvent>
  ): Promise<ApiResult<ContentCalendarEvent>> {
    return easelClient.update<ContentCalendarEvent>(
      "studio_content_calendar_events",
      id,
      data as Record<string, unknown>
    );
  },

  async deleteCalendarEvent(id: number): Promise<ApiResult<null>> {
    return easelClient.delete("studio_content_calendar_events", id);
  },

  // === Brief Requests ===

  async getBriefRequests(
    orgId: number
  ): Promise<ApiListResult<BriefRequest>> {
    return easelClient.list<BriefRequest>("studio_brief_requests", {
      eq: { organization_id: orgId },
      orderColumn: "created_at",
      orderAscending: false,
    });
  },

  async getBriefRequest(
    id: number
  ): Promise<ApiResult<BriefRequest>> {
    return easelClient.get<BriefRequest>("studio_brief_requests", id);
  },

  async createBriefRequest(data: {
    organization_id: number;
    title: string;
    description?: string;
    priority?: string;
    requested_formats?: string[];
    due_date?: string;
  }): Promise<ApiResult<BriefRequest>> {
    const uid = await easelClient.getCurrentUserId();
    return easelClient.create<BriefRequest>("studio_brief_requests", {
      ...data,
      requester_id: uid,
      priority: data.priority || "medium",
      requested_formats: data.requested_formats || [],
      due_date: data.due_date || null,
      status: "pending",
    });
  },

  async updateBriefRequest(
    id: number,
    data: Partial<BriefRequest>
  ): Promise<ApiResult<BriefRequest>> {
    return easelClient.update<BriefRequest>(
      "studio_brief_requests",
      id,
      data as Record<string, unknown>
    );
  },
};