import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus, RefreshCw, Share2, Building2, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import { usePublishConnectors, getChannelMeta } from "@/hooks/usePublishConnectors";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import ChannelGrid from "./components/ChannelGrid";
import ChannelSetupDrawer from "./components/ChannelSetupDrawer";
import PublishLogPanel from "./components/PublishLogPanel";

function PublishConnectorsContent() {
  const { organizationId } = useBrandConfig();
  const { effectivePlan } = useSubscription(organizationId);
  const isTeamPlan = effectivePlan === "Team" || effectivePlan === "Enterprise";

  const {
    connectors,
    logs,
    loading,
    logsLoading,
    error,
    refresh,
    refreshLogs,
    createConnector,
    updateConnector,
    deleteConnector,
  } = usePublishConnectors(organizationId);

  const [drawerKey, setDrawerKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const existingConnector = drawerKey
    ? connectors.find((c) => c.channel_key === drawerKey) || null
    : null;

  const handleSave = useCallback(
    async (displayName: string, settings: Record<string, unknown>) => {
      setSaving(true);
      setTestResult(null);
      try {
        if (existingConnector) {
          await updateConnector(existingConnector.id, {
            display_name: displayName,
            settings,
          });
        } else if (drawerKey) {
          await createConnector(drawerKey, displayName, settings);
        }
        setDrawerKey(null);
      } finally {
        setSaving(false);
      }
    },
    [drawerKey, existingConnector, createConnector, updateConnector]
  );

  const handleDelete = useCallback(async () => {
    if (!existingConnector) return;
    setSaving(true);
    try {
      await deleteConnector(existingConnector.id);
      setDrawerKey(null);
    } finally {
      setSaving(false);
    }
  }, [existingConnector, deleteConnector]);

  const handleTest = useCallback(async () => {
    if (!existingConnector) return;
    setTesting(true);
    setTestResult(null);
    try {
      // Simple connectivity test based on channel type
      const settings = (existingConnector.settings || {}) as Record<string, unknown>;
      let success = false;
      let message = "";

      if (existingConnector.channel_key === "wordpress") {
        const url = (settings.site_url as string) || "";
        if (!url) {
          message = "Site URL is required for testing";
        } else {
          try {
            const res = await fetch(`${url.replace(/\/$/, "")}/wp-json/`, {
              method: "HEAD",
              signal: AbortSignal.timeout(8000),
            });
            success = res.ok;
            message = res.ok
              ? "WordPress REST API is reachable. Publishing should work."
              : `WordPress API returned ${res.status}. Check permalinks and authentication.`;
          } catch {
            message = "Could not reach WordPress site. Check the URL and SSL certificate.";
          }
        }
      } else if (existingConnector.channel_key === "shopify") {
        const domain = (settings.shop_domain as string) || "";
        if (!domain) {
          message = "Shop domain is required";
        } else {
          success = true;
          message = `Shopify connector configured for ${domain}. Storefront token validation happens on publish.`;
        }
      } else if (existingConnector.channel_key === "webhook") {
        const webhookUrl = (settings.webhook_url as string) || "";
        if (!webhookUrl) {
          message = "Webhook URL is required";
        } else {
          try {
            const res = await fetch(webhookUrl, {
              method: "HEAD",
              signal: AbortSignal.timeout(8000),
            });
            success = res.ok || res.status === 405; // 405 is acceptable for HEAD
            message = success
              ? "Webhook endpoint is reachable."
              : `Webhook returned ${res.status}. Verify the endpoint accepts POST requests.`;
          } catch {
            message = "Could not reach webhook URL.";
          }
        }
      } else {
        success = true;
        message = `${getChannelMeta(existingConnector.channel_key).label} connector is configured. Test publishing an asset to verify.`;
      }

      setTestResult({ success, message });
    } finally {
      setTesting(false);
    }
  }, [existingConnector]);

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-3 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
              <Share2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h1 className="font-garamond text-3xl font-semibold text-ink-black">Publish Connectors</h1>
              <p className="text-sm text-metadata-grey font-inter mt-0.5 max-w-xl">
                Push approved assets directly to external channels. Connect once, publish everywhere.
              </p>
            </div>
          </div>
        </div>

        {/* Plan gate */}
        {organizationId && !isTeamPlan && (
          <div className="mb-6">
            <UpgradeBanner feature="Publish connectors" requiredPlan="Team" currentPlan={effectivePlan} />
          </div>
        )}

        {/* No org */}
        {!organizationId && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <Building2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-inter font-medium">Select an Organization</p>
              <p className="text-xs text-amber-700 font-inter mt-0.5">
                Publish connectors are scoped to an organization. Choose one from the navbar dropdown.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {organizationId && isTeamPlan && (
          <>
            {/* Stats row */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-xs font-inter font-semibold text-ink-black">
                  {connectors.filter((c) => c.status === "connected").length}
                </span>
                <span className="text-[11px] font-inter text-metadata-grey">Connected</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-soft-grey bg-white">
                <Share2 className="w-3.5 h-3.5 text-metadata-grey" />
                <span className="text-xs font-inter font-semibold text-ink-black">
                  {logs.filter((l) => l.status === "published").length}
                </span>
                <span className="text-[11px] font-inter text-metadata-grey">Published</span>
              </div>
              <div className="flex-1" />
              <button
                onClick={() => refresh()}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                title="Refresh"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Channel Grid */}
            <section className="mb-8">
              <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider mb-4">
                Available channels
              </h2>
              {loading ? (
                <div className="bg-white rounded-xl border border-soft-grey p-8 text-center">
                  <Loader2 className="w-5 h-5 text-metadata-grey animate-spin mx-auto" />
                  <p className="text-xs text-metadata-grey font-inter mt-2">Loading connectors...</p>
                </div>
              ) : (
                <ChannelGrid connectors={connectors} onSelect={(key) => setDrawerKey(key)} />
              )}
            </section>

            {/* Publish Log */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
                  Publish history
                </h2>
                <button
                  onClick={() => refreshLogs()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-metadata-grey hover:text-ink-black transition-colors font-inter"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
              <PublishLogPanel logs={logs} loading={logsLoading} />
            </section>
          </>
        )}
      </main>

      {/* Setup Drawer */}
      {drawerKey && (
        <ChannelSetupDrawer
          channelKey={drawerKey}
          existing={existingConnector}
          onSave={handleSave}
          onDelete={existingConnector ? handleDelete : undefined}
          onTest={existingConnector ? handleTest : undefined}
          onClose={() => {
            setDrawerKey(null);
            setTestResult(null);
          }}
          saving={saving}
          testing={testing}
          testResult={testResult}
        />
      )}
    </div>
  );
}

export default function PublishConnectorsPage() {
  return (
    <BrandConfigProvider>
      <PublishConnectorsContent />
    </BrandConfigProvider>
  );
}