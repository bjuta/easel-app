export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
  maxTokens: number;
}

export interface ProviderResponse {
  text: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
  latencyMs: number;
  error?: string;
}

export interface BaseProvider {
  readonly name: string;
  readonly model: string;
  isAvailable(): boolean;
  generate(prompt: string, system?: string, options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse>;
  generateStructured<T>(prompt: string, system: string, schema: string, options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse>;
}