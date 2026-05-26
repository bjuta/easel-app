import { useState } from "react";
import {
  X,
  Users,
  Loader2,
  Mail,
  Trash2,
  Link2,
  Check,
  ArrowLeft,
  Settings,
  UserPlus,
  Crown,
  PenSquare,
  Eye,
  Save,
  Globe,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  useBrandConfig,
} from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import UpgradeBanner from "@/components/feature/UpgradeBanner";

export interface Member {
  id: number;
  user_id: string;
  email: string | null;
  display_name: string | null;
  role: string;
  status: string;
  created_at: string;
}

export interface Invite {
  id: number;
  email: string;
  role: string;
  status: string;
  created_at: string;
  token: string;
}

export interface OrgWithMeta {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  plan: string;
  status: string;
  created_at: string;
  my_role: string;
  member_count: number;
  created_by: string | null;
  industry?: string | null;
  art_direction_vibe?: string | null;
  website_url?: string | null;
  team_size?: string | null;
  creative_tone?: string | null;
  checklistPercent?: number;
}

export function normalizePlan(plan: string | null | undefined) {
  if (!plan) return "starter";
  const p = plan.toLowerCase().trim();
  if (p === "free") return "starter";
  if (["starter", "creator", "team", "enterprise"].includes(p)) return p as import("@/hooks/useSubscription").PlanTier;
  return "starter";
}

interface OrgDetailDrawerProps {
  org: OrgWithMeta;
  members: Member[];
  invites: Invite[];
  onClose: () => void;
  onReload: () => void;
}

