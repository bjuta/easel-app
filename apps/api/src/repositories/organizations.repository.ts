import { MemoryRepository } from './base-repository.js';
import { memoryStore } from './memory-store.js';
import { Organization } from './wave1-types.js';

export interface OrganizationsRepository {
  list: MemoryRepository<Organization>['list'];
  get: MemoryRepository<Organization>['get'];
  create: MemoryRepository<Organization>['create'];
  update: MemoryRepository<Organization>['update'];
  delete: MemoryRepository<Organization>['delete'];
}

export const organizationsRepository: OrganizationsRepository = new MemoryRepository(memoryStore.organizations as Map<string, Organization>);
