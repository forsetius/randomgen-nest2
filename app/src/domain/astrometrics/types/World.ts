import { WorldTaxonomy } from './WorldTaxonomy';

export interface World {
  group: WorldTaxonomy;
  class: WorldTaxonomy;
  type: WorldTaxonomy | null;
  subtype: WorldTaxonomy | null;
  subdivision: WorldTaxonomy | null;

  size: string;
  atmosphere: string;
  hydrosphere: string;
  biosphere: string;
}
