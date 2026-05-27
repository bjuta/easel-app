import { MemoryRepository } from './base-repository.js'; import { memoryStore } from './memory-store.js'; import { BasicEntity } from './wave1-types.js';
export const templateFamiliesRepository = new MemoryRepository<BasicEntity>(memoryStore.templateFamilies as Map<string, BasicEntity>);
