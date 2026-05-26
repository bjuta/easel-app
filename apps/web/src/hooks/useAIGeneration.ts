import { useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { analytics } from "@/lib/analytics";
import { audit } from "@/lib/auditLog";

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

    try {
      const { data, error: fnError } = await supabase.functions.invoke("ai-proxy", {
        body: {
          task: "generate-copy",
          provider: opts.provider || "openai",
          prompt: opts.prompt,
          system: opts.message_architecture_context
            ? `${opts.strategy_context || ""}${opts.strategy_context ? "\n\n" : ""}${opts.message_architecture_context}${opts.system ? "\n\n" + opts.system : ""}`
            : opts.strategy_context
              ? `${opts.strategy_context}\n\n${opts.system || ""}`
              : opts.system,
          temperature: opts.temperature ?? 0.7,
          max_tokens: opts.max_tokens ?? 400,
          organization_id: opts.organization_id,
          use_brand_voice: opts.use_brand_voice ?? true,
        },
      });

      if (fnError) {
        throw fnError;
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      const result = data?.text || "";
      setText(result);
      setLoading(false);

      // Track AI generation analytics + audit log
      if (opts.organization_id) {
        analytics.ai.copyGenerated(opts.organization_id, undefined, {
          provider: opts.provider || "openai",
          brand_voice: opts.use_brand_voice ?? true,
          length: result.length,
        });
        // Audit log — fire-and-forget
        let role = "editor";
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: m } = await supabase
              .from("studio_organization_members")
              .select("role")
              .eq("user_id", user.id)
              .eq("organization_id", opts.organization_id)
              .maybeSingle();
            if (m) role = m.role;
          }
        } catch { /* ignore */ }
        audit.ai.generate(opts.organization_id, role, "asset", opts.prompt.slice(0, 40), opts.provider || "openai");
      }

      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed";
      setError(msg);
      setLoading(false);
      return null;
    }
  }, []);

  return { text, error, loading, generate };
}