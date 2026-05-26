import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { BUILT_IN_PLUGINS, getPluginByKey, buildDefaultPluginConfig, type StudioPlugin } from "@/lib/pluginSystem";

export interface PluginInstance {
  pluginKey: string;
  enabled: boolean;
  config: Record<string, string | number | boolean>;
  sortOrder: number;
}

export function usePlugins(assetId: string | null) {
  const [instances, setInstances] = useState<PluginInstance[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load plugin state from Supabase
  useEffect(() => {
    if (!assetId) {
      // For unsaved assets, initialize with defaults (all disabled)
      setInstances(
        BUILT_IN_PLUGINS.map((p, i) => ({
          pluginKey: p.key,
          enabled: false,
          config: buildDefaultPluginConfig(p),
          sortOrder: i,
        }))
      );
      return;
    }

    let cancelled = false;
    setLoading(true);

    async function load() {
      const { data, error: dbErr } = await supabase
        .from("studio_plugins")
        .select("plugin_key, enabled, config, sort_order")
        .eq("asset_id", assetId)
        .order("sort_order", { ascending: true });

      if (cancelled) return;

      if (dbErr) {
        setError(dbErr.message);
        setLoading(false);
        return;
      }

      // Merge DB state with built-in defaults
      const dbMap = new Map<string, { enabled: boolean; config: Record<string, unknown>; sortOrder: number }>();
      for (const row of data || []) {
        dbMap.set(String(row.plugin_key), {
          enabled: Boolean(row.enabled),
          config: (typeof row.config === "string" ? JSON.parse(row.config) : row.config) as Record<string, unknown>,
          sortOrder: Number(row.sort_order) || 0,
        });
      }

      const merged: PluginInstance[] = BUILT_IN_PLUGINS.map((p, i) => {
        const db = dbMap.get(p.key);
        const defaultConfig = buildDefaultPluginConfig(p);
        return {
          pluginKey: p.key,
          enabled: db?.enabled ?? false,
          config: db?.config
            ? { ...defaultConfig, ...(db.config as Record<string, string | number | boolean>) }
            : defaultConfig,
          sortOrder: db?.sortOrder ?? i,
        };
      });

      setInstances(merged);
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, [assetId]);

  const togglePlugin = useCallback((pluginKey: string) => {
    setInstances((prev) =>
      prev.map((inst) =>
        inst.pluginKey === pluginKey ? { ...inst, enabled: !inst.enabled } : inst
      )
    );
  }, []);

  const updateConfig = useCallback((pluginKey: string, key: string, value: string | number | boolean) => {
    setInstances((prev) =>
      prev.map((inst) =>
        inst.pluginKey === pluginKey
          ? { ...inst, config: { ...inst.config, [key]: value } }
          : inst
      )
    );
  }, []);

  const resetConfig = useCallback((pluginKey: string) => {
    const plugin = getPluginByKey(pluginKey);
    if (!plugin) return;
    setInstances((prev) =>
      prev.map((inst) =>
        inst.pluginKey === pluginKey
          ? { ...inst, config: buildDefaultPluginConfig(plugin) }
          : inst
      )
    );
  }, []);

  const savePlugins = useCallback(async () => {
    if (!assetId) return;
    setSaving(true);
    setError(null);

    try {
      // Upsert all instances
      const rows = instances.map((inst) => ({
        asset_id: parseInt(assetId),
        plugin_key: inst.pluginKey,
        enabled: inst.enabled,
        config: JSON.stringify(inst.config),
        sort_order: inst.sortOrder,
      }));

      // Delete existing then insert (simplest upsert pattern for this table)
      await supabase.from("studio_plugins").delete().eq("asset_id", assetId);

      if (rows.length > 0) {
        const { error: insertErr } = await supabase.from("studio_plugins").insert(rows);
        if (insertErr) throw insertErr;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save plugins";
      setError(msg);
    } finally {
      setSaving(false);
    }
  }, [assetId, instances]);

  const getPluginMeta = useCallback((pluginKey: string): StudioPlugin | undefined => {
    return getPluginByKey(pluginKey);
  }, []);

  const enabledOverlays = instances.filter((i) => i.enabled);

  return {
    instances,
    enabledOverlays,
    loading,
    saving,
    error,
    togglePlugin,
    updateConfig,
    resetConfig,
    savePlugins,
    getPluginMeta,
    allPlugins: BUILT_IN_PLUGINS,
  };
}