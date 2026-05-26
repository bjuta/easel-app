import { useState, useEffect } from "react";
import { getChannelMeta, type PublishConnector } from "@/hooks/usePublishConnectors";
import {
  X,
  Globe,
  KeyRound,
  User,
  FileText,
  Link,
  Hash,
  Store,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Trash2,
  TestTube,
} from "lucide-react";

interface Props {
  channelKey: string;
  existing?: PublishConnector | null;
  onSave: (displayName: string, settings: Record<string, unknown>) => void;
  onDelete?: () => void;
  onTest?: () => void;
  onClose: () => void;
  saving?: boolean;
  testing?: boolean;
  testResult?: { success: boolean; message?: string } | null;
}

function InputRow({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  icon: Icon,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  icon: React.ElementType;
  required?: boolean;
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-xs font-medium text-ink-black font-inter mb-1.5">
        <Icon className="w-3.5 h-3.5 text-metadata-grey" />
        {label}
        {required && <span className="text-red-400">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green transition-colors"
      />
    </div>
  );
}

export default function ChannelSetupDrawer({
  channelKey,
  existing,
  onSave,
  onDelete,
  onTest,
  onClose,
  saving,
  testing,
  testResult,
}: Props) {
  const meta = getChannelMeta(channelKey);
  const isWebhook = channelKey === "webhook";
  const isWordPress = channelKey === "wordpress";
  const isShopify = channelKey === "shopify";
  const isSocial = ["instagram", "tiktok", "facebook", "linkedin"].includes(channelKey);

  const [displayName, setDisplayName] = useState(existing?.display_name || meta.label);
  const [settings, setSettings] = useState<Record<string, string>>(
    (existing?.settings as Record<string, string>) || {}
  );

  useEffect(() => {
    if (existing) {
      setDisplayName(existing.display_name || meta.label);
      setSettings((existing.settings as Record<string, string>) || {});
    } else {
      setDisplayName(meta.label);
      setSettings({});
    }
  }, [channelKey, existing, meta.label]);

  const updateSetting = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const canSave = () => {
    if (!displayName.trim()) return false;
    if (isWordPress) {
      return !!settings.site_url?.trim() && !!settings.username?.trim() && !!settings.app_password?.trim();
    }
    if (isShopify) {
      return !!settings.shop_domain?.trim() && !!settings.storefront_token?.trim();
    }
    if (isWebhook) {
      return !!settings.webhook_url?.trim();
    }
    if (isSocial) {
      return !!settings.account_id?.trim() || !!settings.webhook_url?.trim();
    }
    return true;
  };

  const handleSave = () => {
    onSave(displayName, settings as Record<string, unknown>);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center pointer-events-none">
      <div className="absolute inset-0 bg-black/20 pointer-events-auto" onClick={onClose} />
      <div className="relative bg-white w-full sm:w-[480px] sm:rounded-xl sm:mx-4 sm:my-8 rounded-t-xl max-h-[90vh] overflow-y-auto pointer-events-auto shadow-xl border border-soft-grey">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-soft-grey sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center bg-paper`}>
              <i className={`${meta.icon} text-lg ${meta.color}`} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink-black font-inter">
                {existing ? "Edit" : "Connect"} {meta.label}
              </h3>
              <p className="text-[11px] text-metadata-grey font-inter">
                {existing ? "Update your connection settings" : meta.desc}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md hover:bg-soft-grey/50 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-metadata-grey" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5 space-y-4">
          <InputRow
            label="Connection name"
            value={displayName}
            onChange={setDisplayName}
            placeholder={`My ${meta.label} channel`}
            icon={Hash}
            required
          />

          {isWordPress && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-[11px] text-amber-800 font-inter leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                  Use an <strong>Application Password</strong> from WordPress admin (Users &gt; Profile &gt; Application Passwords).
                  Do not use your login password.
                </p>
              </div>
              <InputRow
                label="Site URL"
                value={settings.site_url || ""}
                onChange={(v) => updateSetting("site_url", v)}
                placeholder="https://myblog.com"
                icon={Globe}
                required
              />
              <InputRow
                label="Username"
                value={settings.username || ""}
                onChange={(v) => updateSetting("username", v)}
                placeholder="admin"
                icon={User}
                required
              />
              <InputRow
                label="Application Password"
                type="password"
                value={settings.app_password || ""}
                onChange={(v) => updateSetting("app_password", v)}
                placeholder="xxxx xxxx xxxx xxxx xxxx xxxx"
                icon={KeyRound}
                required
              />
              <InputRow
                label="Default post type"
                value={settings.default_post_type || ""}
                onChange={(v) => updateSetting("default_post_type", v)}
                placeholder="posts"
                icon={FileText}
              />
            </div>
          )}

          {isShopify && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-[11px] text-amber-800 font-inter leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                  Requires a Shopify Storefront Access Token with <code>unauthenticated_read_product_listings</code> scope.
                  For full product creation, Admin API credentials are needed.
                </p>
              </div>
              <InputRow
                label="Shop domain"
                value={settings.shop_domain || ""}
                onChange={(v) => updateSetting("shop_domain", v)}
                placeholder="my-store.myshopify.com"
                icon={Store}
                required
              />
              <InputRow
                label="Storefront Access Token"
                type="password"
                value={settings.storefront_token || ""}
                onChange={(v) => updateSetting("storefront_token", v)}
                placeholder="shpat_xxxxxxxxxxxxxxxx"
                icon={KeyRound}
                required
              />
            </div>
          )}

          {isSocial && (
            <div className="space-y-4">
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg">
                <p className="text-[11px] text-sky-800 font-inter leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                  For live posting, provide a <strong>webhook URL</strong> that proxies to the platform API
                  (e.g., via Buffer, Make, or a custom service). Without a webhook, publishes will be simulated.
                </p>
              </div>
              <InputRow
                label="Account / Page ID"
                value={settings.account_id || ""}
                onChange={(v) => updateSetting("account_id", v)}
                placeholder="@handle or page ID"
                icon={User}
              />
              <InputRow
                label="Webhook proxy URL (optional)"
                value={settings.webhook_url || ""}
                onChange={(v) => updateSetting("webhook_url", v)}
                placeholder="https://hooks.make.com/..."
                icon={Link}
              />
            </div>
          )}

          {isWebhook && (
            <div className="space-y-4">
              <InputRow
                label="Webhook URL"
                value={settings.webhook_url || ""}
                onChange={(v) => updateSetting("webhook_url", v)}
                placeholder="https://api.example.com/incoming"
                icon={Link}
                required
              />
              <InputRow
                label="Custom header name (optional)"
                value={settings.header_name || ""}
                onChange={(v) => updateSetting("header_name", v)}
                placeholder="X-API-Key"
                icon={KeyRound}
              />
              <InputRow
                label="Custom header value (optional)"
                type="password"
                value={settings.header_value || ""}
                onChange={(v) => updateSetting("header_value", v)}
                placeholder="Bearer ..."
                icon={KeyRound}
              />
            </div>
          )}

          {/* Test result */}
          {testResult && (
            <div
              className={`p-3 rounded-lg border flex items-start gap-2 ${
                testResult.success
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-red-50 border-red-200"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              )}
              <p
                className={`text-[11px] font-inter leading-relaxed ${
                  testResult.success ? "text-emerald-800" : "text-red-700"
                }`}
              >
                {testResult.message}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-soft-grey flex items-center gap-2 sticky bottom-0 bg-white">
          {existing && onDelete && (
            <button
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-600 text-xs font-medium font-inter hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Disconnect
            </button>
          )}
          <div className="flex-1" />
          {onTest && (
            <button
              onClick={onTest}
              disabled={testing || !canSave()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey text-xs font-medium font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20 transition-colors disabled:opacity-50"
            >
              {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <TestTube className="w-3.5 h-3.5" />}
              Test
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving || !canSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-medium font-inter hover:bg-soft-black transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            {existing ? "Save changes" : "Connect channel"}
          </button>
        </div>
      </div>
    </div>
  );
}