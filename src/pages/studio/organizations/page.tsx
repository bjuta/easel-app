import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Plus,
  Users,
  Loader2,
  ChevronRight,
  Crown,
  PenSquare,
  Eye,
  Search,
  ArrowLeft,
  Zap,
  Lightbulb,
  Layers,
  Palette,
  Type,
  Globe,
  Clock,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { OrganizationService } from "@/lib/easel-api";
import {
  BrandConfigProvider,
  useBrandConfig,
} from "@/contexts/BrandConfigContext";
import CreateOrgModal from "./components/CreateOrgModal";
import OnboardingChecklist from "./components/OnboardingChecklist";
import OrgDetailDrawer, { type OrgWithMeta, type Member, type Invite } from "./components/OrgDetailDrawer";

function useOrgsData() {
  const { user } = useBrandConfig();
  const [orgs, setOrgs] = useState<OrgWithMeta[]>([]);
  const [membersMap, setMembersMap] = useState<Record<number, Member[]>>();
  const [invitesMap, setInvitesMap] = useState<Record<number, Invite[]>>();
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setOrgs([]);
      setLoading(false);
      return;
    }
    setLoading(true);

    const { data: organizations, error: orgError } = await OrganizationService.getOrganizations();
    if (orgError) {
      setOrgs([]);
      setLoading(false);
      return;
    }
    const orgIds = (organizations || []).map((o) => o.id);
    if (orgIds.length === 0) {
      setOrgs([]);
      setLoading(false);
      return;
    }

    const orgData = organizations || [];

    const { data: allMembers } = await supabase
      .from("studio_organization_members")
      .select("id, user_id, email, display_name, role, status, created_at, organization_id")
      .in("organization_id", orgIds)
      .eq("status", "active");

    const { data: allInvites } = await supabase
      .from("studio_organization_invites")
      .select("id, email, role, status, created_at, token, organization_id")
      .in("organization_id", orgIds)
      .eq("status", "pending");

    // Fetch onboarding checklist data for all orgs
    const { data: allChecklists } = await supabase
      .from("studio_onboarding_checklists")
      .select("organization_id, explore_templates, invite_member, create_campaign, setup_brand, upload_assets, dismissed")
      .eq("user_id", user.id)
      .in("organization_id", orgIds);

    const membersByOrg: Record<number, Member[]> = {};
    for (const m of allMembers || []) {
      if (!membersByOrg[m.organization_id]) membersByOrg[m.organization_id] = [];
      membersByOrg[m.organization_id].push(m);
    }

    const invitesByOrg: Record<number, Invite[]> = {};
    for (const i of allInvites || []) {
      if (!invitesByOrg[i.organization_id]) invitesByOrg[i.organization_id] = [];
      invitesByOrg[i.organization_id].push(i);
    }

    const checklistByOrg: Record<number, typeof allChecklists[0]> = {};
    for (const c of allChecklists || []) {
      checklistByOrg[c.organization_id] = c;
    }

    const orgList: OrgWithMeta[] = [];
    for (const o of orgData || []) {
      const myRole = (membersByOrg[o.id] || []).find((m) => m.user_id === user.id)?.role || "designer";
      const checklist = checklistByOrg[o.id];
      const completedFields = [
        checklist?.explore_templates,
        checklist?.invite_member,
        checklist?.create_campaign,
        checklist?.setup_brand,
        checklist?.upload_assets,
      ].filter(Boolean).length;
      const percent = checklist ? Math.round((completedFields / 5) * 100) : undefined;

      orgList.push({
        id: o.id,
        name: o.name,
        slug: o.slug,
        description: o.description,
        plan: o.plan || "free",
        status: o.status,
        created_at: o.created_at,
        my_role: myRole,
        member_count: (membersByOrg[o.id] || []).length,
        created_by: o.created_by,
        industry: o.industry,
        art_direction_vibe: o.art_direction_vibe,
        website_url: o.website_url,
        team_size: o.team_size,
        creative_tone: o.creative_tone,
        checklistPercent: percent,
      });
    }

    setOrgs(orgList);
    setMembersMap(membersByOrg);
    setInvitesMap(invitesByOrg);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const applyOrganizations = useCallback((organizations: OrgWithMeta[]) => {
    setOrgs(organizations);
    setLoading(false);
  }, []);

  return { orgs, membersMap, invitesMap, loading, reload: load, applyOrganizations };
}

