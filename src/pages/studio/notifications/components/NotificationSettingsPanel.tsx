import { useEffect, useState, useCallback } from "react";
import {
  Mail,
  Smartphone,
  Moon,
  Clock,
  Save,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  Globe,
  Megaphone,
  VolumeX,
  Volume2,
  BellOff,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useStudioNotifications } from "@/contexts/StudioNotificationContext";

interface NotificationSettings {
  id?: number;
  user_id: string;
  organization_id: number;
  email_enabled: boolean;
  review_email_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  timezone_offset: number;
  mute_sounds: boolean;
}

interface Campaign {
  id: number;
  name: string;
  description: string | null;
  status: string;
}

interface CampaignFilter {
  id?: number;
  campaign_id: number;
  muted: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  user_id: "",
  organization_id: 0,
  email_enabled: true,
  review_email_enabled: true,
  quiet_hours_enabled: false,
  quiet_hours_start: "22:00",
  quiet_hours_end: "08:00",
  timezone_offset: 0,
  mute_sounds: false,
};

const TIMEZONE_OPTIONS = [
  { label: "UTC (London)", offset: 0 },
  { label: "GMT-1", offset: -60 },
  { label: "EST (New York)", offset: -300 },
  { label: "CST (Chicago)", offset: -360 },
  { label: "MST (Denver)", offset: -420 },
  { label: "PST (Los Angeles)", offset: -480 },
  { label: "CET (Berlin/Paris)", offset: 60 },
  { label: "EET (Athens)", offset: 120 },
  { label: "IST (Mumbai)", offset: 330 },
  { label: "SGT (Singapore)", offset: 480 },
  { label: "JST (Tokyo)", offset: 540 },
  { label: "AEST (Sydney)", offset: 600 },
  { label: "NZST (Auckland)", offset: 720 },
];

