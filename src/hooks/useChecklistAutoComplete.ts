import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const ROUTE_MAP: Record<string, string> = {
  "/studio/templates": "exploreTemplates",
  "/studio/campaigns": "createCampaign",
  "/studio/brand-config": "setupBrand",
  "/studio/assets": "uploadAssets",
};

export function useChecklistAutoComplete(userId: string | null, orgId: number | null) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!userId || !orgId) return;

    const matchedField = Object.entries(ROUTE_MAP).find(([route]) =>
      pathname === route || pathname.startsWith(route + "/")
    )?.[1];

    if (!matchedField) return;

    try {
      const key = `easel_org_checklist_${orgId}`;
      const raw = localStorage.getItem(key);
      const current = raw ? JSON.parse(raw) as Record<string, boolean> : {};
      if (current[matchedField]) return;
      localStorage.setItem(key, JSON.stringify({ ...current, [matchedField]: true }));
    } catch {
      // no-op
    }
  }, [pathname, userId, orgId]);
}
