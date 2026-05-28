import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Check, LayoutTemplate, Users, Megaphone, Palette, ImageUp, X, ChevronRight, Sparkles } from "lucide-react";

interface OrgChecklistState {
  exploreTemplates: boolean;
  inviteMember: boolean;
  createCampaign: boolean;
  setupBrand: boolean;
  uploadAssets: boolean;
  dismissed: boolean;
}

function defaultState(): OrgChecklistState {
  return { exploreTemplates:false, inviteMember:false, createCampaign:false, setupBrand:false, uploadAssets:false, dismissed:false };
}

export default function OnboardingChecklist({ orgId, orgName, memberCount }: { orgId:number; orgName:string; memberCount:number }) {
  const [state, setState] = useState<OrgChecklistState>(defaultState());
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`easel_org_checklist_${orgId}`);
      const parsed = raw ? JSON.parse(raw) as Partial<OrgChecklistState> : {};
      setState({ ...defaultState(), ...parsed, inviteMember: parsed.inviteMember ?? memberCount > 1 });
    } catch {
      setState(defaultState());
    } finally {
      setLoading(false);
    }
  }, [orgId, memberCount]);

  const persist = useCallback((next: OrgChecklistState) => {
    setState(next);
    try { localStorage.setItem(`easel_org_checklist_${orgId}`, JSON.stringify(next)); } catch {}
  }, [orgId]);

  const completion = useMemo(() => {
    const done = [state.exploreTemplates, state.inviteMember, state.createCampaign, state.setupBrand, state.uploadAssets].filter(Boolean).length;
    return Math.round((done/5)*100);
  }, [state]);

  if (loading || state.dismissed || completion === 100) return null;

  const items = [
    { key:'exploreTemplates', label:'Explore templates', icon:LayoutTemplate, link:'/studio/templates' },
    { key:'inviteMember', label:'Invite team member', icon:Users, link:'/studio/organizations' },
    { key:'createCampaign', label:'Create campaign', icon:Megaphone, link:'/studio/campaigns' },
    { key:'setupBrand', label:'Set up brand', icon:Palette, link:'/studio/brand-config' },
    { key:'uploadAssets', label:'Upload assets', icon:ImageUp, link:'/studio/assets' },
  ] as const;

  return <div className="mb-6 border border-soft-grey rounded-lg bg-white">
    <div className="p-4 flex items-center justify-between">
      <div><p className="text-sm font-medium">Onboarding · {orgName}</p><p className="text-xs text-metadata-grey">{completion}% complete</p></div>
      <div className="flex gap-2"><button onClick={() => setIsCollapsed(!isCollapsed)}><ChevronRight className={`w-4 h-4 ${isCollapsed ? '' : 'rotate-90'}`} /></button><button onClick={() => persist({ ...state, dismissed:true })}><X className="w-4 h-4" /></button></div>
    </div>
    {!isCollapsed && <div className="px-4 pb-4 space-y-2">{items.map((item)=>{const done=state[item.key]; const Icon=item.icon; return <Link key={item.key} to={item.link} className="flex items-center gap-2 text-sm"><span>{done ? <Check className="w-4 h-4 text-easel-green"/> : <Icon className="w-4 h-4 text-metadata-grey"/>}</span>{item.label}</Link>;})}</div>}
  </div>;
}
