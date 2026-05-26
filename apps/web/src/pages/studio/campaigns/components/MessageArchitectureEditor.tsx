import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  X,
  GripHorizontal,
  ChevronDown,
  Tag,
  AlertTriangle,
  MessageSquare,
  Megaphone,
  Layers,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface MessagePillar {
  id: number;
  campaign_id: number;
  organization_id: number | null;
  belief_path_id: number | null;
  name: string;
  description: string;
  hierarchy_level: number;
  sort_order: number;
  created_at: string;
}

interface MessageRule {
  id: number;
  campaign_id: number;
  organization_id: number | null;
  pillar_id: number | null;
  channel: string;
  rule_type: string;
  content: string;
  severity: string;
}

interface BeliefPath {
  id: number;
  label: string;
}

const CHANNELS = [
  { value: "all", label: "All Channels", icon: Globe },
  { value: "instagram", label: "Instagram", icon: null },
  { value: "linkedin", label: "LinkedIn", icon: null },
  { value: "email", label: "Email", icon: null },
  { value: "facebook", label: "Facebook", icon: null },
  { value: "tiktok", label: "TikTok", icon: null },
  { value: "twitter", label: "Twitter / X", icon: null },
  { value: "web", label: "Web / Landing", icon: null },
];

const RULE_TYPE_META: Record<string, { label: string; icon: typeof Tag; color: string; placeholder: string }> = {
  tone_adjustment: {
    label: "Tone Adjustment",
    icon: Megaphone,
    color: "bg-amber-50 border-amber-200 text-amber-800",
    placeholder: "Describe how the tone should shift for this channel...",
  },
  mandatory_phrase: {
    label: "Mandatory Phrases",
    icon: CheckCircle2,
    color: "bg-emerald-50 border-emerald-200 text-emerald-800",
    placeholder: "Add a phrase that must appear...",
  },
  banned_word: {
    label: "Banned Words",
    icon: AlertTriangle,
    color: "bg-red-50 border-red-200 text-red-800",
    placeholder: "Add a word or phrase to blacklist...",
  },
  style_rule: {
    label: "Style Rules",
    icon: Layers,
    color: "bg-violet-50 border-violet-200 text-violet-800",
    placeholder: "Describe a style constraint or guideline...",
  },
};

const HIERARCHY_LABELS: Record<number, string> = {
  1: "Primary",
  2: "Secondary",
  3: "Tertiary",
};

const HIERARCHY_COLORS: Record<number, string> = {
  1: "bg-ink-black text-white",
  2: "bg-soft-grey text-ink-black",
  3: "bg-paper text-metadata-grey border border-soft-grey",
};

interface MessageArchitectureEditorProps {
  campaignId: number;
  organizationId: number | null;
}

