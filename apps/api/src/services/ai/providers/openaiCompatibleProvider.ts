import { appEnv } from '../../../config/env.js';
import type { BaseProvider, ProviderConfig, ProviderResponse } from './baseProvider.js';

export class OpenAICompatibleProvider implements BaseProvider {
  readonly name: string;
  readonly model: string;
  private config: ProviderConfig;

  constructor(name: string, config: ProviderConfig) {
    this.name = name;
    this.model = config.model;
    this.config = config;
  }

  isAvailable(): boolean {
    return !!this.config.baseUrl && this.config.baseUrl.startsWith('http');
  }

  async generate(prompt: string, system?: string, options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse> {
    return this.callApi(prompt, system, options);
  }

  async generateStructured<T>(prompt: string, system: string, _schema: string, options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse> {
    const structuredSystem = `${system}\n\nYou must respond with ONLY valid JSON. No markdown, no code fences, no explanations outside the JSON object.`;
    return this.callApi(prompt, structuredSystem, options);
  }

  private async callApi(prompt: string, system?: string, options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse> {
    const startedAt = Date.now();
    const maxTokens = options?.maxTokens ?? this.config.maxTokens ?? 4000;
    const temperature = options?.temperature ?? 0.7;

    const messages: Array<{ role: string; content: string }> = [];
    if (system) {
      messages.push({ role: 'system', content: system });
    }
    messages.push({ role: 'user', content: prompt });

    const abortController = new AbortController();
    const timer = setTimeout(() => abortController.abort(), this.config.timeoutMs);

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          max_tokens: maxTokens,
          temperature,
        }),
        signal: abortController.signal,
      });

      const latencyMs = Date.now() - startedAt;

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        return {
          text: '',
          latencyMs,
          error: `Provider error ${response.status}: ${errorText}`,
        };
      }

      const json = (await response.json()) as Record<string, unknown>;
      const choices = json.choices as Array<Record<string, unknown>> | undefined;
      const message = choices?.[0]?.message as Record<string, unknown> | undefined;
      const text = typeof message?.content === 'string' ? message.content : '';

      const usage = json.usage as Record<string, number> | undefined;

      return {
        text,
        latencyMs,
        usage: usage
          ? {
              inputTokens: usage.prompt_tokens ?? 0,
              outputTokens: usage.completion_tokens ?? 0,
            }
          : undefined,
      };
    } catch (err) {
      const latencyMs = Date.now() - startedAt;
      const errorMessage = err instanceof Error ? err.message : String(err);
      return {
        text: '',
        latencyMs,
        error: errorMessage.includes('abort') ? 'Request timed out' : errorMessage,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createVllmProvider(): OpenAICompatibleProvider {
  return new OpenAICompatibleProvider('vllm', {
    baseUrl: appEnv.ai.vllmBaseUrl,
    apiKey: appEnv.ai.vllmApiKey,
    model: appEnv.ai.defaultModel,
    timeoutMs: appEnv.ai.jobTimeoutMs,
    maxTokens: appEnv.ai.maxInputTokens,
  });
}

export function createOllamaProvider(): OpenAICompatibleProvider {
  return new OpenAICompatibleProvider('ollama', {
    baseUrl: appEnv.ai.ollamaBaseUrl,
    apiKey: '',
    model: appEnv.ai.defaultModel,
    timeoutMs: appEnv.ai.jobTimeoutMs,
    maxTokens: appEnv.ai.maxInputTokens,
  });
}