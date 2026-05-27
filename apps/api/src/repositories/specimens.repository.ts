import { MemoryRepository } from './base-repository.js'; import { memoryStore } from './memory-store.js'; import { BasicEntity } from './wave1-types.js';
export const specimensRepository = new MemoryRepository<BasicEntity>(memoryStore.specimens as Map<string, BasicEntity>);