function normalizePlan(plan: string | null | undefined) {
  if (!plan) return "starter";
  const p = plan.toLowerCase().trim();
  if (p === "free") return "starter";
  if (["starter", "creator", "team", "enterprise"].includes(p)) return p;
  return "starter";
}

function isRecent(createdAt: string | null): boolean {
  if (!createdAt) return false;
  const created = new Date(createdAt).getTime();
  const now = Date.now();
  return now - created < 24 * 60 * 60 * 1000;
}

export default function OrganizationsPage() {
  return (
    <BrandConfigProvider>
      <OrgsPageContent />
    </BrandConfigProvider>
  );
}

function OrgsPageContent() {
  const navigate = useNavigate();
  const { setActiveOrganization, refreshOrgs } = useBrandConfig();
  const { orgs, membersMap, invitesMap, loading, reload, applyOrganizations } = useOrgsData();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<OrgWithMeta | null>(null);
  const [search, setSearch] = useState("");

  const handleCreated = useCallback(async (payload?: { createdOrg?: { id: string | number }; organizations?: Array<{ id: string | number; name: string; slug?: string | null; description?: string | null; plan?: string | null; status?: string; created_at?: string; created_by?: string | null; industry?: string | null; art_direction_vibe?: string | null; website_url?: string | null; team_size?: string | null; creative_tone?: string | null }> }) => {
    const refetched = payload?.organizations || [];
    if (refetched.length > 0) {
      const mapped: OrgWithMeta[] = refetched.map((o) => ({
        id: Number(o.id),
        name: o.name,
        slug: o.slug || null,
        description: o.description || null,
        plan: o.plan || "free",
        status: o.status || "active",
        created_at: o.created_at || new Date().toISOString(),
        my_role: "designer",
        member_count: 1,
        created_by: o.created_by || null,
        industry: o.industry || null,
        art_direction_vibe: o.art_direction_vibe || null,
        website_url: o.website_url || null,
        team_size: o.team_size || null,
        creative_tone: o.creative_tone || null,
      }));
      applyOrganizations(mapped);
    }

    if (payload?.createdOrg?.id !== undefined && payload?.createdOrg?.id !== null) {
      setActiveOrganization(Number(payload.createdOrg.id));
    }

    await reload();
  }, [applyOrganizations, reload, setActiveOrganization]);

  useEffect(() => {
    refreshOrgs?.();
  }, [orgs, refreshOrgs]);

  const filtered = useMemo(() => {
    if (!search.trim()) return orgs;
    const q = search.toLowerCase();
    return orgs.filter((o) => o.name.toLowerCase().includes(q) || (o.slug || "").toLowerCase().includes(q));
  }, [orgs, search]);

  function activateAndGo(orgId: number) {
    setActiveOrganization(orgId);
    navigate("/studio");
  }

  const roleIcon = (role: string) => {
    if (role === "admin") return <Crown className="w-3 h-3 text-amber-600" />;
    if (role === "client_reviewer") return <Eye className="w-3 h-3 text-metadata-grey" />;
    return <PenSquare className="w-3 h-3 text-metadata-grey" />;
  };

  // Show checklist for the first org if user has created at least one
  const hasCreatedOrg = typeof window !== "undefined" && localStorage.getItem("easel_has_created_org") === "true";
  const firstOrg = orgs[0] || null;

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <Link to="/studio" className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-3 font-inter">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Studio
            </Link>
            <h1 className="font-garamond text-3xl font-semibold text-ink-black mb-1">Organizations</h1>
            <p className="text-sm text-metadata-grey">Manage your brand workspaces and team members.</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Organization
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search organizations..."
            className="w-full sm:w-80 pl-9 pr-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green"
          />
        </div>

        {/* Onboarding Checklist */}
        {hasCreatedOrg && firstOrg && !loading && orgs.length > 0 && (
          <OnboardingChecklist
            orgId={firstOrg.id}
            orgName={firstOrg.name}
            memberCount={firstOrg.member_count}
          />
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-easel-green animate-spin" />
          </div>
        )}

        {/* Empty */}
        {!loading && orgs.length === 0 && (
          <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
            <div className="relative bg-paper px-6 md:px-10 pt-12 pb-10">
              <div className="max-w-xl mx-auto text-center">
                <div className="relative w-full max-w-md mx-auto h-48 mb-8">
                  <div className="absolute inset-0 flex items-center justify-center gap-3">
                    <div className="w-32 h-40 bg-white rounded-xl border border-soft-grey shadow-sm flex flex-col p-3 -rotate-3 translate-y-2">
                      <div className="w-8 h-8 rounded-lg bg-paper border border-soft-grey flex items-center justify-center mb-2">
                        <Palette className="w-4 h-4 text-easel-green" />
                      </div>
                      <div className="w-16 h-2 rounded bg-soft-grey/60 mb-1.5" />
                      <div className="w-12 h-2 rounded bg-soft-grey/40 mb-3" />
                      <div className="flex-1 rounded-lg bg-paper border border-soft-grey/60" />
                    </div>
                    <div className="w-32 h-40 bg-white rounded-xl border border-soft-grey shadow-sm flex flex-col p-3 rotate-2 -translate-y-1 z-10">
                      <div className="w-8 h-8 rounded-lg bg-paper border border-soft-grey flex items-center justify-center mb-2">
                        <Type className="w-4 h-4 text-easel-green" />
                      </div>
                      <div className="w-16 h-2 rounded bg-soft-grey/60 mb-1.5" />
                      <div className="w-12 h-2 rounded bg-soft-grey/40 mb-3" />
                      <div className="flex-1 rounded-lg bg-paper border border-soft-grey/60" />
                    </div>
                    <div className="w-32 h-40 bg-white rounded-xl border border-soft-grey shadow-sm flex flex-col p-3 rotate-6 translate-y-3">
                      <div className="w-8 h-8 rounded-lg bg-paper border border-soft-grey flex items-center justify-center mb-2">
                        <Zap className="w-4 h-4 text-easel-green" />
                      </div>
                      <div className="w-16 h-2 rounded bg-soft-grey/60 mb-1.5" />
                      <div className="w-12 h-2 rounded bg-soft-grey/40 mb-3" />
                      <div className="flex-1 rounded-lg bg-paper border border-soft-grey/60" />
                    </div>
                  </div>
                </div>

                <h3 className="font-garamond text-2xl font-semibold text-ink-black mb-2">
                  Your brand workspace awaits
                </h3>
                <p className="text-sm text-metadata-grey mb-8 max-w-md mx-auto leading-relaxed">
                  Organizations bring your team, templates, and brand rules into one shared space. Create your first workspace to start designing at scale.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create Organization
                  </button>
                  <Link
                    to="/studio"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-soft-grey rounded-lg text-sm font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/20 transition-colors"
                  >
                    Back to Studio
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-soft-grey">
              <div className="bg-white p-5 md:p-6">
                <div className="w-9 h-9 rounded-lg bg-easel-green/10 border border-easel-green/20 flex items-center justify-center mb-3">
                  <Layers className="w-4 h-4 text-easel-green" />
                </div>
                <h4 className="text-sm font-inter font-medium text-ink-black mb-1">Auto-generated templates</h4>
                <p className="text-xs text-metadata-grey font-inter leading-relaxed">
                  Pick an industry and visual style. We instantly create template families and asset packs tailored to your brand direction.
                </p>
              </div>
              <div className="bg-white p-5 md:p-6">
                <div className="w-9 h-9 rounded-lg bg-easel-green/10 border border-easel-green/20 flex items-center justify-center mb-3">
                  <Users className="w-4 h-4 text-easel-green" />
                </div>
                <h4 className="text-sm font-inter font-medium text-ink-black mb-1">Team collaboration</h4>
                <p className="text-xs text-metadata-grey font-inter leading-relaxed">
                  Invite designers, reviewers, and admins with role-based permissions. Everyone works from the same source of truth.
                </p>
              </div>
              <div className="bg-white p-5 md:p-6">
                <div className="w-9 h-9 rounded-lg bg-easel-green/10 border border-easel-green/20 flex items-center justify-center mb-3">
                  <Lightbulb className="w-4 h-4 text-easel-green" />
                </div>
                <h4 className="text-sm font-inter font-medium text-ink-black mb-1">Brand consistency</h4>
                <p className="text-xs text-metadata-grey font-inter leading-relaxed">
                  Centralized color modes, typography rules, and composition presets keep every asset on-brand without manual oversight.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Grid */}
        {!loading && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((org) => {
              const recent = isRecent(org.created_at);
              return (
                <div
                  key={org.id}
                  className="bg-white rounded-xl border border-soft-grey p-5 hover:border-easel-green/40 hover:shadow-sm transition-all cursor-pointer group relative"
                  onClick={() => setSelectedOrg(org)}
                >
                  {/* Recently created badge */}
                  {recent && (
                    <div className="absolute -top-2 -right-2 z-10 animate-pulse-badge">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-easel-green text-white text-[10px] font-inter font-medium shadow-sm border border-white">
                        <Clock className="w-2.5 h-2.5" />
                        New
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-paper border border-soft-grey flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-ink-black" />
                    </div>
                    <span className={`text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full border ${
                      normalizePlan(org.plan) === "enterprise"
                        ? "bg-wk-lilac/20 text-wk-plum border-wk-lilac/30"
                        : normalizePlan(org.plan) === "team"
                          ? "bg-wk-sky/30 text-wk-blue border-wk-sky/40"
                          : "bg-paper text-metadata-grey border-soft-grey"
                    }`}>
                      {normalizePlan(org.plan)}
                    </span>
                  </div>

                  <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1 group-hover:text-easel-green transition-colors">
                    {org.name}
                  </h3>
                  {org.description && <p className="text-xs text-metadata-grey line-clamp-2 mb-3">{org.description}</p>}

                  {org.industry && (
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="text-[10px] uppercase tracking-wider font-inter font-medium px-2 py-0.5 rounded-full bg-easel-green/10 text-easel-green border border-easel-green/20">
                        {org.industry.replace(/_/g, " ")}
                      </span>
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
                    </div>
                  )}

                  {(org.website_url || org.team_size) && (
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {org.website_url && (
                        <a
                          href={org.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] text-metadata-grey hover:text-easel-green transition-colors font-inter"
                        >
                          <Globe className="w-3 h-3" />
                          {org.website_url.replace(/^https?:\/\//, "").replace(/\/+$/, "").substring(0, 30)}
                        </a>
                      )}
                      {org.team_size && (
                        <span className="text-[11px] text-metadata-grey font-inter flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {org.team_size === "solo" ? "Solo" : org.team_size === "small" ? "2–5" : org.team_size === "medium" ? "6–15" : org.team_size === "large" ? "16–50" : "50+"}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-soft-grey">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-xs text-metadata-grey font-inter">
                        {roleIcon(org.my_role)}
                        <span className="capitalize">{org.my_role}</span>
                      </div>
                      <span className="text-metadata-grey/40">|</span>
                      <div className="flex items-center gap-1 text-xs text-metadata-grey font-inter">
                        <Users className="w-3 h-3" />
                        {org.member_count}
                      </div>
                      {org.checklistPercent !== undefined && org.checklistPercent < 100 && (
                        <span className="text-metadata-grey/40">|</span>
                      )}
                      {org.checklistPercent !== undefined && org.checklistPercent < 100 && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-inter">
                          {org.checklistPercent}%
                        </span>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        activateAndGo(org.id);
                      }}
                      className="text-xs font-inter font-medium text-easel-green hover:text-ink-black transition-colors inline-flex items-center gap-1"
                    >
                      Open <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && filtered.length === 0 && search && (
          <div className="text-center py-12">
            <Search className="w-8 h-8 text-metadata-grey/30 mx-auto mb-2" />
            <p className="text-sm text-metadata-grey font-inter">No organizations match &quot;{search}&quot;</p>
          </div>
        )}
      </main>

      {/* Create modal */}
      {showCreate && <CreateOrgModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />}

      {/* Detail drawer */}
      {selectedOrg && (
        <OrgDetailDrawer
          org={selectedOrg}
          members={membersMap[selectedOrg.id] || []}
          invites={invitesMap[selectedOrg.id] || []}
          onClose={() => setSelectedOrg(null)}
          onReload={reload}
        />
      )}
    </div>
  );
}
