export const astrometricsImagePlaceholder = 'bodies/placeholder.avif';

export function astrometricsOriginalUrl(source: string): string {
  return `/astro/media/${source}`;
}

const illustratedStarTypes = new Set([
  'a-v',
  'b-ib',
  'black-hole',
  'c',
  'd',
  'exotic',
  'f-iv',
  'f-v',
  'g-iv',
  'g-v',
  'k-iii',
  'k-iv',
  'k-v',
  'm-ib',
  'm-iii',
  'm-v',
  'm-ve',
  'n',
  'o-ia',
  'o-ib',
  's',
  't',
]);

const worldImages = new Map([
  ['small-body/active-brevis', 'small-active-Brevis.avif'],
  ['small-body/active-dirunitus', 'small-active-Dirunitus.avif'],
  ['small-body/aggregate', 'small-rubble-pile.avif'],
  ['small-body/asteroid-belt', 'small-asteroid-belt.avif'],
  ['small-body/carbonaceous', 'small-carbonaceous.avif'],
  ['small-body/centaur', 'small-Centaur.avif'],
  ['small-body/damocloid-comet', 'small-Damocloid.avif'],
  ['small-body/gelidaceous', 'small-Gelidaceous.avif'],
  ['small-body/kuiper', 'small-Kuiper.avif'],
  ['small-body/metallic', 'small-metallic.avif'],
  ['small-body/oort', 'small-Oort.avif'],
  ['small-body/silicaceous', 'small-silicate.avif'],
  ['small-body/vulcanoidal', 'small-Vulcanoidal.avif'],
  ['jovian/cthonian', 'jovian-chtonian.avif'],
  ['jovian/dwarf-jovian/brammian', 'jovian-dwafjovian-brammian.avif'],
  ['jovian/dwarf-jovian/khonsonian', 'jovian-dwafjovian-khonsonian.avif'],
  ['jovian/dwarf-jovian/osirian', 'jovian-dwafjovian-osirian.avif'],
  ['jovian/dwarf-jovian/saturnian', 'jovian-dwafjovian-saturnian.avif'],
  ['jovian/jovian', 'jovian-jovian.avif'],
  ['jovian/sub-jovian/neptunian', 'jovian-subjovian-neptunic.avif'],
  ['jovian/sub-jovian/poseidonic', 'jovian-subjovian-poseidonic.avif'],
  ['jovian/sub-jovian/sokarian', 'jovian-subjovian-sokarian.avif'],
  ['jovian/super-jovian/super-jovic', 'jovian-superjovian-superjovic.avif'],
  ['jovian/super-jovian/super-junic', 'jovian-superjovian-superjunic.avif'],
  ['planemo/hauhetean', 'planemo-hauhetean.avif'],
  ['planemo/kauketean', 'planemo-kauketean.avif'],
  ['planemo/nyxian', 'planemo-nyxian.avif'],
  ['planemo/odyssian', 'planemo-odyssian.avif'],
  ['planemo/stevensonian', 'planemo-stevensonian.avif'],
]);

export function starImage(spectralType: string, luminosity?: string): string {
  const type = (
    luminosity ? `${spectralType}-${luminosity}` : spectralType
  ).toLowerCase();
  return illustratedStarTypes.has(type)
    ? `bodies/star-${type}.avif`
    : astrometricsImagePlaceholder;
}

export function worldImage(taxonomyIds: readonly string[]): string {
  const group = taxonomyIds[0];
  const leaf = taxonomyIds.at(-1);
  const key =
    group === 'small-body' && leaf !== undefined
      ? `${group}/${leaf}`
      : taxonomyIds.join('/');
  const image = worldImages.get(key);
  return image === undefined ? astrometricsImagePlaceholder : `bodies/${image}`;
}
