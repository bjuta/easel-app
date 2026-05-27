import { useState } from "react";
import { Database, Quote, Sparkles, Loader2 } from "lucide-react";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import type { EditorState } from "../page";
import type { SelectedEntity, SelectedClaim } from "@/pages/studio/source-packs/builder/types";

const asNumber = (value: unknown, fallback = 0): number =>
  typeof value === "number" ? value : typeof value === "string" ? Number(value) || fallback : fallback;

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const asBoolean = (value: unknown, fallback = false): boolean =>
  typeof value === "boolean" ? value : fallback;


interface SourceContentPanelProps {
  state: EditorState;
}

export default function SourceContentPanel({ state }: SourceContentPanelProps) {
  const { organizationId } = useBrandConfig();
  const { data: entityRows, loading: eLoading, error: eError } = useSupabaseQuery<Record<string, unknown>>({
    table: "studio_source_entities",
    columns: "id, title, entity_type, freshness, confidence, source, usable, needs_review, content_preview",
    eq: organizationId ? { organization_id: organizationId } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const { data: claimRows, loading: cLoading, error: cError } = useSupabaseQuery<Record<string, unknown>>({
    table: "studio_source_claims",
    columns: "id, claim_text, evidence, confidence, freshness, status, source",
    eq: organizationId ? { organization_id: organizationId } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const entities: SelectedEntity[] = (entityRows || []).map((row) => ({
    id: asNumber(row.id),
    title: asString(row.title, "Untitled"),
    entity_type: asString(row.entity_type, "article"),
    freshness: (row.freshness as "current" | "stale" | "expired") || "current",
    confidence: asNumber(row.confidence, 75),
    source: asString(row.source, "brand source"),
    usable: asBoolean(row.usable, true),
    needs_review: asBoolean(row.needs_review, false),
    content_preview: asString(row.content_preview) || undefined,
    selected: false,
    order: 0,
  }));

  const claims: SelectedClaim[] = (claimRows || []).map((row) => ({
    id: asNumber(row.id),
    claim_text: asString(row.claim_text),
    evidence: asString(row.evidence),
    confidence: asNumber(row.confidence, 75),
    freshness: asString(row.freshness, "current"),
    status: (row.status as "active" | "needs_review" | "expired" | "rejected") || "pending",
    source: asString(row.source) || undefined,
    selected: false,
    order: 0,
  }));

  const loading = eLoading || cLoading;
  const error = eError || cError;
  const [expanded, setExpanded] = useState(true);

  if (!organizationId) {
    return (
      <div className="px-5 py-3 border-b border-soft-grey">
        <p className="text-[11px] text-metadata-grey font-inter">
          Select an organization to browse source content.
        </p>
      </div>
    );
  }

  return (
    <div className="border-b border-soft-grey">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-3 hover:bg-paper/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-easel-green" />
          <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider">
            Source Content
          </h2>
        </div>
        <span className="text-[10px] text-metadata-grey font-inter">
          {expanded ? "Hide" : "Show"}
        </span>
      </button>

      {expanded && (
        <div className="px-5 pb-4 space-y-4">
          {loading ? (
            <div className="flex items-center gap-2 py-2">
              <Loader2 className="w-3.5 h-3.5 text-metadata-grey animate-spin" />
              <span className="text-[11px] text-metadata-grey font-inter">Loading sources...</span>
            </div>
          ) : error ? (
            <p className="text-[11px] text-red-600 font-inter py-1">{error}</p>
          ) : (
            <>
              {/* Source Entities */}
              <div>
                <p className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-2">
                  Entities — click to populate
                </p>
                {entities.length === 0 ? (
                  <p className="text-[11px] text-metadata-grey font-inter py-1">
                    No source entities found. Connect brand sources to populate content.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto studio-scroll">
                    {entities.slice(0, 8).map((entity) => (
                      <button
                        key={entity.id}
                        onClick={() => {
                          state.setHeadline(entity.title);
                          if (entity.content_preview) {
                            state.setSubline(entity.content_preview.slice(0, 140));
                          }
                          if (entity.entity_type) {
                            state.setEntityType(entity.entity_type);
                          }
                        }}
                        className="w-full text-left p-2 rounded-md border border-soft-grey hover:border-easel-green/40 hover:bg-easel-green/5 transition-all group"
                      >
                        <div className="flex items-start gap-2">
                          <Sparkles className="w-3 h-3 text-metadata-grey group-hover:text-easel-green shrink-0 mt-0.5 transition-colors" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-inter text-ink-black font-medium truncate">
                              {entity.title}
                            </p>
                            {entity.content_preview && (
                              <p className="text-[10px] text-metadata-grey font-inter truncate mt-0.5">
                                {entity.content_preview}
                              </p>
                            )}
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-paper text-metadata-grey font-inter capitalize">
                                {entity.entity_type}
                              </span>
                              <span className="text-[9px] text-metadata-grey font-inter">
                                {entity.confidence}% match
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Source Claims */}
              {claims.length > 0 && (
                <div>
                  <p className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-2">
                    Claims — click to add metadata
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto studio-scroll">
                    {claims.slice(0, 12).map((claim) => (
                      <button
                        key={claim.id}
                        onClick={() => {
                          const text = claim.claim_text.trim();
                          if (text && !state.metadata.includes(text)) {
                            state.setMetadata([...state.metadata, text]);
                          }
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-full bg-paper border border-soft-grey text-[10px] font-inter text-metadata-grey hover:border-easel-green/40 hover:text-easel-green transition-colors"
                      >
                        <Quote className="w-2.5 h-2.5" />
                        <span className="max-w-[180px] truncate">{claim.claim_text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}