export default function OrgDetailDrawer({
  org,
  members,
  invites,
  onClose,
  onReload,
}: OrgDetailDrawerProps) {
  const { user } = useBrandConfig();
  const isAdmin = org.my_role === "admin";
  const [activeTab, setActiveTab] = useState<"members" | "invites" | "settings">("members");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("designer");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<number | null>(null);
  const [removingMember, setRemovingMember] = useState<number | null>(null);
  const [cancellingInvite, setCancellingInvite] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveName, setSaveName] = useState(org.name);
  const [saveDesc, setSaveDesc] = useState(org.description || "");
  const [savingSettings, setSavingSettings] = useState(false);

  const {
    effectivePlan,
    hasReachedTeamLimit,
    maxTeamMembers,
    teamMemberCount,
  } = useSubscription(org.id);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim() || !isAdmin) return;
    if (hasReachedTeamLimit) {
      setInviteError(`Your ${effectivePlan} plan allows up to ${maxTeamMembers} team members. Upgrade to invite more.`);
      return;
    }
    setInviting(true);
    setInviteError(null);

    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const { error } = await supabase.from("studio_organization_invites").insert({
      organization_id: org.id,
      email: inviteEmail.trim().toLowerCase(),
      role: inviteRole,
      token,
      invited_by: user?.id || "",
      status: "pending",
    });

    if (error) {
      if (error.message.includes("unique constraint")) {
        setInviteError("An invite already exists for this email.");
      } else {
        setInviteError(error.message);
      }
      setInviting(false);
      return;
    }

    setInviteEmail("");
    setInviting(false);
    onReload();
  }

  async function copyInviteLink(token: string, id: number) {
    const url = `${window.location.origin}/studio/invite?token=${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(id);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  async function removeMember(memberId: number) {
    if (!isAdmin) return;
    setRemovingMember(memberId);
    const { error } = await supabase
      .from("studio_organization_members")
      .update({ status: "removed" })
      .eq("id", memberId);
    if (!error) onReload();
    setRemovingMember(null);
  }

  async function cancelInvite(inviteId: number) {
    if (!isAdmin) return;
    setCancellingInvite(inviteId);
    const { error } = await supabase
      .from("studio_organization_invites")
      .update({ status: "cancelled" })
      .eq("id", inviteId);
    if (!error) onReload();
    setCancellingInvite(null);
  }

  async function updateMemberRole(memberId: number, newRole: string) {
    if (!isAdmin) return;
    const { error } = await supabase
      .from("studio_organization_members")
      .update({ role: newRole })
      .eq("id", memberId);
    if (!error) onReload();
  }

  async function handleDeleteOrg() {
    if (!isAdmin) return;
    setDeleting(true);
    await supabase.from("studio_organizations").update({ status: "deleted" }).eq("id", org.id);
    setDeleting(false);
    onReload();
    onClose();
  }

  async function handleSaveSettings() {
    setSavingSettings(true);
    await supabase
      .from("studio_organizations")
      .update({ name: saveName.trim(), description: saveDesc.trim() || null })
      .eq("id", org.id);
    setSavingSettings(false);
    onReload();
  }

  return (
    <div className="fixed inset-y-0 right-0 z-[100] w-full max-w-lg bg-white border-l border-soft-grey shadow-2xl flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-soft-grey">
        <div>
          <h2 className="font-garamond text-xl font-semibold text-ink-black">{org.name}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className={`text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full border ${
              normalizePlan(org.plan) === "enterprise"
                ? "bg-wk-lilac/20 text-wk-plum border-wk-lilac/30"
                : normalizePlan(org.plan) === "team"
                  ? "bg-wk-sky/30 text-wk-blue border-wk-sky/40"
                  : "bg-paper text-metadata-grey border-soft-grey"
            }`}>
              {normalizePlan(org.plan)}
            </span>
            <span className="text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full bg-paper text-metadata-grey border border-soft-grey">
              {org.my_role}
            </span>
            {org.industry && (
              <span className="text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full bg-easel-green/10 text-easel-green border border-easel-green/20">
                {org.industry.replace("_", " ")}
              </span>
            )}
            {org.art_direction_vibe && (
              <span className="text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full bg-paper text-metadata-grey border border-soft-grey">
                {org.art_direction_vibe.replace(/_/g, " ")}
              </span>
            )}
            {org.creative_tone && (
              <span className="text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full bg-paper text-metadata-grey border border-soft-grey">
                {org.creative_tone.replace(/_/g, " ")}
              </span>
            )}
            {org.slug && (
              <span className="text-[10px] font-mono text-metadata-grey">@{org.slug}</span>
            )}
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-md hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 px-6 pt-4 border-b border-soft-grey">
        {(["members", "invites", "settings"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-xs font-inter font-medium capitalize border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab
                ? "border-ink-black text-ink-black"
                : "border-transparent text-metadata-grey hover:text-ink-black"
            }`}
          >
            {tab}
            {tab === "members" && members.length > 0 && (
              <span className="ml-1.5 text-[10px] text-metadata-grey">({members.length})</span>
            )}
            {tab === "invites" && invites.length > 0 && (
              <span className="ml-1.5 text-[10px] text-amber-600">({invites.length})</span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === "members" && (
          <div className="space-y-5">
            {isAdmin && (
              <form onSubmit={handleInvite} className="bg-paper rounded-lg p-4 border border-soft-grey">
                <label className="block text-xs font-medium text-ink-black mb-2 font-inter">Invite Team Member</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    required
                    className="flex-1 px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  >
                    <option value="designer">Designer</option>
                    <option value="client_reviewer">Client Reviewer</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="submit"
                    disabled={inviting || hasReachedTeamLimit}
                    className="px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                  >
                    {inviting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                    Invite
                  </button>
                </div>
                {inviteError && (
                  <p className="text-[11px] text-red-600 mt-2 font-inter">{inviteError}</p>
                )}
                {hasReachedTeamLimit && (
                  <div className="mt-2">
                    <UpgradeBanner
                      feature="Inviting more team members"
                      requiredPlan={maxTeamMembers === 1 ? "Team" : "Enterprise"}
                      currentPlan={effectivePlan}
                      compact
                    />
                  </div>
                )}
                <p className="text-[11px] text-metadata-grey mt-2 font-inter">
                  Designers can create and edit assets. Reviewers can only approve. Admins manage everything.
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
                  <Users className="w-3 h-3" />
                  <span>{teamMemberCount} / {maxTeamMembers === -1 ? "∞" : maxTeamMembers} members used</span>
                </div>
              </form>
            )}

            <div className="space-y-2">
              <h3 className="text-xs font-medium text-metadata-grey uppercase tracking-wider font-inter">
                Active Members
              </h3>
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-soft-grey bg-white"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                      <span className="text-xs font-inter font-medium text-ink-black uppercase">
                        {(m.display_name || m.email || "?")[0]}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-inter font-medium text-ink-black truncate">
                        {m.display_name || m.email || m.user_id.substring(0, 8)}
                      </p>
                      <p className="text-[11px] text-metadata-grey font-inter truncate">{m.email || m.user_id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {m.user_id === org.created_by && (
                      <span className="text-[10px] font-inter text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        Owner
                      </span>
                    )}
                    {isAdmin && m.user_id !== user?.id ? (
                      <select
                        value={m.role}
                        onChange={(e) => updateMemberRole(m.id, e.target.value)}
                        className="text-[11px] font-inter border border-soft-grey rounded px-1.5 py-0.5 bg-white text-ink-black focus:outline-none"
                      >
                        <option value="designer">Designer</option>
                        <option value="client_reviewer">Reviewer</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <span className="text-[11px] font-inter text-metadata-grey bg-paper px-1.5 py-0.5 rounded border border-soft-grey capitalize">
                        {m.role}
                      </span>
                    )}
                    {isAdmin && m.user_id !== user?.id && m.user_id !== org.created_by && (
                      <button
                        onClick={() => removeMember(m.id)}
                        disabled={removingMember === m.id}
                        className="p-1 rounded hover:bg-red-50 text-metadata-grey hover:text-red-500 transition-colors"
                        title="Remove member"
                      >
                        {removingMember === m.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {members.length === 0 && (
                <div className="text-center py-8">
                  <Users className="w-8 h-8 text-metadata-grey/40 mx-auto mb-2" />
                  <p className="text-xs text-metadata-grey font-inter">No members yet.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "invites" && (
          <div className="space-y-4">
            <h3 className="text-xs font-medium text-metadata-grey uppercase tracking-wider font-inter">
              Pending Invites
            </h3>
            {invites.map((i) => (
              <div
                key={i.id}
                className="flex items-center justify-between p-3 rounded-lg border border-soft-grey bg-white"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5 text-metadata-grey" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-inter text-ink-black truncate">{i.email}</p>
                    <p className="text-[11px] text-metadata-grey font-inter capitalize">{i.role} &middot; Pending</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-2">
                  <button
                    onClick={() => copyInviteLink(i.token, i.id)}
                    className="p-1.5 rounded hover:bg-soft-grey/50 text-metadata-grey hover:text-ink-black transition-colors"
                    title="Copy invite link"
                  >
                    {copiedToken === i.id ? <Check className="w-3.5 h-3.5 text-easel-green" /> : <Link2 className="w-3.5 h-3.5" />}
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => cancelInvite(i.id)}
                      disabled={cancellingInvite === i.id}
                      className="p-1.5 rounded hover:bg-red-50 text-metadata-grey hover:text-red-500 transition-colors"
                      title="Cancel invite"
                    >
                      {cancellingInvite === i.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {invites.length === 0 && (
              <div className="text-center py-8">
                <Mail className="w-8 h-8 text-metadata-grey/40 mx-auto mb-2" />
                <p className="text-xs text-metadata-grey font-inter">No pending invites.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Organization Name</label>
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Description</label>
              <textarea
                value={saveDesc}
                onChange={(e) => setSaveDesc(e.target.value)}
                rows={3}
                maxLength={500}
                className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
              />
            </div>

            {/* Read-only creative direction summary */}
            <div className="p-4 rounded-lg bg-paper border border-soft-grey space-y-3">
              <h4 className="text-xs font-medium text-ink-black uppercase tracking-wider font-inter">Creative Direction</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-metadata-grey font-inter mb-0.5">Industry</p>
                  <p className="text-xs font-medium text-ink-black font-inter capitalize">{org.industry?.replace(/_/g, " ") || "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-metadata-grey font-inter mb-0.5">Visual Style</p>
                  <p className="text-xs font-medium text-ink-black font-inter capitalize">{org.art_direction_vibe?.replace(/_/g, " ") || "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-metadata-grey font-inter mb-0.5">Content Tone</p>
                  <p className="text-xs font-medium text-ink-black font-inter capitalize">{org.creative_tone?.replace(/_/g, " ") || "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-metadata-grey font-inter mb-0.5">Team Size</p>
                  <p className="text-xs font-medium text-ink-black font-inter">
                    {org.team_size === "solo" ? "Just me" : org.team_size === "small" ? "2–5 people" : org.team_size === "medium" ? "6–15 people" : org.team_size === "large" ? "16–50 people" : org.team_size === "enterprise" ? "50+ people" : "—"}
                  </p>
                </div>
              </div>
              {org.website_url && (
                <div>
                  <p className="text-[11px] text-metadata-grey font-inter mb-0.5">Website</p>
                  <a href={org.website_url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-easel-green hover:text-ink-black transition-colors font-inter inline-flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    {org.website_url}
                  </a>
                </div>
              )}
            </div>

            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              {savingSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {savingSettings ? "Saving..." : "Save Settings"}
            </button>

            {isAdmin && (
              <div className="mt-8 pt-6 border-t border-soft-grey">
                <h3 className="text-xs font-medium text-red-600 uppercase tracking-wider font-inter mb-3">Danger Zone</h3>
                {!deleteConfirm ? (
                  <button
                    onClick={() => setDeleteConfirm(true)}
                    className="px-3 py-2 rounded-lg border border-red-200 text-xs font-inter font-medium text-red-600 hover:bg-red-50 transition-colors inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Organization
                  </button>
                ) : (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-xs text-red-700 font-inter mb-3">
                      This will permanently delete <strong>{org.name}</strong> and all associated data. This cannot be undone.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDeleteConfirm(false)}
                        className="px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleDeleteOrg}
                        disabled={deleting}
                        className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-inter font-medium hover:bg-red-700 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        {deleting ? "Deleting..." : "Yes, Delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}