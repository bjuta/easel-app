import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { easelClient } from "@/lib/easel-api";
import { OrganizationService, ContentService } from "@/lib/easel-api";
import { apiFetch } from "@/lib/easel-api/http";

export interface BrandConfig {
  brand_name: string;
  primary_color: string;
  secondary_color: string;
  text_dark: string;
  text_light: string;
  bg_paper: string;
  bg_dark: string;
  text_muted: string;
  border_light: string;
  bg_accent: string;
  font_primary: string;
  font_secondary: string;
  font_url_primary: string | null;
  font_url_secondary: string | null;
  logo_url_light: string | null;
  logo_url_dark: string | null;
}

export interface Organization {
  id: number;
  name: string;
  role: string;
}

const DEFAULT_CONFIG: BrandConfig = {
  brand_name: "Easel",
  primary_color: "#c45d3a",
  secondary_color: "#2a1810",
  text_dark: "#2a1810",
  text_light: "#ffffff",
  bg_paper: "#fcfcfa",
  bg_dark: "#1e1814",
  text_muted: "#8a7e72",
  border_light: "#eceae6",
  bg_accent: "#2a1810",
  font_primary: "Inter",
  font_secondary: "EB Garamond",
  font_url_primary: null,
  font_url_secondary: null,
  logo_url_light: "https://storage.readdy-site.link/project_files/a3023a7d-3391-4071-be29-826882582584/56bb4682-7b95-4cf7-8fc1-32181406b6d8_Easel-Logo_Light-mode.svg?v=7a83fecd20c73115564df2e8502116c6",
  logo_url_dark: "https://storage.readdy-site.link/project_files/a3023a7d-3391-4071-be29-826882582584/9fa74af9-7f47-47a8-a23c-9a97d55fe21e_Easel-Logo_Dark-Mode.svg?v=bfc05640db675f9bddf42a203bd7310b",
};

export const DEFAULT_LOGO_LIGHT =
  "https://storage.readdy-site.link/project_files/a3023a7d-3391-4071-be29-826882582584/56bb4682-7b95-4cf7-8fc1-32181406b6d8_Easel-Logo_Light-mode.svg?v=7a83fecd20c73115564df2e8502116c6";
export const DEFAULT_LOGO_DARK =
  "https://storage.readdy-site.link/project_files/a3023a7d-3391-4071-be29-826882582584/9fa74af9-7f47-47a8-a23c-9a97d55fe21e_Easel-Logo_Dark-Mode.svg?v=bfc05640db675f9bddf42a203bd7310b";
export const DEFAULT_LOGO_ICON =
  "https://storage.readdy-site.link/project_files/a3023a7d-3391-4071-be29-826882582584/8d270e27-d803-4049-8f9e-b3879b8da06b_Easel-Icon.svg?v=0d0ddeb7971bb3a43b016ba2c7ad794b";
export const DEFAULT_LOGO_MINT =
  "https://storage.readdy-site.link/project_files/a3023a7d-3391-4071-be29-826882582584/cca6a240-f5af-49b0-9035-5004290c3c0a_Easel-on-Mint.svg?v=cf4e6bb0e2f8576e1d33d73921f3eec2";

interface BrandConfigContextValue {
  config: BrandConfig;
  isLoading: boolean;
  organizationId: number | null;
  organizations: Organization[];
  setActiveOrganization: (id: number | string) => void;
  refresh: () => void;
  refreshOrgs: () => Promise<void>;
  seedOrganization: (org: { id: number | string; name: string; role?: string }) => void;
  getLogoLight: () => string;
  getLogoDark: () => string;
  user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null;
}

const BrandConfigContext = createContext<BrandConfigContextValue>({
  config: DEFAULT_CONFIG,
  isLoading: true,
  organizationId: null,
  organizations: [],
  setActiveOrganization: () => {},
  refresh: () => {},
  refreshOrgs: async () => {},
  seedOrganization: () => {},
  getLogoLight: () => DEFAULT_LOGO_LIGHT,
  getLogoDark: () => DEFAULT_LOGO_DARK,
  user: null,
});

