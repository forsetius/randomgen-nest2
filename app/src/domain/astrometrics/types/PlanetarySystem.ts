import { Star } from './Star';
import { Orbital } from './Orbital';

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
