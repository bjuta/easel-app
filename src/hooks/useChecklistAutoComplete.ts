import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { easelClient } from "@/lib/easel-api";

/**
 * Maps studio page paths to onboarding checklist DB fields.
 * Visiting a page auto-completes the corresponding checklist step
 * for the currently active organization.
 */
const ROUTE_MAP: Record<string, string> = {
  "/studio/templates": "explore_templates",
  "/studio/campaigns": "create_campaign",
  "/studio/brand-config": "setup_brand",
  "/studio/assets": "upload_assets",
};

export function useChecklistAutoComplete(userId: string | null, orgId: number | null) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!userId || !orgId) return;

    const matchedField = Object.entries(ROUTE_MAP).find(([route]) =>
      pathname === route || pathname.startsWith(route + "/")
    )?.[1];

    if (!matchedField) return;

    (async () => {
      const { data: existingData } = await easelClient.list<Record<string, unknown>>(
        "studio_onboarding_checklists",
        { eq: { user_id: userId, organization_id: orgId }, limit: 1 }
      );

      if (existingData[0] && existingData[0][matchedField] === true) return;

      // Upsert: try update first, then create
      if (existingData[0]) {
        await easelClient.update("studio_onboarding_checklists", existingData[0].id as number, {
          [matchedField]: true,
        });
      } else {
        await easelClient.create("studio_onboarding_checklists", {
          user_id: userId,
          organization_id: orgId,
          [matchedField]: true,
        });
      }
    })();
  }, [pathname, userId, orgId]);
}