function ToggleRow({
  icon: Icon,
  title,
  desc,
  checked,
  onChange,
  disabled = false,
}: {
  icon: typeof Mail;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-4 p-4 rounded-lg border transition-colors ${
        disabled
          ? "bg-paper/50 border-soft-grey/60 opacity-60"
          : "bg-white border-soft-grey hover:border-easel-green/30"
      }`}
    >
      <div className="w-9 h-9 rounded-md bg-paper flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-ink-black" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-inter text-sm font-medium text-ink-black">{title}</h3>
          <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => !disabled && onChange(!checked)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-easel-green focus-visible:ring-offset-2 ${
              disabled ? "cursor-not-allowed" : ""
            } ${checked ? "bg-easel-green" : "bg-soft-grey"}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${
                checked ? "translate-x-6" : "translate-x-1"
              }`}
              style={{ marginTop: "4px" }}
            />
          </button>
        </div>
        <p className="text-xs text-metadata-grey mt-1 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

interface NotificationSettingsPanelProps {
  onDirtyChange?: (dirty: boolean) => void;
}

export default function NotificationSettingsPanel({ onDirtyChange }: NotificationSettingsPanelProps) {
  const { organizationId, user } = useBrandConfig();
  const { setMuteSounds } = useStudioNotifications();

  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [original, setOriginal] = useState<NotificationSettings | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignFilters, setCampaignFilters] = useState<Record<number, CampaignFilter>>();
  const [originalFilters, setOriginalFilters] = useState<Record<number, CampaignFilter>>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    if (!user?.id || !organizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const { data, error: err } = await supabase
        .from("studio_notification_settings")
        .select("*")
        .eq("user_id", user.id)
        .eq("organization_id", organizationId)
        .maybeSingle();

      if (err) {
        setError("Failed to load settings.");
        setLoading(false);
        return;
      }

      if (data) {
        const s: NotificationSettings = {
          id: data.id,
          user_id: data.user_id,
          organization_id: data.organization_id,
          email_enabled: data.email_enabled ?? true,
          review_email_enabled: data.review_email_enabled ?? true,
          quiet_hours_enabled: data.quiet_hours_enabled ?? false,
          quiet_hours_start: data.quiet_hours_start || "22:00",
          quiet_hours_end: data.quiet_hours_end || "08:00",
          timezone_offset: data.timezone_offset ?? 0,
          mute_sounds: data.mute_sounds ?? false,
        };
        setSettings(s);
        setOriginal(s);
      } else {
        const defaults = { ...DEFAULT_SETTINGS, user_id: user.id, organization_id: organizationId };
        setSettings(defaults);
        setOriginal(null);
      }

      const { data: campaignsData, error: campaignsErr } = await supabase
        .from("studio_campaigns")
        .select("id, name, description, status")
        .eq("organization_id", organizationId)
        .eq("status", "active")
        .order("name");

      if (!campaignsErr && campaignsData) {
        setCampaigns(campaignsData);
      } else {
        setCampaigns([]);
      }

      const { data: filtersData, error: filtersErr } = await supabase
        .from("studio_notification_campaign_filters")
        .select("id, campaign_id, muted")
        .eq("user_id", user.id)
        .eq("organization_id", organizationId);

      if (!filtersErr && filtersData) {
        const map: Record<number, CampaignFilter> = {};
        for (const f of filtersData) {
          map[f.campaign_id] = { id: f.id, campaign_id: f.campaign_id, muted: f.muted };
        }
        setCampaignFilters(map);
        setOriginalFilters(map);
      } else {
        setCampaignFilters({});
        setOriginalFilters({});
      }
    } catch {
      setError("Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, [user?.id, organizationId]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const dirtySettings =
    !original ||
    settings.email_enabled !== original.email_enabled ||
    settings.review_email_enabled !== original.review_email_enabled ||
    settings.quiet_hours_enabled !== original.quiet_hours_enabled ||
    settings.quiet_hours_start !== original.quiet_hours_start ||
    settings.quiet_hours_end !== original.quiet_hours_end ||
    settings.timezone_offset !== original.timezone_offset ||
    settings.mute_sounds !== original.mute_sounds;

  const dirtyFilters = campaigns.some((c) => {
    const current = campaignFilters[c.id]?.muted ?? false;
    const orig = originalFilters[c.id]?.muted ?? false;
    return current !== orig;
  });

  const dirty = dirtySettings || dirtyFilters;

  // Emit dirty state to parent
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  // Clear saved indicator when user makes new changes
  useEffect(() => {
    if (dirty && saved) {
      setSaved(false);
    }
  }, [dirty, saved]);

  const handleSave = useCallback(async () => {
    if (!user?.id || !organizationId) return;
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const payload: Record<string, unknown> = {
        user_id: user.id,
        organization_id: organizationId,
        email_enabled: settings.email_enabled,
        review_email_enabled: settings.review_email_enabled,
        quiet_hours_enabled: settings.quiet_hours_enabled,
        quiet_hours_start: settings.quiet_hours_start,
        quiet_hours_end: settings.quiet_hours_end,
        timezone_offset: settings.timezone_offset,
        mute_sounds: settings.mute_sounds,
      };

      if (original?.id) {
        payload.id = original.id;
      }

      const { error: err } = await supabase
        .from("studio_notification_settings")
        .upsert(payload, { onConflict: "user_id,organization_id" });

      if (err) {
        setError("Failed to save settings. Please try again.");
        setSaving(false);
        return;
      }

      const filtersToSave = campaigns
        .filter((c) => {
          const current = campaignFilters[c.id]?.muted ?? false;
          const orig = originalFilters[c.id]?.muted ?? false;
          return current !== orig;
        })
        .map((c) => ({
          user_id: user.id,
          organization_id: organizationId,
          campaign_id: c.id,
          muted: campaignFilters[c.id]?.muted ?? false,
        }));

      if (filtersToSave.length > 0) {
        const { error: filtersErr } = await supabase
          .from("studio_notification_campaign_filters")
          .upsert(filtersToSave, { onConflict: "user_id,organization_id,campaign_id" });

        if (filtersErr) {
          setError("Saved general settings, but failed to save campaign filters.");
          setSaving(false);
          return;
        }
      }

      setSaved(true);
      setSaving(false);
      setOriginal({ ...settings });
      setOriginalFilters({ ...campaignFilters });
    } catch (e) {
      const message = e instanceof Error ? e.message : "An unexpected error occurred.";
      setError(`Save failed: ${message}`);
      setSaving(false);
    }
  }, [user?.id, organizationId, settings, original, campaigns, campaignFilters, originalFilters]);

  function update<K extends keyof NotificationSettings>(key: K, value: NotificationSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function toggleCampaignMute(campaignId: number) {
    setCampaignFilters((prev) => ({
      ...prev,
      [campaignId]: {
        ...(prev[campaignId] || { campaign_id: campaignId }),
        muted: !(prev[campaignId]?.muted ?? false),
      },
    }));
  }

  const emailDisabled = !settings.email_enabled;
  const inQuietHours = settings.quiet_hours_enabled;
  const mutedCount = campaigns.filter((c) => campaignFilters[c.id]?.muted).length;

  function formatLocalTime(): string {
    const offset = settings.timezone_offset;
    const now = new Date();
    const utcMs = now.getTime();
    const localMs = utcMs + offset * 60000;
    const localDate = new Date(localMs);
    return localDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }) + " (your local time)";
  }

  if (!organizationId) {
    return (
      <div className="bg-white rounded-lg border border-soft-grey p-6 text-center">
        <ShieldAlert className="w-7 h-7 text-metadata-grey mx-auto mb-2" />
        <h3 className="font-garamond text-base font-semibold text-ink-black mb-1">
          Select an Organization
        </h3>
        <p className="text-xs text-metadata-grey">
          Choose an organization from the navbar to manage your notification preferences.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-soft-grey p-10 text-center">
        <Loader2 className="w-5 h-5 animate-spin text-metadata-grey mx-auto" />
        <p className="text-xs text-metadata-grey mt-2">Loading preferences…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Channel preferences */}
      <section>
        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Delivery Channels
        </h2>
        <div className="space-y-3">
          <ToggleRow
            icon={Mail}
            title="Email notifications"
            desc="Receive emails for review actions, approvals, and team updates. Turn off to stay in-app only."
            checked={settings.email_enabled}
            onChange={(v) => update("email_enabled", v)}
          />
          <ToggleRow
            icon={Mail}
            title="Review emails"
            desc="Send me an email when an external reviewer approves, rejects, or comments on an asset."
            checked={settings.review_email_enabled}
            onChange={(v) => update("review_email_enabled", v)}
            disabled={emailDisabled}
          />
        </div>
        {emailDisabled && (
          <p className="text-[11px] text-metadata-grey mt-2 flex items-center gap-1.5">
            <Smartphone className="w-3 h-3" />
            You will only receive in-app notifications while email is off.
          </p>
        )}
      </section>

      {/* Sound & Haptics */}
      <section>
        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Sound &amp; Haptics
        </h2>
        <div className="space-y-3">
          <ToggleRow
            icon={BellOff}
            title="Mute notification sounds"
            desc="Silence audio alerts and haptic feedback for in-app push notifications. Visual toasts will still appear."
            checked={settings.mute_sounds}
            onChange={(v) => {
              update("mute_sounds", v);
              setMuteSounds(v);
            }}
          />
        </div>
        {settings.mute_sounds && (
          <p className="text-[11px] text-metadata-grey mt-2 flex items-center gap-1.5">
            <VolumeX className="w-3 h-3" />
            Sounds and haptics are muted. You will still see visual toast banners.
          </p>
        )}
      </section>

      {/* Quiet hours */}
      <section>
        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Quiet Hours
        </h2>
        <div
          className={`p-4 rounded-lg border transition-colors ${
            inQuietHours
              ? "bg-white border-easel-green/30"
              : "bg-white border-soft-grey"
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="w-9 h-9 rounded-md bg-paper flex items-center justify-center shrink-0 mt-0.5">
              <Moon className="w-4 h-4 text-ink-black" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-inter text-sm font-medium text-ink-black">
                    Enable quiet hours
                  </h3>
                  <p className="text-xs text-metadata-grey mt-1">
                    Pause non-urgent emails during your focus window. Review comments
                    still appear in-app instantly.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={inQuietHours}
                  onClick={() => update("quiet_hours_enabled", !inQuietHours)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-easel-green focus-visible:ring-offset-2 ${
                    inQuietHours ? "bg-easel-green" : "bg-soft-grey"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${
                      inQuietHours ? "translate-x-6" : "translate-x-1"
                    }`}
                    style={{ marginTop: "4px" }}
                  />
                </button>
              </div>

              {inQuietHours && (
                <>
                  <div className="mt-4 mb-4">
                    <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                      Your Timezone
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                      <select
                        value={settings.timezone_offset}
                        onChange={(e) => update("timezone_offset", Number(e.target.value))}
                        className="w-full pl-9 pr-3 py-2.5 rounded-md border border-soft-grey bg-paper text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter appearance-none"
                      >
                        {TIMEZONE_OPTIONS.map((tz) => (
                          <option key={tz.offset} value={tz.offset}>
                            {tz.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-[11px] text-metadata-grey mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Current local time: {formatLocalTime()}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                        Start
                      </label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                        <input
                          type="time"
                          value={settings.quiet_hours_start}
                          onChange={(e) => update("quiet_hours_start", e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-md border border-soft-grey bg-paper text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                        End
                      </label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                        <input
                          type="time"
                          value={settings.quiet_hours_end}
                          onChange={(e) => update("quiet_hours_end", e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-md border border-soft-grey bg-paper text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Campaign filters */}
      <section>
        <h2 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Campaign Filters
        </h2>
        <div className="bg-white rounded-lg border border-soft-grey p-4">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-9 h-9 rounded-md bg-paper flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4 text-ink-black" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-inter text-sm font-medium text-ink-black">
                Mute specific campaign alerts
              </h3>
              <p className="text-xs text-metadata-grey mt-1 leading-relaxed">
                Turn off email notifications for individual campaigns while keeping
                in-app alerts. This is useful when you are not involved in a campaign
                but still want to see updates inside the studio.
              </p>
            </div>
          </div>

          {campaigns.length === 0 ? (
            <p className="text-xs text-metadata-grey text-center py-4">
              No active campaigns in this organization.
            </p>
          ) : (
            <div className="space-y-2">
              {campaigns.map((campaign) => {
                const isMuted = campaignFilters[campaign.id]?.muted ?? false;
                return (
                  <div
                    key={campaign.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-md border transition-colors ${
                      isMuted
                        ? "bg-paper/60 border-soft-grey/70"
                        : "bg-white border-soft-grey/50 hover:border-easel-green/20"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-md bg-paper flex items-center justify-center shrink-0">
                        {isMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-metadata-grey" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-ink-black" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink-black truncate">
                          {campaign.name}
                        </p>
                        {campaign.description && (
                          <p className="text-[11px] text-metadata-grey truncate">
                            {campaign.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isMuted}
                      onClick={() => toggleCampaignMute(campaign.id)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-easel-green focus-visible:ring-offset-2 ${
                        isMuted ? "bg-metadata-grey" : "bg-easel-green"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform shadow-sm ${
                          isMuted ? "translate-x-1" : "translate-x-5"
                        }`}
                        style={{ marginTop: "3px" }}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {mutedCount > 0 && (
            <p className="text-[11px] text-metadata-grey mt-3 flex items-center gap-1.5">
              <VolumeX className="w-3 h-3" />
              {mutedCount} campaign{mutedCount > 1 ? "s" : ""} muted. Review emails for assets in these campaigns will be skipped.
            </p>
          )}
        </div>
      </section>

      {/* Summary preview */}
      <section className="bg-white rounded-lg border border-soft-grey p-4">
        <h3 className="font-inter text-xs font-semibold text-metadata-grey uppercase tracking-wider mb-3">
          Current Behaviour Preview
        </h3>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <div
              className={`w-2 h-2 rounded-full ${
                settings.email_enabled ? "bg-easel-green" : "bg-soft-grey"
              }`}
            />
            <span className="text-ink-black">
              Email delivery {settings.email_enabled ? "enabled" : "disabled"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div
              className={`w-2 h-2 rounded-full ${
                settings.review_email_enabled && settings.email_enabled
                  ? "bg-easel-green"
                  : "bg-soft-grey"
              }`}
            />
            <span className="text-ink-black">
              Review emails{" "}
              {settings.review_email_enabled && settings.email_enabled
                ? "enabled"
                : "disabled"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div
              className={`w-2 h-2 rounded-full ${
                settings.quiet_hours_enabled ? "bg-easel-green" : "bg-soft-grey"
              }`}
            />
            <span className="text-ink-black">
              Quiet hours {settings.quiet_hours_enabled ? "active" : "off"}
              {settings.quiet_hours_enabled && (
                <span className="text-metadata-grey ml-1">
                  ({settings.quiet_hours_start} – {settings.quiet_hours_end} ·{" "}
                  {TIMEZONE_OPTIONS.find((tz) => tz.offset === settings.timezone_offset)
                    ?.label || "UTC"})
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div
              className={`w-2 h-2 rounded-full ${
                settings.mute_sounds ? "bg-metadata-grey" : "bg-easel-green"
              }`}
            />
            <span className="text-ink-black">
              Notification sounds {settings.mute_sounds ? "muted" : "on"}
            </span>
          </div>
          {mutedCount > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-metadata-grey" />
              <span className="text-ink-black">
                {mutedCount} campaign{mutedCount > 1 ? "s" : ""} muted
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Actions */}
      <div className="flex items-center justify-between pt-2">
        <div className="min-h-[20px]">
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-easel-green">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved successfully
            </span>
          )}
          {error && !saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-500">
              <ShieldAlert className="w-3.5 h-3.5" />
              {error}
            </span>
          )}
        </div>
        <button
          onClick={handleSave}
          disabled={!dirty || saving}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
            dirty && !saving
              ? "bg-ink-black text-white hover:bg-soft-black"
              : "bg-soft-grey text-metadata-grey cursor-not-allowed"
          }`}
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  );
}