// TODO: replace with Postgres repository implementation before production data cutover.
export type EntityMap<T> = Map<string, T>;

export const memoryStore = {
  organizations: new Map<string, Record<string, unknown>>(),
  brands: new Map<string, Record<string, unknown>>(),
  connectors: new Map<string, Record<string, unknown>>(),
  sourcePacks: new Map<string, Record<string, unknown>>(),
  assets: new Map<string, Record<string, unknown>>(),
  assetFolders: new Map<string, Record<string, unknown>>(),
  designSchools: new Map<string, Record<string, unknown>>(),
  templateFamilies: new Map<string, Record<string, unknown>>(),
  specimens: new Map<string, Record<string, unknown>>()
};
