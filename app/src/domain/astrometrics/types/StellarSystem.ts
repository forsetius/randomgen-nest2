import { PlanetarySystem } from './PlanetarySystem';

export interface StellarSystem {
  multiplicity: {
    id: string;
    name: string;
    description: string;
    count: number;
  };
  age: number;
  planetarySystem: PlanetarySystem;
}
