import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  X,
  Save,
  Loader2,
  Trash2,
  Target,
  AlertCircle,
  Lightbulb,
  CheckCircle2,
  MessageSquare,
  MousePointerClick,
  Zap,
  ArrowRight,
  GripHorizontal,
  MoveHorizontal,
  Info,
  Network,
  Sparkles,
  LayoutGrid,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { AssetService } from "@/lib/easel-api";

interface StrategyNode {
  id: number;
  campaign_id: number;
  organization_id: number | null;
  belief_path_id: number | null;
  node_type: string;
  label: string;
  description: string;
  position_x: number;
  position_y: number;
  status: string;
  sort_order: number;
  created_at: string;
}

interface StrategyEdge {
  id: number;
  campaign_id: number;
  organization_id: number | null;
  source_node_id: number;
  target_node_id: number;
  relationship_type: string;
  label: string;
  description: string;
  created_at: string;
}

const NODE_TYPES = [
  { value: "audience_node", label: "Audience", icon: Target, color: "bg-sky-50 border-sky-300 text-sky-700", dot: "bg-sky-400" },
  { value: "problem_node", label: "Problem", icon: AlertCircle, color: "bg-red-50 border-red-300 text-red-700", dot: "bg-red-400" },
  { value: "positioning_node", label: "Positioning", icon: MoveHorizontal, color: "bg-amber-50 border-amber-300 text-amber-700", dot: "bg-amber-400" },
  { value: "usp_node", label: "USP", icon: Zap, color: "bg-emerald-50 border-emerald-300 text-emerald-700", dot: "bg-emerald-400" },
  { value: "proof_point_node", label: "Proof Point", icon: CheckCircle2, color: "bg-violet-50 border-violet-300 text-violet-700", dot: "bg-violet-400" },
  { value: "message_angle_node", label: "Message Angle", icon: MessageSquare, color: "bg-rose-50 border-rose-300 text-rose-700", dot: "bg-rose-400" },
  { value: "cta_node", label: "CTA", icon: MousePointerClick, color: "bg-slate-50 border-slate-300 text-slate-700", dot: "bg-slate-400" },
];

const RELATIONSHIP_TYPES = [
  { value: "leads_to", label: "Leads to", description: "A naturally flows into B" },
  { value: "motivates", label: "Motivates", description: "A creates the need for B" },
  { value: "proves", label: "Proves", description: "A provides evidence for B" },
  { value: "supports", label: "Supports", description: "A reinforces B" },
  { value: "requires", label: "Requires", description: "A is a prerequisite for B" },
  { value: "rebuts", label: "Rebuts", description: "A counters B" },
  { value: "contradicts", label: "Contradicts", description: "A conflicts with B" },
];

const NODE_WIDTH = 180;
const NODE_HEIGHT = 90;

