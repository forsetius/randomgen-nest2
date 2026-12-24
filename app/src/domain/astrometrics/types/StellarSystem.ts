import { PlanetarySystem } from './PlanetarySystem.js';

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
