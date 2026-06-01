import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { OrganizationService } from "@/lib/easel-api";
import { apiFetch } from "@/lib/easel-api/http";
import { supabase } from "@/lib/supabase";

const ACTIVE_ORG_STORAGE_KEYS = [
  "easel.activeOrganizationId",
  "activeOrganizationId",
  "easel_active_organization_id",
];

function readPersistedActiveOrganizationId(): string | null {
  if (typeof window === "undefined") return null;
  for (const key of ACTIVE_ORG_STORAGE_KEYS) {
    const value = window.localStorage.getItem(key);
    if (value && value !== "null" && value !== "undefined") return value;
  }
  return null;
}

function persistActiveOrganizationId(value: string | number | null | undefined) {
  if (typeof window === "undefined") return;
  if (value === null || value === undefined || value === "") return;

  const normalized = String(value);
  for (const key of ACTIVE_ORG_STORAGE_KEYS) {
    window.localStorage.setItem(key, normalized);
  }

  window.dispatchEvent(
    new StorageEvent("storage", {
      key: "easel.activeOrganizationId",
      newValue: normalized,
    })
  );
}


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
  id: string;
  name: string;
  role: string;
}

type StudioMePayload = {
  userId?: string;
  email?: string | null;
  memberships?: Array<{ organizationId: string | number; role: string }>;
  activeOrganizationId?: string | number | null;
};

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
  organizationId: string | null;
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

function storageKeyForUser(userId: string) {
  return `studio_active_org:${userId}`;
}

function legacyStorageKey() {
  return "studio_active_org";
}

function readPersistedOrganizationId(userId: string, me?: StudioMePayload | null): string | null {
  const scoped = localStorage.getItem(storageKeyForUser(userId));
  if (scoped && scoped !== "null" && scoped !== "undefined") return scoped;

  const legacy = localStorage.getItem(legacyStorageKey());
  if (legacy && legacy !== "null" && legacy !== "undefined") return legacy;

  const serverPreference = me?.activeOrganizationId;
  if (serverPreference != null && serverPreference !== "") return String(serverPreference);

  return null;
}

function persistOrganizationId(userId: string | null, organizationId: string) {
  if (!userId) return;
  localStorage.setItem(storageKeyForUser(userId), String(organizationId));
  localStorage.setItem(legacyStorageKey(), String(organizationId));
}

function clearPersistedOrganizationId(userId: string | null) {
  if (userId) localStorage.removeItem(storageKeyForUser(userId));
  localStorage.removeItem(legacyStorageKey());
}

export function BrandConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<BrandConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<number | null>(() => readPersistedActiveOrganizationId() as any);
  const [user, setUser] = useState<BrandConfigContextValue["user"]>(null);

  const orgsLoadingRef = useRef(false);
  const userIdRef = useRef<string | null>(null);

  const loadOrgs = useCallback(async () => {
    if (orgsLoadingRef.current) return;
    orgsLoadingRef.current = true;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUser = sessionData.session?.user ?? null;
      userIdRef.current = currentUser?.id ?? null;
      setUser(
        currentUser
          ? {
              id: currentUser.id,
              email: currentUser.email || undefined,
              user_metadata: currentUser.user_metadata,
            }
          : null,
      );

      if (!currentUser) {
        setOrganizations([]);
        setActiveOrgId(null);
        clearPersistedOrganizationId(userIdRef.current);
        return;
      }

      const meResult = await apiFetch<{ data?: StudioMePayload | null }>("/v1/me");
      const me = meResult.data ?? null;
      const memberships = me?.memberships ?? [];

      const { data: orgsData, error: orgsError } = await OrganizationService.getOrganizations();
      if (orgsError || !orgsData) {
        setOrganizations([]);
        setActiveOrgId(null);
        return;
      }

      const orgs: Organization[] = orgsData.map((org) => ({
        id: String(org.id),
        name: org.name,
        role: String(
          memberships.find((m) => String(m.organizationId) === String(org.id))?.role || "viewer",
        ),
      }));

      setOrganizations(orgs);

      const persistedId = readPersistedOrganizationId(currentUser.id, me);
      const allowedPersistedId = persistedId && orgs.some((o) => String(o.id) === String(persistedId))
        ? persistedId
        : null;
      const nextActiveOrgId = allowedPersistedId ?? (orgs.length === 1 ? orgs[0].id : null);

      setActiveOrgId(nextActiveOrgId);
      if (nextActiveOrgId) {
        persistOrganizationId(currentUser.id, nextActiveOrgId);
      } else {
        clearPersistedOrganizationId(currentUser.id);
      }
    } catch {
      setOrganizations([]);
      setActiveOrgId(null);
    } finally {
      orgsLoadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      setIsLoading(true);
      await loadOrgs();
      if (mounted) setIsLoading(false);
    }

    init();

    return () => {
      mounted = false;
    };
  }, [loadOrgs]);

  useEffect(() => {
    persistActiveOrganizationId(activeOrgId);
  }, [activeOrgId]);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "SIGNED_OUT") {
        void loadOrgs();
      }
    });
    return () => authListener.subscription.unsubscribe();
  }, [loadOrgs]);

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      const currentUserId = userIdRef.current;
      if (!currentUserId || e.key !== storageKeyForUser(currentUserId)) return;
      const nextId = e.newValue ? String(e.newValue) : null;
      if (nextId && organizations.some((org) => String(org.id) === String(nextId))) {
        setActiveOrgId(nextId);
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [organizations]);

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
    persistActiveOrganizationId(id);
    const normalizedId = String(id);
    if (!normalizedId || normalizedId === "null" || normalizedId === "undefined") return;
    setActiveOrgId(normalizedId);
    persistOrganizationId(userIdRef.current, normalizedId);
  }, []);

  const refresh = useCallback(() => {
    void loadOrgs();
  }, [loadOrgs]);

  const refreshOrgs = useCallback(async () => {
    await loadOrgs();
  }, [loadOrgs]);

  const seedOrganization = useCallback((org: { id: number | string; name: string; role?: string }) => {
    const normalizedId = String(org.id);
    if (!normalizedId || normalizedId === "null" || normalizedId === "undefined") return;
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
