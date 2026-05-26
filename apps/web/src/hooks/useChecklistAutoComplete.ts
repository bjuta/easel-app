import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/lib/supabase";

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

    supabase
      .from("studio_onboarding_checklists")
      .select(matchedField)
      .eq("user_id", userId)
      .eq("organization_id", orgId)
      .maybeSingle()
      .then(({ data }) => {
        if (data && data[matchedField] === true) return;
        supabase
          .from("studio_onboarding_checklists")
          .upsert(
            {
              user_id: userId,
              organization_id: orgId,
              [matchedField]: true,
            },
            { onConflict: "user_id,organization_id" }
          );
      });
  }, [pathname, userId, orgId]);
}