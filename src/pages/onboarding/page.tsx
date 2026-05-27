import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Building2,
  Sparkles,
  Image,
  CheckCircle2,
  Loader2,
  AlertCircle,
  PenTool,
  BarChart2,
  BookOpen,
  Diamond,
  Mail,
  MailCheck,
  MailWarning,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSiteLogo } from "@/hooks/useCMS";
import { OrganizationService } from "@/lib/easel-api";

interface OnboardingStep {
  id: number;
  title: string;
  description: string;
}

const steps: OnboardingStep[] = [
  { id: 1, title: "Workspace", description: "Name your organization" },
  { id: 2, title: "First Asset", description: "Pick a template type" },
  { id: 3, title: "Ready", description: "You are all set" },
];

const templateOptions = [
  {
    id: "artist",
    icon: <PenTool className="w-5 h-5 text-wk-green" />,
    label: "Brand Profile",
    description: "A portrait-forward asset for highlighting a brand or creative.",
    entityType: "artist",
    templateFamily: "portrait",
    colorMode: "color",
    headline: "The voice that carries stories",
    subline:
      "An artist profile highlighting the journey, sound, and vision of a rising creative voice.",
  },
  {
    id: "chart",
    icon: <BarChart2 className="w-5 h-5 text-wk-green" />,
    label: "Chart Ranking",
    description: "A ranked list asset for countdowns, top picks, or best-of lists.",
    entityType: "chart",
    templateFamily: "feed",
    colorMode: "color",
    headline: "The Best New Releases This Week",
    subline:
      "Curated picks from across the continent — the sounds shaping the next wave.",
  },
  {
    id: "guide",
    icon: <BookOpen className="w-5 h-5 text-wk-green" />,
    label: "Editorial Guide",
    description: "A long-form essay or guide composition for deep storytelling.",
    entityType: "guide",
    templateFamily: "portrait",
    colorMode: "monochrome",
    headline: "A Field Guide to the New Sound",
    subline:
      "From independent studios to global stages, the next generation of producers is rewriting the rules.",
  },
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { logoUrl, brandName } = useSiteLogo();
  const [currentStep, setCurrentStep] = useState(1);
  const [orgName, setOrgName] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(
    templateOptions[0].id
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<number | null>(null);
  const [entered, setEntered] = useState(false);
  const [emailStatus, setEmailStatus] = useState<
    "idle" | "queuing" | "queued" | "sent" | "failed"
  >("idle");

  useEffect(() => {
    // Entrance animation
    requestAnimationFrame(() => setTimeout(() => setEntered(true), 60));

    async function checkAuth() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        navigate("/auth?mode=signup");
      }
    }
    checkAuth();
  }, [navigate]);

  async function createOrganization() {
    setError(null);
    if (!orgName.trim()) {
      setError("Please enter an organization name.");
      return;
    }

    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      setLoading(false);
      setError("Not authenticated. Please sign up again.");
      return;
    }

    await supabase.from("profiles").upsert(
      {
        id: user.id,
        display_name:
          (user.user_metadata?.full_name as string) ||
          user.email?.split("@")[0] ||
          "",
        full_name: (user.user_metadata?.full_name as string) || "",
      },
      { onConflict: "id" }
    );

    // Organizations are HTTP-only — use OrganizationService, never supabase.from("studio_organizations")
    const slug = orgName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const { data: orgData, error: orgError } = await OrganizationService.createOrganization({
      name: orgName.trim(),
      slug,
      status: "active",
      metadata: { source: "onboarding" },
    });

    if (orgError || !orgData) {
      setLoading(false);
      setError(orgError || "Failed to create organization.");
      return;
    }

    const { error: memberError } = await supabase
      .from("studio_organization_members")
      .insert([
        {
          organization_id: orgData.id,
          user_id: user.id,
          role: "admin",
          status: "active",
          email: user.email ?? "",
          display_name: user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "User",
        },
      ]);

    if (memberError) {
      setLoading(false);
      setError(memberError.message);
      return;
    }

    setOrgId(orgData.id);

    await supabase.from("studio_notification_settings").insert({
      user_id: user.id,
      organization_id: orgData.id,
      email_enabled: true,
      review_email_enabled: true,
      quiet_hours_enabled: false,
      quiet_hours_start: "22:00",
      quiet_hours_end: "08:00",
      timezone_offset: 0,
    });

    setLoading(false);
    setCurrentStep(2);
  }

  async function createDemoAsset() {
    setError(null);
    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user || !orgId) {
      setLoading(false);
      setError("Session expired. Please start over.");
      return;
    }

    const template = templateOptions.find((t) => t.id === selectedTemplate);
    if (!template) {
      setLoading(false);
      setError("Invalid template selected.");
      return;
    }

    const { error: assetError } = await supabase.from("studio_assets").insert([
      {
        organization_id: orgId,
        title: template.headline,
        entity_type: template.entityType,
        template_family: template.templateFamily,
        color_mode: template.colorMode,
        approval_status: "draft",
        quality_status: "strong",
        copy_headline: template.headline,
        copy_subline: template.subline,
        format: template.templateFamily,
        updated_at: new Date().toISOString(),
      },
    ]);

    if (assetError) {
      setLoading(false);
      setError(assetError.message);
      return;
    }

    localStorage.setItem("studio_active_org", String(orgId));

    setLoading(false);
    setCurrentStep(3);
    queueWelcomeEmail(orgId, user?.email ?? "");
  }

  async function queueWelcomeEmail(orgIdVal: number | null, recipientEmail: string) {
    if (!orgIdVal || !recipientEmail) return;

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return;

    setEmailStatus("queuing");

    const subject = "Welcome to Easel Studio";
    const htmlBody = `Your workspace "${orgName}" is live. You have AI copy generation, brand guardrails, and a full asset library ready to go. Dive into the studio and create your first campaign.`;

    const { error: queueError } = await supabase
      .from("studio_email_digest_queue")
      .insert({
        user_id: userId,
        organization_id: orgIdVal,
        recipient_email: recipientEmail,
        type: "welcome",
        subject,
        html_body: htmlBody,
        context: { org_name: orgName, source: "onboarding" },
        scheduled_at: new Date().toISOString(),
      });

    if (queueError) {
      setEmailStatus("failed");
      return;
    }

    setEmailStatus("queued");

    try {
      const { error: fnError } = await supabase.functions.invoke(
        "process-email-digest",
        { body: {} }
      );
      if (!fnError) {
        setEmailStatus("sent");
      } else {
        setEmailStatus("queued");
      }
    } catch {
      setEmailStatus("queued");
    }
  }

  function goToStudio() {
    navigate("/studio");
  }

  return (
    <div
      className="min-h-screen bg-wk-paper font-inter relative overflow-hidden"
      style={{
        opacity: entered ? 1 : 0,
        transform: entered ? "translateY(0)" : "translateY(16px)",
        transition: "opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Subtle background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[40%] h-[50%] opacity-[0.04]">
          <div className="absolute top-[10%] right-[10%] w-80 h-80 rounded-full bg-wk-green blur-[120px]" />
        </div>
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: "radial-gradient(circle, #050505 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
      </div>

      <div className="relative flex items-center justify-center px-4 py-12 min-h-screen">
        <div className="w-full max-w-xl">
          {/* Header */}
          <div
            className="text-center mb-8"
            style={{
              opacity: entered ? 1 : 0,
              transform: entered ? "translateY(0)" : "translateY(-8px)",
              transition: "opacity 0.5s ease 0.1s, transform 0.5s ease 0.1s",
            }}
          >
            <div className="flex items-center justify-center gap-2 mb-4">
              {logoUrl ? (
                <img src={logoUrl} alt={brandName} className="h-6 w-auto" />
              ) : (
                <>
                  <Diamond className="w-5 h-5 text-wk-green" />
                  <span className="font-garamond text-base font-semibold text-wk-ink tracking-tight">
                    {brandName}
                  </span>
                </>
              )}
            </div>
            <h1 className="font-garamond text-2xl md:text-3xl font-semibold text-wk-ink mb-2">
              {currentStep === 1 && "Create your workspace"}
              {currentStep === 2 && "Your first asset"}
              {currentStep === 3 && "You are ready"}
            </h1>
            <p className="text-sm text-wk-meta-grey font-inter">
              {currentStep === 1 && "Let's set up your organization."}
              {currentStep === 2 && "Pick a template to start with — you can change everything later."}
              {currentStep === 3 && "Your workspace is set up. Time to create."}
            </p>
          </div>

          {/* Stepper */}
          <div
            className="flex items-center justify-center gap-0 mb-10"
            style={{
              opacity: entered ? 1 : 0,
              transition: "opacity 0.5s ease 0.2s",
            }}
          >
            {steps.map((step, idx) => (
              <>
                <div key={step.id} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-inter font-semibold transition-all duration-500 ${
                      currentStep > step.id
                        ? "bg-wk-green text-wk-ink"
                        : currentStep === step.id
                          ? "bg-wk-ink text-white ring-4 ring-wk-soft-grey"
                          : "bg-wk-soft-grey text-wk-meta-grey"
                    }`}
                  >
                    {currentStep > step.id ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      step.id
                    )}
                  </div>
                  <div className="hidden sm:block ml-2">
                    <p className={`text-xs font-medium font-inter transition-colors duration-300 ${
                      currentStep >= step.id ? "text-wk-ink" : "text-wk-meta-grey"
                    }`}>
                      {step.title}
                    </p>
                  </div>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`w-8 sm:w-12 h-px mx-2 sm:mx-3 transition-all duration-500 ${
                      currentStep > step.id ? "bg-wk-green" : "bg-wk-soft-grey"
                    }`}
                  />
                )}
              </>
            ))}
          </div>

          {error && (
            <div
              className="mb-5 p-3 rounded-wkLg bg-red-50 border border-red-200 flex items-start gap-2"
              style={{ animation: "modal-content-in 0.35s ease forwards" }}
            >
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 font-inter">{error}</p>
            </div>
          )}

          {/* Step 1: Org name */}
          {currentStep === 1 && (
            <div
              className="bg-white rounded-wkXl border border-wk-soft-grey p-6 md:p-8"
              style={{ animation: "modal-content-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both" }}
            >
              <div className="flex items-start gap-3 mb-5">
                <div className="w-10 h-10 rounded-wkLg bg-wk-green/10 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-wk-green" />
                </div>
                <div>
                  <h2 className="font-garamond text-lg font-semibold text-wk-ink">
                    Organization name
                  </h2>
                  <p className="text-xs text-wk-meta-grey font-inter mt-0.5">
                    This will be your workspace. You can invite team members later.
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-xs font-medium text-wk-ink mb-1.5 font-inter">
                  What should we call your workspace?
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Pattern Studio, Arc & Line..."
                  className="w-full px-3.5 py-2.5 rounded-wkMd border border-wk-soft-grey bg-white text-sm font-inter text-wk-ink focus:outline-none focus:border-wk-green transition-all duration-200"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createOrganization();
                  }}
                  autoFocus
                />
              </div>

              <button
                onClick={createOrganization}
                disabled={loading || !orgName.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors disabled:opacity-50 whitespace-nowrap hover-scale"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Create workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 2: Template selection */}
          {currentStep === 2 && (
            <div
              className="space-y-4"
              style={{ animation: "modal-content-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
            >
              {templateOptions.map((template, idx) => (
                <button
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id)}
                  className={`w-full text-left bg-white rounded-wkXl border p-5 transition-all duration-300 hover-lift-glow ${
                    selectedTemplate === template.id
                      ? "border-wk-green ring-1 ring-wk-green/20"
                      : "border-wk-soft-grey"
                  }`}
                  style={{
                    animationDelay: `${idx * 80}ms`,
                  }}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-10 h-10 rounded-wkLg flex items-center justify-center shrink-0 transition-colors duration-200 ${
                        selectedTemplate === template.id ? "bg-wk-green/15" : "bg-wk-green/10"
                      }`}
                    >
                      {template.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-garamond text-base font-semibold text-wk-ink">
                          {template.label}
                        </h3>
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                            selectedTemplate === template.id
                              ? "border-wk-green bg-wk-green"
                              : "border-wk-soft-grey"
                          }`}
                        >
                          {selectedTemplate === template.id && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-wk-meta-grey font-inter leading-relaxed">
                        {template.description}
                      </p>
                    </div>
                  </div>
                </button>
              ))}

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-wk-soft-grey text-wk-ink rounded-wkMd text-sm font-inter font-medium hover:bg-wk-paper-warm transition-colors whitespace-nowrap hover-scale"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  onClick={createDemoAsset}
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors disabled:opacity-50 whitespace-nowrap hover-scale"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <Sparkles className="w-4 h-4" />
                  Create my first asset
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {currentStep === 3 && (
            <div
              className="bg-white rounded-wkXl border border-wk-soft-grey p-8 md:p-10 text-center"
              style={{ animation: "modal-content-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
            >
              <div
                className="w-16 h-16 rounded-full bg-wk-green/10 flex items-center justify-center mx-auto mb-5"
                style={{ animation: "pulse-badge 2.5s ease-in-out 0.3s infinite" }}
              >
                <CheckCircle2 className="w-8 h-8 text-wk-green" />
              </div>
              <h2 className="font-garamond text-2xl font-semibold text-wk-ink mb-2">
                Welcome to Easel
              </h2>
              <p className="text-sm text-wk-meta-grey font-inter mb-2 max-w-sm mx-auto">
                Your workspace <span className="font-medium text-wk-ink">&quot;{orgName}&quot;</span>{" "}
                is ready. Your first asset is waiting in the studio.
              </p>

              {/* Email status */}
              {emailStatus === "queuing" && (
                <div className="flex items-center justify-center gap-2 text-xs text-wk-meta-grey font-inter mb-6">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending welcome email...
                </div>
              )}
              {emailStatus === "queued" && (
                <div className="flex items-center justify-center gap-2 text-xs text-wk-meta-grey font-inter mb-6">
                  <Mail className="w-3.5 h-3.5" />
                  Welcome email queued — you will receive it shortly.
                </div>
              )}
              {emailStatus === "sent" && (
                <div className="flex items-center justify-center gap-2 text-xs text-wk-green font-inter mb-6">
                  <MailCheck className="w-3.5 h-3.5" />
                  Welcome email sent! Check your inbox.
                </div>
              )}
              {emailStatus === "failed" && (
                <div className="flex items-center justify-center gap-2 text-xs text-amber-600 font-inter mb-6">
                  <MailWarning className="w-3.5 h-3.5" />
                  Could not queue welcome email — notification settings are still saved.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
                {[
                  { icon: <Building2 className="w-4 h-4" />, label: "Organization created" },
                  { icon: <Image className="w-4 h-4" />, label: "Demo asset ready" },
                  { icon: <Sparkles className="w-4 h-4" />, label: "AI features enabled" },
                ].map((item, idx) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 px-3 py-2.5 bg-wk-paper rounded-wkLg border border-wk-soft-grey"
                    style={{
                      opacity: 0,
                      animation: `fade-slide-up-child 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${0.2 + idx * 0.1}s forwards`,
                    }}
                  >
                    <span className="text-wk-green">{item.icon}</span>
                    <span className="text-xs font-inter text-wk-ink font-medium">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <button
                onClick={goToStudio}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors whitespace-nowrap hover-scale"
              >
                <Sparkles className="w-4 h-4" />
                Open Content Studio
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-xs text-wk-meta-grey font-inter mt-4">
                Tip: Go to{" "}
                <span className="font-medium text-wk-ink">Brand Settings</span>{" "}
                to connect your OpenAI or Claude API key for AI copy generation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}