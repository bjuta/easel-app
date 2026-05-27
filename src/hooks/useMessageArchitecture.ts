import { useState, useEffect } from "react";
import { CampaignService } from "@/lib/easel-api";

interface MessagePillar {
  id: number;
  name: string;
  description: string;
  hierarchy_level: number;
  belief_path_id: number | null;
}

interface MessageRule {
  id: number;
  pillar_id: number | null;
  channel: string;
  rule_type: string;
  content: string;
  severity: string;
}

interface MessageArchitecture {
  pillars: MessagePillar[];
  rules: MessageRule[];
  contextString: string;
}

function formatMessageArchitectureContext(
  pillars: MessagePillar[],
  rules: MessageRule[],
  channel?: string,
): string {
  if (pillars.length === 0) return "";

  const lines: string[] = [];

  lines.push("=== MESSAGE ARCHITECTURE ===");
  lines.push("The following defines how campaign messages should be structured and delivered.");
  lines.push("");

  lines.push("--- MESSAGE PILLARS ---");
  const sorted = [...pillars].sort((a, b) => a.hierarchy_level - b.hierarchy_level);
  sorted.forEach((pillar) => {
    const levelLabel =
      pillar.hierarchy_level === 1
        ? "PRIMARY"
        : pillar.hierarchy_level === 2
          ? "SECONDARY"
          : "TERTIARY";
    lines.push(`[${levelLabel}] ${pillar.name}`);
    if (pillar.description) {
      lines.push(`  ${pillar.description}`);
    }
  });

  if (channel) {
    lines.push("");
    lines.push(`--- CHANNEL RULES: ${channel.toUpperCase()} ---`);

    const channelRules = rules.filter(
      (r) => r.channel === channel || r.channel === "all",
    );

    const mandatoryPhrases = channelRules
      .filter((r) => r.rule_type === "mandatory_phrase")
      .map((r) => r.content);
    const bannedWords = channelRules
      .filter((r) => r.rule_type === "banned_word")
      .map((r) => r.content);
    const toneAdjustments = channelRules
      .filter((r) => r.rule_type === "tone_adjustment")
      .map((r) => r.content);
    const styleRules = channelRules
      .filter((r) => r.rule_type === "style_rule")
      .map((r) => r.content);

    if (mandatoryPhrases.length > 0) {
      lines.push("Mandatory phrases (MUST include):");
      mandatoryPhrases.forEach((p) => lines.push(`  - "${p}"`));
    }

    if (bannedWords.length > 0) {
      lines.push("Banned words/phrases (MUST NOT include):");
      bannedWords.forEach((w) => lines.push(`  - "${w}"`));
    }

    if (toneAdjustments.length > 0) {
      lines.push("Tone adjustments for this channel:");
      toneAdjustments.forEach((t) => lines.push(`  - ${t}`));
    }

    if (styleRules.length > 0) {
      lines.push("Style constraints:");
      styleRules.forEach((s) => lines.push(`  - ${s}`));
    }
  } else {
    lines.push("");
    lines.push("--- GLOBAL CHANNEL RULES ---");

    const channels = [...new Set(rules.map((r) => r.channel))];
    channels.forEach((ch) => {
      const chRules = rules.filter((r) => r.channel === ch || r.channel === "all");
      const mandatory = chRules.filter((r) => r.rule_type === "mandatory_phrase");
      const banned = chRules.filter((r) => r.rule_type === "banned_word");
      const tone = chRules.filter((r) => r.rule_type === "tone_adjustment");

      if (mandatory.length > 0 || banned.length > 0 || tone.length > 0) {
        lines.push(`\n${ch.toUpperCase()}:`);
        if (tone.length > 0) {
          tone.forEach((t) => lines.push(`  Tone: ${t.content}`));
        }
        if (mandatory.length > 0) {
          lines.push("  Must include:");
          mandatory.forEach((m) => lines.push(`    - "${m.content}"`));
        }
        if (banned.length > 0) {
          lines.push("  Must NOT include:");
          banned.forEach((b) => lines.push(`    - "${b.content}"`));
        }
      }
    });
  }

  lines.push("");
  lines.push("--- INSTRUCTIONS ---");
  lines.push("When generating copy:");
  lines.push("1. Primary pillars must be the dominant message focus.");
  lines.push("2. Include all mandatory phrases naturally in the copy.");
  lines.push("3. Never use banned words or phrases.");
  lines.push("4. Apply tone adjustments per channel.");
  lines.push("5. Follow all style rules and constraints.");
  lines.push("=== END MESSAGE ARCHITECTURE ===");

  return lines.join("\n");
}

export function useMessageArchitecture(
  campaignId: number | null,
  channel?: string,
): MessageArchitecture {
  const [arch, setArch] = useState<MessageArchitecture>({
    pillars: [],
    rules: [],
    contextString: "",
  });

  useEffect(() => {
    if (!campaignId) {
      setArch({ pillars: [], rules: [], contextString: "" });
      return;
    }

    let cancelled = false;

    async function fetchArch() {
      const [pillarsRes, rulesRes] = await Promise.all([
        CampaignService.getMessagePillars(campaignId),
        CampaignService.getMessageRules(campaignId),
      ]);

      if (cancelled) return;

      const asRecord = (value: unknown): Record<string, unknown> =>
        value && typeof value === "object" ? (value as Record<string, unknown>) : {};
      const asNumber = (value: unknown, fallback = 0): number =>
        typeof value === "number" ? value : Number(value) || fallback;
      const asString = (value: unknown, fallback = ""): string =>
        typeof value === "string" ? value : fallback;

      const pillars = (pillarsRes.data || []).map((row): MessagePillar => {
        const rec = asRecord(row);
        return {
          id: asNumber(rec.id),
          name: asString(rec.name),
          description: asString(rec.description),
          hierarchy_level: asNumber(rec.hierarchy_level),
          belief_path_id: asNumber(rec.belief_path_id),
        };
      });
      const rules = (rulesRes.data || []).map((row): MessageRule => {
        const rec = asRecord(row);
        return {
          id: asNumber(rec.id),
          pillar_id: asNumber(rec.pillar_id),
          channel: asString(rec.channel),
          rule_type: asString(rec.rule_type),
          content: asString(rec.content),
          severity: asString(rec.severity, "info"),
        };
      });
      const contextString = formatMessageArchitectureContext(pillars, rules, channel);

      setArch({ pillars, rules, contextString });
    }

    fetchArch();

    return () => {
      cancelled = true;
    };
  }, [campaignId, channel]);

  return arch;
}
