import { Star } from './Star.js';
import { Orbital } from './Orbital.js';

export interface PlanetarySystem {
  star: Star;
  orbitCount: number;
  zones: {
    epistellar: Orbital[] | Star[];
    inner: Orbital[] | Star[];
    outer: Orbital[] | Star[];
    distant: PlanetarySystem | null;
  };
}
