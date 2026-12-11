import { PlanetarySystem } from './PlanetarySystem';

export interface StellarSystem {
  seed: string;
  multiplicity: {
    id: string;
    name: string;
    description: string;
    count: number;
  };
  age: number;
  planetarySystem: PlanetarySystem;
}
