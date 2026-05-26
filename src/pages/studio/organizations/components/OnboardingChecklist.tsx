import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  LayoutTemplate,
  Users,
  Megaphone,
  Palette,
  ImageUp,
  X,
  ChevronRight,
  Sparkles,
  Loader2,
  Wifi,
} from "lucide-react";
import ConfettiCelebration from "@/components/feature/ConfettiCelebration";
import { supabase } from "@/lib/supabase";
import { useBrandConfig } from "@/contexts/BrandConfigContext";

interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  link: string;
  done: boolean;
}

interface OrgChecklistState {
  exploreTemplates: boolean;
  inviteMember: boolean;
  createCampaign: boolean;
  setupBrand: boolean;
  uploadAssets: boolean;
  dismissed: boolean;
  confettiFired: boolean;
}

const FIELD_MAP: Record<
  keyof Omit<OrgChecklistState, "dismissed" | "confettiFired">,
  string
> = {
  exploreTemplates: "explore_templates",
  inviteMember: "invite_member",
  createCampaign: "create_campaign",
  setupBrand: "setup_brand",
  uploadAssets: "upload_assets",
};

function defaultState(): OrgChecklistState {
  return {
    exploreTemplates: false,
    inviteMember: false,
    createCampaign: false,
    setupBrand: false,
    uploadAssets: false,
    dismissed: false,
    confettiFired: false,
  };
}

function getConfettiKey(orgId: number) {
  return `easel_org_checklist_confetti_${orgId}`;
}

function loadConfettiFired(orgId: number): boolean {
  try {
    return localStorage.getItem(getConfettiKey(orgId)) === "true";
  } catch {
    return false;
  }
}

function saveConfettiFired(orgId: number) {
  try {
    localStorage.setItem(getConfettiKey(orgId), "true");
  } catch {
    // ignore
  }
}

interface OnboardingChecklistProps {
  orgId: number;
  orgName: string;
  memberCount: number;
}

