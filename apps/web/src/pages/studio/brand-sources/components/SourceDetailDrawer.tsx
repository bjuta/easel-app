import { useState } from "react";
import {
  X,
  Globe,
  Upload,
  FileSpreadsheet,
  FileText,
  Music,
  ShoppingBag,
  Folders,
  Share2,
  Code,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Image,
  Shield,
  TrendingUp,
  ChevronRight,
  Unlink,
} from "lucide-react";
import type { Connector, SourceEntity, SourceAsset, SourceClaim, SyncRun } from "../types";

const ICONS: Record<string, typeof Globe> = {
  website: Globe,
  upload: Upload,
  csv: FileSpreadsheet,
  wordpress: FileText,
  wakilisha: Music,
  shopify: ShoppingBag,
  drive: Folders,
  social: Share2,
  api: Code,
};

const STATUS_STYLES: Record<string, string> = {
  healthy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  syncing: "bg-blue-50 text-blue-700 border-blue-200",
  needs_review: "bg-amber-50 text-amber-700 border-amber-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  expired: "bg-stone-100 text-stone-600 border-stone-200",
  disconnected: "bg-stone-100 text-stone-500 border-stone-200",
};

const TABS = [
  "Overview",
  "Content found",
  "Assets",
  "Claims",
  "DNA suggestions",
  "Sync history",
];

interface SourceDetailDrawerProps {
  connector: Connector | null;
  entities: SourceEntity[];
  assets: SourceAsset[];
  claims: SourceClaim[];
  syncRuns: SyncRun[];
  onClose: () => void;
  onResync: (connector: Connector) => void;
  onDisconnect: (connector: Connector) => void;
  syncingId?: number | boolean | null;
}

