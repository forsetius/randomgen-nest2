import type { Star } from '../types/Star';

const starImages: Readonly<Record<string, string>> = {
  O: 'star-O-supergiant.jpg',
  B: 'star-B-giant.jpg',
  A: 'star-A-giant.jpg',
  F: 'star-F-dwarf.jpg',
  G: 'star-G-dwarf.jpg',
  K: 'star-K-dwarf.jpg',
  M: 'star-M-dwarf.jpg',
  L: 'star-L.jpg',
  T: 'star-T.jpg',
  C: 'star-M-giant.jpg',
  S: 'star-M-giant.jpg',
  D: 'star-D.jpg',
  N: 'star-D.jpg',
  'black-hole': 'star-D-disk.jpg',
  exotic: 'star-D-disk.jpg',
};

const evolvedStarImages: Readonly<Record<string, string>> = {
  G: 'star-G-giant.jpg',
  K: 'star-K-giant.jpg',
  M: 'star-M-giant.jpg',
};

const worldImages: Readonly<Record<string, string>> = {
  'small-body': 'planet-rocky-ceres-4.jpg',
  'dwarf-terrestrial': 'planet-rocky-moon-1.jpg',
  terrestrial: 'planet-rocky-mars-1.jpg',
  helian: 'planet-ice-giant-hot-neptune-2.jpg',
  jovian: 'planet-gas-giant-jupiter-4.jpg',
  tectonic: 'planet-water-1.jpg',
  oceanic: 'planet-water-1.jpg',
  panthalassic: 'planet-water-1.jpg',
  snowball: 'planet-icy-snowball-1.jpg',
  europan: 'planet-icy-europa-1.jpg',
  meltball: 'planet-rocky-lava-2.jpg',
  telluric: 'planet-rocky-venus-1.jpg',
};

const mediaPath = '/astro/media/bodies';

export function starImage(star: Star): string {
  const spectralType = star.spectralType.id;
  const evolved =
    star.luminosity &&
    ['0', 'Ia', 'Iab', 'Ib', 'II', 'III'].includes(star.luminosity.id);
  const giant = evolved ? evolvedStarImages[spectralType] : undefined;
  return `${mediaPath}/${giant ?? starImages[spectralType] ?? 'star-G-dwarf.jpg'}`;
}

export function worldImage(
  taxonomyIds: readonly string[],
  ringed: boolean,
): string {
  if (ringed) {
    return `${mediaPath}/planet-gas-giant-jupiter-ring-1.jpg`;
  }
  const image = taxonomyIds.map((id) => worldImages[id]).findLast(Boolean);
  return `${mediaPath}/${image ?? 'planet-rocky-mars-1.jpg'}`;
}