export function BrandConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<BrandConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<number | null>(null);
  const [user, setUser] = useState<BrandConfigContextValue["user"]>(null);

  const orgsLoadingRef = useRef(false);

  const loadOrgs = useCallback(async () => {
    if (orgsLoadingRef.current) return;
    orgsLoadingRef.current = true;
    try {
      const currentUser = await easelClient.getCurrentUser();
      setUser(currentUser ? { id: currentUser.id, email: currentUser.email || undefined, user_metadata: currentUser.user_metadata } : null);
      if (!currentUser) {
        setOrganizations([]);
        setActiveOrgId(null);
        return;
      }

      // Organizations are HTTP-only — use OrganizationService, not Supabase
      const { data: orgsData, error: orgsError } = await OrganizationService.getOrganizations();
      if (orgsError || !orgsData) {
        setOrganizations([]);
        setActiveOrgId(null);
        return;
      }

      const meResult = await apiFetch<{ data?: { memberships?: Array<{ organizationId: string; role: string }> } }>("/v1/me");
      const memberships = meResult.data?.memberships ?? [];

      const orgs: Organization[] = orgsData.map((org) => ({
        id: org.id,
        name: org.name,
        role: String(
          memberships.find((m) => Number(m.organizationId) === org.id)?.role || "viewer"
        ),
      }));

      setOrganizations(orgs);

      const stored = localStorage.getItem("studio_active_org");
      const storedId = stored ? parseInt(stored, 10) : null;
      if (storedId && orgs.some((o) => o.id === storedId)) {
        setActiveOrgId(storedId);
      } else if (orgs.length === 1) {
        setActiveOrgId(orgs[0].id);
        localStorage.setItem("studio_active_org", String(orgs[0].id));
      } else {
        setActiveOrgId(null);
      }
    } catch {
      setOrganizations([]);
      setActiveOrgId(null);
    } finally {
      orgsLoadingRef.current = false;
    }
  }, []);

  // Load organizations on mount
  useEffect(() => {
    async function init() {
      setIsLoading(true);
      await loadOrgs();
      setIsLoading(false);
    }
    init();
  }, [loadOrgs]);

  // Brand config is temporarily local/default until Easel API endpoint exists.
  useEffect(() => {
    setConfig(DEFAULT_CONFIG);
  }, [activeOrgId]);

  // ── Sync brand config logos to CMS site settings ──
  useEffect(() => {
    if (isLoading) return;

    async function syncToCMS() {
      try {
        const promises = [];
        if (config.logo_url_light) {
          promises.push(
            ContentService.upsertSiteSetting("logo_url", {
              url: config.logo_url_light,
            }),
          );
        }
        if (config.logo_url_dark) {
          promises.push(
            ContentService.upsertSiteSetting("logo_dark_url", {
              url: config.logo_url_dark,
            }),
          );
        }
        if (config.brand_name) {
          promises.push(
            ContentService.upsertSiteSetting("brand_name", {
              text: config.brand_name,
            }),
          );
        }
        // Sync favicon from the default logo icon
        const faviconUrl = config.logo_url_light || DEFAULT_LOGO_ICON;
        if (faviconUrl) {
          promises.push(
            ContentService.upsertSiteSetting("favicon_url", {
              url: faviconUrl,
            }),
          );
        }
        await Promise.all(promises);
      } catch {
        // CMS sync is best-effort; silently fail so UI isn't blocked
      }
    }

    syncToCMS();
  }, [config.logo_url_light, config.logo_url_dark, config.brand_name, isLoading]);

  // Inject custom font faces when URLs change
  useEffect(() => {
    let styleTag = document.getElementById(
      "brand-font-faces"
    ) as HTMLStyleElement | null;
    if (!styleTag) {
      styleTag = document.createElement("style");
      styleTag.id = "brand-font-faces";
      document.head.appendChild(styleTag);
    }

    const faces: string[] = [];
    if (config.font_url_primary) {
      faces.push(`
        @font-face {
          font-family: 'BrandPrimary';
          src: url('${config.font_url_primary}') format('woff2');
          font-weight: 300 700;
          font-display: swap;
        }
      `);
    }
    if (config.font_url_secondary) {
      faces.push(`
        @font-face {
          font-family: 'BrandSecondary';
          src: url('${config.font_url_secondary}') format('woff2');
          font-weight: 400 700;
          font-style: normal italic;
          font-display: swap;
        }
      `);
    }

    styleTag.textContent = faces.join("\n");
  }, [config.font_url_primary, config.font_url_secondary]);

  const setActiveOrganization = useCallback((id: number | string) => {
    const normalizedId = Number(id);
    setActiveOrgId(normalizedId);
    localStorage.setItem("studio_active_org", String(normalizedId));
  }, []);

  const refresh = useCallback(() => {
    const current = activeOrgId;
    setActiveOrgId(null);
    setTimeout(() => setActiveOrgId(current), 10);
  }, [activeOrgId]);

  const refreshOrgs = useCallback(async () => {
    await loadOrgs();
  }, [loadOrgs]);

  const seedOrganization = useCallback((org: { id: number | string; name: string; role?: string }) => {
    const normalizedId = Number(org.id);
    setOrganizations((current) => {
      const nextOrg = { id: normalizedId, name: org.name, role: org.role || "owner" };
      return current.some((item) => item.id === normalizedId)
        ? current.map((item) => (item.id === normalizedId ? nextOrg : item))
        : [...current, nextOrg];
    });
    setActiveOrganization(normalizedId);
  }, [setActiveOrganization]);

  const getLogoLight = useCallback(
    () => config.logo_url_light || DEFAULT_LOGO_LIGHT,
    [config.logo_url_light]
  );
  const getLogoDark = useCallback(
    () => config.logo_url_dark || DEFAULT_LOGO_DARK,
    [config.logo_url_dark]
  );

  const cssVars = useMemo(() => {
    const primaryFont = config.font_url_primary
      ? "'BrandPrimary', system-ui, sans-serif"
      : `'${config.font_primary}', system-ui, sans-serif`;
    const secondaryFont = config.font_url_secondary
      ? "'BrandSecondary', Georgia, serif"
      : `'${config.font_secondary}', Georgia, serif`;

    return {
      "--wk-green": config.primary_color,
      "--wk-ink": config.text_dark,
      "--wk-soft-black": config.bg_dark,
      "--wk-charcoal": config.bg_dark,
      "--wk-white": config.text_light,
      "--wk-paper": config.bg_paper,
      "--wk-paper-warm": config.bg_paper,
      "--wk-soft-grey": config.border_light,
      "--wk-meta-grey": config.text_muted,
      "--wk-plum": config.bg_accent,
      "--wk-line": config.border_light,
      "--font-inter": primaryFont,
      "--font-garamond": secondaryFont,
    } as React.CSSProperties;
  }, [config]);

  return (
    <BrandConfigContext.Provider
      value={{
        config,
        isLoading,
        organizationId: activeOrgId,
        organizations,
        setActiveOrganization,
        refresh,
        refreshOrgs,
        seedOrganization,
        getLogoLight,
        getLogoDark,
        user,
      }}
    >
      <div style={cssVars}>{children}</div>
    </BrandConfigContext.Provider>
  );
}

export function useBrandConfig() {
  return useContext(BrandConfigContext);
}
