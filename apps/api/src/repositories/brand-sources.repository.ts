import { MemoryRepository } from './base-repository.js'; import { memoryStore } from './memory-store.js'; import { BasicEntity } from './wave1-types.js';
export const connectorsRepository = new MemoryRepository<BasicEntity>(memoryStore.connectors as Map<string, BasicEntity>);
export const sourcePacksRepository = new MemoryRepository<BasicEntity>(memoryStore.sourcePacks as Map<string, BasicEntity>);
