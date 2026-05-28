import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { BrandSourceService } from "@/lib/easel-api";
import type { EaselSourcePack } from "@/lib/easel-api/brand-sources";
import type { SourcePack } from "../pages/studio/source-packs/builder/types";
import type { SourceEntity, SourceAsset, SourceClaim } from "@/pages/studio/brand-sources/types";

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

function serviceToPack(row: EaselSourcePack): LibraryPack {
  const entities = (row.entities || []) as unknown[];
  const assets = (row.assets || []) as unknown[];
  const claims = (row.claims || []) as unknown[];
  return {
    id: String(row.id),
    organizationId: row.organization_id == null ? null : Number(row.organization_id),
    userId: row.user_id,
    name: row.name,
    description: row.description,
    contentType: row.content_type,
    primaryIntent: row.primary_intent,
    outputFormat: row.output_format,
    entities: entities as SourceEntity[],
    assets: assets as SourceAsset[],
    claims: claims as SourceClaim[],
    confidence: row.confidence,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastOpenedAt: row.last_opened_at || undefined,
    openCount: row.open_count || 0,
  };
}

/* ------------------------------------------------------------------ */
/*  Hook  */
/* ------------------------------------------------------------------ */

export function useSourcePackLibrary(orgId: number | null) {
  const [packs, setPacks] = useState<LibraryPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPacks = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: fetchErr } = await BrandSourceService.getSourcePacks(orgId);

    if (fetchErr) {
      setError(fetchErr);
    } else {
      setPacks((data || []).map(serviceToPack));
    }
    setLoading(false);
  }, [orgId]);

  useEffect(() => {
    fetchPacks();
  }, [fetchPacks]);

  // Realtime subscription (keeps supabase for realtime)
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

  const addPack = useCallback(
    async (pack: SourcePack) => {
      const { data, error: createErr } = await BrandSourceService.createSourcePack({
        organization_id: orgId,
        name: pack.name,
        description: pack.description,
        content_type: pack.contentType,
        primary_intent: pack.primaryIntent,
        output_format: pack.outputFormat,
        entities: pack.entities,
        assets: pack.assets,
        claims: pack.claims,
      });

      if (createErr || !data) throw new Error(createErr || "Creation failed");

      const newPack = serviceToPack(data);
      setPacks((prev) => [newPack, ...prev]);
      return newPack;
    },
    [orgId]
  );

  const updatePack = useCallback(
    async (id: string, updates: Partial<LibraryPack>) => {
      const dbUpdates: Partial<EaselSourcePack> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.contentType !== undefined) dbUpdates.content_type = updates.contentType;
      if (updates.primaryIntent !== undefined) dbUpdates.primary_intent = updates.primaryIntent;
      if (updates.outputFormat !== undefined) dbUpdates.output_format = updates.outputFormat;
      if (updates.entities !== undefined) dbUpdates.entities = updates.entities;
      if (updates.assets !== undefined) dbUpdates.assets = updates.assets;
      if (updates.claims !== undefined) dbUpdates.claims = updates.claims;
      if (updates.confidence !== undefined) dbUpdates.confidence = updates.confidence;
      if (updates.openCount !== undefined) dbUpdates.open_count = updates.openCount;
      if (updates.lastOpenedAt !== undefined) dbUpdates.last_opened_at = updates.lastOpenedAt;

      const { data, error: updateErr } = await BrandSourceService.updateSourcePack(
        Number(id),
        dbUpdates
      );

      if (updateErr || !data) throw new Error(updateErr || "Update failed");

      const updated = serviceToPack(data);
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
      const { error: deleteErr } = await BrandSourceService.deleteSourcePack(Number(id));
      if (deleteErr) throw new Error(deleteErr);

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
      const { data, error: dupErr } = await BrandSourceService.duplicateSourcePack(Number(id), orgId);
      if (dupErr || !data) throw new Error(dupErr || "Duplicate failed");

      const newPack = serviceToPack(data);
      setPacks((prev) => [newPack, ...prev]);
      return newPack;
    },
    [orgId]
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
