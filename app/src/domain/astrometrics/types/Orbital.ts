import { Ring } from './Ring.js';
import { World, WorldClassification } from './World.js';

export interface Orbital {
  mainBody: World;
  ring: Ring | null;
  satelliteCount: number;
  satellites: World[];
  /** Represents the small-body population of a belt without adding an individual satellite. */
  typicalBeltBody?: WorldClassification;
}