export default function StrategyMap() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const campaignId = parseInt(id || "0", 10);

  const [campaign, setCampaign] = useState<{ id: number; name: string; organization_id: number | null } | null>(null);
  const [nodes, setNodes] = useState<StrategyNode[]>([]);
  const [edges, setEdges] = useState<StrategyEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<number | null>(null);
  const [showAddNode, setShowAddNode] = useState(false);
  const [showAddEdge, setShowAddEdge] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  const [newNode, setNewNode] = useState({
    node_type: "positioning_node",
    label: "",
    description: "",
    belief_path_id: null as number | null,
  });

  const [newEdge, setNewEdge] = useState({
    source_node_id: 0,
    target_node_id: 0,
    relationship_type: "leads_to",
    label: "",
    description: "",
  });

  const [generating, setGenerating] = useState(false);
  const [genSuccess, setGenSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!campaignId) return;
    fetchAll();
  }, [campaignId]);

  async function fetchAll() {
    setLoading(true);

    const { data: campaignData } = await supabase
      .from("studio_campaigns")
      .select("id, name, organization_id")
      .eq("id", campaignId)
      .maybeSingle();

    if (campaignData) setCampaign(campaignData);

    const { data: nodesData } = await supabase
      .from("studio_campaign_strategy_nodes")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("sort_order", { ascending: true });

    const { data: edgesData } = await supabase
      .from("studio_campaign_strategy_edges")
      .select("*")
      .eq("campaign_id", campaignId);

    setNodes((nodesData || []) as StrategyNode[]);
    setEdges((edgesData || []) as StrategyEdge[]);
    setLoading(false);
  }

  const getNodeById = useCallback((nodeId: number) => nodes.find((n) => n.id === nodeId), [nodes]);
  const selectedNode = selectedNodeId ? getNodeById(selectedNodeId) : null;
  const selectedEdge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) : null;

  function getNodeTypeInfo(type: string) {
    return NODE_TYPES.find((t) => t.value === type) || NODE_TYPES[2];
  }

  function getRelTypeInfo(type: string) {
    return RELATIONSHIP_TYPES.find((r) => r.value === type) || RELATIONSHIP_TYPES[0];
  }

  async function createNode() {
    if (!newNode.label.trim()) return;
    setSaving(true);

    const existingCount = nodes.length;
    const autoX = 100 + (existingCount % 4) * 260;
    const autoY = 100 + Math.floor(existingCount / 4) * 180;

    const { data, error } = await supabase
      .from("studio_campaign_strategy_nodes")
      .insert({
        campaign_id: campaignId,
        organization_id: campaign?.organization_id || null,
        belief_path_id: newNode.belief_path_id,
        node_type: newNode.node_type,
        label: newNode.label.trim(),
        description: newNode.description.trim(),
        position_x: autoX,
        position_y: autoY,
        status: "draft",
        sort_order: existingCount + 1,
      })
      .select("*")
      .single();

    if (!error && data) {
      setNodes((prev) => [...prev, data as StrategyNode]);
      setSelectedNodeId(data.id);
    }

    setNewNode({ node_type: "positioning_node", label: "", description: "", belief_path_id: null });
    setShowAddNode(false);
    setSaving(false);
  }

  async function updateNode(nodeId: number, updates: Partial<StrategyNode>) {
    await supabase
      .from("studio_campaign_strategy_nodes")
      .update(updates)
      .eq("id", nodeId);

    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, ...updates } : n))
    );
  }

  async function deleteNode(nodeId: number) {
    setSaving(true);
    await supabase
      .from("studio_campaign_strategy_nodes")
      .delete()
      .eq("id", nodeId);

    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) =>
      prev.filter((e) => e.source_node_id !== nodeId && e.target_node_id !== nodeId)
    );
    setSelectedNodeId(null);
    setSaving(false);
  }

  async function createEdge() {
    if (!newEdge.source_node_id || !newEdge.target_node_id) return;
    if (newEdge.source_node_id === newEdge.target_node_id) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("studio_campaign_strategy_edges")
      .insert({
        campaign_id: campaignId,
        organization_id: campaign?.organization_id || null,
        source_node_id: newEdge.source_node_id,
        target_node_id: newEdge.target_node_id,
        relationship_type: newEdge.relationship_type,
        label: newEdge.label.trim(),
        description: newEdge.description.trim(),
      })
      .select("*")
      .single();

    if (!error && data) {
      setEdges((prev) => [...prev, data as StrategyEdge]);
    }

    setNewEdge({ source_node_id: 0, target_node_id: 0, relationship_type: "leads_to", label: "", description: "" });
    setShowAddEdge(false);
    setSaving(false);
  }

  async function deleteEdge(edgeId: number) {
    await supabase
      .from("studio_campaign_strategy_edges")
      .delete()
      .eq("id", edgeId);

    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
    setSelectedEdgeId(null);
  }

  async function generateAssetsFromStrategy() {
    setGenerating(true);
    setGenSuccess(null);

    // Collect message_angle and CTA nodes
    const assetNodes = nodes.filter(
      (n) => n.node_type === "message_angle_node" || n.node_type === "cta_node"
    );

    if (assetNodes.length === 0) {
      setGenerating(false);
      return;
    }

    const orgId = campaign?.organization_id || null;
    const campaignDefaults = await supabase
      .from("studio_campaigns")
      .select("default_color_mode, default_typography_mode, entity_type, brand_strictness")
      .eq("id", campaignId)
      .maybeSingle();

    const defaults: { entity_type?: string; default_color_mode?: string; default_typography_mode?: string } = campaignDefaults?.data || {};

    const assets = assetNodes.map((node) => {
      const isCTA = node.node_type === "cta_node";
      return {
        title: node.label,
        entity_type: defaults.entity_type || "campaign",
        campaign_id: campaignId,
        organization_id: orgId,
        template_family: "Editorial Split",
        primary_intent: isCTA ? "Invite" : "Introduce",
        format: "feed",
        color_mode: defaults.default_color_mode || "Clean Editorial White",
        typography_mode: defaults.default_typography_mode || "Mixed",
        copy_headline: isCTA ? "" : node.label,
        copy_subline: node.description || "",
        copy_cta: isCTA ? node.label : "Learn more",
        approval_status: "draft",
        pipeline_stage: "draft",
        locked_fields: JSON.stringify(isCTA ? { headline: true } : { cta: true }),
      };
    });

    const results = await Promise.all(assets.map((asset) => AssetService.createAsset(asset as unknown as { organization_id: number | string; title: string })));
    const error = results.find((result) => result.error)?.error;

    if (error) {
      setGenerating(false);
      return;
    }

    const ctaCount = assetNodes.filter((n) => n.node_type === "cta_node").length;
    const msgCount = assetNodes.filter((n) => n.node_type === "message_angle_node").length;

    setGenSuccess(
      `Created ${assetNodes.length} draft asset${assetNodes.length > 1 ? "s" : ""} (${msgCount} message angle${msgCount !== 1 ? "s" : ""}, ${ctaCount} CTA${ctaCount !== 1 ? "s" : ""})`
    );

    setGenerating(false);
  }

  function handleCanvasMouseDown(e: React.MouseEvent) {
    if (e.target === canvasRef.current || (e.target as HTMLElement).dataset.canvas === "true") {
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setIsPanning(true);
      setPanStart({ x: e.clientX - canvasOffset.x, y: e.clientY - canvasOffset.y });
    }
  }

  function handleCanvasMouseMove(e: React.MouseEvent) {
    if (draggingNodeId && dragOffset) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left - dragOffset.x - canvasOffset.x;
      const y = e.clientY - rect.top - dragOffset.y - canvasOffset.y;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === draggingNodeId ? { ...n, position_x: Math.max(0, x), position_y: Math.max(0, y) } : n
        )
      );
      return;
    }

    if (isPanning) {
      setCanvasOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    }
  }

  function handleCanvasMouseUp() {
    if (draggingNodeId) {
      const node = nodes.find((n) => n.id === draggingNodeId);
      if (node) {
        supabase
          .from("studio_campaign_strategy_nodes")
          .update({ position_x: node.position_x, position_y: node.position_y })
          .eq("id", node.id);
      }
    }
    setDraggingNodeId(null);
    setIsPanning(false);
  }

  function startDragNode(nodeId: number, e: React.MouseEvent) {
    e.stopPropagation();
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDraggingNodeId(nodeId);
    setDragOffset({
      x: e.clientX - rect.left - node.position_x - canvasOffset.x,
      y: e.clientY - rect.top - node.position_y - canvasOffset.y,
    });
    setSelectedNodeId(nodeId);
  }

  function getEdgePath(source: StrategyNode, target: StrategyNode): string {
    const sx = source.position_x + NODE_WIDTH;
    const sy = source.position_y + NODE_HEIGHT / 2;
    const tx = target.position_x;
    const ty = target.position_y + NODE_HEIGHT / 2;
    const midX = (sx + tx) / 2;

    return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
  }

  function getEdgeLabelPosition(source: StrategyNode, target: StrategyNode): { x: number; y: number } {
    const sx = source.position_x + NODE_WIDTH;
    const sy = source.position_y + NODE_HEIGHT / 2;
    const tx = target.position_x;
    const ty = target.position_y + NODE_HEIGHT / 2;
    return { x: (sx + tx) / 2, y: (sy + ty) / 2 - 10 };
  }

  const canvasWidth = Math.max(1200, ...nodes.map((n) => n.position_x + NODE_WIDTH + 100));
  const canvasHeight = Math.max(800, ...nodes.map((n) => n.position_y + NODE_HEIGHT + 100));

  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-inter">
        <main className="max-w-7xl mx-auto px-4 md:px-6 py-12 text-center text-metadata-grey text-sm">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
          Loading strategy map...
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-inter flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-soft-grey px-4 md:px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link
            to={`/studio/campaigns/${campaignId}`}
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Campaign
          </Link>
          <div className="w-px h-5 bg-soft-grey" />
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-amber-600" />
            <h1 className="font-garamond text-lg font-semibold text-ink-black">
              {campaign?.name || "Campaign"} — Strategy Map
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddEdge(true)}
            disabled={nodes.length < 2}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium border border-soft-grey text-metadata-grey hover:text-ink-black hover:border-amber-300 transition-colors whitespace-nowrap disabled:opacity-40"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            Add Edge
          </button>
          <button
            onClick={() => {
              setShowAddNode(true);
              setNewNode({ node_type: "positioning_node", label: "", description: "", belief_path_id: null });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Node
          </button>
          <button
            onClick={generateAssetsFromStrategy}
            disabled={
              generating ||
              nodes.filter((n) => n.node_type === "message_angle_node" || n.node_type === "cta_node").length === 0
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-inter font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap disabled:opacity-40"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Generate Assets
          </button>
        </div>
      </header>

      {/* Success banner */}
      {genSuccess && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 md:px-6 py-3 flex items-center gap-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <p className="text-xs text-emerald-800 font-inter flex-1">{genSuccess}</p>
          <Link
            to={`/studio/campaigns/${campaignId}`}
            className="inline-flex items-center gap-1 text-xs font-inter font-medium text-emerald-700 hover:text-emerald-900 whitespace-nowrap"
          >
            View assets <ArrowRight className="w-3 h-3" />
          </Link>
          <button
            onClick={() => setGenSuccess(null)}
            className="text-emerald-500 hover:text-emerald-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main area: Canvas + Side Panel */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas */}
        <div
          ref={canvasRef}
          data-canvas="true"
          className="flex-1 relative overflow-hidden bg-paper/50"
          style={{ cursor: isPanning ? "grabbing" : draggingNodeId ? "grabbing" : "grab" }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
        >
          {/* Grid pattern background */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: "radial-gradient(circle, #e5e5e5 1px, transparent 1px)",
              backgroundSize: "30px 30px",
              transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px)`,
            }}
          />

          {/* SVG Edges Layer */}
          <svg
            className="absolute inset-0 pointer-events-none"
            style={{
              width: canvasWidth,
              height: canvasHeight,
              transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px)`,
            }}
          >
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
              </marker>
              <marker
                id="arrowhead-selected"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#d97706" />
              </marker>
            </defs>
            {edges.map((edge) => {
              const source = getNodeById(edge.source_node_id);
              const target = getNodeById(edge.target_node_id);
              if (!source || !target) return null;
              const isSelected = selectedEdgeId === edge.id;
              const labelPos = getEdgeLabelPosition(source, target);
              return (
                <g
                  key={edge.id}
                  className="pointer-events-auto cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEdgeId(edge.id);
                    setSelectedNodeId(null);
                  }}
                >
                  {/* Invisible wider path for easier clicking */}
                  <path
                    d={getEdgePath(source, target)}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={16}
                  />
                  <path
                    d={getEdgePath(source, target)}
                    fill="none"
                    stroke={isSelected ? "#d97706" : "#94a3b8"}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    markerEnd={isSelected ? "url(#arrowhead-selected)" : "url(#arrowhead)"}
                    strokeDasharray={edge.relationship_type === "contradicts" ? "6 3" : "none"}
                  />
                  {edge.label && (
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      className="text-[10px] font-inter"
                      fill={isSelected ? "#92400e" : "#64748b"}
                      fontWeight={500}
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Nodes Layer */}
          <div
            style={{ transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px)` }}
          >
            {nodes.map((node) => {
              const typeInfo = getNodeTypeInfo(node.node_type);
              const TypeIcon = typeInfo.icon;
              const isSelected = selectedNodeId === node.id;

              return (
                <div
                  key={node.id}
                  className={`absolute rounded-xl border-2 p-3 cursor-pointer transition-shadow select-none ${
                    typeInfo.color
                  } ${
                    isSelected
                      ? "ring-2 ring-amber-400 shadow-lg z-20"
                      : "hover:shadow-md z-10"
                  } ${draggingNodeId === node.id ? "shadow-xl opacity-90 z-30" : ""}`}
                  style={{
                    left: node.position_x,
                    top: node.position_y,
                    width: NODE_WIDTH,
                    minHeight: NODE_HEIGHT,
                  }}
                  onMouseDown={(e) => startDragNode(node.id, e)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                    setSelectedEdgeId(null);
                  }}
                >
                  {/* Drag handle */}
                  <div className="absolute top-1.5 right-1.5 text-metadata-grey/30 hover:text-metadata-grey/60">
                    <GripHorizontal className="w-3.5 h-3.5" />
                  </div>

                  {/* Type dot + label */}
                  <div className="flex items-center gap-2 mb-1.5 pr-4">
                    <div className={`w-3 h-3 rounded-full ${typeInfo.dot} shrink-0`} />
                    <span className="text-[9px] font-semibold uppercase tracking-wider font-inter opacity-60">{typeInfo.label}</span>
                  </div>

                  {/* Node label */}
                  <p className="text-xs font-semibold text-ink-black font-inter leading-tight mb-1">{node.label}</p>

                  {/* Node description */}
                  {node.description && (
                    <p className="text-[11px] leading-relaxed opacity-70 line-clamp-2">{node.description}</p>
                  )}

                  {/* Connection count */}
                  {(() => {
                    const inCount = edges.filter((e) => e.target_node_id === node.id).length;
                    const outCount = edges.filter((e) => e.source_node_id === node.id).length;
                    return (inCount > 0 || outCount > 0) ? (
                      <div className="flex items-center gap-2 mt-2 text-[10px] opacity-50">
                        {inCount > 0 && <span>{inCount} in</span>}
                        {outCount > 0 && <span>{outCount} out</span>}
                      </div>
                    ) : null;
                  })()}
                </div>
              );
            })}
          </div>

          {/* Empty state */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Network className="w-12 h-12 text-metadata-grey/20 mx-auto mb-3" />
                <p className="text-sm text-metadata-grey mb-1">No nodes yet</p>
                <p className="text-xs text-metadata-grey/60 mb-4">Add nodes and connect them to build your strategy graph</p>
                <button
                  onClick={() => setShowAddNode(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors pointer-events-auto"
                >
                  <Plus className="w-4 h-4" />
                  Add First Node
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="w-80 bg-white border-l border-soft-grey overflow-y-auto shrink-0">
          {/* Selected Node Editor */}
          {selectedNode ? (
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-garamond text-base font-semibold text-ink-black">Edit Node</h3>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="w-7 h-7 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Type</label>
                  <select
                    value={selectedNode.node_type}
                    onChange={(e) => updateNode(selectedNode.id, { node_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                  >
                    {NODE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Label</label>
                  <input
                    type="text"
                    value={selectedNode.label}
                    onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Description</label>
                  <textarea
                    value={selectedNode.description}
                    onChange={(e) => updateNode(selectedNode.id, { description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>

                {/* Connected edges */}
                {(() => {
                  const connectedEdges = edges.filter(
                    (e) => e.source_node_id === selectedNode.id || e.target_node_id === selectedNode.id
                  );
                  return connectedEdges.length > 0 ? (
                    <div>
                      <p className="text-[11px] font-medium text-metadata-grey mb-2 font-inter uppercase tracking-wider">
                        Connections ({connectedEdges.length})
                      </p>
                      <div className="space-y-1.5">
                        {connectedEdges.map((edge) => {
                          const otherId = edge.source_node_id === selectedNode.id ? edge.target_node_id : edge.source_node_id;
                          const otherNode = getNodeById(otherId);
                          const isOutgoing = edge.source_node_id === selectedNode.id;
                          const relInfo = getRelTypeInfo(edge.relationship_type);
                          return (
                            <button
                              key={edge.id}
                              onClick={() => {
                                setSelectedEdgeId(edge.id);
                                setSelectedNodeId(null);
                              }}
                              className={`w-full flex items-center gap-2 p-2 rounded-lg text-left text-xs border transition-colors ${
                                selectedEdgeId === edge.id
                                  ? "border-amber-300 bg-amber-50/50"
                                  : "border-soft-grey hover:border-amber-200"
                              }`}
                            >
                              <span className="text-[10px] w-4 text-center shrink-0">{isOutgoing ? "→" : "←"}</span>
                              <span className="flex-1 truncate font-inter">{otherNode?.label || "Unknown"}</span>
                              <span className="text-[10px] font-medium text-metadata-grey bg-soft-grey/50 px-1.5 py-0.5 rounded shrink-0">
                                {relInfo.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null;
                })()}

                <button
                  onClick={() => deleteNode(selectedNode.id)}
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-inter font-medium text-red-500 hover:bg-red-50 transition-colors border border-red-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Node
                </button>
              </div>
            </div>
          ) : selectedEdge ? (
            /* Selected Edge Editor */
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-garamond text-base font-semibold text-ink-black">Edit Edge</h3>
                <button
                  onClick={() => setSelectedEdgeId(null)}
                  className="w-7 h-7 rounded flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-paper/50 border border-soft-grey">
                  <span className="text-xs font-medium font-inter">{getNodeById(selectedEdge.source_node_id)?.label || "?"}</span>
                  <ArrowRight className="w-4 h-4 text-metadata-grey" />
                  <span className="text-xs font-medium font-inter">{getNodeById(selectedEdge.target_node_id)?.label || "?"}</span>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Relationship</label>
                  <select
                    value={selectedEdge.relationship_type}
                    onChange={async (e) => {
                      await supabase
                        .from("studio_campaign_strategy_edges")
                        .update({ relationship_type: e.target.value })
                        .eq("id", selectedEdge.id);
                      setEdges((prev) => prev.map((ed) => ed.id === selectedEdge.id ? { ...ed, relationship_type: e.target.value } : ed));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                  >
                    {RELATIONSHIP_TYPES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label} — {r.description}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-ink-black mb-1 font-inter">Label (optional)</label>
                  <input
                    type="text"
                    value={selectedEdge.label}
                    onChange={async (e) => {
                      await supabase
                        .from("studio_campaign_strategy_edges")
                        .update({ label: e.target.value })
                        .eq("id", selectedEdge.id);
                      setEdges((prev) => prev.map((ed) => ed.id === selectedEdge.id ? { ...ed, label: e.target.value } : ed));
                    }}
                    placeholder="e.g., creates need for"
                    className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  onClick={() => deleteEdge(selectedEdge.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-inter font-medium text-red-500 hover:bg-red-50 transition-colors border border-red-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Edge
                </button>
              </div>
            </div>
          ) : (
            /* Empty panel */
            <div className="p-6 text-center">
              <Info className="w-8 h-8 text-metadata-grey/30 mx-auto mb-3" />
              <p className="text-xs text-metadata-grey mb-1">Select a node or edge</p>
              <p className="text-[11px] text-metadata-grey/60">
                Click any node to edit it, or click an edge to change its relationship type. Drag nodes to reposition.
              </p>

              {nodes.length > 0 && (
                <div className="mt-6 space-y-2">
                  <p className="text-[10px] font-medium text-metadata-grey/60 uppercase tracking-wider font-inter">Quick add</p>
                  <button
                    onClick={() => setShowAddNode(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Node
                  </button>
                  <button
                    onClick={() => setShowAddEdge(true)}
                    disabled={nodes.length < 2}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-inter font-medium border border-soft-grey text-metadata-grey hover:text-ink-black transition-colors disabled:opacity-40"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    Add Edge
                  </button>
                  <button
                    onClick={generateAssetsFromStrategy}
                    disabled={
                      generating ||
                      nodes.filter((n) => n.node_type === "message_angle_node" || n.node_type === "cta_node").length === 0
                    }
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-inter font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-40"
                  >
                    {generating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Generate Assets
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Node Modal */}
      {showAddNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-lg">
            <div className="flex items-center justify-between p-5 border-b border-soft-grey">
              <h3 className="font-garamond text-lg font-semibold text-ink-black">Add Strategy Node</h3>
              <button
                onClick={() => setShowAddNode(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Node Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {NODE_TYPES.map((t) => {
                    const TypeIcon = t.icon;
                    const isSelected = newNode.node_type === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setNewNode({ ...newNode, node_type: t.value })}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-inter font-medium transition-colors border ${
                          isSelected
                            ? `${t.color} ring-1 ring-offset-1`
                            : "bg-white text-metadata-grey border-soft-grey hover:border-slate-300"
                        }`}
                      >
                        <div className={`w-2.5 h-2.5 rounded-full ${t.dot}`} />
                        <TypeIcon className="w-3 h-3" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Label *</label>
                <input
                  type="text"
                  value={newNode.label}
                  onChange={(e) => setNewNode({ ...newNode, label: e.target.value })}
                  placeholder="e.g., Urban Professionals 25-40"
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Description</label>
                <textarea
                  value={newNode.description}
                  onChange={(e) => setNewNode({ ...newNode, description: e.target.value })}
                  rows={2}
                  placeholder="Brief description of this node..."
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 p-5 border-t border-soft-grey">
              <button
                onClick={() => setShowAddNode(false)}
                className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createNode}
                disabled={!newNode.label.trim() || saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-inter bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Node
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Edge Modal */}
      {showAddEdge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-lg">
            <div className="flex items-center justify-between p-5 border-b border-soft-grey">
              <h3 className="font-garamond text-lg font-semibold text-ink-black">Add Edge</h3>
              <button
                onClick={() => setShowAddEdge(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-5 gap-3 items-end">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">From</label>
                  <select
                    value={newEdge.source_node_id}
                    onChange={(e) => setNewEdge({ ...newEdge, source_node_id: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                  >
                    <option value={0}>Select source...</option>
                    {nodes.map((n) => (
                      <option key={n.id} value={n.id}>{n.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-center pb-2">
                  <ArrowRight className="w-5 h-5 text-metadata-grey/40" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">To</label>
                  <select
                    value={newEdge.target_node_id}
                    onChange={(e) => setNewEdge({ ...newEdge, target_node_id: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                  >
                    <option value={0}>Select target...</option>
                    {nodes.filter((n) => n.id !== newEdge.source_node_id).map((n) => (
                      <option key={n.id} value={n.id}>{n.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Relationship Type</label>
                <select
                  value={newEdge.relationship_type}
                  onChange={(e) => setNewEdge({ ...newEdge, relationship_type: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                >
                  {RELATIONSHIP_TYPES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label} — {r.description}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Label (optional)</label>
                <input
                  type="text"
                  value={newEdge.label}
                  onChange={(e) => setNewEdge({ ...newEdge, label: e.target.value })}
                  placeholder="e.g., creates demand for"
                  className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 p-5 border-t border-soft-grey">
              <button
                onClick={() => setShowAddEdge(false)}
                className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createEdge}
                disabled={!newEdge.source_node_id || !newEdge.target_node_id || saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-inter bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Edge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}