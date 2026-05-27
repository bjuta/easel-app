import { useState, useEffect } from "react";
import {
  Plus,
  X,
  Save,
  Loader2,
  Trash2,
  ChevronDown,
  ChevronRight,
  Target,
  Brain,
  Shield,
  Lightbulb,
  MessageSquare,
  Heart,
  MousePointerClick,
  GripVertical,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Star,
  PlusCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface BeliefPath {
  id: number;
  campaign_id: number;
  organization_id: number | null;
  label: string;
  audience_description: string;
  current_belief: string;
  desired_belief: string;
  barrier: string;
  message_strategy: string;
  proof_strategy: string;
  emotional_shift: string;
  cta_intent: string;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface CampaignCTA {
  id: number;
  campaign_id: number;
  belief_path_id: number;
  organization_id: number | null;
  label: string;
  copy_text: string;
  action_type: string;
  funnel_stage: string;
  required_pre_click_belief: string;
  risk_level: string;
  alternatives: string[];
  supporting_proof: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

const FUNNEL_STAGES = [
  { value: "awareness", label: "Awareness", description: "First touch — they don't know us yet" },
  { value: "consideration", label: "Consideration", description: "They know us, evaluating options" },
  { value: "decision", label: "Decision", description: "Ready to act, needs final push" },
  { value: "retention", label: "Retention", description: "Existing customer — deepen relationship" },
];

const RISK_LEVELS = [
  { value: "low", label: "Low friction", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "medium", label: "Medium friction", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "high", label: "High friction", color: "bg-red-50 text-red-700 border-red-200" },
];

const ACTION_TYPES = [
  "Shop Now",
  "Pre-Order",
  "Sign Up",
  "Learn More",
  "Book Demo",
  "Get Started",
  "Download",
  "Subscribe",
  "RSVP",
  "Join Waitlist",
  "Contact Sales",
  "View Collection",
  "Start Free Trial",
  "Refer a Friend",
];

const CHAIN_STEPS = [
  { key: "audience_description", label: "Audience", icon: Target, description: "Who is this path for?" },
  { key: "current_belief", label: "Current Belief", icon: Brain, description: "What do they believe right now?" },
  { key: "barrier", label: "Barrier", icon: Shield, description: "What's stopping the belief shift?" },
  { key: "desired_belief", label: "Desired Belief", icon: Lightbulb, description: "What must they believe instead?" },
  { key: "proof_strategy", label: "Proof", icon: CheckCircle2, description: "What evidence bridges the gap?" },
  { key: "message_strategy", label: "Message", icon: MessageSquare, description: "How do we deliver the proof?" },
  { key: "emotional_shift", label: "Emotional Shift", icon: Heart, description: "From what emotion → to what emotion?" },
  { key: "cta_intent", label: "CTA Intent", icon: MousePointerClick, description: "What action follows naturally?" },
];

interface BeliefPathEditorProps {
  campaignId: number;
  organizationId: number | null;
}

export default function BeliefPathEditor({ campaignId, organizationId }: BeliefPathEditorProps) {
  const [paths, setPaths] = useState<BeliefPath[]>([]);
  const [ctas, setCtas] = useState<Record<number, CampaignCTA[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState<Set<number>>(new Set());
  const [editingPath, setEditingPath] = useState<Partial<BeliefPath> | null>(null);
  const [showNewPathForm, setShowNewPathForm] = useState(false);
  const [newPath, setNewPath] = useState<Partial<BeliefPath>>({
    label: "",
    audience_description: "",
    current_belief: "",
    desired_belief: "",
    barrier: "",
    message_strategy: "",
    proof_strategy: "",
    emotional_shift: "",
    cta_intent: "",
    status: "draft",
  });
  const [addingCtaForPath, setAddingCtaForPath] = useState<number | null>(null);
  const [newCta, setNewCta] = useState<Partial<CampaignCTA>>({
    label: "",
    copy_text: "",
    action_type: "Learn More",
    funnel_stage: "awareness",
    required_pre_click_belief: "",
    risk_level: "low",
    alternatives: [],
    supporting_proof: "",
    is_primary: false,
  });

  useEffect(() => {
    if (!campaignId) return;
    fetchAll();
  }, [campaignId, organizationId]);

  async function fetchAll() {
    setLoading(true);

    let pathsQuery = supabase
      .from("studio_campaign_belief_paths")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("sort_order", { ascending: true });
    if (organizationId) {
      pathsQuery = pathsQuery.eq("organization_id", organizationId);
    }
    const { data: pathsData } = await pathsQuery;

    const fetchedPaths = (pathsData || []) as BeliefPath[];
    setPaths(fetchedPaths);

    if (fetchedPaths.length > 0) {
      let ctasQuery = supabase
        .from("studio_campaign_ctas")
        .select("*")
        .eq("campaign_id", campaignId);
      if (organizationId) {
        ctasQuery = ctasQuery.eq("organization_id", organizationId);
      }
      const { data: ctasData } = await ctasQuery;

      const ctasByPath: Record<number, CampaignCTA[]> = {};
      for (const cta of (ctasData || []) as CampaignCTA[]) {
        if (!ctasByPath[cta.belief_path_id]) ctasByPath[cta.belief_path_id] = [];
        ctasByPath[cta.belief_path_id].push(cta);
      }
      setCtas(ctasByPath);
    }

    setLoading(false);
  }

  function toggleExpand(pathId: number) {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(pathId)) next.delete(pathId);
      else next.add(pathId);
      return next;
    });
  }

  async function createPath() {
    if (!newPath.label?.trim()) return;
    setSaving(true);

    const maxOrder = paths.reduce((max, p) => Math.max(max, p.sort_order || 0), 0);

    const { data, error } = await supabase
      .from("studio_campaign_belief_paths")
      .insert({
        campaign_id: campaignId,
        organization_id: organizationId,
        label: newPath.label.trim(),
        audience_description: newPath.audience_description || "",
        current_belief: newPath.current_belief || "",
        desired_belief: newPath.desired_belief || "",
        barrier: newPath.barrier || "",
        message_strategy: newPath.message_strategy || "",
        proof_strategy: newPath.proof_strategy || "",
        emotional_shift: newPath.emotional_shift || "",
        cta_intent: newPath.cta_intent || "",
        status: "draft",
        sort_order: maxOrder + 1,
      })
      .select("*")
      .single();

    if (!error && data) {
      const created = data as BeliefPath;
      setPaths((prev) => [...prev, created]);
      setExpandedPaths((prev) => new Set(prev).add(created.id));
    }

    setNewPath({
      label: "",
      audience_description: "",
      current_belief: "",
      desired_belief: "",
      barrier: "",
      message_strategy: "",
      proof_strategy: "",
      emotional_shift: "",
      cta_intent: "",
      status: "draft",
    });
    setShowNewPathForm(false);
    setSaving(false);
  }

  async function updatePath(pathId: number, updates: Partial<BeliefPath>) {
    setSaving(true);
    let query = supabase
      .from("studio_campaign_belief_paths")
      .update(updates)
      .eq("id", pathId);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;

    setPaths((prev) =>
      prev.map((p) => (p.id === pathId ? { ...p, ...updates } : p))
    );
    setEditingPath(null);
    setSaving(false);
  }

  async function deletePath(pathId: number) {
    setSaving(true);

    // Delete associated CTAs first
    await supabase
      .from("studio_campaign_ctas")
      .delete()
      .eq("belief_path_id", pathId);

    let query = supabase
      .from("studio_campaign_belief_paths")
      .delete()
      .eq("id", pathId);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;

    setPaths((prev) => prev.filter((p) => p.id !== pathId));
    setCtas((prev) => {
      const next = { ...prev };
      delete next[pathId];
      return next;
    });
    setSaving(false);
  }

  async function createCta(pathId: number) {
    if (!newCta.label?.trim() || !newCta.copy_text?.trim()) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("studio_campaign_ctas")
      .insert({
        campaign_id: campaignId,
        belief_path_id: pathId,
        organization_id: organizationId,
        label: newCta.label.trim(),
        copy_text: newCta.copy_text.trim(),
        action_type: newCta.action_type || "Learn More",
        funnel_stage: newCta.funnel_stage || "awareness",
        required_pre_click_belief: newCta.required_pre_click_belief || "",
        risk_level: newCta.risk_level || "low",
        alternatives: newCta.alternatives || [],
        supporting_proof: newCta.supporting_proof || "",
        is_primary: newCta.is_primary || false,
      })
      .select("*")
      .single();

    if (!error && data) {
      const created = data as CampaignCTA;
      setCtas((prev) => ({
        ...prev,
        [pathId]: [...(prev[pathId] || []), created],
      }));
    }

    setNewCta({
      label: "",
      copy_text: "",
      action_type: "Learn More",
      funnel_stage: "awareness",
      required_pre_click_belief: "",
      risk_level: "low",
      alternatives: [],
      supporting_proof: "",
      is_primary: false,
    });
    setAddingCtaForPath(null);
    setSaving(false);
  }

  async function deleteCta(ctaId: number, pathId: number) {
    let query = supabase
      .from("studio_campaign_ctas")
      .delete()
      .eq("id", ctaId);
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }
    await query;

    setCtas((prev) => ({
      ...prev,
      [pathId]: (prev[pathId] || []).filter((c) => c.id !== ctaId),
    }));
  }

  async function setPrimaryCta(ctaId: number, pathId: number) {
    // Unset all primaries for this path, then set this one
    const pathCtas = ctas[pathId] || [];
    for (const cta of pathCtas) {
      await supabase
        .from("studio_campaign_ctas")
        .update({ is_primary: cta.id === ctaId })
        .eq("id", cta.id);
    }

    setCtas((prev) => ({
      ...prev,
      [pathId]: (prev[pathId] || []).map((c) => ({
        ...c,
        is_primary: c.id === ctaId,
      })),
    }));
  }

  function getFunnelColor(stage: string) {
    const map: Record<string, string> = {
      awareness: "bg-sky-50 text-sky-700 border-sky-200",
      consideration: "bg-violet-50 text-violet-700 border-violet-200",
      decision: "bg-emerald-50 text-emerald-700 border-emerald-200",
      retention: "bg-rose-50 text-rose-700 border-rose-200",
    };
    return map[stage] || map.awareness;
  }

  function getFilledSteps(path: BeliefPath): number {
    let count = 0;
    for (const step of CHAIN_STEPS) {
      const val = (path as unknown as Record<string, unknown>)[step.key];
      if (val && String(val).trim()) count++;
    }
    return count;
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-metadata-grey" />
        <p className="text-sm text-metadata-grey">Loading belief paths...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-soft-grey p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                <Brain className="w-4 h-4 text-amber-600" />
              </div>
              <h2 className="font-garamond text-xl font-semibold text-ink-black">Belief Paths</h2>
            </div>
            <p className="text-xs text-metadata-grey max-w-xl">
              The intelligence core of this campaign. Each belief path maps the reasoning chain from audience to action:
              what they currently believe, what barrier prevents the shift, what proof bridges the gap, and what CTA
              follows naturally once they believe.
            </p>
          </div>
          <button
            onClick={() => setShowNewPathForm(true)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Belief Path
          </button>
        </div>
      </div>

      {/* New Path Form */}
      {showNewPathForm && (
        <div className="bg-white rounded-lg border border-amber-200 p-6 ring-1 ring-amber-100">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-garamond text-lg font-semibold text-ink-black">New Belief Path</h3>
            <button
              onClick={() => setShowNewPathForm(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Path Label *</label>
            <input
              type="text"
              value={newPath.label || ""}
              onChange={(e) => setNewPath({ ...newPath, label: e.target.value })}
              placeholder="e.g., Skeptical Professional, Budget-Conscious Parent, Early Adopter Enthusiast"
              className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            {CHAIN_STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <div key={step.key}>
                  <label className="block text-xs font-medium text-ink-black mb-1 font-inter flex items-center gap-1.5">
                    <StepIcon className="w-3 h-3 text-metadata-grey" />
                    {step.label}
                  </label>
                  <input
                    type="text"
                    value={String((newPath as Record<string, unknown>)[step.key] || "")}
                    onChange={(e) => setNewPath({ ...newPath, [step.key]: e.target.value })}
                    placeholder={step.description}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-amber-400"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowNewPathForm(false)}
              className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={createPath}
              disabled={!newPath.label?.trim() || saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Path
            </button>
          </div>
        </div>
      )}

      {/* Path List */}
      {paths.length === 0 ? (
        <div className="bg-white rounded-lg border border-soft-grey p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto mb-4">
            <Brain className="w-8 h-8 text-amber-300" />
          </div>
          <h3 className="font-garamond text-lg font-semibold text-ink-black mb-2">No belief paths yet</h3>
          <p className="text-sm text-metadata-grey max-w-md mx-auto mb-6">
            Belief paths are the reasoning engine of your campaign. Each path maps how a specific audience
            segment moves from their current belief to the desired belief, through proof and message, to action.
          </p>
          <button
            onClick={() => setShowNewPathForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create First Belief Path
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {paths.map((path) => {
            const isExpanded = expandedPaths.has(path.id);
            const isEditing = editingPath?.id === path.id;
            const pathCtas = ctas[path.id] || [];
            const filledCount = getFilledSteps(path);
            const completeness = Math.round((filledCount / CHAIN_STEPS.length) * 100);

            return (
              <div
                key={path.id}
                className={`bg-white rounded-lg border transition-colors ${
                  isExpanded ? "border-amber-200 ring-1 ring-amber-100" : "border-soft-grey hover:border-amber-200/50"
                }`}
              >
                {/* Path Header */}
                <button
                  onClick={() => toggleExpand(path.id)}
                  className="w-full flex items-center gap-4 p-5 text-left"
                >
                  <div className={`transition-transform ${isExpanded ? "rotate-90" : ""}`}>
                    <ChevronRight className="w-4 h-4 text-metadata-grey" />
                  </div>
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h4 className="font-garamond text-base font-semibold text-ink-black truncate">{path.label}</h4>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
                        path.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-50 text-slate-500"
                      }`}>
                        {path.status || "draft"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-metadata-grey">
                      <span>{filledCount}/{CHAIN_STEPS.length} steps filled</span>
                      <span className="w-1 h-1 rounded-full bg-soft-grey" />
                      <span>{pathCtas.length} CTA{pathCtas.length !== 1 ? "s" : ""}</span>
                      <span className="w-1 h-1 rounded-full bg-soft-grey" />
                      <span>{path.audience_description ? path.audience_description.slice(0, 60) + (path.audience_description.length > 60 ? "..." : "") : "No audience defined"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full bg-soft-grey overflow-hidden hidden sm:block">
                      <div
                        className={`h-full rounded-full transition-all ${
                          completeness >= 75
                            ? "bg-emerald-500"
                            : completeness >= 40
                            ? "bg-amber-500"
                            : "bg-slate-400"
                        }`}
                        style={{ width: `${completeness}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-metadata-grey hidden sm:block">{completeness}%</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePath(path.id);
                    }}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </button>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-soft-grey pt-5">
                    {isEditing ? (
                      /* Edit Mode */
                      <div className="space-y-4">
                        <div className="mb-3">
                          <label className="block text-xs font-medium text-ink-black mb-1 font-inter">Path Label</label>
                          <input
                            type="text"
                            value={editingPath.label || ""}
                            onChange={(e) => setEditingPath({ ...editingPath, label: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {CHAIN_STEPS.map((step) => {
                            const StepIcon = step.icon;
                            return (
                              <div key={step.key}>
                                <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter flex items-center gap-1">
                                  <StepIcon className="w-3 h-3 text-metadata-grey" />
                                  {step.label}
                                </label>
                                <input
                                  type="text"
                                  value={String((editingPath as Record<string, unknown>)[step.key] || "")}
                                  onChange={(e) =>
                                    setEditingPath({ ...editingPath, [step.key]: e.target.value })
                                  }
                                  placeholder={step.description}
                                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey/60 focus:outline-none focus:border-amber-400"
                                />
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            onClick={() => setEditingPath(null)}
                            className="px-3 py-1.5 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => editingPath?.id && updatePath(editingPath.id, editingPath)}
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50"
                          >
                            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* View Mode — Reasoning Chain Visualization */
                      <div>
                        {/* Chain */}
                        <div className="mb-6">
                          <p className="text-[11px] font-medium text-metadata-grey mb-3 font-inter uppercase tracking-wider">Reasoning Chain</p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {CHAIN_STEPS.map((step, i) => {
                              const StepIcon = step.icon;
                              const val = String((path as unknown as Record<string, unknown>)[step.key] || "");
                              const isEmpty = !val.trim();
                              return (
                                <div
                                  key={step.key}
                                  className={`relative p-3 rounded-lg border ${isEmpty ? "border-dashed border-soft-grey/60 bg-paper/30" : "border-soft-grey bg-paper/50"}`}
                                >
                                  {i < CHAIN_STEPS.length - 1 && (
                                    <div className="hidden sm:block absolute -right-2 top-1/2 -translate-y-1/2 z-10">
                                      <ArrowRight className="w-3.5 h-3.5 text-metadata-grey/40" />
                                    </div>
                                  )}
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <StepIcon className={`w-3 h-3 ${isEmpty ? "text-metadata-grey/40" : "text-amber-600"}`} />
                                    <span className="text-[10px] font-semibold text-ink-black/60 uppercase tracking-wider font-inter">
                                      {step.label}
                                    </span>
                                  </div>
                                  <p className={`text-xs leading-relaxed ${isEmpty ? "text-metadata-grey/40 italic" : "text-ink-black"}`}>
                                    {isEmpty ? "Not defined" : val.length > 80 ? val.slice(0, 80) + "..." : val}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Edit button */}
                        <div className="mb-6">
                          <button
                            onClick={() => setEditingPath({ ...path })}
                            className="text-xs font-inter text-metadata-grey hover:text-ink-black transition-colors"
                          >
                            Edit reasoning chain
                          </button>
                        </div>

                        {/* CTAs */}
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-[11px] font-medium text-metadata-grey font-inter uppercase tracking-wider">
                              CTAs ({pathCtas.length})
                            </p>
                            <button
                              onClick={() => {
                                setAddingCtaForPath(path.id);
                                setNewCta({
                                  label: "",
                                  copy_text: "",
                                  action_type: "Learn More",
                                  funnel_stage: "awareness",
                                  required_pre_click_belief: "",
                                  risk_level: "low",
                                  alternatives: [],
                                  supporting_proof: "",
                                  is_primary: false,
                                });
                              }}
                              className="inline-flex items-center gap-1 text-xs font-inter text-amber-600 hover:text-amber-700 transition-colors"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              Add CTA
                            </button>
                          </div>

                          {pathCtas.length === 0 && addingCtaForPath !== path.id && (
                            <div className="text-center py-4 bg-paper/50 rounded-lg border border-dashed border-soft-grey">
                              <MousePointerClick className="w-5 h-5 text-metadata-grey/40 mx-auto mb-1.5" />
                              <p className="text-xs text-metadata-grey">No CTAs defined for this belief path yet.</p>
                            </div>
                          )}

                          <div className="space-y-2">
                            {pathCtas.map((cta) => {
                              const riskInfo = RISK_LEVELS.find((r) => r.value === cta.risk_level) || RISK_LEVELS[0];
                              return (
                                <div
                                  key={cta.id}
                                  className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                                    cta.is_primary ? "border-amber-200 bg-amber-50/30" : "border-soft-grey bg-paper/30"
                                  }`}
                                >
                                  <button
                                    onClick={() => setPrimaryCta(cta.id, path.id)}
                                    className="mt-0.5 shrink-0"
                                    title={cta.is_primary ? "Primary CTA" : "Set as primary"}
                                  >
                                    <Star
                                      className={`w-4 h-4 ${
                                        cta.is_primary
                                          ? "fill-amber-400 text-amber-400"
                                          : "text-metadata-grey/40 hover:text-amber-300"
                                      }`}
                                    />
                                  </button>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-sm font-medium text-ink-black font-inter">{cta.label}</span>
                                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${getFunnelColor(cta.funnel_stage)}`}>
                                        {FUNNEL_STAGES.find((s) => s.value === cta.funnel_stage)?.label || cta.funnel_stage}
                                      </span>
                                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${riskInfo.color}`}>
                                        {riskInfo.label}
                                      </span>
                                    </div>
                                    <p className="text-xs text-ink-black font-inter mb-1">{cta.copy_text}</p>
                                    {cta.required_pre_click_belief && (
                                      <p className="text-[11px] text-metadata-grey flex items-center gap-1">
                                        <Brain className="w-3 h-3" />
                                        Requires belief: {cta.required_pre_click_belief}
                                      </p>
                                    )}
                                    {cta.supporting_proof && (
                                      <p className="text-[11px] text-metadata-grey flex items-center gap-1 mt-1">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Proof: {cta.supporting_proof}
                                      </p>
                                    )}
                                  </div>
                                  <button
                                    onClick={() => deleteCta(cta.id, path.id)}
                                    className="w-6 h-6 rounded flex items-center justify-center text-metadata-grey/40 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          {/* Add CTA Form */}
                          {addingCtaForPath === path.id && (
                            <div className="mt-3 p-4 rounded-lg border border-amber-200 bg-amber-50/20">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                                <div>
                                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">CTA Label *</label>
                                  <input
                                    type="text"
                                    value={newCta.label || ""}
                                    onChange={(e) => setNewCta({ ...newCta, label: e.target.value })}
                                    placeholder="e.g., Shop the Collection"
                                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Action Type</label>
                                  <select
                                    value={newCta.action_type || "Learn More"}
                                    onChange={(e) => setNewCta({ ...newCta, action_type: e.target.value })}
                                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                  >
                                    {ACTION_TYPES.map((a) => (
                                      <option key={a} value={a}>{a}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Copy Text *</label>
                                  <input
                                    type="text"
                                    value={newCta.copy_text || ""}
                                    onChange={(e) => setNewCta({ ...newCta, copy_text: e.target.value })}
                                    placeholder="e.g., Discover the new collection"
                                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Funnel Stage</label>
                                  <select
                                    value={newCta.funnel_stage || "awareness"}
                                    onChange={(e) => setNewCta({ ...newCta, funnel_stage: e.target.value })}
                                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                  >
                                    {FUNNEL_STAGES.map((s) => (
                                      <option key={s.value} value={s.value}>{s.label} — {s.description}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Risk Level</label>
                                  <select
                                    value={newCta.risk_level || "low"}
                                    onChange={(e) => setNewCta({ ...newCta, risk_level: e.target.value })}
                                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                  >
                                    {RISK_LEVELS.map((r) => (
                                      <option key={r.value} value={r.value}>{r.label}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Required Pre-Click Belief</label>
                                  <input
                                    type="text"
                                    value={newCta.required_pre_click_belief || ""}
                                    onChange={(e) => setNewCta({ ...newCta, required_pre_click_belief: e.target.value })}
                                    placeholder="What must they believe before clicking?"
                                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                  />
                                </div>
                              </div>
                              <div className="mb-3">
                                <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Supporting Proof</label>
                                <input
                                  type="text"
                                  value={newCta.supporting_proof || ""}
                                  onChange={(e) => setNewCta({ ...newCta, supporting_proof: e.target.value })}
                                  placeholder="What proof supports this CTA? (e.g., 500+ 5-star reviews)"
                                  className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => setAddingCtaForPath(null)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => createCta(path.id)}
                                  disabled={!newCta.label?.trim() || !newCta.copy_text?.trim() || saving}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter bg-amber-600 text-white hover:bg-amber-700 transition-colors disabled:opacity-50"
                                >
                                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                                  Add CTA
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
