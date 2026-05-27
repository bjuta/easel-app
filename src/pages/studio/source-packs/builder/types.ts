import type { SourceEntity, SourceAsset, SourceClaim } from "../../brand-sources/types";
export type { SourceEntity, SourceAsset, SourceClaim } from "../../brand-sources/types";

export interface SelectedEntity extends SourceEntity {
  selected: boolean;
  order: number;
}

export interface SelectedAsset extends SourceAsset {
  selected: boolean;
  order: number;
}

export interface SelectedClaim extends SourceClaim {
  selected: boolean;
  order: number;
}

export interface SourcePack {
  id: string;
  name: string;
  description: string;
  contentType: string;
  primaryIntent: string;
  outputFormat: string;
  entities: SourceEntity[];
  assets: SourceAsset[];
  claims: SourceClaim[];
  confidence: number;
  createdAt: string;
}

export type BuilderStep = "entities" | "assets" | "claims" | "review";
