import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Loader2,
  CheckCircle2,
  User,
  Mail,
  Phone,
  FileText,
  AlertCircle,
  Save,
  Trash2,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/hooks/useProfile";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { profile, loading, updateProfile, uploadAvatar, refresh } = useProfile();

  const [displayName, setDisplayName] = useState("");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [onboardingSkipped, setOnboardingSkipped] = useState(() =>
    localStorage.getItem("easel_onboarding_skipped") === "true"
  );

  const fileRef = useRef<HTMLInputElement>(null);

  // Load current user email
  useEffect(() => {
    async function loadEmail() {
      const { data } = await supabase.auth.getUser();
      setEmail(data.user?.email || null);
    }
    loadEmail();
  }, []);

  // Hydrate form from profile
  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name || "");
    setFullName(profile.full_name || "");
    setBio(profile.bio || "");
    setPhone(profile.phone || "");
    setAvatarUrl(profile.avatar_url || null);
  }, [profile]);

  const isDirty =
    (displayName || "") !== (profile?.display_name || "") ||
    (fullName || "") !== (profile?.full_name || "") ||
    (bio || "") !== (profile?.bio || "") ||
    (phone || "") !== (profile?.phone || "");

  const initials =
    (displayName || fullName || email || "?")
      .split(" ")
      .map((w) => w.charAt(0))
      .slice(0, 2)
      .join("")
      .toUpperCase();

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be under 2MB.");
      return;
    }

    setError(null);
    setAvatarUploading(true);

    const { url, error: uploadErr } = await uploadAvatar(file);
    setAvatarUploading(false);

    if (uploadErr) {
      setError(uploadErr);
      return;
    }
    if (url) {
      setAvatarUrl(url);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      refresh();
    }
  }

  async function handleRemoveAvatar() {
    if (!avatarUrl) return;
    setError(null);

    const { error: updErr } = await updateProfile({ avatar_url: null });
    if (updErr) {
      setError(updErr);
      return;
    }
    setAvatarUrl(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);

    const { error: updErr } = await updateProfile({
      display_name: displayName.trim() || null,
      full_name: fullName.trim() || null,
      bio: bio.trim() || null,
      phone: phone.trim() || null,
      avatar_url: avatarUrl,
    });

    setSaving(false);

    if (updErr) {
      setError(updErr);
      return;
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function handleResumeOnboarding() {
    localStorage.removeItem("easel_onboarding_skipped");
    setOnboardingSkipped(false);
    window.dispatchEvent(new Event("easel-onboarding-resume"));
    navigate("/studio");
  }

  function SectionCard({
    title,
    icon: Icon,
    children,
  }: {
    title: string;
    icon: typeof User;
    children: React.ReactNode;
  }) {
    return (
      <div className="bg-white rounded-lg border border-soft-grey p-5 md:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-md bg-paper flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-ink-black" />
          </div>
          <h2 className="font-inter text-sm font-semibold text-ink-black">{title}</h2>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-2xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate("/studio")}
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Studio
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-ink-black flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-garamond text-2xl md:text-3xl font-semibold text-ink-black">
                Your Profile
              </h1>
              <p className="text-sm text-metadata-grey mt-0.5">
                Manage how your team sees you.
              </p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-lg border border-soft-grey p-10 text-center">
            <Loader2 className="w-5 h-5 animate-spin text-metadata-grey mx-auto" />
            <p className="text-xs text-metadata-grey mt-2">Loading profile…</p>
          </div>
        )}

        {!loading && (
          <div className="space-y-6">
            {/* Avatar section */}
            <SectionCard title="Profile Photo" icon={Camera}>
              <div className="flex items-center gap-5">
                <div className="relative shrink-0">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-paper border border-soft-grey flex items-center justify-center">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-lg font-semibold text-metadata-grey font-inter">
                        {initials}
                      </span>
                    )}
                  </div>
                  {avatarUploading && (
                    <div className="absolute inset-0 bg-white/70 rounded-full flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-metadata-grey animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => fileRef.current?.click()}
                      disabled={avatarUploading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {avatarUrl ? "Change photo" : "Upload photo"}
                    </button>
                    {avatarUrl && (
                      <button
                        onClick={handleRemoveAvatar}
                        disabled={avatarUploading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-red-600 border border-red-200 bg-white hover:bg-red-50 transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-metadata-grey mt-2">
                    JPG, PNG, or WebP. Max 2MB.
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>
              </div>
            </SectionCard>

            {/* Identity section */}
            <SectionCard title="Identity" icon={User}>
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                    Display name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="How your team sees you"
                    className="w-full px-3.5 py-2.5 rounded-md border border-soft-grey bg-white text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1">
                    This appears in comments, approvals, and team mentions.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your legal or full name"
                    className="w-full px-3.5 py-2.5 rounded-md border border-soft-grey bg-white text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                    Bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    placeholder="A short bio about you"
                    maxLength={280}
                    className="w-full px-3.5 py-2.5 rounded-md border border-soft-grey bg-white text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter resize-none"
                  />
                  <p className="text-[11px] text-metadata-grey mt-1 text-right">
                    {bio.length}/280
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* Contact section */}
            <SectionCard title="Contact" icon={Mail}>
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                    Email address
                  </label>
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-md border border-soft-grey bg-paper text-sm text-metadata-grey font-inter">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{email || "—"}</span>
                  </div>
                  <p className="text-[11px] text-metadata-grey mt-1">
                    Email is managed through your account settings.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-metadata-grey mb-1.5 uppercase tracking-wide">
                    Phone
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-metadata-grey" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-md border border-soft-grey bg-white text-sm text-ink-black focus:outline-none focus:ring-1 focus:ring-easel-green focus:border-easel-green font-inter"
                    />
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Onboarding section */}
            {onboardingSkipped && (
              <SectionCard title="Onboarding" icon={Sparkles}>
                <p className="text-sm text-metadata-grey mb-4">
                  You previously skipped the getting started guide. Resume it any time to walk through creating your organization, connecting a source, and building your first asset.
                </p>
                <button
                  onClick={handleResumeOnboarding}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium bg-ink-black text-white hover:bg-soft-black transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Resume onboarding
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </SectionCard>
            )}

            {/* Account info */}
            <SectionCard title="Account" icon={FileText}>
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-medium text-ink-black">Member since</p>
                  <p className="text-[11px] text-metadata-grey">
                    {profile?.created_at
                      ? new Date(profile.created_at).toLocaleDateString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "—"}
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* Error / Success */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <div className="min-h-[20px]">
                {saved && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-easel-green">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saved successfully
                  </span>
                )}
              </div>
              <button
                onClick={handleSave}
                disabled={!isDirty || saving}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  isDirty && !saving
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
        )}
      </main>
    </div>
  );
}