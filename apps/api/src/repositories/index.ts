import { BasicEntity, Brand, Organization } from './wave1-types.js';
import { createRepository, memoryStore, Repo } from './repository-provider.js';

export type Wave1Repositories = {
  organizations: Repo<Organization>;
  brands: Repo<Brand>;
  assets: Repo<BasicEntity>;
  assetFolders: Repo<BasicEntity>;
  connectors: Repo<BasicEntity>;
  sourcePacks: Repo<BasicEntity>;
  designSchools: Repo<BasicEntity>;
  templateFamilies: Repo<BasicEntity>;
  templates: Repo<BasicEntity>;
  specimens: Repo<BasicEntity>;
};

let cached: Wave1Repositories | null = null;

export async function getWave1Repositories(): Promise<Wave1Repositories> {
  if (cached) return cached;
  cached = {
    organizations: await createRepository<Organization>('organizations', memoryStore.organizations),
    brands: await createRepository<Brand>('brands', memoryStore.brands),
    assets: await createRepository<BasicEntity>('assets', memoryStore.assets),
    assetFolders: await createRepository<BasicEntity>('asset_folders', memoryStore.assetFolders),
    connectors: await createRepository<BasicEntity>('brand_sources', memoryStore.connectors),
    sourcePacks: await createRepository<BasicEntity>('brand_sources', memoryStore.sourcePacks),
    designSchools: await createRepository<BasicEntity>('design_schools', memoryStore.designSchools),
    templateFamilies: await createRepository<BasicEntity>('template_families', memoryStore.templateFamilies),
    templates: await createRepository<BasicEntity>('templates', new Map()),
    specimens: await createRepository<BasicEntity>('specimens', memoryStore.specimens)
  };
  return cached;
}
