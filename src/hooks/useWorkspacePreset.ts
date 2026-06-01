import { useState, useCallback, useEffect, useMemo } from "react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import {
  DEMO_WORKSPACE_PRESETS,
  type WorkspacePreset,
  type ContentType,
  type ContentTypeSchema,
  CONTENT_TYPE_SCHEMAS,
} from "@/types/workspace";

const STORAGE_KEY = "easel_workspace_preset";

export interface PresetDefaults {
  entityType: ContentType;
  headline: string;
  subline: string;
  cta: string;
  metadata: string[];
  imageQuery: string;
  compositionType: string;
  templateFamily: string;
  colorMode: string;
}

export function getStoredPresetId(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) || "generic";
    return DEMO_WORKSPACE_PRESETS.some((preset) => preset.id === stored)
      ? stored
      : "generic";
  } catch {
    return "generic";
  }
}

export function getPresetById(id: string): WorkspacePreset {
  return DEMO_WORKSPACE_PRESETS.find((p) => p.id === id) || DEMO_WORKSPACE_PRESETS[0];
}

function resolvePresetDefaults(preset: WorkspacePreset): PresetDefaults {
  // Pick the first mapped content type, or fall back to article
  const mappedTypes = Object.keys(preset.contentTypeMap || {}) as ContentType[];
  const contentType: ContentType = mappedTypes[0] || "article";
  const schema: ContentTypeSchema = CONTENT_TYPE_SCHEMAS[contentType];

  // If preset overrides exist, use them; otherwise use schema defaults
  const override = preset.contentTypeMap?.[contentType];

  return {
    entityType: contentType,
    headline: schema.headlinePlaceholder,
    subline: schema.sublinePlaceholder,
    cta: schema.ctaPlaceholder,
    metadata: override?.defaultMetadata || schema.defaultMetadata,
    imageQuery: override?.imageQuery || schema.defaultImageQuery,
    compositionType: schema.supportedCompositions[0] || "editorial_split",
    templateFamily: "Editorial Split",
    colorMode: "Clean Editorial White",
  };
}

export function getPresetDefaults(id?: string): PresetDefaults {
  const preset = getPresetById(id || getStoredPresetId());
  return resolvePresetDefaults(preset);
}

export function useWorkspacePreset() {
  const [activePresetId, setActivePresetId] = useState<string>(() => getStoredPresetId());
  const { organizationId, organizations } = useBrandConfig();

  const basePreset = getPresetById(activePresetId);
  const activeOrganization = organizations.find((org) => String(org.id) === String(organizationId));
  const activePreset = useMemo<WorkspacePreset>(() => {
    if (!activeOrganization) return basePreset;
    return {
      ...basePreset,
      name: `${activeOrganization.name} Studio`,
      description: `Workspace for ${activeOrganization.name}.`,
    };
  }, [activeOrganization, basePreset]);
  const defaults = resolvePresetDefaults(activePreset);

  const setPreset = useCallback((id: string) => {
    const safeId = DEMO_WORKSPACE_PRESETS.some((preset) => preset.id === id)
      ? id
      : "generic";
    try {
      localStorage.setItem(STORAGE_KEY, safeId);
    } catch {
      // ignore storage errors
    }
    setActivePresetId(safeId);
  }, []);

  // Listen for cross-tab changes
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY && e.newValue) {
        setPreset(e.newValue);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [setPreset]);

  return {
    activePresetId,
    activePreset,
    defaults,
    setPreset,
    presets: DEMO_WORKSPACE_PRESETS,
  };
}
