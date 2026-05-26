import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface StrategyNode {
  id: number;
  node_type: string;
  label: string;
  description: string;
}

interface StrategyEdge {
  id: number;
  source_node_id: number;
  target_node_id: number;
  relationship_type: string;
  label: string;
}

interface StrategyGraph {
  nodes: StrategyNode[];
  edges: StrategyEdge[];
  contextString: string;
}

const NODE_TYPE_LABELS: Record<string, string> = {
  audience_node: "Audience",
  problem_node: "Problem",
  positioning_node: "Positioning",
  usp_node: "USP",
  proof_point_node: "Proof Point",
  message_angle_node: "Message Angle",
  cta_node: "CTA",
};

const REL_TYPE_LABELS: Record<string, string> = {
  leads_to: "leads to",
  motivates: "motivates",
  proves: "proves",
  supports: "supports",
  requires: "requires",
  rebuts: "rebuts",
  contradicts: "contradicts",
};

function formatStrategyContext(nodes: StrategyNode[], edges: StrategyEdge[]): string {
  if (nodes.length === 0) return "";

  const lines: string[] = [];

  lines.push("=== CAMPAIGN STRATEGY GRAPH ===");
  lines.push("The following is the reasoning network behind this campaign. Use it to guide all copy generation.");
  lines.push("");

  lines.push("--- NODES ---");
  nodes.forEach((node) => {
    const typeLabel = NODE_TYPE_LABELS[node.node_type] || node.node_type;
    lines.push(`[${typeLabel}] ${node.label}`);
    if (node.description) {
      lines.push(`  ${node.description}`);
    }
  });

  lines.push("");
  lines.push("--- RELATIONSHIPS ---");
  edges.forEach((edge) => {
    const sourceNode = nodes.find((n) => n.id === edge.source_node_id);
    const targetNode = nodes.find((n) => n.id === edge.target_node_id);
    if (sourceNode && targetNode) {
      const relLabel = REL_TYPE_LABELS[edge.relationship_type] || edge.relationship_type;
      const edgeLabel = edge.label ? ` (${edge.label})` : "";
      lines.push(`"${sourceNode.label}" ${relLabel} "${targetNode.label}"${edgeLabel}`);
    }
  });

  lines.push("");
  lines.push("--- INSTRUCTIONS ---");
  lines.push("When generating copy for this campaign:");
  lines.push("1. Align the tone and message with the Positioning and Message Angle nodes.");
  lines.push("2. Incorporate USP and Proof Point nodes as supporting evidence.");
  lines.push("3. Write for the Audience node's described demographic and mindset.");
  lines.push("4. Address the Problem node's core tension.");
  lines.push("5. CTAs should reflect the CTA node's intent and framing.");
  lines.push("=== END STRATEGY GRAPH ===");

  return lines.join("\n");
}

export function useStrategyGraphContext(campaignId: number | null): StrategyGraph {
  const [graph, setGraph] = useState<StrategyGraph>({
    nodes: [],
    edges: [],
    contextString: "",
  });

  useEffect(() => {
    if (!campaignId) {
      setGraph({ nodes: [], edges: [], contextString: "" });
      return;
    }

    let cancelled = false;

    async function fetchGraph() {
      const { data: nodesData } = await supabase
        .from("studio_campaign_strategy_nodes")
        .select("id, node_type, label, description")
        .eq("campaign_id", campaignId)
        .order("sort_order", { ascending: true });

      const { data: edgesData } = await supabase
        .from("studio_campaign_strategy_edges")
        .select("id, source_node_id, target_node_id, relationship_type, label")
        .eq("campaign_id", campaignId);

      if (cancelled) return;

      const nodes = (nodesData || []) as StrategyNode[];
      const edges = (edgesData || []) as StrategyEdge[];
      const contextString = formatStrategyContext(nodes, edges);

      setGraph({ nodes, edges, contextString });
    }

    fetchGraph();

    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  return graph;
}