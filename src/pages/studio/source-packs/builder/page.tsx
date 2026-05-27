import { useState, useCallback, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ChevronLeft,
  Check,
  Layers,
  Image,
  MessageSquareQuote,
  PackageOpen,
  Send,
  Sparkles,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useSourcePackLibrary } from "@/hooks/useSourcePackLibrary";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import type { BuilderStep, SourcePack } from "./types";
import type { SelectedEntity, SelectedAsset, SelectedClaim } from "./types";
import EntityPicker from "./components/EntityPicker";
import AssetPicker from "./components/AssetPicker";
import ClaimPicker from "./components/ClaimPicker";
import PackReview from "./components/PackReview";

const asNumber = (value: unknown, fallback = 0): number =>
  typeof value === "number" ? value : typeof value === "string" ? Number(value) || fallback : fallback;

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const asBoolean = (value: unknown, fallback = false): boolean =>
  typeof value === "boolean" ? value : fallback;


const STEPS: { key: BuilderStep; label: string; icon: typeof Layers }[] = [
  { key: "entities", label: "Entities", icon: Layers },
  { key: "assets", label: "Assets", icon: Image },
  { key: "claims", label: "Claims", icon: MessageSquareQuote },
  { key: "review", label: "Review", icon: PackageOpen },
];

