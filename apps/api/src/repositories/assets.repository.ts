import { MemoryRepository } from './base-repository.js'; import { memoryStore } from './memory-store.js'; import { BasicEntity } from './wave1-types.js';
export const assetsRepository = new MemoryRepository<BasicEntity>(memoryStore.assets as Map<string, BasicEntity>);
export const assetFoldersRepository = new MemoryRepository<BasicEntity>(memoryStore.assetFolders as Map<string, BasicEntity>);
