import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Upload,
  RefreshCw,
  Building2,
  ArrowRight,
  DatabaseZap,
  Globe,
  Loader2,
  PackageOpen,
  CheckCircle2,
  AlertCircle,
  X,
  Activity,
} from "lucide-react";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { supabase } from "@/lib/supabase";
import SummaryCards from "./components/SummaryCards";
import SourceConnectorGrid from "./components/SourceConnectorGrid";
import ConnectorDrawer from "./components/ConnectorDrawer";
import ConnectedSourcesList from "./components/ConnectedSourcesList";
import ContentReadinessPanel from "./components/ContentReadinessPanel";
import DNASuggestionsPanel from "./components/DNASuggestionsPanel";
import SourceDetailDrawer from "./components/SourceDetailDrawer";
import type {
  Connector,
  SourceEntity,
  SourceAsset,
  SourceClaim,
  DNASuggestion,
  SyncRun,
  ReadinessDimension,
} from "./types";

/* ------------------------------------------------------------------ */
/*  Data loading state  */
/* ------------------------------------------------------------------ */

function BrandSourcesContent() {
  const { organizationId } = useBrandConfig();

  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [entities, setEntities] = useState<SourceEntity[]>([]);
  const [assets, setAssets] = useState<SourceAsset[]>([]);
  const [claims, setClaims] = useState<SourceClaim[]>([]);
  const [dnaSuggestions, setDnaSuggestions] = useState<DNASuggestion[]>([]);
  const [syncRuns, setSyncRuns] = useState<SyncRun[]>([]);
  const [readinessDimensions, setReadinessDimensions] = useState<ReadinessDimension[]>([]);

  const [loading, setLoading] = useState(true);
  const [drawerKey, setDrawerKey] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectorError, setConnectorError] = useState<string | null>(null);
  const [connectorSuccess, setConnectorSuccess] = useState<string | null>(null);
  const [detailConnector, setDetailConnector] = useState<Connector | null>(null);
  const [healthCheckingIds, setHealthCheckingIds] = useState<(string | number)[]>([]);
  const [healthSummary, setHealthSummary] = useState<{
    total: number;
    healthy: number;
    needs_review: number;
    failed: number;
    checked_at: string;
  } | null>(null);

  // Load connectors + source data from Supabase
  useEffect(() => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    async function loadAll() {
      try {
        // Connectors
        const { data: connData, error: connErr } = await supabase
          .from("studio_connectors")
          .select("*")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false });
        if (cancelled) return;
        if (connErr) throw connErr;
        setConnectors(
          (connData || []).map((c) => ({
            id: c.id,
            organization_id: c.organization_id,
            connector_key: c.connector_key,
            connector_type: c.connector_type,
            display_name: c.display_name || c.connector_type,
            status: c.status,
            last_synced_at: c.last_synced_at,
            last_health_checked_at: c.last_health_checked_at,
            items_found: c.items_found || 0,
            settings: (c.settings as Record<string, unknown>) || {},
            health_results: (c.health_results as Record<string, unknown>) || {},
          })) as Connector[]
        );

        // Entities
        const { data: entData, error: entErr } = await supabase
          .from("studio_source_entities")
          .select("id, title, entity_type, freshness, confidence, source, usable, needs_review, content_preview")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false });
        if (cancelled) return;
        if (entErr) throw entErr;
        setEntities(
          (entData || []).map((row) => ({
            id: row.id ?? 0,
            title: row.title || "Untitled",
            entity_type: row.entity_type || "article",
            freshness: (row.freshness as "current" | "stale" | "expired") || "current",
            confidence: row.confidence ?? 75,
            source: row.source || "brand source",
            usable: row.usable ?? true,
            needs_review: row.needs_review ?? false,
            content_preview: row.content_preview || undefined,
          }))
        );

        // Assets
        const { data: assetData, error: assetErr } = await supabase
          .from("studio_source_assets")
          .select("id, thumbnail, asset_type, dimensions, quality_score, rights_status, freshness, approval_state, source, file_url")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false });
        if (cancelled) return;
        if (assetErr) throw assetErr;
        setAssets(
          (assetData || []).map((row) => ({
            id: row.id ?? 0,
            thumbnail: row.thumbnail || row.file_url || "",
            asset_type: row.asset_type || "image",
            dimensions: row.dimensions || "",
            quality_score: row.quality_score ?? 75,
            rights_status: (row.rights_status as "approved" | "needs_review" | "restricted") || "needs_review",
            freshness: row.freshness || "current",
            approval_state: (row.approval_state as "approved" | "restricted" | "excluded") || "needs_review",
            source: row.source || undefined,
            file_url: row.file_url || undefined,
          }))
        );

        // Claims
        const { data: claimData, error: claimErr } = await supabase
          .from("studio_source_claims")
          .select("id, claim_text, evidence, confidence, freshness, status, source")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false });
        if (cancelled) return;
        if (claimErr) throw claimErr;
        setClaims(
          (claimData || []).map((row) => ({
            id: row.id ?? 0,
            claim_text: row.claim_text || "",
            evidence: row.evidence || "",
            confidence: row.confidence ?? 75,
            freshness: row.freshness || "current",
            status: (row.status as "active" | "needs_review" | "expired" | "rejected") || "pending",
            source: row.source || undefined,
          }))
        );

        // DNA suggestions
        const { data: dnaData, error: dnaErr } = await supabase
          .from("studio_dna_suggestions")
          .select("id, category, signal, confidence, status")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false });
        if (cancelled) return;
        if (dnaErr) throw dnaErr;
        setDnaSuggestions(
          (dnaData || []).map((row) => ({
            id: String(row.id),
            category: row.category || "",
            signal: row.signal || "",
            confidence: row.confidence ?? 75,
            status: (row.status as "pending" | "accepted" | "ignored") || "pending",
          }))
        );

        // Sync runs
        const { data: runData, error: runErr } = await supabase
          .from("studio_sync_runs")
          .select("id, connector_id, status, started_at, finished_at, items_seen, items_created, items_updated, items_failed, error_message")
          .eq("organization_id", organizationId)
          .order("started_at", { ascending: false });
        if (cancelled) return;
        if (runErr) throw runErr;
        setSyncRuns(
          (runData || []).map((row) => ({
            id: row.id ?? 0,
            connector_id: row.connector_id || undefined,
            status: row.status || "completed",
            started_at: row.started_at || new Date().toISOString(),
            finished_at: row.finished_at || null,
            items_seen: row.items_seen ?? 0,
            items_created: row.items_created ?? 0,
            items_updated: row.items_updated ?? 0,
            items_failed: row.items_failed ?? 0,
            error_message: row.error_message || null,
          }))
        );

        // Readiness dimensions
        const { data: readyData, error: readyErr } = await supabase
          .from("studio_readiness_dimensions")
          .select("name, score, strong, missing, action, sort_order")
          .eq("organization_id", organizationId)
          .order("sort_order", { ascending: true });
        if (cancelled) return;
        if (readyErr) throw readyErr;
        setReadinessDimensions(
          (readyData || []).map((row) => ({
            name: row.name || "",
            score: row.score ?? 0,
            strong: row.strong || "",
            missing: row.missing || "",
            action: row.action || "",
          }))
        );
      } catch (err) {
        console.error("Failed to load brand source data", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [organizationId]);

  const readinessScore = Math.round(
    readinessDimensions.reduce((s, d) => s + d.score, 0) / readinessDimensions.length
  );

  const connectorTypes = Array.from(new Set(connectors.map((c) => c.connector_type)));
  const usableAssets = assets.filter((a) => a.approval_state === "approved").length;
  const needsReviewAssets = assets.filter((a) => a.approval_state === "needs_review").length;
  const dnaEnriched = Math.round(
    (dnaSuggestions.filter((d) => d.status === "accepted").length / Math.max(dnaSuggestions.length, 1)) * 100
  );
  const dnaSignals = Array.from(new Set(dnaSuggestions.map((d) => d.category)));

  const handleConnect = useCallback(
    async (key: string, config: Record<string, unknown>) => {
      setConnecting(true);
      setConnectorError(null);
      setConnectorSuccess(null);

      try {
        // 1) Pre-insert connector so we get a real DB id to link sync runs
        const { data: preConn, error: preConnErr } = await supabase
          .from("studio_connectors")
          .insert({
            organization_id: organizationId,
            connector_key: key,
            connector_type: key,
            display_name:
              key === "website"
                ? (config.url as string)?.replace(/^https?:\/\//, "")
                : key === "wordpress"
                ? (config.url as string)?.replace(/^https?:\/\//, "")
                : key === "csv"
                ? ((config.fileName as string) || "upload.csv")
                : key === "upload"
                ? ((config.fileName as string) || "upload")
                : key === "wakilisha"
                ? (config.url as string)?.replace(/^https?:\/\//, "")
                : key,
            status: "pending",
            settings: config as unknown as Record<string, unknown>,
          })
          .select("id")
          .single();

        if (preConnErr || !preConn) {
          throw new Error(preConnErr?.message || "Failed to create connector record");
        }

        const connectorId = preConn.id;

        if (key === "website") {
          const url = config.url as string;
          const { data, error } = await supabase.functions.invoke("scrape-website", {
            body: {
              url,
              organization_id: organizationId,
              connector_id: connectorId,
              depth: (config.scanDepth as string) || "medium",
              includeSitemap: (config.includeSitemap as boolean) ?? true,
              includeImages: (config.includeImages as boolean) ?? true,
            },
          });

          if (error) throw error;
          if (data?.error) throw new Error(data.error);

          // Update connector with real status
          await supabase
            .from("studio_connectors")
            .update({
              status: "healthy",
              last_synced_at: new Date().toISOString(),
              last_health_checked_at: null,
              items_found: data?.assets_created || 0,
            })
            .eq("id", connectorId);

          const newConnector: Connector = {
            id: connectorId,
            organization_id: organizationId || 0,
            connector_key: key,
            connector_type: key,
            display_name: url.replace(/^https?:\/\//, ""),
            status: "healthy",
            last_synced_at: new Date().toISOString(),
            last_health_checked_at: null,
            items_found: data?.assets_created || 0,
            settings: config,
          };
          setConnectors((prev) => [...prev, newConnector]);
          setConnectorSuccess(
            `Ingested ${data?.assets_created || 0} page${data?.assets_created === 1 ? "" : "s"} from ${url}. Open the Source Pack Builder to use them.`
          );
          setDrawerKey(null);
        } else if (key === "wordpress") {
          const wpUrl = config.url as string;
          const { data, error } = await supabase.functions.invoke("scrape-wordpress", {
            body: {
              url: wpUrl,
              organization_id: organizationId,
              connector_id: connectorId,
              authMethod: (config.authMethod as string) || "public_rest",
              contentTypes: (config.contentTypes as string[]) || ["posts", "pages"],
              includeImages: (config.includeImages as boolean) ?? true,
            },
          });

          if (error) throw error;
          if (data?.error) throw new Error(data.error);

          await supabase
            .from("studio_connectors")
            .update({
              status: "healthy",
              last_synced_at: new Date().toISOString(),
              last_health_checked_at: null,
              items_found: data?.total_created || 0,
            })
            .eq("id", connectorId);

          const newConnector: Connector = {
            id: connectorId,
            organization_id: organizationId || 0,
            connector_key: key,
            connector_type: key,
            display_name: wpUrl.replace(/^https?:\/\//, ""),
            status: "healthy",
            last_synced_at: new Date().toISOString(),
            last_health_checked_at: null,
            items_found: data?.total_created || 0,
            settings: config,
          };
          setConnectors((prev) => [...prev, newConnector]);

          const parts: string[] = [];
          if (data?.assets_created) parts.push(`${data.assets_created} content asset${data.assets_created === 1 ? "" : "s"}`);
          if (data?.media_created) parts.push(`${data.media_created} media item${data.media_created === 1 ? "" : "s"}`);
          const detail = parts.length > 0 ? ` (${parts.join(", ")})` : "";

          setConnectorSuccess(
            `Connected WordPress site ${wpUrl.replace(/^https?:\/\//, "")} — imported ${data?.total_created || 0} item${data?.total_created === 1 ? "" : "s"}${detail}.`
          );
          setDrawerKey(null);
        } else if (key === "csv") {
          const fileName = (config.fileName as string) || "upload.csv";
          const { data, error } = await supabase.functions.invoke("process-csv", {
            body: {
              csvText: config.csvText,
              fileName,
              contentType: config.contentType,
              hasHeader: config.hasHeader,
              organization_id: organizationId,
              connector_id: connectorId,
            },
          });

          if (error) throw error;
          if (data?.error) throw new Error(data.error);

          await supabase
            .from("studio_connectors")
            .update({
              status: "healthy",
              last_synced_at: new Date().toISOString(),
              last_health_checked_at: null,
              items_found: data?.assets_created || 0,
            })
            .eq("id", connectorId);

          const newConnector: Connector = {
            id: connectorId,
            organization_id: organizationId || 0,
            connector_key: key,
            connector_type: key,
            display_name: fileName,
            status: "healthy",
            last_synced_at: new Date().toISOString(),
            last_health_checked_at: null,
            items_found: data?.assets_created || 0,
            settings: config,
          };
          setConnectors((prev) => [...prev, newConnector]);
          setConnectorSuccess(
            `Imported ${data?.assets_created || 0} row${data?.assets_created === 1 ? "" : "s"} from ${fileName} into structured assets.`
          );
          setDrawerKey(null);
        } else if (key === "upload") {
          const fileName = (config.fileName as string) || "upload";
          const { data, error } = await supabase.functions.invoke("process-brand-files", {
            body: {
              fileName,
              fileType: config.fileType,
              fileSize: config.fileSize,
              base64Content: config.base64Content,
              category: config.category,
              organization_id: organizationId,
              connector_id: connectorId,
              width: config.width,
              height: config.height,
            },
          });

          if (error) throw error;
          if (data?.error) throw new Error(data.error);

          await supabase
            .from("studio_connectors")
            .update({
              status: "healthy",
              last_synced_at: new Date().toISOString(),
              last_health_checked_at: null,
              items_found: data?.total_created || 0,
            })
            .eq("id", connectorId);

          const newConnector: Connector = {
            id: connectorId,
            organization_id: organizationId || 0,
            connector_key: key,
            connector_type: key,
            display_name: fileName,
            status: "healthy",
            last_synced_at: new Date().toISOString(),
            last_health_checked_at: null,
            items_found: data?.total_created || 0,
            settings: config,
          };
          setConnectors((prev) => [...prev, newConnector]);

          const assetWord = data?.media_created ? "media asset" : "document";
          setConnectorSuccess(
            `Uploaded ${fileName} (${data?.total_created || 0} ${assetWord}${data?.total_created === 1 ? "" : "s"}). Open the Source Pack Builder to use them.`
          );
          setDrawerKey(null);
        } else if (key === "wakilisha") {
          const wakilishaUrl = config.url as string;
          const { data, error } = await supabase.functions.invoke("fetch-wakilisha", {
            body: {
              url: wakilishaUrl,
              organization_id: organizationId,
              connector_id: connectorId,
              depth: "medium",
            },
          });

          if (error) throw error;
          if (data?.error) throw new Error(data.error);

          await supabase
            .from("studio_connectors")
            .update({
              status: "healthy",
              last_synced_at: new Date().toISOString(),
              last_health_checked_at: null,
              items_found: data?.assets_created || 0,
            })
            .eq("id", connectorId);

          const newConnector: Connector = {
            id: connectorId,
            organization_id: organizationId || 0,
            connector_key: key,
            connector_type: key,
            display_name: wakilishaUrl.replace(/^https?:\/\//, ""),
            status: "healthy",
            last_synced_at: new Date().toISOString(),
            last_health_checked_at: null,
            items_found: data?.assets_created || 0,
            settings: config,
          };
          setConnectors((prev) => [...prev, newConnector]);

          const typeBreakdown = data?.type_breakdown as Record<string, number> | undefined;
          const typeParts = typeBreakdown
            ? Object.entries(typeBreakdown).map(([type, count]) => `${count} ${type.replace(/_/g, " ")}${count === 1 ? "" : "s"}`)
            : [];
          const detail = typeParts.length > 0 ? ` (${typeParts.join(", ")})` : "";

          setConnectorSuccess(
            `Ingested ${data?.assets_created || 0} music asset${data?.assets_created === 1 ? "" : "s"} from WAKILISHA Registry${detail}.`
          );
          setDrawerKey(null);
        } else {
          await supabase
            .from("studio_connectors")
            .update({
              status: "healthy",
              last_synced_at: new Date().toISOString(),
            })
            .eq("id", connectorId);

          const newConnector: Connector = {
            id: connectorId,
            organization_id: organizationId || 0,
            connector_key: key,
            connector_type: key,
            display_name: key,
            status: "healthy",
            last_synced_at: new Date().toISOString(),
            last_health_checked_at: null,
            items_found: 0,
            settings: config,
          };
          setConnectors((prev) => [...prev, newConnector]);
          setDrawerKey(null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Connection failed";
        setConnectorError(msg);
      } finally {
        setConnecting(false);
      }
    },
    [organizationId]
  );

  const handleHealthCheck = useCallback(
    async (connector: Connector) => {
      setHealthCheckingIds((prev) => [...prev, connector.id]);
      setConnectorError(null);
      setConnectorSuccess(null);
      setHealthSummary(null);

      try {
        const { data, error } = await supabase.functions.invoke("check-connector-health", {
          body: {
            organization_id: organizationId,
            connectors: [
              {
                id: connector.id,
                connector_type: connector.connector_type,
                display_name: connector.display_name,
                settings: connector.settings || {},
                organization_id: organizationId,
              },
            ],
          },
        });

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        const result = data?.results?.[0];
        if (result) {
          setConnectors((prev) =>
            prev.map((c) =>
              c.id === connector.id
                ? {
                    ...c,
                    status: result.status,
                    last_synced_at: result.last_checked_at,
                    last_health_checked_at: result.last_checked_at,
                    items_found: result.asset_count ?? c.items_found,
                  }
                : c
            )
          );
          setConnectorSuccess(
            `${connector.display_name}: ${result.message}`
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Health check failed";
        setConnectorError(msg);
      } finally {
        setHealthCheckingIds((prev) => prev.filter((id) => id !== connector.id));
      }
    },
    [organizationId]
  );

  const handleHealthCheckAll = useCallback(async () => {
    if (connectors.length === 0) return;

    setHealthCheckingIds(connectors.map((c) => c.id));
    setConnectorError(null);
    setConnectorSuccess(null);
    setHealthSummary(null);

    try {
      const { data, error } = await supabase.functions.invoke("check-connector-health", {
        body: {
          organization_id: organizationId,
          connectors: connectors.map((c) => ({
            id: c.id,
            connector_type: c.connector_type,
            display_name: c.display_name,
            settings: c.settings || {},
            organization_id: organizationId,
          })),
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.results) {
        const updatedConnectors = connectors.map((c) => {
          const r = data.results.find((res: { id: string | number }) => res.id === c.id);
          if (!r) return c;
          return {
            ...c,
            status: r.status,
            last_synced_at: r.last_checked_at,
            last_health_checked_at: r.last_checked_at,
            items_found: r.asset_count ?? c.items_found,
          };
        });
        setConnectors(updatedConnectors);
        setHealthSummary(data.summary);
        setConnectorSuccess(
          `Health check complete — ${data.summary.healthy} healthy, ${data.summary.needs_review} need review, ${data.summary.failed} failed`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Health check failed";
      setConnectorError(msg);
    } finally {
      setHealthCheckingIds([]);
    }
  }, [connectors, organizationId]);

  const handleDisconnect = useCallback(async (connector: Connector) => {
    try {
      await supabase.from("studio_connectors").delete().eq("id", connector.id);
    } catch (err) {
      console.error("Failed to delete connector", err);
    }
    setConnectors((prev) => prev.filter((c) => c.id !== connector.id));
    setDetailConnector(null);
  }, []);

  const handleAcceptDna = useCallback(async (id: string) => {
    setDnaSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: "accepted" as const } : s))
    );
    try {
      await supabase
        .from("studio_dna_suggestions")
        .update({ status: "accepted", updated_at: new Date().toISOString() })
        .eq("id", id);
    } catch (err) {
      console.error("Failed to accept DNA suggestion", err);
    }
  }, []);

  const handleIgnoreDna = useCallback(async (id: string) => {
    setDnaSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: "ignored" as const } : s))
    );
    try {
      await supabase
        .from("studio_dna_suggestions")
        .update({ status: "ignored", updated_at: new Date().toISOString() })
        .eq("id", id);
    } catch (err) {
      console.error("Failed to ignore DNA suggestion", err);
    }
  }, []);

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-ink-black mb-2">
              Brand Sources
            </h1>
            <p className="text-metadata-grey text-sm md:text-base font-inter max-w-2xl leading-relaxed">
              Connect the places your brand already lives. Easel uses your sources
              to understand content, assets, offers, tone, proof, and campaign
              intelligence.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/studio/source-packs/library"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-soft-grey text-xs font-medium font-inter text-metadata-grey hover:text-ink-black hover:border-ink-black transition-colors whitespace-nowrap"
            >
              <PackageOpen className="w-3.5 h-3.5" />
              Source Packs
            </Link>
            <button
              onClick={() => setDrawerKey("upload")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-soft-grey text-xs font-medium font-inter text-ink-black hover:bg-paper transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload files
            </button>
            <button
              onClick={() => setDrawerKey("website")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Connect source
            </button>
          </div>
        </div>

        {/* Connector feedback banners */}
        {connectorSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-medium text-emerald-800 font-inter">{connectorSuccess}</p>
            </div>
            <button
              onClick={() => setConnectorSuccess(null)}
              className="w-6 h-6 rounded-md hover:bg-emerald-100 flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5 text-emerald-600" />
            </button>
          </div>
        )}

        {healthSummary && (
          <div className="mb-6 p-4 bg-white border border-soft-grey rounded-xl">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-ink-black" />
              <h3 className="text-xs font-semibold text-ink-black font-inter">
                Connector health — {new Date(healthSummary.checked_at).toLocaleTimeString()}
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs font-inter">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-metadata-grey">{healthSummary.healthy} Healthy</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-metadata-grey">{healthSummary.needs_review} Needs review</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-400" />
                <span className="text-metadata-grey">{healthSummary.failed} Failed</span>
              </div>
            </div>
          </div>
        )}

        {connectorError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-medium text-red-700 font-inter mb-0.5">Scrape failed</p>
              <p className="text-[11px] text-red-600 font-inter">{connectorError}</p>
            </div>
            <button
              onClick={() => setConnectorError(null)}
              className="w-6 h-6 rounded-md hover:bg-red-100 flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5 text-red-500" />
            </button>
          </div>
        )}

        {/* No org state */}
        {!organizationId && (
          <div className="mb-8 p-6 bg-white rounded-xl border border-soft-grey text-center">
            <Building2 className="w-8 h-8 text-soft-grey mx-auto mb-3" />
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              Select an Organization
            </h3>
            <p className="text-sm text-metadata-grey mb-4 max-w-md mx-auto font-inter">
              Choose an organization to view and manage brand sources.
            </p>
            <Link
              to="/studio/organizations"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Go to Organizations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Summary Cards */}
        <SummaryCards
          readinessScore={readinessScore}
          readinessDiagnosis={
            readinessScore >= 70
              ? "Strong source base. Add campaign goals for full readiness."
              : readinessScore >= 40
              ? "Moderate base. Missing proof points and depth."
              : "Limited source material. Connect more sources to improve accuracy."
          }
          connectedCount={connectors.length}
          connectorTypes={connectorTypes}
          usableAssets={usableAssets}
          needsReviewAssets={needsReviewAssets}
          dnaEnrichedPercent={dnaEnriched}
          dnaSignals={dnaSignals}
          loading={loading}
        />

        {/* Empty state when no connectors */}
        {!loading && connectors.length === 0 && (
          <div className="mb-10 p-10 bg-white rounded-xl border border-soft-grey text-center">
            <DatabaseZap className="w-10 h-10 text-soft-grey mx-auto mb-4" />
            <h3 className="font-garamond text-xl font-semibold text-ink-black mb-2">
              Your brand is empty
            </h3>
            <p className="text-sm text-metadata-grey font-inter max-w-md mx-auto mb-6 leading-relaxed">
              Let&apos;s give Easel something real to work with. Connect your
              website, upload brand files, or import a spreadsheet. Easel will turn
              them into structured content, assets, tone signals, proof points,
              and Brand DNA suggestions.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setDrawerKey("website")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                Connect website
              </button>
              <button
                onClick={() => setDrawerKey("upload")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-soft-grey text-xs font-medium font-inter text-ink-black hover:bg-paper transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload brand files
              </button>
            </div>
          </div>
        )}

        {/* Main grid */}
        {(!loading || connectors.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-8">
              <section>
                <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider mb-4">
                  Source connectors
                </h2>
                <SourceConnectorGrid
                  connectors={connectors}
                  onConnect={(key) => setDrawerKey(key)}
                  onManage={(c) => setDetailConnector(c)}
                />
              </section>

              {connectors.length > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
                      Connected sources
                    </h2>
                    <button
                      onClick={handleHealthCheckAll}
                      disabled={healthCheckingIds.length > 0}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-easel-green hover:text-easel-green/80 transition-colors font-inter disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${healthCheckingIds.length > 0 ? "animate-spin" : ""}`} />
                      Re-scan all
                    </button>
                  </div>
                  <ConnectedSourcesList
                    connectors={connectors}
                    onView={(c) => setDetailConnector(c)}
                    onSync={handleHealthCheckAll}
                    onSettings={(c) => setDetailConnector(c)}
                    onDisconnect={handleDisconnect}
                    onHealthCheck={handleHealthCheck}
                    healthCheckingIds={healthCheckingIds}
                  />
                </section>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-6">
              <ContentReadinessPanel
                score={readinessScore}
                dimensions={readinessDimensions}
                loading={loading}
              />
              <DNASuggestionsPanel
                suggestions={dnaSuggestions}
                onAccept={handleAcceptDna}
                onIgnore={handleIgnoreDna}
                loading={loading}
              />

              {/* Readiness warning banner */}
              {readinessScore < 50 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                  <RefreshCw className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-amber-800 font-inter mb-0.5">
                      Limited source material
                    </p>
                    <p className="text-[11px] text-amber-700 font-inter leading-relaxed">
                      Add sources to improve accuracy and reduce manual editing.
                      Generated content may need more review without a strong
                      source base.
                    </p>
                  </div>
                </div>
              )}

              {/* Source pack builder hint */}
              {connectors.length > 0 && (
                <div className="bg-white border border-soft-grey rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <DatabaseZap className="w-4 h-4 text-easel-green" />
                    <h3 className="font-inter text-sm font-semibold text-ink-black">
                      Source Pack
                    </h3>
                  </div>
                  <p className="text-xs text-metadata-grey font-inter leading-relaxed mb-3">
                    Build a composer-ready Source Pack from your connected
                    sources. This is the only content object the editor reads.
                  </p>
                  <Link
                    to="/studio/source-packs/builder"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-easel-green/10 text-easel-green text-xs font-medium font-inter hover:bg-easel-green/20 transition-colors whitespace-nowrap"
                  >
                    <PackageOpen className="w-3.5 h-3.5" />
                    Build Source Pack
                  </Link>
                  <Link
                    to="/studio/editor"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-easel-green hover:underline font-inter"
                  >
                    Open Editor
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Drawers */}
      {drawerKey && (
        <ConnectorDrawer
          connectorKey={drawerKey}
          onClose={() => setDrawerKey(null)}
          onConnect={handleConnect}
          connecting={connecting}
        />
      )}

      {detailConnector && (
        <SourceDetailDrawer
          connector={detailConnector}
          entities={entities}
          assets={assets}
          claims={claims}
          syncRuns={syncRuns}
          onClose={() => setDetailConnector(null)}
          onResync={handleHealthCheck}
          onDisconnect={handleDisconnect}
          syncingId={detailConnector ? healthCheckingIds.includes(detailConnector.id) : false}
        />
      )}
    </div>
  );
}

export default function BrandSourcesPage() {
  return (
    <BrandConfigProvider>
      <BrandSourcesContent />
    </BrandConfigProvider>
  );
}