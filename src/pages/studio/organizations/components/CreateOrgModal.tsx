import { useState, useMemo, useCallback } from "react";
import {
  X,
  Users,
  Loader2,
  ChevronRight,
  Mail,
  ArrowLeft,
  Search,
  Globe,
  Sparkles,
  Palette,
  Type,
  Layout,
  Zap,
  ArrowRight,
  Lightbulb,
  Layers,
  Maximize2,
  XCircle,
  Check,
  Bookmark,
  FileText,
  Image,
} from "lucide-react";
import { OrganizationService } from "@/lib/easel-api";
import {
  useBrandConfig,
} from "@/contexts/BrandConfigContext";
import {
  generateBrandArtDirection,
  getIndustryOptions,
  getVibeOptions,
  getCreativeToneOptions,
  getIndustryPreviewCounts,
  industryToTemplateKey,
  getPreviewStyleConfig,
  getPreviewFamilyNames,
} from "@/lib/artDirectionGenerator";
import type { Industry, ArtDirectionVibe, CreativeTone } from "@/lib/artDirectionGenerator";

interface CreateOrgModalProps {
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}

/* ─── Preview Card ─── */
function PreviewCard({
  industry,
  visualStyle,
  tone,
  onExpand,
}: {
  industry: Industry;
  visualStyle: ArtDirectionVibe;
  tone: CreativeTone;
  onExpand: () => void;
}) {
  const previewStyle = useMemo(
    () => getPreviewStyleConfig(industry, visualStyle, tone),
    [industry, visualStyle, tone]
  );
  const previewCounts = useMemo(() => getIndustryPreviewCounts(industry), [industry]);
  const previewFamilies = useMemo(() => getPreviewFamilyNames(industry), [industry]);

  const isDark = visualStyle === "cinematic_dark";

  const shapeMap: Record<string, string> = {
    "rounded-none": "0px",
    "rounded-sm": "2px",
    "rounded-md": "6px",
    "rounded-lg": "8px",
    "rounded-xl": "12px",
    "rounded-2xl": "16px",
  };

  return (
    <div className="sticky top-0 space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-ink-black font-inter flex items-center gap-1.5">
          <Layout className="w-3 h-3 text-easel-green" />
          Live Preview
        </label>
        <button
          type="button"
          onClick={onExpand}
          className="p-1 rounded hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors"
          title="Expand full mockup"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div
        className="border border-soft-grey overflow-hidden cursor-pointer hover:border-easel-green/40 transition-colors"
        style={{
          borderRadius: shapeMap[previewStyle.cardShape] || "8px",
          background: previewStyle.bgGradient,
        }}
        onClick={onExpand}
      >
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: previewStyle.accentColor }}
            />
            <span
              className="text-[10px] uppercase tracking-wider font-inter font-medium"
              style={{ color: previewStyle.accentColor }}
            >
              {industry.replace(/_/g, " ")}
            </span>
          </div>
          <h4
            className="text-sm font-medium mb-1.5 leading-tight"
            style={{
              fontFamily: previewStyle.titleFont,
              color: isDark ? "#f5f5f4" : "#1a1a1a",
            }}
          >
            {previewStyle.sampleHeadline}
          </h4>
          <p
            className="text-[11px] leading-relaxed"
            style={{
              fontFamily: previewStyle.bodyFont,
              color: isDark ? "#a8a29e" : "#666666",
            }}
          >
            {previewStyle.sampleBody}
          </p>

          {/* Layout hint */}
          <div className="mt-3 flex gap-1.5">
            {previewStyle.layoutHint === "numbered-list" && (
              <>
                <div className="w-4 h-4 rounded bg-black/5 flex items-center justify-center text-[8px] font-inter">1</div>
                <div className="w-4 h-4 rounded bg-black/5 flex items-center justify-center text-[8px] font-inter">2</div>
                <div className="w-4 h-4 rounded bg-black/5 flex items-center justify-center text-[8px] font-inter">3</div>
              </>
            )}
            {previewStyle.layoutHint === "editorial-split" && (
              <div className="flex gap-1.5 w-full">
                <div className="w-1/2 h-8 rounded bg-black/5" />
                <div className="w-1/2 h-8 rounded bg-black/5" />
              </div>
            )}
            {previewStyle.layoutHint === "hero-bottom" && (
              <div className="w-full h-10 rounded bg-black/5 flex items-end p-1">
                <div className="w-12 h-1.5 rounded bg-black/10" />
              </div>
            )}
            {previewStyle.layoutHint === "centered-minimal" && (
              <div className="w-full flex justify-center">
                <div className="w-8 h-8 rounded-full bg-black/5" />
              </div>
            )}
            {previewStyle.layoutHint === "announcement" && (
              <div className="w-full h-8 rounded bg-black/5 flex items-center justify-center">
                <div className="w-8 h-1.5 rounded bg-black/10" />
              </div>
            )}
            {previewStyle.layoutHint === "editorial-essay" && (
              <div className="w-full space-y-1">
                <div className="w-full h-1 rounded bg-black/5" />
                <div className="w-3/4 h-1 rounded bg-black/5" />
                <div className="w-1/2 h-1 rounded bg-black/5" />
              </div>
            )}
            {previewStyle.layoutHint === "grid" && (
              <div className="grid grid-cols-2 gap-1 w-full">
                <div className="h-6 rounded bg-black/5" />
                <div className="h-6 rounded bg-black/5" />
              </div>
            )}
          </div>
        </div>

        <div
          className="px-4 py-2 border-t flex items-center justify-between"
          style={{
            borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
          }}
        >
          <span className="text-[9px] font-inter" style={{ color: isDark ? "#a8a29e" : "#999" }}>
            {previewCounts.templates} templates
          </span>
          <span className="text-[9px] font-inter" style={{ color: isDark ? "#a8a29e" : "#999" }}>
            {previewCounts.packs} packs
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey font-medium">
          Starter families
        </p>
        {previewFamilies.map((fam, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[11px] font-inter text-ink-black">
            <Layers className="w-3 h-3 text-easel-green" />
            {fam}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Expanded Preview Modal ─── */
function ExpandedPreviewModal({
  industry,
  visualStyle,
  tone,
  onClose,
}: {
  industry: Industry;
  visualStyle: ArtDirectionVibe;
  tone: CreativeTone;
  onClose: () => void;
}) {
  const previewStyle = useMemo(
    () => getPreviewStyleConfig(industry, visualStyle, tone),
    [industry, visualStyle, tone]
  );
  const previewCounts = useMemo(() => getIndustryPreviewCounts(industry), [industry]);
  const previewFamilies = useMemo(() => getPreviewFamilyNames(industry), [industry]);
  const vibeOptions = getVibeOptions();
  const toneOptions = getCreativeToneOptions();
  const industryOptions = getIndustryOptions();

  const isDark = visualStyle === "cinematic_dark";
  const vibeLabel = vibeOptions.find((v) => v.value === visualStyle)?.label || visualStyle;
  const toneLabel = toneOptions.find((t) => t.value === tone)?.label || tone;
  const industryLabel = industryOptions.find((i) => i.value === industry)?.label || industry;

  const shapeMap: Record<string, string> = {
    "rounded-none": "0px",
    "rounded-sm": "2px",
    "rounded-md": "6px",
    "rounded-lg": "8px",
    "rounded-xl": "12px",
    "rounded-2xl": "16px",
  };

  // Extract palette hints from gradient
  const paletteColors = useMemo(() => {
    const colors: string[] = [];
    if (previewStyle.bgGradient.includes("#faf9f7")) colors.push("#faf9f7", "#f0ece3");
    else if (previewStyle.bgGradient.includes("#ffffff")) colors.push("#ffffff", "#f2f2f2");
    else if (previewStyle.bgGradient.includes("#fdfbf7")) colors.push("#fdfbf7", "#f5efe6");
    else if (previewStyle.bgGradient.includes("#f8f9fa")) colors.push("#ffffff", "#f8f9fa");
    else if (previewStyle.bgGradient.includes("#fff8f0")) colors.push("#fff8f0", "#ffe4cc");
    else if (previewStyle.bgGradient.includes("#fef9f3")) colors.push("#fef9f3", "#f5e6d3");
    else if (previewStyle.bgGradient.includes("#fafafa")) colors.push("#fafafa", "#f0f0f0");
    else if (previewStyle.bgGradient.includes("#fff9fb")) colors.push("#fff9fb", "#fce7f3");
    else if (previewStyle.bgGradient.includes("#f5f5f4")) colors.push("#f5f5f4", "#e7e5e4");
    else if (previewStyle.bgGradient.includes("#1c1917")) colors.push("#1c1917", "#292524");
    else if (previewStyle.bgGradient.includes("#f8fafc")) colors.push("#ffffff", "#f8fafc");
    else if (previewStyle.bgGradient.includes("#f0eadd")) colors.push("#fdfbf7", "#f0eadd");
    else colors.push("#ffffff", "#f2f2f2");
    colors.push(previewStyle.accentColor);
    return colors.slice(0, 4);
  }, [previewStyle]);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 animate-[modal-backdrop-in_0.2s_ease-out]">
      <div className="bg-white rounded-xl border border-soft-grey shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto animate-[modal-content-in_0.35s_cubic-bezier(0.16,1,0.3,1)]">
        {/* Header */}
        <div className="sticky top-0 bg-white z-10 px-6 py-4 border-b border-soft-grey flex items-center justify-between">
          <div>
            <h3 className="font-garamond text-xl font-semibold text-ink-black">Template Preview</h3>
            <p className="text-xs text-metadata-grey font-inter mt-0.5">
              {industryLabel} &middot; {vibeLabel} &middot; {toneLabel}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Large mockup card */}
          <div
            className="border border-soft-grey overflow-hidden"
            style={{
              borderRadius: shapeMap[previewStyle.cardShape] || "8px",
              background: previewStyle.bgGradient,
            }}
          >
            <div className="p-8">
              <div className="flex items-center gap-2 mb-4">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: previewStyle.accentColor }}
                />
                <span
                  className="text-xs uppercase tracking-wider font-inter font-medium"
                  style={{ color: previewStyle.accentColor }}
                >
                  {industry.replace(/_/g, " ")}
                </span>
              </div>
              <h2
                className="text-2xl font-medium mb-2 leading-tight"
                style={{
                  fontFamily: previewStyle.titleFont,
                  color: isDark ? "#f5f5f4" : "#1a1a1a",
                }}
              >
                {previewStyle.sampleHeadline}
              </h2>
              <p
                className="text-sm leading-relaxed max-w-lg"
                style={{
                  fontFamily: previewStyle.bodyFont,
                  color: isDark ? "#a8a29e" : "#666666",
                }}
              >
                {previewStyle.sampleBody}
              </p>

              {/* Rich layout visualization */}
              <div className="mt-6">
                {previewStyle.layoutHint === "numbered-list" && (
                  <div className="space-y-2 max-w-sm">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded bg-black/5 flex items-center justify-center text-xs font-inter font-medium">{n}</div>
                        <div className="flex-1 h-2 rounded bg-black/5" />
                      </div>
                    ))}
                  </div>
                )}
                {previewStyle.layoutHint === "editorial-split" && (
                  <div className="flex gap-4 max-w-lg">
                    <div className="w-1/2 h-24 rounded bg-black/5" />
                    <div className="w-1/2 space-y-2 pt-2">
                      <div className="h-2 rounded bg-black/5 w-full" />
                      <div className="h-2 rounded bg-black/5 w-3/4" />
                      <div className="h-2 rounded bg-black/5 w-1/2" />
                    </div>
                  </div>
                )}
                {previewStyle.layoutHint === "hero-bottom" && (
                  <div className="w-full h-32 rounded bg-black/5 flex items-end p-3">
                    <div className="space-y-1.5">
                      <div className="w-24 h-3 rounded bg-black/10" />
                      <div className="w-16 h-2 rounded bg-black/10" />
                    </div>
                  </div>
                )}
                {previewStyle.layoutHint === "centered-minimal" && (
                  <div className="w-full flex flex-col items-center gap-3 py-4">
                    <div className="w-12 h-12 rounded-full bg-black/5" />
                    <div className="w-20 h-2 rounded bg-black/5" />
                    <div className="w-14 h-2 rounded bg-black/5" />
                  </div>
                )}
                {previewStyle.layoutHint === "announcement" && (
                  <div className="w-full h-20 rounded bg-black/5 flex flex-col items-center justify-center gap-2">
                    <div className="w-20 h-3 rounded bg-black/10" />
                    <div className="w-12 h-2 rounded bg-black/10" />
                  </div>
                )}
                {previewStyle.layoutHint === "editorial-essay" && (
                  <div className="max-w-lg space-y-2">
                    <div className="w-full h-2 rounded bg-black/5" />
                    <div className="w-full h-2 rounded bg-black/5" />
                    <div className="w-5/6 h-2 rounded bg-black/5" />
                    <div className="w-4/6 h-2 rounded bg-black/5" />
                  </div>
                )}
                {previewStyle.layoutHint === "grid" && (
                  <div className="grid grid-cols-2 gap-3 max-w-sm">
                    <div className="h-20 rounded bg-black/5" />
                    <div className="h-20 rounded bg-black/5" />
                    <div className="h-20 rounded bg-black/5" />
                    <div className="h-20 rounded bg-black/5" />
                  </div>
                )}
              </div>
            </div>

            <div
              className="px-8 py-3 border-t flex items-center justify-between"
              style={{
                borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
              }}
            >
              <span className="text-xs font-inter" style={{ color: isDark ? "#a8a29e" : "#999" }}>
                {previewCounts.templates} template families
              </span>
              <span className="text-xs font-inter" style={{ color: isDark ? "#a8a29e" : "#999" }}>
                {previewCounts.packs} asset packs
              </span>
            </div>
          </div>

          {/* Palette + Typography + Families */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-paper border border-soft-grey">
              <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey font-medium mb-3">Color Palette</p>
              <div className="flex flex-wrap gap-2">
                {paletteColors.map((c, i) => (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <div
                      className="w-8 h-8 rounded-full border border-soft-grey shadow-sm"
                      style={{ backgroundColor: c }}
                    />
                    <span className="text-[9px] font-mono text-metadata-grey">{c}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-paper border border-soft-grey">
              <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey font-medium mb-3">Typography</p>
              <div className="space-y-2">
                <div>
                  <p className="text-[10px] text-metadata-grey font-inter">Headlines</p>
                  <p className="text-sm font-medium text-ink-black" style={{ fontFamily: previewStyle.titleFont }}>
                    Aa Garamond
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-metadata-grey font-inter">Body</p>
                  <p className="text-xs text-ink-black" style={{ fontFamily: previewStyle.bodyFont }}>
                    Inter Regular
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-paper border border-soft-grey">
              <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey font-medium mb-3">Shape</p>
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 border border-soft-grey"
                  style={{ borderRadius: shapeMap[previewStyle.cardShape] || "8px", background: previewStyle.bgGradient }}
                />
                <span className="text-xs font-inter text-ink-black capitalize">
                  {previewStyle.cardShape.replace("-", " ")}
                </span>
              </div>
            </div>
          </div>

          {/* Full family list */}
          <div>
            <p className="text-[10px] uppercase tracking-wider font-inter text-metadata-grey font-medium mb-3">
              All starter families
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {previewFamilies.map((fam, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg border border-soft-grey bg-white">
                  <Bookmark className="w-3.5 h-3.5 text-easel-green shrink-0" />
                  <span className="text-xs font-inter text-ink-black">{fam}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Modal ─── */
export default function CreateOrgModal({ onClose, onCreated }: CreateOrgModalProps) {
  const { user, setActiveOrganization } = useBrandConfig();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showExpandedPreview, setShowExpandedPreview] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [teamSize, setTeamSize] = useState<"solo" | "small" | "medium" | "large" | "enterprise" | "">("");
  const [industry, setIndustry] = useState<Industry>("cultural_platform");
  const [visualStyle, setVisualStyle] = useState<ArtDirectionVibe>("editorial_classic");
  const [tone, setTone] = useState<CreativeTone>("authoritative");
  const [industryQuery, setIndustryQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline invite state
  const [pendingInvites, setPendingInvites] = useState<{ email: string; role: string }[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("designer");
  const [inviteError, setInviteError] = useState<string | null>(null);

  const slug = useMemo(() => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .substring(0, 30);
  }, [name]);

  const industryOptions = getIndustryOptions();
  const vibeOptions = getVibeOptions();
  const toneOptions = getCreativeToneOptions();
  const previewCounts = useMemo(() => getIndustryPreviewCounts(industry), [industry]);

  const filteredIndustries = useMemo(() => {
    if (!industryQuery.trim()) return industryOptions;
    const q = industryQuery.toLowerCase();
    return industryOptions.filter((o) => o.label.toLowerCase().includes(q));
  }, [industryOptions, industryQuery]);

  const goNext = useCallback(() => {
    setDirection(1);
    setStep((s) => (s + 1) as 1 | 2 | 3);
  }, []);

  const goBack = useCallback(() => {
    setDirection(-1);
    setStep((s) => (s - 1) as 1 | 2 | 3);
  }, []);

  function addPendingInvite() {
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setInviteError("Please enter a valid email.");
      return;
    }
    if (pendingInvites.some((i) => i.email === email)) {
      setInviteError("This email is already added.");
      return;
    }
    setPendingInvites((prev) => [...prev, { email, role: inviteRole }]);
    setInviteEmail("");
    setInviteError(null);
  }

  function removePendingInvite(email: string) {
    setPendingInvites((prev) => prev.filter((i) => i.email !== email));
  }

  async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => reject(new Error(message)), timeoutMs);
    });
    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }

  async function handleCreateOrganizationSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    console.info("[create-org] clicked");

    if (saving) {
      setError("Organization creation is already in progress.");
      return;
    }
    if (!user) {
      setError("You must be signed in to create an organization.");
      return;
    }
    if (!name.trim()) {
      setError("Organization name is required.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = {
        name: name.trim(),
        slug: slug || "",
        status: "active",
        metadata: {
          industry,
          visualStyle,
          tone,
          teamSize: teamSize || null,
          source: "create-organization-modal",
        },
      };
      console.info("[create-org] submitting payload", payload);
      const { data: org, error: orgErr } = await withTimeout(OrganizationService.createOrganization(payload), 20_000, "Organization creation timed out after 20 seconds.");

      if (orgErr || !org) {
        throw new Error(orgErr || "Failed to create organization");
      }

      console.info("[create-org] success", org.id);
      const { error: updateErr } = await withTimeout(OrganizationService.updateOrganization(org.id, {
        description: description.trim() || null,
        website_url: websiteUrl.trim() || null,
        team_size: teamSize || null,
        creative_tone: tone,
        industry,
        art_direction_vibe: visualStyle,
      }), 20_000, "Organization profile update timed out after 20 seconds.");

      if (updateErr) {
        throw new Error(updateErr);
      }

      // Optional invite dispatch; invite errors should not roll back successful org creation.
      if (pendingInvites.length > 0) {
        for (const invite of pendingInvites) {
          const { error: inviteErr } = await OrganizationService.inviteMember(org.id, invite.email, invite.role);
          if (inviteErr) {
            console.warn("[create-org]", "invite_request_failed", { organizationId: org.id, email: invite.email, inviteErr });
            setInviteError("Organization created. Some invites were not sent and may need to be retried.");
          }
        }
      }

      console.info("[create-org]", "org_list_refetch_started");
      const { data: refetchedOrgs, error: refetchError } = await withTimeout(
        OrganizationService.getOrganizations(),
        20_000,
        "Organization list refresh timed out after 20 seconds."
      );
      if (refetchError) throw new Error(refetchError);
      console.info("[create-org]", "org_list_refetch_succeeded", { count: refetchedOrgs?.length || 0 });

      void generateBrandArtDirection(org.id, industry, visualStyle).catch((genErr) => {
        console.warn("[create-org]", "art_direction_generation_queued_failed", genErr);
      });

      // Mark that user has created at least one org (for onboarding checklist)
      localStorage.setItem("easel_has_created_org", "true");
      localStorage.setItem("easel_latest_org_id", String(org.id));
      // Initialize checklist for this org
      localStorage.setItem(`easel_org_checklist_${org.id}`, JSON.stringify({
        exploreTemplates: false,
        inviteMember: pendingInvites.length > 0,
        createCampaign: false,
        setupBrand: false,
        uploadAssets: false,
      }));

      setActiveOrganization?.(org.id);
      await onCreated();
      onClose();
    } catch (submitErr) {
      console.error("[create-org] failed", submitErr);
      const message = submitErr instanceof Error ? submitErr.message : "Failed to create organization";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  const canProceedToStep2 = name.trim().length > 0;
  const canProceedToStep3 = industry && visualStyle && tone;

  const stepAnimationClass = direction === 1 ? "animate-slide-in-right" : "animate-slide-in-left";

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 animate-[modal-backdrop-in_0.2s_ease-out]">
        <div className="bg-white rounded-xl border border-soft-grey shadow-2xl w-full max-w-5xl relative max-h-[94vh] overflow-y-auto animate-[modal-content-in_0.35s_cubic-bezier(0.16,1,0.3,1)]">
          {/* Sticky header */}
          <div className="sticky top-0 bg-white z-10 px-6 md:px-8 pt-6 md:pt-8 pb-4 border-b border-soft-grey flex items-start justify-between gap-4">
            <div>
              <h2 className="font-garamond text-2xl font-semibold text-ink-black">Create Organization</h2>
              <p className="text-sm text-metadata-grey mt-1 font-inter">
                Set up a brand workspace. We&apos;ll auto-generate templates and asset packs tailored to your industry.
              </p>
              {/* Stepper */}
              <div className="flex items-center gap-2 mt-4">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium font-inter transition-colors ${
                        step >= s
                          ? "bg-ink-black text-white"
                          : "bg-soft-grey/60 text-metadata-grey"
                      }`}
                    >
                      {s}
                    </div>
                    <span className={`text-[11px] font-inter hidden sm:block ${step >= s ? "text-ink-black" : "text-metadata-grey"}`}>
                      {s === 1 ? "Identity" : s === 2 ? "Creative Direction" : "Team & Preview"}
                    </span>
                    {s < 3 && <div className={`w-6 h-px ${step > s ? "bg-ink-black" : "bg-soft-grey"}`} />}
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleCreateOrganizationSubmit} className="px-6 md:px-8 py-6">
            {/* ─── STEP 1: Identity ─── */}
            {step === 1 && (
              <div key="step1" className={`max-w-xl space-y-5 ${stepAnimationClass}`}>
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Organization Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    placeholder="e.g. Acme Brand Studio"
                    required
                  />
                  {slug && (
                    <p className="text-[11px] text-metadata-grey mt-1 font-inter">
                      Slug: <span className="font-mono">{slug}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    maxLength={500}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                    placeholder="What does this team work on?"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter flex items-center gap-1.5">
                      <Globe className="w-3 h-3 text-metadata-grey" />
                      Website
                    </label>
                    <input
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      placeholder="https://yourbrand.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-2 font-inter">
                      Team Size
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { value: "solo", label: "Just me" },
                        { value: "small", label: "2–5" },
                        { value: "medium", label: "6–15" },
                        { value: "large", label: "16–50" },
                        { value: "enterprise", label: "50+" },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTeamSize(opt.value as typeof teamSize)}
                          className={`px-2 py-2 rounded-lg border text-xs font-inter text-center transition-colors whitespace-nowrap ${
                            teamSize === opt.value
                              ? "border-easel-green bg-easel-green/10 text-ink-black"
                              : "border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-lg border border-soft-grey text-sm font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canProceedToStep2}
                    onClick={goNext}
                    className="px-5 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    Next: Creative Direction
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* ─── STEP 2: Creative Direction ─── */}
            {step === 2 && (
              <div key="step2" className={`flex flex-col lg:flex-row gap-8 ${stepAnimationClass}`}>
                {/* Left: Industry + Tone */}
                <div className="lg:w-5/12 space-y-6">
                  {/* Industry */}
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-2 font-inter flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-easel-green" />
                      Industry
                    </label>
                    <div className="relative mb-2">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                      <input
                        type="text"
                        value={industryQuery}
                        onChange={(e) => setIndustryQuery(e.target.value)}
                        placeholder="Search industries..."
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                      {filteredIndustries.map((opt) => {
                        const initials = opt.label
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("");
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setIndustry(opt.value);
                              setIndustryQuery("");
                            }}
                            className={`flex items-center gap-2 px-2.5 py-2.5 rounded-lg border text-xs font-inter transition-colors text-left ${
                              industry === opt.value
                                ? "border-easel-green bg-easel-green/10 text-ink-black"
                                : "border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20"
                            }`}
                          >
                            <span className="w-6 h-6 rounded-full bg-paper border border-soft-grey flex items-center justify-center text-[10px] font-medium shrink-0">
                              {initials}
                            </span>
                            <span className="truncate leading-tight">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tone */}
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-2 font-inter flex items-center gap-1.5">
                      <Type className="w-3 h-3 text-easel-green" />
                      Content Tone
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {toneOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTone(opt.value)}
                          className={`px-3 py-1.5 rounded-full border text-xs font-inter transition-colors whitespace-nowrap ${
                            tone === opt.value
                              ? "border-easel-green bg-easel-green text-white"
                              : "border-soft-grey text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-metadata-grey mt-2 font-inter leading-relaxed">
                      {toneOptions.find((o) => o.value === tone)?.description}
                    </p>
                  </div>
                </div>

                {/* Middle: Visual Style */}
                <div className="lg:w-4/12 space-y-6">
                  <div>
                    <label className="block text-xs font-medium text-ink-black mb-2 font-inter flex items-center gap-1.5">
                      <Palette className="w-3 h-3 text-easel-green" />
                      Visual Style
                    </label>
                    <div className="grid grid-cols-1 gap-2 max-h-80 overflow-y-auto pr-1">
                      {vibeOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setVisualStyle(opt.value)}
                          className={`flex flex-col gap-1 p-3 rounded-lg border text-left transition-colors ${
                            visualStyle === opt.value
                              ? "border-easel-green bg-easel-green/10"
                              : "border-soft-grey hover:bg-soft-grey/20"
                          }`}
                        >
                          <span
                            className={`text-xs font-medium font-inter ${
                              visualStyle === opt.value ? "text-ink-black" : "text-metadata-grey"
                            }`}
                          >
                            {opt.label}
                          </span>
                          <span className="text-[11px] text-metadata-grey font-inter leading-snug line-clamp-2">
                            {opt.description}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Live Preview */}
                <div className="lg:w-3/12">
                  <PreviewCard
                    industry={industry}
                    visualStyle={visualStyle}
                    tone={tone}
                    onExpand={() => setShowExpandedPreview(true)}
                  />
                </div>
              </div>
            )}

            {/* ─── STEP 3: Team & Summary ─── */}
            {step === 3 && (
              <div key="step3" className={`flex flex-col lg:flex-row gap-8 ${stepAnimationClass}`}>
                {/* Left: Invite team */}
                <div className="lg:w-1/2 space-y-5">
                  <h3 className="text-xs font-medium text-ink-black uppercase tracking-wider font-inter flex items-center gap-1.5">
                    <Users className="w-3 h-3" />
                    Invite Team Members
                  </h3>
                  <p className="text-xs text-metadata-grey font-inter">
                    Add people now or skip and invite later from organization settings.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => {
                        setInviteEmail(e.target.value);
                        setInviteError(null);
                      }}
                      placeholder="colleague@company.com"
                      className="flex-1 px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addPendingInvite();
                        }
                      }}
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                    >
                      <option value="designer">Designer</option>
                      <option value="client_reviewer">Reviewer</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={addPendingInvite}
                      className="px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>
                  {inviteError && (
                    <p className="text-[11px] text-red-600 font-inter">{inviteError}</p>
                  )}

                  {pendingInvites.length > 0 && (
                    <div className="space-y-2">
                      {pendingInvites.map((inv) => (
                        <div
                          key={inv.email}
                          className="flex items-center justify-between p-2.5 rounded-lg border border-soft-grey bg-white"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                              <Mail className="w-3 h-3 text-metadata-grey" />
                            </div>
                            <span className="text-xs font-inter text-ink-black truncate">{inv.email}</span>
                            <span className="text-[10px] font-inter text-metadata-grey bg-paper px-1.5 py-0.5 rounded border border-soft-grey capitalize">
                              {inv.role}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removePendingInvite(inv.email)}
                            className="p-1 rounded hover:bg-red-50 text-metadata-grey hover:text-red-500 transition-colors shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-3 rounded-lg bg-paper border border-soft-grey">
                    <p className="text-[11px] text-metadata-grey font-inter leading-relaxed">
                      <strong className="text-ink-black">Designer</strong> — create and edit assets.
                      <strong className="text-ink-black"> Reviewer</strong> — approve only.
                      <strong className="text-ink-black"> Admin</strong> — full access.
                    </p>
                  </div>
                </div>

                {/* Right: Summary */}
                <div className="lg:w-1/2 space-y-5">
                  <h3 className="text-xs font-medium text-ink-black uppercase tracking-wider font-inter">
                    Summary
                  </h3>
                  <div className="space-y-3 p-4 rounded-lg bg-paper border border-soft-grey">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white border border-soft-grey flex items-center justify-center">
                        <Lightbulb className="w-4 h-4 text-ink-black" />
                      </div>
                      <div>
                        <p className="text-sm font-inter font-medium text-ink-black">{name || "Unnamed Organization"}</p>
                        <p className="text-[11px] text-metadata-grey font-inter">{slug || "—"}</p>
                      </div>
                    </div>
                    <div className="h-px bg-soft-grey" />
                    <div className="grid grid-cols-2 gap-3 text-[11px] font-inter">
                      <div>
                        <p className="text-metadata-grey mb-0.5">Industry</p>
                        <p className="text-ink-black font-medium">
                          {industryOptions.find((o) => o.value === industry)?.label}
                        </p>
                      </div>
                      <div>
                        <p className="text-metadata-grey mb-0.5">Visual Style</p>
                        <p className="text-ink-black font-medium">
                          {vibeOptions.find((o) => o.value === visualStyle)?.label}
                        </p>
                      </div>
                      <div>
                        <p className="text-metadata-grey mb-0.5">Tone</p>
                        <p className="text-ink-black font-medium">
                          {toneOptions.find((o) => o.value === tone)?.label}
                        </p>
                      </div>
                      <div>
                        <p className="text-metadata-grey mb-0.5">Team Size</p>
                        <p className="text-ink-black font-medium capitalize">
                          {teamSize === "solo" ? "Just me" : teamSize === "small" ? "2–5" : teamSize === "medium" ? "6–15" : teamSize === "large" ? "16–50" : teamSize === "enterprise" ? "50+" : "Not set"}
                        </p>
                      </div>
                    </div>
                    <div className="h-px bg-soft-grey" />
                    <div className="flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-easel-green" />
                      <p className="text-[11px] text-ink-black font-inter">
                        <span className="font-medium">{previewCounts.templates}</span> template families and{" "}
                        <span className="font-medium">{previewCounts.packs}</span> asset packs will be generated
                      </p>
                    </div>
                    {pendingInvites.length > 0 && (
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-easel-green" />
                        <p className="text-[11px] text-ink-black font-inter">
                          <span className="font-medium">{pendingInvites.length}</span> invitation{pendingInvites.length > 1 ? "s" : ""} queued
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ─── Footer actions ─── */}
            <div className="mt-8 pt-6 border-t border-soft-grey flex items-center justify-between">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={goBack}
                    className="px-4 py-2.5 rounded-lg border border-soft-grey text-sm font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                {step === 1 && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-lg border border-soft-grey text-sm font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                  >
                    Cancel
                  </button>
                )}
                {step < 3 && (
                  <button
                    type="button"
                    disabled={step === 2 && !canProceedToStep3}
                    onClick={goNext}
                    className="px-5 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {step === 3 && (
                  <button
                    type="button"
                    onClick={() => void handleCreateOrganizationSubmit()}
                    disabled={saving || !name.trim()}
                    className="px-5 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Lightbulb className="w-4 h-4" />
                    )}
                    {saving ? "Creating..." : "Create Organization"}
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 animate-[auth-shake_0.45s_cubic-bezier(0.16,1,0.3,1)]">
                <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 font-inter">{error}</p>
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Expanded Preview Overlay */}
      {showExpandedPreview && (
        <ExpandedPreviewModal
          industry={industry}
          visualStyle={visualStyle}
          tone={tone}
          onClose={() => setShowExpandedPreview(false)}
        />
      )}
    </>
  );
}
