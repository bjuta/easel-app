import { MemoryRepository } from './base-repository.js';
import { memoryStore } from './memory-store.js';
import { Organization } from './wave1-types.js';
export interface OrganizationsRepository { list: MemoryRepository<Organization>['list']; get(id: string): Organization | null; create(input: Omit<Organization,'id'|'createdAt'|'updatedAt'> & Partial<Pick<Organization,'id'>>): Organization; update(id: string, patch: Partial<Omit<Organization,'id'|'createdAt'>>): Organization | null; delete(id:string): boolean; }
export const organizationsRepository: OrganizationsRepository = new MemoryRepository(memoryStore.organizations as Map<string, Organization>);
