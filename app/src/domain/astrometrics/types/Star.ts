import { SpectralType } from './SpectralType.js';
import { Luminosity } from './Luminosity.js';

export interface Star {
  id: string;
  role: string;
  spectralType: SpectralType;
  luminosity: Luminosity | null;
  mass: number; // in solar masses
}