export default function SourcePackBuilderPage() {
  const navigate = useNavigate();
  const { organizationId } = useBrandConfig();
  const { addPack } = useSourcePackLibrary(organizationId);
  const {
    data: rawEntityRows,
    loading: eLoading,
    error: eError,
    refresh: refetchEntities,
  } = useSupabaseQuery<Record<string, unknown>>({
    table: "studio_source_entities",
    columns: "id, title, entity_type, freshness, confidence, source, usable, needs_review, content_preview",
    eq: organizationId ? { organization_id: organizationId } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const {
    data: rawAssetRows,
    loading: aLoading,
    refresh: refetchAssets,
  } = useSupabaseQuery<Record<string, unknown>>({
    table: "studio_source_assets",
    columns: "id, thumbnail, asset_type, dimensions, quality_score, rights_status, freshness, approval_state, source, file_url",
    eq: organizationId ? { organization_id: organizationId } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const {
    data: rawClaimRows,
    loading: cLoading,
    error: cError,
    refresh: refetchClaims,
  } = useSupabaseQuery<Record<string, unknown>>({
    table: "studio_source_claims",
    columns: "id, claim_text, evidence, confidence, freshness, status, source",
    eq: organizationId ? { organization_id: organizationId } : undefined,
    orderColumn: "created_at",
    orderAscending: false,
    enabled: !!organizationId,
  });

  const rawEntities = (rawEntityRows || []).map((row) => ({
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

  const rawAssets = (rawAssetRows || []).map((row) => ({
    id: asNumber(row.id),
    thumbnail: asString(row.thumbnail) || asString(row.file_url),
    asset_type: asString(row.asset_type, "image"),
    dimensions: asString(row.dimensions),
    quality_score: asNumber(row.quality_score, 75),
    rights_status: (row.rights_status as "approved" | "needs_review" | "restricted") || "needs_review",
    freshness: asString(row.freshness, "current"),
    approval_state: (row.approval_state as "approved" | "needs_review" | "restricted" | "excluded") || "needs_review",
    source: asString(row.source) || undefined,
    file_url: asString(row.file_url) || undefined,
    selected: false,
    order: 0,
  }));

  const rawClaims = (rawClaimRows || []).map((row) => ({
    id: asNumber(row.id),
    claim_text: asString(row.claim_text),
    evidence: asString(row.evidence),
    confidence: asNumber(row.confidence, 75),
    freshness: asString(row.freshness, "current"),
    status: (row.status as "pending" | "active" | "needs_review" | "expired" | "rejected") || "pending",
    source: asString(row.source) || undefined,
    selected: false,
    order: 0,
  }));

  const sourcesLoading = eLoading || aLoading || cLoading;
  const sourcesError = eError || cError;

  const refetch = useCallback(() => {
    refetchEntities();
    refetchAssets();
    refetchClaims();
  }, [refetchEntities, refetchAssets, refetchClaims]);

  const [step, setStep] = useState<BuilderStep>("entities");

  // Keep local selection state (selected + order) separate from raw data
  const [entities, setEntities] = useState<SelectedEntity[]>([]);
  const [assets, setAssets] = useState<SelectedAsset[]>([]);
  const [claims, setClaims] = useState<SelectedClaim[]>([]);

  // Sync raw data into selection state when it loads
  useEffect(() => {
    setEntities(rawEntities.map((e) => ({ ...e, selected: false, order: 0 })));
  }, [rawEntities]);

  useEffect(() => {
    setAssets(rawAssets.map((a) => ({ ...a, selected: false, order: 0 })));
  }, [rawAssets]);

  useEffect(() => {
    setClaims(rawClaims.map((c) => ({ ...c, selected: false, order: 0 })));
  }, [rawClaims]);

  const [packName, setPackName] = useState("");
  const [packDescription, setPackDescription] = useState("");
  const [contentType, setContentType] = useState("article");
  const [primaryIntent, setPrimaryIntent] = useState("Introduce");
  const [outputFormat, setOutputFormat] = useState("feed");

  const [sending, setSending] = useState(false);

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const selectedEntities = useMemo(() => entities.filter((e) => e.selected), [entities]);
  const selectedAssets = useMemo(() => assets.filter((a) => a.selected), [assets]);
  const selectedClaims = useMemo(() => claims.filter((c) => c.selected), [claims]);

  const totalSelected = selectedEntities.length + selectedAssets.length + selectedClaims.length;

  const confidence = useMemo(() => {
    if (totalSelected === 0) return 0;
    const entityConf = selectedEntities.reduce((s, e) => s + e.confidence, 0) / Math.max(selectedEntities.length, 1);
    const claimConf = selectedClaims.reduce((s, c) => s + c.confidence, 0) / Math.max(selectedClaims.length, 1);
    return Math.round((entityConf + claimConf + (selectedAssets.length > 0 ? 85 : 50)) / 3);
  }, [selectedEntities, selectedAssets, selectedClaims]);

  const canProceed = useMemo(() => {
    if (step === "entities") return selectedEntities.length > 0;
    if (step === "assets") return true;
    if (step === "claims") return true;
    if (step === "review") return packName.trim().length > 0;
    return false;
  }, [step, selectedEntities, packName]);

  const toggleEntity = useCallback((id: number) => {
    setEntities((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, selected: !e.selected } : e));
      let order = 1;
      return next.map((e) => (e.selected ? { ...e, order: order++ } : { ...e, order: 0 }));
    });
  }, []);

  const toggleAsset = useCallback((id: number) => {
    setAssets((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a));
      let order = 1;
      return next.map((a) => (a.selected ? { ...a, order: order++ } : { ...a, order: 0 }));
    });
  }, []);

  const toggleClaim = useCallback((id: number) => {
    setClaims((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, selected: !c.selected } : c));
      let order = 1;
      return next.map((c) => (c.selected ? { ...c, order: order++ } : { ...c, order: 0 }));
    });
  }, []);

  function nextStep() {
    const idx = STEPS.findIndex((s) => s.key === step);
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1].key);
  }

  function prevStep() {
    const idx = STEPS.findIndex((s) => s.key === step);
    if (idx > 0) setStep(STEPS[idx - 1].key);
  }

  async function handleSendToEditor() {
    setSending(true);

    const pack: SourcePack = {
      id: `sp-${Date.now()}`,
      name: packName.trim(),
      description: packDescription.trim(),
      contentType,
      primaryIntent,
      outputFormat,
      entities: selectedEntities,
      assets: selectedAssets,
      claims: selectedClaims,
      confidence,
      createdAt: new Date().toISOString(),
    };

    try {
      await addPack(pack);
    } catch {
      // Even if DB save fails, still send to editor
    }

    setTimeout(() => {
      navigate("/studio/editor", { state: { sourcePack: pack } });
    }, 400);
  }

  // Auto-suggest pack name from top entity
  useEffect(() => {
    if (!packName && selectedEntities.length > 0) {
      const top = selectedEntities.sort((a, b) => b.confidence - a.confidence)[0];
      setPackName(top.title);
    }
  }, [selectedEntities, packName]);

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <PackageOpen className="w-5 h-5 text-easel-green" />
              <span className="text-xs font-medium text-easel-green font-inter uppercase tracking-wider">
                Source Pack Builder
              </span>
            </div>
            <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-ink-black mb-2">
              Build a Source Pack
            </h1>
            <p className="text-sm text-metadata-grey font-inter max-w-2xl leading-relaxed">
              Hand-pick entities, assets, and claims from your connected sources to create a
              curated content object. The Editor reads only Source Packs — everything else is raw material.
            </p>
          </div>
          <a
            href="/studio/source-packs/library"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-soft-grey text-xs font-medium font-inter text-metadata-grey hover:text-ink-black hover:border-ink-black transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            View Library
          </a>
        </div>

        {/* Error banner */}
        {sourcesError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-medium text-red-700 font-inter">{sourcesError}</p>
            </div>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-red-200 text-[11px] font-medium text-red-700 font-inter hover:bg-red-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        )}

        {/* Step indicator */}
        <div className="mb-8">
          <div className="flex items-center gap-1">
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              const isActive = step === s.key;
              const isDone = idx < stepIndex;
              return (
                <div key={s.key} className="flex items-center">
                  <button
                    onClick={() => {
                      if (idx <= stepIndex) setStep(s.key);
                    }}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium font-inter transition-all cursor-pointer ${
                      isActive
                        ? "bg-ink-black text-white"
                        : isDone
                        ? "bg-easel-green/10 text-easel-green border border-easel-green/20"
                        : "bg-white border border-soft-grey text-metadata-grey hover:text-ink-black"
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Icon className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">{s.label}</span>
                    <span className="sm:hidden">{idx + 1}</span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <ChevronRight className="w-4 h-4 text-soft-grey mx-1 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selection summary bar */}
        <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-white rounded-xl border border-soft-grey">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-metadata-grey" />
            <span className="text-xs font-inter text-metadata-grey">
              <span className="font-semibold text-ink-black">{selectedEntities.length}</span> entities
            </span>
          </div>
          <div className="w-px h-4 bg-soft-grey hidden sm:block" />
          <div className="flex items-center gap-2">
            <Image className="w-4 h-4 text-metadata-grey" />
            <span className="text-xs font-inter text-metadata-grey">
              <span className="font-semibold text-ink-black">{selectedAssets.length}</span> assets
            </span>
          </div>
          <div className="w-px h-4 bg-soft-grey hidden sm:block" />
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="w-4 h-4 text-metadata-grey" />
            <span className="text-xs font-inter text-metadata-grey">
              <span className="font-semibold text-ink-black">{selectedClaims.length}</span> claims
            </span>
          </div>
          <div className="w-px h-4 bg-soft-grey hidden sm:block" />
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-easel-green" />
            <span className="text-xs font-inter text-metadata-grey">
              Confidence: <span className="font-semibold text-ink-black">{confidence}%</span>
            </span>
          </div>
          {totalSelected === 0 && !sourcesLoading && (
            <div className="flex items-center gap-1.5 text-amber-600 ml-auto">
              <AlertCircle className="w-3.5 h-3.5" />
              <span className="text-[11px] font-inter">Select at least one entity to proceed</span>
            </div>
          )}
        </div>

        {/* Step content */}
        <div className="min-h-[400px]">
          {sourcesLoading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Loader2 className="w-6 h-6 text-ink-black animate-spin" />
              <p className="text-sm text-metadata-grey font-inter">Loading brand sources...</p>
            </div>
          ) : (
            <>
              {step === "entities" && (
                <EntityPicker entities={entities} onToggle={toggleEntity} />
              )}
              {step === "assets" && (
                <AssetPicker assets={assets} onToggle={toggleAsset} />
              )}
              {step === "claims" && (
                <ClaimPicker claims={claims} onToggle={toggleClaim} />
              )}
              {step === "review" && (
                <PackReview
                  packName={packName}
                  setPackName={setPackName}
                  packDescription={packDescription}
                  setPackDescription={setPackDescription}
                  contentType={contentType}
                  setContentType={setContentType}
                  primaryIntent={primaryIntent}
                  setPrimaryIntent={setPrimaryIntent}
                  outputFormat={outputFormat}
                  setOutputFormat={setOutputFormat}
                  selectedEntities={selectedEntities}
                  selectedAssets={selectedAssets}
                  selectedClaims={selectedClaims}
                  confidence={confidence}
                />
              )}
            </>
          )}
        </div>

        {/* Navigation footer */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-soft-grey">
          <button
            onClick={prevStep}
            disabled={stepIndex === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-soft-grey text-xs font-medium font-inter text-metadata-grey hover:text-ink-black hover:border-ink-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {step !== "review" ? (
            <button
              onClick={nextStep}
              disabled={!canProceed || sourcesLoading}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleSendToEditor}
              disabled={!canProceed || sending || sourcesLoading}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-easel-green text-white text-xs font-medium font-inter hover:bg-easel-green/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              {sending ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Send to Editor
                </>
              )}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}