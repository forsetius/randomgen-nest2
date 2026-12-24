import supertest from 'supertest';
import z from 'zod';
import exoplanetDictionary from '../../../../src/domain/astrometrics/dictionaries/exoplanets.json' with { type: 'json' };
import stellarDictionary from '../../../../src/domain/astrometrics/dictionaries/stellar-systems.json' with { type: 'json' };
import type { PlanetarySystem } from '../../../../src/domain/astrometrics/types/PlanetarySystem.js';
import { Ring } from '../../../../src/domain/astrometrics/types/Ring.js';
import type { Star } from '../../../../src/domain/astrometrics/types/Star.js';
import type { StellarSystem } from '../../../../src/domain/astrometrics/types/StellarSystem.js';
import { Lang } from '../../../../src/shared/types/Lang.js';
import { getBaseUrl } from '../../globalAppUrl.js';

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
const classification = z.strictObject({
  group: taxonomy,
  class: taxonomy,
  type: taxonomy.nullable(),
  subtype: taxonomy.nullable(),
  subdivision: taxonomy.nullable(),
});
const world = classification.extend({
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
    typicalBeltBody: classification.exactOptional(),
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
  seed: z.string().min(1),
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

  it.each([
    ['/astro/system', 'System gwiezdny A', 'Stellar system A'],
    ['/astro/exoplanet', 'Wylosowana egzoplaneta', 'Generated exoplanet'],
  ])(
    'returns HTML from %s by default and with format=html',
    async (route, polish, english) => {
      const client = supertest(getBaseUrl());
      const implicit = await client
        .get(route)
        .expect(200)
        .expect('Content-Type', /text\/html/u);
      expect(implicit.text).toContain(polish);
      expect(implicit.headers['cache-control']).toBe('no-store');
      const explicit = await client
        .get(route)
        .query({ lang: 'en', format: 'html' })
        .expect(200)
        .expect('Content-Type', /text\/html/u);
      expect(explicit.text).toContain(english);
      await client.get(route).query({ format: 'csv' }).expect(400);
    },
  );

  it.each([
    ['pl', 'O Astrometrics', 'Mephita Jamesa'],
    ['en', 'About Astrometrics', 'Mephit James'],
  ])(
    'publishes the %s generator in the site layout with scoped assets',
    async (lang, attributionHeading, author) => {
      const client = supertest(getBaseUrl());
      const page = await client
        .get(`/astro/${lang}/index.html`)
        .expect(200)
        .expect('Content-Type', /text\/html/u);
      expect(page.text).toMatch(
        new RegExp(`hx-get=["']?/astro/system\\?lang=${lang}`, 'u'),
      );
      expect(page.text).toContain('id="main-navigation"');
      expect(page.text).not.toContain('id="aside-left"');
      const sidebar = /<aside id="aside-right"[^>]*>(.*?)<\/aside>/su.exec(
        page.text,
      )?.[1];
      expect(sidebar).toContain(attributionHeading);
      expect(sidebar).toContain(author);
      expect(sidebar).toContain(
        'https://mephitjamesblog.wordpress.com/wp-content/uploads/2016/04/astrometrics-a-gms-guide-to-exoplanets1.pdf',
      );
      expect(sidebar).toContain(
        'https://mephitjamesblog.wordpress.com/2016/04/19/exoplanets/',
      );
      expect(sidebar).toContain('https://eclipsephase.com/ep1-resources/');
      expect(page.text).toContain(`/pages/${lang}/search.html`);
      expect(page.text).toContain('footer__navigation');
      expect(page.text).toContain('/ui/decors-sf.css');
      expect(page.text).toMatch(
        /id="hero-image"[^>]+src="\/astro\/media\/bodies\/star-g-v\.avif"/u,
      );
      expect(page.text).toMatch(
        new RegExp(
          `rel="canonical" href="[^"]+/astro/${lang}/index\\.html"`,
          'u',
        ),
      );
      expect(page.text).toContain('/astro/ui/astrometrics.css');
      expect(page.text).toContain('/astro/ui/astrometrics.js');
      const css = await client
        .get('/astro/ui/astrometrics.css')
        .expect(200)
        .expect('Content-Type', /text\/css/u);
      expect(css.text).toContain('aspect-ratio: 16 / 9');
      await client
        .get('/astro/media/bodies/star-g-v.avif')
        .expect(200)
        .expect('Content-Type', /image\/avif/u);
    },
  );

  it.each([
    ['pl', 'Gwiazda centralna'],
    ['en', 'Central star'],
  ])(
    'renders the %s host star with a heading and details',
    async (lang, heading) => {
      const response = await supertest(getBaseUrl())
        .get('/astro/system')
        .query({ lang })
        .expect(200);
      expect(response.text).toContain('data-astro-system');
      expect(response.text).toContain('class="astrometrics-system-grid"');
      expect(response.text).toContain(
        `<h4 class="astrometrics-zone-name">${heading}</h4>`,
      );
      expect(response.text).toContain('data-astro-body="A"');
      expect(response.text).toContain('data-astro-detail="A"');
      expect(response.text).toContain('<dialog');
    },
  );

  it('serves the AVIF selected by the exoplanet view', async () => {
    const client = supertest(getBaseUrl());
    const { text } = await client.get('/astro/exoplanet').expect(200);
    const imagePath =
      /<img[^>]+src="(\/astro\/media\/bodies\/(?:640\/)?[^"/]+\.avif)"/u.exec(
        text,
      )?.[1];

    expect(text).toContain('<picture>');
    expect(imagePath).toBeDefined();
    await client
      .get(imagePath!)
      .expect(200)
      .expect('Content-Type', /image\/avif/u);
  });

  it.each(languageCases)(
    'returns exoplanet JSON in $lang for $query',
    async ({ query, lang }) => {
      const response = await supertest(getBaseUrl())
        .get('/astro/exoplanet')
        .query({ ...query, format: 'json' })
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
        .query({ ...query, format: 'json' })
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

  it('replays seeded systems independently across concurrent requests', async () => {
    const client = supertest(getBaseUrl());
    const generate = async (seed: string) => {
      const response = await client
        .get('/astro/system')
        .query({ seed, format: 'json' })
        .expect(200);
      return system.parse(response.body);
    };
    const [first, different, replay] = await Promise.all([
      generate('Andromeda 12'),
      generate('Orion 12'),
      generate('Andromeda 12'),
    ]);

    expect(first.seed).toBe('Andromeda 12');
    const { distant, epistellar, inner, outer } = first.planetarySystem.zones;
    expect(distant).not.toBeNull();
    expect(
      [...epistellar, ...inner, ...outer].some(
        (body) => 'satelliteCount' in body && body.satelliteCount > 0,
      ),
    ).toBe(true);
    expect(replay).toEqual(first);
    expect(different.planetarySystem).not.toEqual(first.planetarySystem);
  });

  it('provides a reusable seed when the request omits it', async () => {
    const client = supertest(getBaseUrl());
    const generated = await client
      .get('/astro/system')
      .query({ format: 'json' })
      .expect(200);
    const result = system.parse(generated.body);
    const replay = await client
      .get('/astro/system')
      .query({ seed: result.seed, format: 'json' })
      .expect(200);

    expect(result.seed).toMatch(/^[a-f0-9]{16}$/u);
    expect(system.parse(replay.body)).toEqual(result);
  });

  it('renders the same bodies for a seed in both languages', async () => {
    const client = supertest(getBaseUrl());
    const seed = 'Andromeda 12';
    const [polish, english] = await Promise.all([
      client.get('/astro/system').query({ seed }).expect(200),
      client.get('/astro/system').query({ seed, lang: Lang.EN }).expect(200),
    ]);

    const bodyPreviews = (html: string) =>
      Array.from(
        html.matchAll(
          /data-astro-body="([^"]+)"[^>]*>\s*<picture[^>]*>\s*(?:<source[^>]*>\s*)?<img src="([^"]+)"/gu,
        ),
        ([, id, image]) => [id!, image!] as const,
      );
    const bodies = bodyPreviews(polish.text);
    expect(bodies.length).toBeGreaterThan(1);
    expect(bodyPreviews(english.text)).toEqual(bodies);
    const images = new Set(bodies.map(([, image]) => image));
    expect(images).toContain('/astro/media/bodies/star-m-ve.avif');
    expect(images).toContain('/astro/media/bodies/small-asteroid-belt.avif');
    expect(images).toContain('/astro/media/bodies/placeholder.avif');
    expect(polish.text).toMatch(
      /astrometrics-detail-image[^>]+loading="lazy"/u,
    );
    const beltRepresentatives = bodies.filter(([id]) =>
      id.endsWith(' typical'),
    );
    expect(beltRepresentatives.length).toBeGreaterThan(0);
    for (const [id, image] of beltRepresentatives) {
      expect(image).toMatch(/\/small-(?!asteroid-belt)[^/]+\.avif$/u);
      expect(polish.text).toContain(`data-astro-detail="${id}"`);
      expect(english.text).toContain(`data-astro-detail="${id}"`);
    }
    expect(polish.text).toContain('Typowe ciała');
    expect(polish.text).toContain(
      'Ta klasyfikacja opisuje typowe małe ciała w tym pasie asteroid.',
    );
    expect(english.text).toContain('Typical bodies');
    expect(english.text).toContain(
      'This classification describes the typical small bodies in this asteroid belt.',
    );
    await Promise.all(
      Array.from(images, (image) =>
        client
          .get(image)
          .expect(200)
          .expect('Content-Type', /image\/avif/u),
      ),
    );
    expect(polish.text).toContain(`data-astro-seed="${seed}"`);
    expect(english.text).toContain(`data-astro-seed="${seed}"`);
    expect(polish.text).toContain('System gwiezdny');
    expect(english.text).toContain('Stellar system');
  });

  it.each([
    [Lang.PL, 'ziarno'],
    [Lang.EN, 'seed'],
  ])('displays the escaped seed in %s HTML', async (lang, label) => {
    const { text } = await supertest(getBaseUrl())
      .get('/astro/system')
      .query({ lang, seed: '<Orion>' })
      .expect(200);

    expect(text).toContain(
      `<span class="astrometrics-seed">${label} &lt;Orion&gt;</span>`,
    );
  });

  it('rejects empty, repeated or oversized seeds', async () => {
    const client = supertest(getBaseUrl());
    await client.get('/astro/system?seed=').expect(400);
    await client.get('/astro/system?seed=first&seed=second').expect(400);
    await client
      .get('/astro/system')
      .query({ seed: 'x'.repeat(129) })
      .expect(400);
  });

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
