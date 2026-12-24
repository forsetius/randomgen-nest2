import { existsSync } from 'node:fs';
import path from 'node:path';
import { ASTROMETRICS_CONTENT_DIR } from '../../../../src/appConstants.js';
import { astrometricsImageCatalog } from '../../../../src/domain/astrometrics/views/AstrometricsImageCatalog.js';

const systemImages = [
  'star-a-v',
  'star-b-ib',
  'star-black-hole',
  'star-c',
  'star-d',
  'star-exotic',
  'star-f-iv',
  'star-f-v',
  'star-g-iv',
  'star-g-v',
  'star-k-iii',
  'star-k-iv',
  'star-k-v',
  'star-m-ib',
  'star-m-iii',
  'star-m-v',
  'star-m-ve',
  'star-n',
  'star-o-ia',
  'star-o-ib',
  'star-s',
  'star-t',
  'jovian-chtonian',
  'jovian-dwafjovian-brammian',
  'jovian-dwafjovian-khonsonian',
  'jovian-jovian',
  'small-asteroid-belt',
  'small-carbonaceous',
  'small-Gelidaceous',
  'small-metallic',
  'small-rubble-pile',
  'small-silicate',
  'small-Vulcanoidal',
];

const exoplanetOnlyImages = [
  'jovian-dwafjovian-osirian',
  'jovian-dwafjovian-saturnian',
  'jovian-subjovian-neptunic',
  'jovian-subjovian-poseidonic',
  'jovian-subjovian-sokarian',
  'jovian-superjovian-superjovic',
  'jovian-superjovian-superjunic',
  'planemo-hauhetean',
  'planemo-kauketean',
  'planemo-nyxian',
  'planemo-odyssian',
  'planemo-stevensonian',
  'small-active-Brevis',
  'small-active-Dirunitus',
  'small-Centaur',
  'small-Damocloid',
  'small-Kuiper',
  'small-Oort',
];

describe('Astrometrics image catalog', () => {
  it('covers exactly the reachable illustrations in each generator view', () => {
    const catalog = astrometricsImageCatalog();
    const pairs = catalog.map(({ source, profile }) => `${profile}:${source}`);
    const expected = [
      ...systemImages.map((file) => `thumbnail:bodies/${file}.avif`),
      ...[...systemImages, ...exoplanetOnlyImages].map(
        (file) => `preview:bodies/${file}.avif`,
      ),
    ];

    expect(pairs.sort()).toEqual(expected.sort());
    expect(
      catalog.filter(
        ({ source }) =>
          !existsSync(
            path.join(ASTROMETRICS_CONTENT_DIR, 'static/media', source),
          ),
      ),
    ).toEqual([]);
  });
});
