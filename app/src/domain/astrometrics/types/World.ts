import { WorldTaxonomy } from './WorldTaxonomy.js';

export interface WorldClassification {
  group: WorldTaxonomy;
  class: WorldTaxonomy;
  type: WorldTaxonomy | null;
  subtype: WorldTaxonomy | null;
  subdivision: WorldTaxonomy | null;
}

export interface World extends WorldClassification {
  size: string;
  atmosphere: string;
  hydrosphere: string;
  biosphere: string;
}
