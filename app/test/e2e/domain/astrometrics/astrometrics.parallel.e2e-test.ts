import supertest from 'supertest';
import z from 'zod';
import exoplanetDictionary from '../../../../src/domain/astrometrics/dictionaries/exoplanets.json';
import stellarDictionary from '../../../../src/domain/astrometrics/dictionaries/stellar-systems.json';
import type { PlanetarySystem } from '../../../../src/domain/astrometrics/types/PlanetarySystem';
import { Ring } from '../../../../src/domain/astrometrics/types/Ring';
import type { Star } from '../../../../src/domain/astrometrics/types/Star';
import type { StellarSystem } from '../../../../src/domain/astrometrics/types/StellarSystem';
import { Lang } from '../../../../src/shared/types/Lang';
import { getBaseUrl } from '../../globalAppUrl';

const describedItem = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string().min(1),
});
const roll = z.object({
  step: z.string(),
  value: z.number(),
});
const exoplanet = z.object({
  classification: z
    .array(describedItem.extend({ rank: z.string() }))
    .nonempty(),
  rolls: z.array(roll).nonempty(),
});
const description = {
  id: z.string(),
  name: z.string(),
  description: z.string().min(1),
};
const describedStarProperty = z.strictObject(description);
const taxonomy = z.strictObject({
  ...description,
  description: z.array(z.string().min(1)).nonempty(),
});
const star = z.strictObject({
  id: z.string(),
  role: z.string(),
  spectralType: describedStarProperty,
  luminosity: describedStarProperty.nullable(),
  mass: z.number().positive(),
});
const world = z.strictObject({
  group: taxonomy,
  class: taxonomy,
  type: taxonomy.nullable(),
  subtype: taxonomy.nullable(),
  subdivision: taxonomy.nullable(),
  size: z.string().min(1),
  atmosphere: z.string().min(1),
  hydrosphere: z.string().min(1),
  biosphere: z.string().min(1),
});
const orbital = z
  .strictObject({
    mainBody: world,
    ring: z.enum(Ring).nullable(),
    satelliteCount: z.number().int().nonnegative(),
    satellites: z.array(world),
  })
  .refine(
    ({ satelliteCount, satellites }) => satelliteCount === satellites.length,
    { error: 'Satellite count must match the number of satellites' },
  );
const zone = z.union([z.array(orbital), z.array(star)]);
const planetarySystem: z.ZodType<PlanetarySystem> = z.strictObject({
  star,
  orbitCount: z.number().int().nonnegative(),
  zones: z.strictObject({
    epistellar: zone,
    inner: zone,
    outer: zone,
    distant: z.lazy(() => planetarySystem).nullable(),
  }),
});
const system: z.ZodType<StellarSystem> = z.strictObject({
  multiplicity: z.strictObject({
    ...description,
    count: z.number().int().positive(),
  }),
  age: z.number().positive(),
  planetarySystem,
});

describe('AstrometricsController (e2e)', () => {
  const languageCases = [
    { query: {}, lang: Lang.PL },
    { query: { lang: Lang.PL }, lang: Lang.PL },
    { query: { lang: Lang.EN }, lang: Lang.EN },
  ];

  it.each(languageCases)(
    'returns exoplanet JSON in $lang for $query',
    async ({ query, lang }) => {
      const response = await supertest(getBaseUrl())
        .get('/astro/exoplanet')
        .query(query)
        .expect(200)
        .expect('Content-Type', /application\/json/u);

      const result = exoplanet.parse(response.body);
      const group = result.classification[0]!;
      const entry = Object.entries(exoplanetDictionary.entries).find(
        ([id]) => id === group.id,
      )?.[1];
      expect(group).toMatchObject({
        rank: 'group',
        name: entry?.name[lang],
        description: entry?.description[lang],
      });
      expect(result.rolls[0]!.step).toBe('classification.group');
    },
  );

  it.each(languageCases)(
    'returns the recursive StellarSystem JSON in $lang for $query',
    async ({ query, lang }) => {
      const response = await supertest(getBaseUrl())
        .get('/astro/system')
        .query(query)
        .expect(200)
        .expect('Content-Type', /application\/json/u);

      const result = system.parse(response.body);
      const multiplicity = Object.entries(stellarDictionary.starCount).find(
        ([id]) => id === result.multiplicity.id,
      )?.[1];
      expect(result.multiplicity).toMatchObject({
        name: multiplicity?.name[lang],
        description: multiplicity?.description[lang],
      });
      expect(result.planetarySystem.star).toMatchObject({
        id: 'primary',
        role: 'primary',
        spectralType: {
          name: Object.entries(stellarDictionary.spectralTypes).find(
            ([id]) => id === result.planetarySystem.star.spectralType.id,
          )?.[1].name[lang],
        },
      });
      const stars = collectStars(result.planetarySystem);
      expect(stars).toHaveLength(result.multiplicity.count);
      expect(new Set(stars.map(({ id }) => id)).size).toBe(stars.length);
      expect(result.planetarySystem.star.mass).toBe(
        Math.max(...stars.map(({ mass }) => mass)),
      );
    },
  );

  it.each(['/astro/exoplanet', '/astro/system'])(
    'rejects unsupported languages for %s',
    async (endpoint) => {
      await supertest(getBaseUrl())
        .get(endpoint)
        .query({ lang: 'de' })
        .expect(400);
    },
  );
});

function collectStars(planetarySystem: PlanetarySystem): Star[] {
  const { epistellar, inner, outer, distant } = planetarySystem.zones;
  const companions = [...epistellar, ...inner, ...outer].filter(
    (item) => 'id' in item,
  );
  return [
    planetarySystem.star,
    ...companions,
    ...(distant ? collectStars(distant) : []),
  ];
}
