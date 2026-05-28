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
import { OrganizationService } from "@/lib/easel-api";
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
  brand_name: "Acme",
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
  logo_url_light: null,
  logo_url_dark: null,
};

const DEFAULT_LOGO_LIGHT = "";
const DEFAULT_LOGO_DARK = "";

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
