import { Ring } from './Ring';
import { World } from './World';

export interface Orbital {
  mainBody: World;
  ring: Ring | null;
  satelliteCount: number;
  satellites: World[];
}