export default function OnboardingChecklist({
  orgId,
  orgName,
  memberCount,
}: OnboardingChecklistProps) {
  const { user } = useBrandConfig();
  const [state, setState] = useState<OrgChecklistState>(defaultState());
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [remoteToast, setRemoteToast] = useState<{ label: string; visible: boolean } | null>(null);
  const prevPercentRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingLocalWriteRef = useRef(false);

  // Load checklist from Supabase (with optional localStorage migration)
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);

    supabase
      .from("studio_onboarding_checklists")
      .select("*")
      .eq("user_id", user.id)
      .eq("organization_id", orgId)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (error) {
          setLoading(false);
          return;
        }

        if (data) {
          setState({
            exploreTemplates: data.explore_templates ?? false,
            inviteMember: data.invite_member ?? false,
            createCampaign: data.create_campaign ?? false,
            setupBrand: data.setup_brand ?? false,
            uploadAssets: data.upload_assets ?? false,
            dismissed: data.dismissed ?? false,
            confettiFired: loadConfettiFired(orgId),
          });
        } else {
          // Try migrating from localStorage
          let migrated = false;
          try {
            const localRaw = localStorage.getItem(`easel_org_checklist_${orgId}`);
            if (localRaw) {
              const local = JSON.parse(localRaw) as OrgChecklistState;
              await supabase.from("studio_onboarding_checklists").upsert(
                {
                  user_id: user.id,
                  organization_id: orgId,
                  explore_templates: local.exploreTemplates ?? false,
                  invite_member: local.inviteMember ?? false,
                  create_campaign: local.createCampaign ?? false,
                  setup_brand: local.setupBrand ?? false,
                  upload_assets: local.uploadAssets ?? false,
                  dismissed: local.dismissed ?? false,
                },
                { onConflict: "user_id,organization_id" }
              );
              setState({
                exploreTemplates: local.exploreTemplates ?? false,
                inviteMember: local.inviteMember ?? false,
                createCampaign: local.createCampaign ?? false,
                setupBrand: local.setupBrand ?? false,
                uploadAssets: local.uploadAssets ?? false,
                dismissed: local.dismissed ?? false,
                confettiFired: loadConfettiFired(orgId),
              });
              localStorage.removeItem(`easel_org_checklist_${orgId}`);
              migrated = true;
            }
          } catch {
            // ignore migration errors
          }

          if (!migrated) {
            // Create default record
            await supabase.from("studio_onboarding_checklists").upsert(
              {
                user_id: user.id,
                organization_id: orgId,
                explore_templates: false,
                invite_member: false,
                create_campaign: false,
                setup_brand: false,
                upload_assets: false,
                dismissed: false,
              },
              { onConflict: "user_id,organization_id" }
            );
            setState({ ...defaultState(), confettiFired: loadConfettiFired(orgId) });
          }
        }
        setLoading(false);
      });
  }, [orgId, user]);

  const updateField = useCallback(
    async (field: keyof Omit<OrgChecklistState, "dismissed" | "confettiFired">) => {
      if (!user) return;
      const dbField = FIELD_MAP[field];
      pendingLocalWriteRef.current = true;
      setState((prev) => ({ ...prev, [field]: true }));
      await supabase
        .from("studio_onboarding_checklists")
        .upsert(
          {
            user_id: user.id,
            organization_id: orgId,
            [dbField]: true,
          },
          { onConflict: "user_id,organization_id" }
        );
      // Allow a window for the realtime echo to arrive before clearing
      setTimeout(() => {
        pendingLocalWriteRef.current = false;
      }, 1500);
    },
    [orgId, user]
  );

  const dismiss = useCallback(async () => {
    if (!user) return;
    setState((prev) => ({ ...prev, dismissed: true }));
    await supabase
      .from("studio_onboarding_checklists")
      .upsert(
        {
          user_id: user.id,
          organization_id: orgId,
          dismissed: true,
        },
        { onConflict: "user_id,organization_id" }
      );
  }, [orgId, user]);

  // Auto-check inviteMember if org already has more than 1 member
  useEffect(() => {
    if (loading) return;
    if (memberCount > 1 && !state.inviteMember) {
      updateField("inviteMember");
    }
  }, [memberCount, state.inviteMember, updateField, loading]);

  // Realtime: listen for remote updates to this user's checklist row
  useEffect(() => {
    if (!user || !orgId) return;

    const channel = supabase
      .channel(`onboarding-checklist-${orgId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "studio_onboarding_checklists",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          // Ignore our own DB write echo
          if (pendingLocalWriteRef.current) return;

          const newRow = payload.new as Record<string, unknown>;
          // Only react if this row belongs to the current org
          if (newRow.organization_id !== orgId) return;

          const nextState: OrgChecklistState = {
            exploreTemplates: (newRow.explore_templates as boolean) ?? false,
            inviteMember: (newRow.invite_member as boolean) ?? false,
            createCampaign: (newRow.create_campaign as boolean) ?? false,
            setupBrand: (newRow.setup_brand as boolean) ?? false,
            uploadAssets: (newRow.upload_assets as boolean) ?? false,
            dismissed: (newRow.dismissed as boolean) ?? false,
            // Keep local confetti state — it is per-device
            confettiFired: state.confettiFired,
          };

          // Detect which fields flipped true remotely so we can show a toast
          const newlyCompleted: string[] = [];
          if (!state.exploreTemplates && nextState.exploreTemplates) newlyCompleted.push("Explore your templates");
          if (!state.inviteMember && nextState.inviteMember) newlyCompleted.push("Invite a team member");
          if (!state.createCampaign && nextState.createCampaign) newlyCompleted.push("Create your first campaign");
          if (!state.setupBrand && nextState.setupBrand) newlyCompleted.push("Set up brand colors & fonts");
          if (!state.uploadAssets && nextState.uploadAssets) newlyCompleted.push("Upload brand assets");

          setState((prev) => {
            // Only update if something actually changed
            const changed =
              prev.exploreTemplates !== nextState.exploreTemplates ||
              prev.inviteMember !== nextState.inviteMember ||
              prev.createCampaign !== nextState.createCampaign ||
              prev.setupBrand !== nextState.setupBrand ||
              prev.uploadAssets !== nextState.uploadAssets ||
              prev.dismissed !== nextState.dismissed;
            if (!changed) return prev;
            return { ...nextState, confettiFired: prev.confettiFired };
          });

          // Show toast for remote progress
          if (newlyCompleted.length > 0) {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
            setRemoteToast({ label: newlyCompleted[0], visible: true });
            toastTimerRef.current = setTimeout(() => {
              setRemoteToast((t) => (t ? { ...t, visible: false } : null));
              // Fully remove after fade-out
              setTimeout(() => setRemoteToast(null), 400);
            }, 4000);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [orgId, user, state.confettiFired, state.exploreTemplates, state.inviteMember, state.createCampaign, state.setupBrand, state.uploadAssets]);

  const items: ChecklistItem[] = useMemo(
    () => [
      {
        id: "exploreTemplates",
        label: "Explore your templates",
        description:
          "Browse the auto-generated template families and asset packs.",
        icon: <LayoutTemplate className="w-4 h-4" />,
        link: "/studio/templates",
        done: state.exploreTemplates,
      },
      {
        id: "inviteMember",
        label: "Invite a team member",
        description: "Collaborate with designers, reviewers, or admins.",
        icon: <Users className="w-4 h-4" />,
        link: `/studio/organizations`,
        done: state.inviteMember,
      },
      {
        id: "createCampaign",
        label: "Create your first campaign",
        description: "Start a campaign to organize your content pipeline.",
        icon: <Megaphone className="w-4 h-4" />,
        link: "/studio/campaigns",
        done: state.createCampaign,
      },
      {
        id: "setupBrand",
        label: "Set up brand colors & fonts",
        description: "Define your brand DNA for consistent output.",
        icon: <Palette className="w-4 h-4" />,
        link: "/studio/brand-config",
        done: state.setupBrand,
      },
      {
        id: "uploadAssets",
        label: "Upload brand assets",
        description: "Add logos, photos, and media to your library.",
        icon: <ImageUp className="w-4 h-4" />,
        link: "/studio/assets",
        done: state.uploadAssets,
      },
    ],
    [state]
  );

  const completedCount = items.filter((i) => i.done).length;
  const total = items.length;
  const percent = Math.round((completedCount / total) * 100);

  // Confetti trigger: when we first hit 100% and haven't fired yet
  useEffect(() => {
    if (
      percent === 100 &&
      !state.confettiFired &&
      prevPercentRef.current < 100
    ) {
      setShowConfetti(true);
      setState((prev) => {
        const next = { ...prev, confettiFired: true };
        saveConfettiFired(orgId);
        return next;
      });
      const t = setTimeout(() => setShowConfetti(false), 3500);
      return () => clearTimeout(t);
    }
    prevPercentRef.current = percent;
  }, [percent, state.confettiFired, orgId]);

  const unDismiss = useCallback(() => {
    if (!user) return;
    setState((prev) => ({ ...prev, dismissed: false }));
    supabase
      .from("studio_onboarding_checklists")
      .upsert(
        {
          user_id: user.id,
          organization_id: orgId,
          dismissed: false,
        },
        { onConflict: "user_id,organization_id" }
      )
      .then(() => {
        // sync complete
      });
  }, [orgId, user]);

  if (state.dismissed && completedCount < total) {
    return (
      <button
        onClick={unDismiss}
        className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-soft-grey rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:border-easel-green/40 transition-colors mb-6"
      >
        <Sparkles className="w-3.5 h-3.5 text-easel-green" />
        Resume onboarding for {orgName}
        <span className="text-[10px] bg-easel-green/10 text-easel-green px-1.5 py-0.5 rounded-full">
          {completedCount}/{total}
        </span>
      </button>
    );
  }

  if (state.dismissed) return null;

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-5 mb-8 flex items-center gap-3">
        <Loader2 className="w-4 h-4 text-metadata-grey animate-spin" />
        <span className="text-xs text-metadata-grey font-inter">
          Loading onboarding checklist...
        </span>
      </div>
    );
  }

  return (
    <>
      <ConfettiCelebration active={showConfetti} />

      {/* Remote-update toast banner */}
      {remoteToast && (
        <div
          className={`mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-easel-green/10 border border-easel-green/20 text-[11px] font-inter text-easel-green transition-all duration-300 ${
            remoteToast.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"
          }`}
        >
          <Wifi className="w-3.5 h-3.5" />
          <span className="font-medium">Synced</span>
          <span className="text-metadata-grey">
            Another device just completed &quot;{remoteToast.label}&quot;
          </span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-soft-grey overflow-hidden mb-8 animate-scale-in-soft">
        {/* Header */}
        <div className="px-5 py-4 border-b border-soft-grey flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                percent === 100
                  ? "bg-easel-green/10 border-easel-green/30"
                  : "bg-easel-green/10 border-easel-green/20"
              }`}
            >
              <Sparkles className="w-4 h-4 text-easel-green" />
            </div>
            <div>
              <h3 className="text-sm font-inter font-medium text-ink-black">
                {percent === 100
                  ? "Workspace ready — you're all set!"
                  : `Welcome to ${orgName}`}
              </h3>
              <p className="text-[11px] text-metadata-grey font-inter">
                {percent === 100
                  ? "Every box checked. Time to ship something beautiful."
                  : `Complete ${total - completedCount} more step${
                      total - completedCount === 1 ? "" : "s"
                    } to get the most out of your workspace.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCollapsed((v) => !v)}
              className="text-[11px] font-inter text-metadata-grey hover:text-ink-black transition-colors px-2 py-1 rounded hover:bg-soft-grey/30"
            >
              {isCollapsed ? "Expand" : "Collapse"}
            </button>
            <button
              onClick={dismiss}
              className="p-1 rounded hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors"
              title="Dismiss checklist"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="px-5 pt-3">
          <div className="h-1.5 w-full bg-soft-grey rounded-full overflow-hidden">
            <div
              className="h-full bg-easel-green rounded-full transition-all duration-700 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-[10px] text-metadata-grey font-inter mt-1 mb-1">
            {completedCount} of {total} completed
          </p>
        </div>

        {/* Items */}
        {!isCollapsed && (
          <div className="px-5 pb-5 pt-2 space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                  item.done
                    ? "bg-paper/60 border-soft-grey/60"
                    : "bg-white border-soft-grey hover:border-easel-green/30"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!item.done)
                      updateField(
                        item.id as keyof Omit<
                          OrgChecklistState,
                          "dismissed" | "confettiFired"
                        >
                      );
                  }}
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    item.done
                      ? "bg-easel-green border-easel-green"
                      : "border-soft-grey hover:border-easel-green"
                  }`}
                >
                  {item.done && <Check className="w-3 h-3 text-white" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className={`${
                        item.done ? "text-metadata-grey" : "text-easel-green"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span
                      className={`text-xs font-inter font-medium ${
                        item.done
                          ? "text-metadata-grey line-through"
                          : "text-ink-black"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] font-inter leading-relaxed ${
                      item.done
                        ? "text-metadata-grey/60"
                        : "text-metadata-grey"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                {!item.done && (
                  <Link
                    to={item.link}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ink-black text-white text-[11px] font-inter font-medium hover:bg-soft-black transition-colors"
                    onClick={() => {
                      updateField(
                        item.id as keyof Omit<
                          OrgChecklistState,
                          "dismissed" | "confettiFired"
                        >
                      );
                    }}
                  >
                    Go
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}