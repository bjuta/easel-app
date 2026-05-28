import { appEnv } from '../../../config/env.js';
import { createStubProvider, StubProvider } from './stubProvider.js';
import { createOllamaProvider, createVllmProvider, OpenAICompatibleProvider } from './openaiCompatibleProvider.js';
import type { BaseProvider } from './baseProvider.js';

export type ProviderKey = 'vllm' | 'ollama' | 'stub';

const providers: Record<string, BaseProvider> = {};

export function getProvider(key?: string): BaseProvider {
  const providerKey = key || appEnv.ai.defaultProvider;

  if (providers[providerKey]) {
    return providers[providerKey];
  }

  let provider: BaseProvider;

  switch (providerKey) {
    case 'vllm':
      provider = createVllmProvider();
      break;
    case 'ollama':
      provider = createOllamaProvider();
      break;
    case 'stub':
    default:
      provider = createStubProvider();
      break;
  }

  providers[providerKey] = provider;
  return provider;
}

export function getCritiqueProvider(): BaseProvider {
  return getProvider(appEnv.ai.critiqueProvider);
}

export function clearProviderCache(): void {
  for (const key of Object.keys(providers)) {
    delete providers[key];
  }
}

export { StubProvider, OpenAICompatibleProvider };