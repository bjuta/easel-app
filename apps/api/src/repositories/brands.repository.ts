import { MemoryRepository } from './base-repository.js'; import { memoryStore } from './memory-store.js'; import { Brand } from './wave1-types.js';
export interface BrandsRepository extends MemoryRepository<Brand> {}
export const brandsRepository = new MemoryRepository(memoryStore.brands as Map<string, Brand>);