export default function MessageArchitectureEditor({ campaignId, organizationId }: MessageArchitectureEditorProps) {
  const [pillars, setPillars] = useState<MessagePillar[]>([]);
  const [rules, setRules] = useState<MessageRule[]>([]);
  const [beliefPaths, setBeliefPaths] = useState<BeliefPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPillarId, setSelectedPillarId] = useState<number | null>(null);
  const [selectedChannel, setSelectedChannel] = useState("all");

  const [showAddPillar, setShowAddPillar] = useState(false);
  const [newPillar, setNewPillar] = useState({
    name: "",
    description: "",
    hierarchy_level: 2,
    belief_path_id: null as number | null,
  });

  const [editingPillarId, setEditingPillarId] = useState<number | null>(null);
  const [editingPillar, setEditingPillar] = useState<Partial<MessagePillar>>({});

  const [tagInput, setTagInput] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!campaignId) return;
    fetchAll();
  }, [campaignId]);

  async function fetchAll() {
    setLoading(true);

    const [pillarsRes, rulesRes, pathsRes] = await Promise.all([
      supabase
        .from("studio_campaign_message_pillars")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("hierarchy_level", { ascending: true })
        .order("sort_order", { ascending: true }),
      supabase
        .from("studio_campaign_message_rules")
        .select("*")
        .eq("campaign_id", campaignId),
      supabase
        .from("studio_campaign_belief_paths")
        .select("id, label")
        .eq("campaign_id", campaignId),
    ]);

    setPillars((pillarsRes.data || []) as MessagePillar[]);
    setRules((rulesRes.data || []) as MessageRule[]);
    setBeliefPaths((pathsRes.data || []) as BeliefPath[]);

    if ((pillarsRes.data || []).length === 0) {
      setSelectedPillarId(null);
    } else if (!selectedPillarId || !(pillarsRes.data || []).find((p) => p.id === selectedPillarId)) {
      setSelectedPillarId((pillarsRes.data || [])[0]?.id || null);
    }

    setLoading(false);
  }

  function getRulesForChannel(pillarId: number | null, channel: string): MessageRule[] {
    let filtered = rules.filter((r) => r.pillar_id === pillarId && r.channel === channel);

    if (channel !== "all") {
      const globalRules = rules.filter((r) => r.pillar_id === pillarId && r.channel === "all");
      const channelKeys = new Set(filtered.map((r) => `${r.rule_type}:${r.content}`));
      globalRules.forEach((gr) => {
        if (!channelKeys.has(`${gr.rule_type}:${gr.content}`)) {
          filtered.push(gr);
        }
      });
    }

    return filtered;
  }

  function getRulesByType(pillarId: number | null, channel: string, ruleType: string): MessageRule[] {
    return getRulesForChannel(pillarId, channel).filter((r) => r.rule_type === ruleType);
  }

  async function createPillar() {
    if (!newPillar.name.trim()) return;
    setSaving(true);

    const sortOrder = pillars.length + 1;
    const { data, error } = await supabase
      .from("studio_campaign_message_pillars")
      .insert({
        campaign_id: campaignId,
        organization_id: organizationId,
        name: newPillar.name.trim(),
        description: newPillar.description.trim(),
        hierarchy_level: newPillar.hierarchy_level,
        belief_path_id: newPillar.belief_path_id,
        sort_order: sortOrder,
      })
      .select("*")
      .single();

    if (!error && data) {
      setPillars((prev) => [...prev, data as MessagePillar]);
      setSelectedPillarId(data.id);
      setSelectedChannel("all");
    }

    setNewPillar({ name: "", description: "", hierarchy_level: 2, belief_path_id: null });
    setShowAddPillar(false);
    setSaving(false);
  }

  async function updatePillar(pillarId: number, updates: Partial<MessagePillar>) {
    await supabase
      .from("studio_campaign_message_pillars")
      .update(updates)
      .eq("id", pillarId);

    setPillars((prev) =>
      prev.map((p) => (p.id === pillarId ? { ...p, ...updates } : p))
    );
    setEditingPillarId(null);
  }

  async function deletePillar(pillarId: number) {
    setSaving(true);
    await supabase
      .from("studio_campaign_message_pillars")
      .delete()
      .eq("id", pillarId);

    setPillars((prev) => prev.filter((p) => p.id !== pillarId));
    setRules((prev) => prev.filter((r) => r.pillar_id !== pillarId));
    if (selectedPillarId === pillarId) {
      setSelectedPillarId(null);
    }
    setSaving(false);
  }

  async function addRule(pillarId: number | null, channel: string, ruleType: string, content: string) {
    if (!content.trim()) return;

    const { data, error } = await supabase
      .from("studio_campaign_message_rules")
      .insert({
        campaign_id: campaignId,
        organization_id: organizationId,
        pillar_id: pillarId,
        channel,
        rule_type: ruleType,
        content: content.trim(),
        severity: ruleType === "banned_word" ? "hard_block" : "warning",
      })
      .select("*")
      .single();

    if (!error && data) {
      setRules((prev) => [...prev, data as MessageRule]);
    }
  }

  async function deleteRule(ruleId: number) {
    await supabase
      .from("studio_campaign_message_rules")
      .delete()
      .eq("id", ruleId);

    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  }

  function handleTagKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    pillarId: number | null,
    channel: string,
    ruleType: string,
  ) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const inputKey = `${pillarId}-${channel}-${ruleType}`;
      const value = tagInput[inputKey]?.trim();
      if (value) {
        addRule(pillarId, channel, ruleType, value.replace(/,+$/, ""));
        setTagInput((prev) => ({ ...prev, [inputKey]: "" }));
      }
    }
  }

  const selectedPillar = pillars.find((p) => p.id === selectedPillarId);
  const linkedBeliefPath = selectedPillar?.belief_path_id
    ? beliefPaths.find((bp) => bp.id === selectedPillar.belief_path_id)
    : null;

  if (loading) {
    return (
      <div className="text-center py-16 text-metadata-grey text-sm">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
        Loading message architecture...
      </div>
    );
  }

  return (
    <div className="flex gap-0 min-h-[600px]">
      {/* Left: Pillar List */}
      <div className="w-72 shrink-0 border-r border-soft-grey bg-white rounded-l-lg flex flex-col">
        <div className="p-4 border-b border-soft-grey">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-garamond text-base font-semibold text-ink-black">Message Pillars</h3>
            <button
              onClick={() => {
                setShowAddPillar(true);
                setNewPillar({ name: "", description: "", hierarchy_level: 2, belief_path_id: null });
              }}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-metadata-grey">Core message themes organized by priority</p>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {pillars.length === 0 ? (
            <div className="text-center py-8 px-4">
              <MessageSquare className="w-8 h-8 text-metadata-grey/20 mx-auto mb-2" />
              <p className="text-xs text-metadata-grey mb-3">No pillars defined yet</p>
              <button
                onClick={() => setShowAddPillar(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors"
              >
                <Plus className="w-3 h-3" />
                Add First Pillar
              </button>
            </div>
          ) : (
            pillars.map((pillar) => {
              const isSelected = selectedPillarId === pillar.id;
              const isEditing = editingPillarId === pillar.id;
              const pathLink = pillar.belief_path_id
                ? beliefPaths.find((bp) => bp.id === pillar.belief_path_id)
                : null;

              return (
                <div key={pillar.id}>
                  <button
                    onClick={() => {
                      setSelectedPillarId(pillar.id);
                      setSelectedChannel("all");
                      setEditingPillarId(null);
                    }}
                    className={`w-full text-left p-3 rounded-lg transition-colors group ${
                      isSelected
                        ? "bg-amber-50 border border-amber-200"
                        : "hover:bg-paper/50 border border-transparent"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingPillar.name || pillar.name}
                              onChange={(e) =>
                                setEditingPillar((prev) => ({ ...prev, name: e.target.value }))
                              }
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.stopPropagation();
                                  updatePillar(pillar.id, editingPillar);
                                }
                              }}
                              onBlur={() => updatePillar(pillar.id, editingPillar)}
                              className="flex-1 px-2 py-0.5 rounded text-sm font-inter font-medium text-ink-black border border-amber-300 bg-white focus:outline-none"
                              autoFocus
                            />
                          ) : (
                            <p
                              className="text-sm font-inter font-medium text-ink-black truncate"
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                setEditingPillarId(pillar.id);
                                setEditingPillar({ name: pillar.name, description: pillar.description });
                              }}
                            >
                              {pillar.name}
                            </p>
                          )}
                          <span
                            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${HIERARCHY_COLORS[pillar.hierarchy_level] || HIERARCHY_COLORS[2]}`}
                          >
                            {HIERARCHY_LABELS[pillar.hierarchy_level] || "Secondary"}
                          </span>
                        </div>
                        {pillar.description && (
                          <p className="text-[11px] text-metadata-grey line-clamp-2 leading-relaxed">
                            {pillar.description}
                          </p>
                        )}
                        {pathLink && (
                          <div className="flex items-center gap-1 mt-1.5">
                            <span className="w-1 h-1 rounded-full bg-amber-400" />
                            <span className="text-[10px] text-amber-700">{pathLink.label}</span>
                          </div>
                        )}
                      </div>
                      {isSelected && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deletePillar(pillar.id);
                          }}
                          className="w-5 h-5 rounded flex items-center justify-center text-metadata-grey/40 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Channel Rules */}
      <div className="flex-1 bg-white rounded-r-lg border border-soft-grey border-l-0 flex flex-col">
        {selectedPillar ? (
          <>
            {/* Pillar header */}
            <div className="p-4 border-b border-soft-grey flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-garamond text-base font-semibold text-ink-black">
                    {selectedPillar.name}
                  </h3>
                  <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${HIERARCHY_COLORS[selectedPillar.hierarchy_level] || HIERARCHY_COLORS[2]}`}>
                    {HIERARCHY_LABELS[selectedPillar.hierarchy_level] || "Secondary"}
                  </span>
                </div>
                {linkedBeliefPath && (
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Linked to belief path: {linkedBeliefPath.label}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedPillar.hierarchy_level}
                  onChange={(e) => updatePillar(selectedPillar.id, { hierarchy_level: parseInt(e.target.value, 10) })}
                  className="text-[11px] font-inter px-2 py-1 rounded border border-soft-grey bg-white text-metadata-grey focus:outline-none focus:border-amber-300"
                >
                  <option value={1}>Primary</option>
                  <option value={2}>Secondary</option>
                  <option value={3}>Tertiary</option>
                </select>
              </div>
            </div>

            {/* Channel tabs */}
            <div className="flex items-center gap-0 border-b border-soft-grey overflow-x-auto">
              {CHANNELS.map((ch) => {
                const ChannelIcon = ch.icon;
                const isActive = selectedChannel === ch.value;
                const ruleCount = getRulesForChannel(selectedPillar.id, ch.value).length;
                return (
                  <button
                    key={ch.value}
                    onClick={() => setSelectedChannel(ch.value)}
                    className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-inter font-medium whitespace-nowrap transition-colors relative ${
                      isActive
                        ? "text-ink-black bg-amber-50/30"
                        : "text-metadata-grey hover:text-ink-black hover:bg-paper/30"
                    }`}
                  >
                    {ChannelIcon && <ChannelIcon className="w-3 h-3" />}
                    {ch.label}
                    {ruleCount > 0 && (
                      <span className="text-[9px] bg-soft-grey px-1 py-0.5 rounded-full">{ruleCount}</span>
                    )}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Rules content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {(["tone_adjustment", "mandatory_phrase", "banned_word", "style_rule"] as const).map((ruleType) => {
                const meta = RULE_TYPE_META[ruleType];
                const TypeIcon = meta.icon;
                const currentRules = getRulesByType(selectedPillar.id, selectedChannel, ruleType);
                const isTagType = ruleType === "mandatory_phrase" || ruleType === "banned_word";
                const inputKey = `${selectedPillar.id}-${selectedChannel}-${ruleType}`;

                return (
                  <div key={ruleType}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-5 h-5 rounded flex items-center justify-center ${meta.color.split(" ")[0]}`}>
                        <TypeIcon className="w-3 h-3" />
                      </div>
                      <label className="text-xs font-semibold text-ink-black font-inter uppercase tracking-wider">
                        {meta.label}
                      </label>
                      <span className="text-[10px] text-metadata-grey">
                        ({currentRules.length})
                      </span>
                    </div>

                    {isTagType ? (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {currentRules.map((rule) => (
                          <span
                            key={rule.id}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-inter font-medium ${meta.color}`}
                          >
                            {rule.content}
                            <button
                              onClick={() => deleteRule(rule.id)}
                              className="hover:opacity-70 transition-opacity"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : currentRules.length > 0 ? (
                      <div className="space-y-1.5 mb-2">
                        {currentRules.map((rule) => (
                          <div
                            key={rule.id}
                            className={`flex items-start justify-between gap-2 p-2.5 rounded-lg text-xs ${meta.color}`}
                          >
                            <p className="flex-1 leading-relaxed">{rule.content}</p>
                            <button
                              onClick={() => deleteRule(rule.id)}
                              className="shrink-0 hover:opacity-70 transition-opacity mt-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {isTagType ? (
                      <div className="relative">
                        <input
                          type="text"
                          value={tagInput[inputKey] || ""}
                          onChange={(e) =>
                            setTagInput((prev) => ({ ...prev, [inputKey]: e.target.value }))
                          }
                          onKeyDown={(e) =>
                            handleTagKeyDown(e, selectedPillar.id, selectedChannel, ruleType)
                          }
                          placeholder={meta.placeholder}
                          className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-300 text-sm"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-metadata-grey/40 pointer-events-none">
                          Enter to add
                        </span>
                      </div>
                    ) : (
                      <textarea
                        value={
                          currentRules.length === 1
                            ? currentRules[0].content
                            : currentRules.length > 1
                              ? currentRules.map((r) => r.content).join("\n\n")
                              : ""
                        }
                        onChange={async (e) => {
                          const val = e.target.value;
                          if (!val.trim() && currentRules.length > 0) {
                            await Promise.all(currentRules.map((r) => deleteRule(r.id)));
                          } else if (val.trim() && currentRules.length === 0) {
                            await addRule(selectedPillar.id, selectedChannel, ruleType, val);
                          } else if (val.trim() && currentRules.length === 1) {
                            await supabase
                              .from("studio_campaign_message_rules")
                              .update({ content: val.trim() })
                              .eq("id", currentRules[0].id);
                            setRules((prev) =>
                              prev.map((r) =>
                                r.id === currentRules[0].id ? { ...r, content: val.trim() } : r
                              )
                            );
                          }
                        }}
                        rows={3}
                        placeholder={meta.placeholder}
                        className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-300 resize-none text-sm"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center p-8">
              <Layers className="w-12 h-12 text-metadata-grey/20 mx-auto mb-3" />
              <p className="text-sm text-metadata-grey mb-1">No pillar selected</p>
              <p className="text-xs text-metadata-grey/60 mb-4">
                Create a message pillar to start defining channel-specific rules
              </p>
              <button
                onClick={() => setShowAddPillar(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Message Pillar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Pillar Modal */}
      {showAddPillar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-lg">
            <div className="flex items-center justify-between p-5 border-b border-soft-grey">
              <h3 className="font-garamond text-lg font-semibold text-ink-black">Add Message Pillar</h3>
              <button
                onClick={() => setShowAddPillar(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Pillar Name *</label>
                <input
                  type="text"
                  value={newPillar.name}
                  onChange={(e) => setNewPillar({ ...newPillar, name: e.target.value })}
                  placeholder='e.g., "Built to Last" durability message'
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-300"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Description</label>
                <textarea
                  value={newPillar.description}
                  onChange={(e) => setNewPillar({ ...newPillar, description: e.target.value })}
                  rows={2}
                  placeholder="What this message pillar communicates..."
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-300 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Hierarchy</label>
                  <select
                    value={newPillar.hierarchy_level}
                    onChange={(e) => setNewPillar({ ...newPillar, hierarchy_level: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-300"
                  >
                    <option value={1}>Primary</option>
                    <option value={2}>Secondary</option>
                    <option value={3}>Tertiary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Belief Path</label>
                  <select
                    value={newPillar.belief_path_id || ""}
                    onChange={(e) =>
                      setNewPillar({
                        ...newPillar,
                        belief_path_id: e.target.value ? parseInt(e.target.value, 10) : null,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-300"
                  >
                    <option value="">None (global)</option>
                    {beliefPaths.map((bp) => (
                      <option key={bp.id} value={bp.id}>{bp.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 p-5 border-t border-soft-grey">
              <button
                onClick={() => setShowAddPillar(false)}
                className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createPillar}
                disabled={!newPillar.name.trim() || saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-inter bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Pillar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}