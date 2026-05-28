import { randomUUID } from 'node:crypto';
import type { BaseProvider, ProviderResponse } from './baseProvider.js';

export class StubProvider implements BaseProvider {
  readonly name = 'stub';
  readonly model = 'stub-model';

  isAvailable(): boolean {
    return true;
  }

  async generate(prompt: string, _system?: string, _options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse> {
    return {
      text: `[STUB] Received prompt: ${prompt.slice(0, 100)}...`,
      latencyMs: 50,
      usage: { inputTokens: 0, outputTokens: 0 },
    };
  }

  async generateStructured<T>(prompt: string, system: string, _schema: string, _options?: { maxTokens?: number; temperature?: number }): Promise<ProviderResponse> {
    return this.generate(prompt, system);
  }
}

export function createStubProvider(): StubProvider {
  return new StubProvider();
}