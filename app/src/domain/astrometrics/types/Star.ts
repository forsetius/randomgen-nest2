import { SpectralType } from './SpectralType';
import { Luminosity } from './Luminosity';

export interface Star {
  id: string;
  role: string;
  spectralType: SpectralType;
  luminosity: Luminosity | null;
  mass: number; // in solar masses
}