export default function SourceDetailDrawer({
  connector,
  entities,
  assets,
  claims,
  syncRuns,
  onClose,
  onResync,
  onDisconnect,
  syncingId,
}: SourceDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState("Overview");

  if (!connector) return null;

  const Icon = ICONS[connector.connector_key] || Globe;
  const isSyncing =
    syncingId === connector.id ||
    syncingId === true ||
    connector.status === "syncing";

  const filteredEntities = entities.filter(
    (e) => e.source === connector.display_name || e.source === connector.connector_type
  );
  const filteredAssets = assets.filter(
    (a) => a.freshness === "current" || a.freshness === "stale"
  );
  const filteredClaims = claims;

  const entityTypeCounts: Record<string, number> = {};
  filteredEntities.forEach((e) => {
    entityTypeCounts[e.entity_type] = (entityTypeCounts[e.entity_type] || 0) + 1;
  });

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="sticky top-0 bg-white z-10 border-b border-soft-grey px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-paper flex items-center justify-center">
              <Icon className="w-5 h-5 text-ink-black" />
            </div>
            <div>
              <h2 className="font-garamond text-lg font-semibold text-ink-black">
                {connector.display_name || connector.connector_type}
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                    STATUS_STYLES[connector.status] || STATUS_STYLES.healthy
                  }`}
                >
                  {connector.status === "syncing" ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                  {connector.status}
                </span>
                <span className="text-[11px] text-metadata-grey font-inter capitalize">
                  {connector.connector_type}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onResync(connector)}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-inter text-ink-black hover:bg-paper transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`}
              />
              {isSyncing ? "Syncing..." : "Re-scan"}
            </button>
            <button
              onClick={() => onDisconnect(connector)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-inter text-red-600 hover:bg-red-50 transition-colors"
            >
              <Unlink className="w-3.5 h-3.5" />
              Disconnect
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-metadata-grey" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="shrink-0 border-b border-soft-grey px-6">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-2.5 text-xs font-medium font-inter whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab
                    ? "border-ink-black text-ink-black"
                    : "border-transparent text-metadata-grey hover:text-ink-black"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {activeTab === "Overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: "Raw items", value: connector.items_found, icon: FileText },
                  { label: "Entities", value: filteredEntities.length, icon: Globe },
                  { label: "Assets", value: filteredAssets.length, icon: Image },
                  { label: "Claims", value: filteredClaims.length, icon: Shield },
                  { label: "Sync runs", value: syncRuns.length, icon: RefreshCw },
                ].map((stat) => {
                  const SIcon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="bg-paper rounded-lg p-3 border border-soft-grey"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <SIcon className="w-3.5 h-3.5 text-metadata-grey" />
                        <span className="text-[11px] text-metadata-grey font-inter">
                          {stat.label}
                        </span>
                      </div>
                      <span className="text-lg font-semibold font-inter text-ink-black">
                        {stat.value}
                      </span>
                    </div>
                  );
                })}
              </div>

              {connector.last_synced_at && (
                <div className="bg-paper rounded-lg p-3 border border-soft-grey flex items-center gap-2">
                  <Clock className="w-4 h-4 text-metadata-grey" />
                  <span className="text-xs text-metadata-grey font-inter">
                    Last synced{" "}
                    {new Date(connector.last_synced_at).toLocaleString()}
                  </span>
                </div>
              )}

              {Object.keys(entityTypeCounts).length > 0 && (
                <div>
                  <h4 className="text-xs font-medium text-ink-black font-inter mb-2">
                    Entity breakdown
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(entityTypeCounts).map(([type, count]) => (
                      <span
                        key={type}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-black bg-paper border border-soft-grey px-2.5 py-1 rounded-lg font-inter capitalize"
                      >
                        {type.replace(/_/g, " ")}
                        <span className="text-metadata-grey">{count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "Content found" && (
            <div className="space-y-3">
              {filteredEntities.length === 0 ? (
                <div className="text-center py-8">
                  <Globe className="w-7 h-7 text-soft-grey mx-auto mb-2" />
                  <p className="text-xs text-metadata-grey font-inter">
                    No entities found from this source yet.
                  </p>
                </div>
              ) : (
                filteredEntities.map((entity) => (
                  <div
                    key={entity.id}
                    className="flex items-start gap-3 rounded-lg border border-soft-grey p-3 hover:border-easel-green/30 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4 text-metadata-grey" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-ink-black font-inter truncate">
                          {entity.title}
                        </p>
                        {entity.needs_review && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertCircle className="w-3 h-3" />
                            Needs review
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
                        <span className="capitalize">
                          {entity.entity_type.replace(/_/g, " ")}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-soft-grey" />
                        <span
                          className={`capitalize ${
                            entity.freshness === "current"
                              ? "text-emerald-600"
                              : entity.freshness === "stale"
                              ? "text-amber-600"
                              : "text-red-500"
                          }`}
                        >
                          {entity.freshness}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-soft-grey" />
                        <span>{entity.confidence}% confidence</span>
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={entity.usable}
                        onChange={() => {}}
                        className="w-4 h-4 rounded border-soft-grey accent-easel-green"
                      />
                      <span className="text-[11px] text-metadata-grey font-inter">
                        Use
                      </span>
                    </label>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "Assets" && (
            <div className="space-y-3">
              {filteredAssets.length === 0 ? (
                <div className="text-center py-8">
                  <Image className="w-7 h-7 text-soft-grey mx-auto mb-2" />
                  <p className="text-xs text-metadata-grey font-inter">
                    No assets found from this source yet.
                  </p>
                </div>
              ) : (
                filteredAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-start gap-3 rounded-lg border border-soft-grey p-3 hover:border-easel-green/30 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-lg bg-paper flex items-center justify-center shrink-0 overflow-hidden">
                      {asset.thumbnail ? (
                        <img
                          src={asset.thumbnail}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Image className="w-5 h-5 text-soft-grey" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-ink-black font-inter">
                          {asset.asset_type}
                        </p>
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            asset.approval_state === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : asset.approval_state === "restricted"
                              ? "bg-red-50 text-red-700"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {asset.approval_state}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
                        <span>{asset.dimensions}</span>
                        <span className="w-1 h-1 rounded-full bg-soft-grey" />
                        <span>Quality {asset.quality_score}%</span>
                        <span className="w-1 h-1 rounded-full bg-soft-grey" />
                        <span className="capitalize">{asset.freshness}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button className="text-[11px] font-medium text-easel-green hover:underline font-inter">
                        Approve
                      </button>
                      <button className="text-[11px] font-medium text-red-500 hover:underline font-inter">
                        Restrict
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "Claims" && (
            <div className="space-y-3">
              {filteredClaims.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="w-7 h-7 text-soft-grey mx-auto mb-2" />
                  <p className="text-xs text-metadata-grey font-inter">
                    No claims extracted from this source yet.
                  </p>
                </div>
              ) : (
                filteredClaims.map((claim) => (
                  <div
                    key={claim.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      claim.status === "active"
                        ? "border-emerald-100 bg-emerald-50/20"
                        : claim.status === "needs_review"
                        ? "border-amber-100 bg-amber-50/20"
                        : "border-soft-grey"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="text-sm font-medium text-ink-black font-inter">
                        {claim.claim_text}
                      </p>
                      <span
                        className={`shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          claim.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : claim.status === "needs_review"
                            ? "bg-amber-50 text-amber-700"
                            : claim.status === "expired"
                            ? "bg-stone-100 text-stone-600"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {claim.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-metadata-grey font-inter">
                      <span className="truncate">{claim.evidence}</span>
                      <span className="w-1 h-1 rounded-full bg-soft-grey shrink-0" />
                      <span>{claim.confidence}% confidence</span>
                    </div>
                    {claim.status === "needs_review" && (
                      <div className="flex items-center gap-3 mt-2">
                        <button className="text-[11px] font-medium text-easel-green hover:underline font-inter">
                          Approve
                        </button>
                        <button className="text-[11px] font-medium text-red-500 hover:underline font-inter">
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "DNA suggestions" && (
            <div className="text-center py-8">
              <TrendingUp className="w-7 h-7 text-soft-grey mx-auto mb-2" />
              <p className="text-xs text-metadata-grey font-inter">
                DNA suggestions for this source appear in the main panel.
              </p>
            </div>
          )}

          {activeTab === "Sync history" && (
            <div className="space-y-3">
              {syncRuns.length === 0 ? (
                <div className="text-center py-8">
                  <RefreshCw className="w-7 h-7 text-soft-grey mx-auto mb-2" />
                  <p className="text-xs text-metadata-grey font-inter">
                    No sync runs recorded yet.
                  </p>
                </div>
              ) : (
                syncRuns.map((run) => (
                  <div
                    key={run.id}
                    className="rounded-lg border border-soft-grey p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {run.status === "running" ? (
                          <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
                        ) : run.status === "completed" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-500" />
                        )}
                        <span className="text-sm font-medium text-ink-black font-inter capitalize">
                          {run.status}
                        </span>
                      </div>
                      <span className="text-[11px] text-metadata-grey font-inter">
                        {new Date(run.started_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[
                        { label: "Seen", value: run.items_seen },
                        { label: "Created", value: run.items_created },
                        { label: "Updated", value: run.items_updated },
                        { label: "Failed", value: run.items_failed },
                      ].map((stat) => (
                        <div key={stat.label} className="bg-paper rounded p-2">
                          <div className="text-sm font-semibold font-inter text-ink-black">
                            {stat.value}
                          </div>
                          <div className="text-[10px] text-metadata-grey font-inter">
                            {stat.label}
                          </div>
                        </div>
                      ))}
                    </div>
                    {run.error_message && (
                      <p className="mt-2 text-[11px] text-red-500 font-inter bg-red-50 rounded p-2">
                        {run.error_message}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}