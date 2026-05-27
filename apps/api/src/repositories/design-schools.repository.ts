import { MemoryRepository } from './base-repository.js'; import { memoryStore } from './memory-store.js'; import { BasicEntity } from './wave1-types.js';
export const designSchoolsRepository = new MemoryRepository<BasicEntity>(memoryStore.designSchools as Map<string, BasicEntity>);
