import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { SourcePack } from "../pages/studio/source-packs/builder/types";

export interface LibraryPack extends SourcePack {
  organizationId?: number | null;
  userId?: string | null;
  lastOpenedAt?: string;
  openCount?: number;
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers  */
/* ------------------------------------------------------------------ */

function dbToPack(row: Record<string, unknown>): LibraryPack {
  return {
    id: String(row.id),
    organizationId: row.organization_id as number | null | undefined,
    userId: row.user_id as string | null | undefined,
    name: String(row.name || ""),
    description: String(row.description || ""),
    contentType: String(row.content_type || "article"),
    primaryIntent: String(row.primary_intent || "Introduce"),
    outputFormat: String(row.output_format || "feed"),
    entities: (row.entities as unknown[]) || [],
    assets: (row.assets as unknown[]) || [],
    claims: (row.claims as unknown[]) || [],
    confidence: Number(row.confidence || 0),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    lastOpenedAt: row.last_opened_at
      ? String(row.last_opened_at)
      : undefined,
    openCount: Number(row.open_count || 0),
  };
}

function packToInsert(pack: SourcePack, orgId: number | null, userId: string | null) {
  return {
    organization_id: orgId,
    user_id: userId,
    name: pack.name,
    description: pack.description || "",
    content_type: pack.contentType,
    primary_intent: pack.primaryIntent,
    output_format: pack.outputFormat,
    entities: pack.entities as unknown[],
    assets: pack.assets as unknown[],
    claims: pack.claims as unknown[],
    confidence: pack.confidence,
    open_count: 0,
  };
}

/* ------------------------------------------------------------------ */
/*  Hook  */
/* ------------------------------------------------------------------ */

export function useSourcePackLibrary(orgId: number | null) {
  const [packs, setPacks] = useState<LibraryPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch packs scoped to the current org (or personal if no org)
  const fetchPacks = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from("studio_source_packs")
        .select("*")
        .order("created_at", { ascending: false });

      if (orgId) {
        query = query.eq("organization_id", orgId);
      }

      const { data, error: dbError } = await query;

      if (dbError) throw dbError;

      const mapped = (data || []).map((row) => dbToPack(row as Record<string, unknown>));
      setPacks(mapped);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load source packs";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchPacks();
  }, [fetchPacks]);

  // Subscribe to realtime changes for this org
  useEffect(() => {
    const channel = supabase
      .channel(`studio_source_packs:${orgId || "personal"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "studio_source_packs",
          filter: orgId ? `organization_id=eq.${orgId}` : undefined,
        },
        () => {
          fetchPacks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orgId, fetchPacks]);

  const getSessionUserId = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id || null;
  }, []);

  const addPack = useCallback(
    async (pack: SourcePack) => {
      const userId = await getSessionUserId();
      const insertData = packToInsert(pack, orgId, userId);

      const { data, error: dbError } = await supabase
        .from("studio_source_packs")
        .insert([insertData])
        .select()
        .single();

      if (dbError) throw dbError;

      const newPack = dbToPack(data as Record<string, unknown>);
      setPacks((prev) => [newPack, ...prev]);
      return newPack;
    },
    [orgId, getSessionUserId]
  );

  const updatePack = useCallback(
    async (id: string, updates: Partial<LibraryPack>) => {
      const dbUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.contentType !== undefined) dbUpdates.content_type = updates.contentType;
      if (updates.primaryIntent !== undefined) dbUpdates.primary_intent = updates.primaryIntent;
      if (updates.outputFormat !== undefined) dbUpdates.output_format = updates.outputFormat;
      if (updates.entities !== undefined) dbUpdates.entities = updates.entities as unknown[];
      if (updates.assets !== undefined) dbUpdates.assets = updates.assets as unknown[];
      if (updates.claims !== undefined) dbUpdates.claims = updates.claims as unknown[];
      if (updates.confidence !== undefined) dbUpdates.confidence = updates.confidence;
      if (updates.openCount !== undefined) dbUpdates.open_count = updates.openCount;
      if (updates.lastOpenedAt !== undefined) dbUpdates.last_opened_at = updates.lastOpenedAt;

      const { data, error: dbError } = await supabase
        .from("studio_source_packs")
        .update(dbUpdates)
        .eq("id", id)
        .select()
        .single();

      if (dbError) throw dbError;

      const updated = dbToPack(data as Record<string, unknown>);
      setPacks((prev) => prev.map((p) => (p.id === id ? updated : p)));
      return updated;
    },
    []
  );

  const renamePack = useCallback(
    async (id: string, name: string) => {
      return updatePack(id, { name: name.trim() });
    },
    [updatePack]
  );

  const deletePack = useCallback(
    async (id: string) => {
      const { error: dbError } = await supabase
        .from("studio_source_packs")
        .delete()
        .eq("id", id);

      if (dbError) throw dbError;

      setPacks((prev) => prev.filter((p) => p.id !== id));
    },
    []
  );

  const recordOpen = useCallback(
    async (id: string) => {
      const existing = packs.find((p) => p.id === id);
      const nextCount = (existing?.openCount || 0) + 1;
      await updatePack(id, {
        lastOpenedAt: new Date().toISOString(),
        openCount: nextCount,
      });
    },
    [packs, updatePack]
  );

  const duplicatePack = useCallback(
    async (id: string) => {
      const original = packs.find((p) => p.id === id);
      if (!original) return null;

      const userId = await getSessionUserId();
      const copy = packToInsert(
        {
          ...original,
          id: `sp-${Date.now()}`, // temp ID, replaced by DB
          name: `${original.name} (Copy)`,
          createdAt: new Date().toISOString(),
        },
        orgId,
        userId
      );

      const { data, error: dbError } = await supabase
        .from("studio_source_packs")
        .insert([copy])
        .select()
        .single();

      if (dbError) throw dbError;

      const newPack = dbToPack(data as Record<string, unknown>);
      setPacks((prev) => [newPack, ...prev]);
      return newPack;
    },
    [packs, orgId, getSessionUserId]
  );

  return {
    packs,
    loading,
    error,
    addPack,
    updatePack,
    renamePack,
    deletePack,
    recordOpen,
    duplicatePack,
    refetch: fetchPacks,
  };
}