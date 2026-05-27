import { useState, useCallback } from "react";
import { GenerationService } from "@/lib/easel-api";

export interface AIGenerateOptions {
  provider?: "openai" | "anthropic";
  prompt: string;
  system?: string;
  temperature?: number;
  max_tokens?: number;
  organization_id?: number | null;
  use_brand_voice?: boolean;
  strategy_context?: string;
  message_architecture_context?: string;
}

export interface AIGenerateResult {
  text: string;
  error: string | null;
  loading: boolean;
  generate: (opts: AIGenerateOptions) => Promise<string | null>;
}

export function useAIGeneration(): AIGenerateResult {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = useCallback(async (opts: AIGenerateOptions): Promise<string | null> => {
    setLoading(true);
    setError(null);
    setText("");

    const { data, error: genErr } = await GenerationService.generateCopy({
      provider: opts.provider || "openai",
      prompt: opts.prompt,
      system: opts.system,
      temperature: opts.temperature ?? 0.7,
      maxTokens: opts.max_tokens ?? 400,
      organizationId: opts.organization_id,
      useBrandVoice: opts.use_brand_voice ?? true,
      strategyContext: opts.strategy_context,
      messageArchitectureContext: opts.message_architecture_context,
    });

    setLoading(false);

    if (genErr) {
      setError(genErr);
      return null;
    }

    const result = data?.text || "";
    setText(result);
    return result;
  }, []);

  return { text, error, loading, generate };
}