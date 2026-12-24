import {
  AstrometricsDice,
  DiceSession,
} from '../../../../src/domain/astrometrics/AstrometricsDice.js';
import exoplanets from '../../../../src/domain/astrometrics/dictionaries/exoplanets.json' with { type: 'json' };
import worldTypes from '../../../../src/domain/astrometrics/dictionaries/world-types.json' with { type: 'json' };
import { ExoplanetGenerator } from '../../../../src/domain/astrometrics/generators/ExoplanetGenerator.js';
import { StellarGenerator } from '../../../../src/domain/astrometrics/generators/StellarGenerator.js';
import { SystemGenerator } from '../../../../src/domain/astrometrics/generators/SystemGenerator.js';
import { WorldGenerator } from '../../../../src/domain/astrometrics/generators/WorldGenerator.js';
import { WorldTraits } from '../../../../src/domain/astrometrics/generators/WorldTraits.js';
import { Ring } from '../../../../src/domain/astrometrics/types/Ring.js';
import { Lang } from '../../../../src/shared/types/Lang.js';

function scriptedDice(
  values: readonly number[],
  fallback = 1,
  massRolls: readonly number[] = [],
): AstrometricsDice {
  const dice = new AstrometricsDice();
  let index = 0;
  let massIndex = 0;
  vi.spyOn(dice, 'roll').mockImplementation((sides) => {
    const value =
      sides > 100
        ? (massRolls[massIndex++] ?? 500_001)
        : (values[index++] ?? fallback);
    if (value < 1 || value > sides) {
      throw new RangeError(
        `Test die value ${value.toString()} is outside d${sides.toString()}`,
      );
    }
    return value;
  });
  vi.spyOn(dice, 'withSeed').mockReturnValue(dice);
  return dice;
}

describe(ExoplanetGenerator, () => {
  it.each([
    { lang: Lang.PL, division: 'Gajański pelagiczny', variant: 'Tartarejski' },
    { lang: Lang.EN, division: 'Pelagic Gaian', variant: 'Tartarian' },
  ])(
    'resolves all five ranks, extended descriptions and variants in $lang',
    ({ lang, division, variant }) => {
      const generator = new ExoplanetGenerator(scriptedDice([46, 62, 1, 3, 9]));

      const result = generator.generate(lang);

      expect(result.classification.map(({ rank, id }) => [rank, id])).toEqual([
        ['group', 'terrestrial'],
        ['class', 'tectonic'],
        ['type', 'gaian'],
        ['subtype', 'eu-gaian'],
        ['division', 'pelagic-gaian'],
      ]);
      expect(result.classification.at(-1)).toMatchObject({
        name: division,
        details: exoplanets.entries['pelagic-gaian'].details[lang],
      });
      expect(result.classification[1]?.variantsWithoutRoll?.[0]).toMatchObject({
        id: 'tartarian',
        name: variant,
        description: exoplanets.entries.tartarian.description[lang],
      });
      expect(result.rolls.map(({ value }) => value)).toEqual([45, 61, 0, 3, 9]);
    },
  );

  it('assigns the comet class without a separate roll', () => {
    const result = new ExoplanetGenerator(scriptedDice([1, 68, 35])).generate();

    expect(result.classification.map(({ id }) => id)).toEqual([
      'small-body',
      'cometary-class',
      'passive-comet',
      'kuiper',
    ]);
    expect(result.rolls).toHaveLength(3);
  });

  it('rolls a Vesperian subtype using the four descriptions', () => {
    const result = new ExoplanetGenerator(
      scriptedDice([46, 12, 52, 4]),
    ).generate();

    expect(result.classification.at(-1)?.id).toBe('chlori-vesperian');
    expect(result.rolls.at(-1)).toMatchObject({ sides: 4, value: 4 });
  });

  it('has a contiguous range and a written description for every table outcome', () => {
    for (const { rows } of Object.values(exoplanets.tables)) {
      let next = rows[0]!.min;
      for (const row of rows) {
        expect(row.min).toBe(next);
        expect(row.max).toBeGreaterThanOrEqual(row.min);
        expect(Object.hasOwn(exoplanets.entries, row.id)).toBe(true);
        next = row.max + 1;
      }
    }
  });
});

describe(SystemGenerator, () => {
  function generate(
    values: readonly number[],
    massRolls?: readonly number[],
    lang: Lang = Lang.EN,
  ) {
    return new SystemGenerator(
      scriptedDice(values, 1, massRolls),
      new StellarGenerator(),
      new WorldGenerator(),
    ).generate(lang);
  }

  it('nests a distant host and places a tight companion in the primary epistellar zone', () => {
    const { age, multiplicity, planetarySystem } = generate([
      81, 14, 2, 1, 1, 3, 5, 5, 10, 1, 1, 2, 1, 1,
    ]);
    const { star, zones } = planetarySystem;

    expect(age).toBe(5);
    expect(multiplicity.count).toBe(3);
    expect(star).toMatchObject({ id: 'primary', spectralType: { id: 'G' } });
    expect(zones.epistellar).toMatchObject([
      { id: 'companion-1', spectralType: { id: 'G' } },
    ]);
    expect(zones.distant).toMatchObject({
      star: { id: 'companion-2', spectralType: { id: 'K' } },
      zones: {
        epistellar: [
          {
            mainBody: { size: 'Asteroid belt' },
            satelliteCount: 0,
            satellites: [],
            typicalBeltBody: {
              group: { id: 'small-body' },
              type: { id: 'vulcanoidal' },
              subtype: null,
            },
          },
        ],
      },
    });
    expect(planetarySystem.orbitCount).toBe(0);
    expect(zones.distant?.orbitCount).toBe(1);
  });

  it.each([
    { orbit: 3, zone: 'epistellar' },
    { orbit: 5, zone: 'inner' },
    { orbit: 7, zone: 'outer' },
  ] as const)('places a lone companion in $zone', ({ orbit, zone }) => {
    const { planetarySystem } = generate([51, 14, 2, 1, 1, orbit]);

    expect(planetarySystem.zones[zone]).toMatchObject([{ id: 'companion-1' }]);
    expect(planetarySystem.zones.distant).toBeNull();
  });

  it('clears inner orbits and keeps half the rolled outer orbits for two tight companions', () => {
    const { planetarySystem } = generate([81, 14, 2, 1, 1, 3, 5, 5, 3, 10]);

    expect(planetarySystem.zones.epistellar).toMatchObject([
      { id: 'companion-1' },
      { id: 'companion-2' },
    ]);
    expect(planetarySystem.zones.inner).toEqual([]);
    expect(planetarySystem.zones.outer).toHaveLength(2);
    expect(planetarySystem.zones.distant).toBeNull();
    expect(planetarySystem.orbitCount).toBe(2);
  });

  it('has zero planetary orbits for two close companions', () => {
    const { planetarySystem } = generate([81, 14, 2, 1, 1, 5, 5, 5, 5]);

    expect(planetarySystem.zones).toMatchObject({
      inner: [{ id: 'companion-1' }, { id: 'companion-2' }],
      distant: null,
    });
    expect(planetarySystem.zones.epistellar).toEqual([]);
    expect(planetarySystem.zones.outer).toEqual([]);
    expect(planetarySystem.orbitCount).toBe(0);
  });

  it('keeps only epistellar orbits for two moderate companions', () => {
    const { planetarySystem } = generate([81, 14, 2, 1, 1, 7, 5, 5, 7, 3]);

    expect(planetarySystem.zones.outer).toMatchObject([
      { id: 'companion-1' },
      { id: 'companion-2' },
    ]);
    expect(planetarySystem.zones.inner).toEqual([]);
    expect(planetarySystem.zones.epistellar).toHaveLength(2);
    expect(planetarySystem.zones.distant).toBeNull();
    expect(planetarySystem.orbitCount).toBe(2);
  });

  it('places the second and third most massive stars in one distant system', () => {
    const { planetarySystem } = generate(
      [81, 14, 2, 1, 1, 10, 2, 2, 10, 2, 2, 2],
      [1, 1_000_001, 500_001],
    );
    const { zones } = planetarySystem;

    for (const zone of [zones.epistellar, zones.inner, zones.outer]) {
      expect(zone).toHaveLength(1);
      expect(zone[0]).toHaveProperty('mainBody');
    }
    expect(planetarySystem.orbitCount).toBe(3);
    expect(planetarySystem.star.mass).toBe(1.06);
    expect(zones.distant).toMatchObject({
      star: { id: 'companion-1', mass: 0.981 },
      zones: {
        epistellar: [{ id: 'companion-2', mass: 0.9 }],
        distant: null,
      },
    });
  });

  it('promotes a more massive companion over the original spectral roll', () => {
    const { age, planetarySystem } = generate(
      [51, 14, 8, 5, 5, 10],
      [1, 1_000_001],
    );

    expect(age).toBe(11);
    expect(planetarySystem.star).toMatchObject({
      id: 'primary',
      role: 'primary',
      spectralType: { id: 'K' },
      mass: 0.88,
    });
    expect(planetarySystem.zones.distant?.star).toMatchObject({
      id: 'companion-1',
      role: 'companion',
      spectralType: { id: 'D' },
      mass: 0.2,
    });
  });

  it('alters only the innermost rolled orbits around an evolved white dwarf', () => {
    const { planetarySystem } = generate([1, 92, 3, 2, 2, 2, 5, 1, 5, 3]);

    expect(planetarySystem.orbitCount).toBe(2);
    expect(planetarySystem.zones.epistellar).toEqual([]);
    expect(planetarySystem.zones.inner[0]).toMatchObject({
      mainBody: { type: { id: 'acheronian' }, atmosphere: 'Trace' },
      ring: null,
      satelliteCount: 0,
      satellites: [],
    });
    expect(planetarySystem.zones.outer[0]).toMatchObject({
      mainBody: { class: { id: 'snowball' } },
    });
  });

  it('uses the rolled chemistry to distinguish type and subtype', () => {
    const result = generate([1, 14, 2, 1, 2, 1, 5, 1, 9, 5, 3, 2, 8, 4]);

    expect(result.planetarySystem.zones.inner[0]).toMatchObject({
      mainBody: {
        group: { id: 'terrestrial' },
        class: { id: 'tectonic' },
        type: { id: 'gaian' },
        subtype: { id: 'thio-gaian' },
        subdivision: null,
        atmosphere: 'Corrosive',
      },
    });
  });

  it.each([
    { lang: Lang.PL, subtype: 'Eugajański', division: 'Gajański pelagiczny' },
    { lang: Lang.EN, subtype: 'EuGaian', division: 'Pelagic Gaian' },
  ])(
    'uses the existing Gaian hierarchy in $lang',
    ({ lang, subtype, division }) => {
      const result = generate(
        [1, 14, 2, 1, 2, 1, 5, 1, 9, 5, 3, 2, 6, 4, 9, 3, 9],
        undefined,
        lang,
      );

      expect(result.planetarySystem.zones.inner[0]).toMatchObject({
        mainBody: {
          group: {
            id: 'terrestrial',
            description: [
              exoplanets.entries.terrestrial.description[lang],
              exoplanets.entries.terrestrial.details[lang],
            ],
          },
          class: { id: 'tectonic' },
          type: { id: 'gaian' },
          subtype: {
            id: 'eu-gaian',
            name: subtype,
            description: [
              exoplanets.entries['eu-gaian'].description[lang],
              exoplanets.entries['eu-gaian'].details[lang],
            ],
          },
          subdivision: {
            id: 'pelagic-gaian',
            name: division,
            description: [
              exoplanets.entries['pelagic-gaian'].description[lang],
              exoplanets.entries['pelagic-gaian'].details[lang],
            ],
          },
        },
      });
    },
  );

  it('matches Pelagic within the Oceanic class before rolling its subtype', () => {
    const result = generate([1, 14, 2, 1, 2, 1, 5, 1, 7, 5, 1, 4, 1, 2]);

    expect(result.planetarySystem.zones.inner[0]).toMatchObject({
      mainBody: {
        class: { id: 'oceanic' },
        type: { id: 'pelagic' },
        subtype: { id: 'eu-pelagic' },
        subdivision: null,
      },
    });
  });

  it('adds the exoplanet descriptions alongside the existing Vesperian description', () => {
    const result = generate([1, 14, 2, 2, 1, 1, 5, 1, 7, 4, 5, 1, 4, 1, 2]);

    expect(result.planetarySystem.zones.epistellar[0]).toMatchObject({
      mainBody: {
        class: { id: 'epistellar' },
        type: {
          id: 'vesperian',
          description: [
            worldTypes.worlds.vesperian.description.en,
            exoplanets.entries.vesperian.description.en,
            exoplanets.entries.vesperian.details.en,
          ],
        },
        subtype: { id: 'eu-vesperian' },
      },
    });
  });

  it('returns the ring and major satellites in the requested orbital shape', () => {
    const result = generate([1, 14, 2, 1, 2, 1, 10, 7, 10, 1, 1]);
    const orbit = result.planetarySystem.zones.inner[0]!;

    expect(orbit).toMatchObject({
      ring: Ring.minor,
      satelliteCount: 5,
      mainBody: {
        group: { id: 'jovian' },
        size: 'Giant size',
        atmosphere: 'Gas giant envelope',
        hydrosphere: 'Giant planet core',
        biosphere: 'Sterile',
      },
    });
    if (!('satellites' in orbit)) {
      throw new Error('Expected a planetary orbital');
    }
    expect(orbit.satellites).toHaveLength(5);
    expect(orbit.satellites.map(({ group }) => group.id)).toEqual(
      Array<string>(5).fill('dwarf-terrestrial'),
    );
  });

  it('resolves all four world characteristics in Polish', () => {
    const result = generate(
      [1, 14, 2, 1, 2, 1, 10, 7, 10, 1, 1],
      undefined,
      Lang.PL,
    );

    expect(result.planetarySystem.zones.inner[0]).toMatchObject({
      mainBody: {
        group: { id: 'jovian' },
        size: 'Rozmiar olbrzyma',
        atmosphere: 'Otoczka gazowego olbrzyma',
        hydrosphere: 'Jądro planety olbrzyma',
        biosphere: 'Jałowa',
      },
    });
  });

  it('resolves a companion roll past the percentile table to the last row', () => {
    const result = generate([51, 99, 10, 10, 10, 1]);

    expect(result.planetarySystem.zones.epistellar[0]).toMatchObject({
      spectralType: { id: 'exotic' },
    });
    expect(result.age).toBe(13.5);
  });
});

describe(WorldGenerator, () => {
  it.each([
    ['epistellar', 6, 'vulcanoidal-class', 'vulcanoidal', undefined],
    ['epistellar', 7, 'asteroidal-class', 'asteroidal', 'metallic'],
    ['inner', 2, 'asteroidal-class', 'asteroidal', 'silicaceous'],
    ['inner', 6, 'asteroidal-class', 'asteroidal', 'carbonaceous'],
    ['inner', 9, 'asteroidal-class', 'asteroidal', 'aggregate'],
    ['outer', 10, 'asteroidal-class', 'asteroidal', 'gelidaceous'],
  ] as const)(
    'classifies a typical belt body in %s on a roll of %i',
    (zone, roll, classId, typeId, subtypeId) => {
      const dice = new DiceSession(scriptedDice([roll]));
      const result = new WorldGenerator().generateTypicalBeltBody(dice, zone);

      expect(result.group.id).toBe('small-body');
      expect(result.class.id).toBe(classId);
      expect(result.type?.id).toBe(typeId);
      expect(result.subtype?.id).toBe(subtypeId);
      expect(dice.rolls).toMatchObject([{ sides: 10, value: roll }]);
    },
  );
});

describe(WorldTraits, () => {
  const context = {
    age: 12,
    isDwarfStar: false,
    isBrownDwarf: false,
    spectralType: 'G',
    luminosity: 'V',
    zone: 'inner' as const,
  };

  it('reaches the mature biosphere branch and adds the selected chemistry description', () => {
    const dice = new DiceSession(scriptedDice([5, 3, 2, 6, 4, 9]));
    const world = new WorldTraits(dice, 'planet', context).generate(
      'tectonic',
      'terrestrial',
    );

    expect(world.chemistry).toMatchObject({
      id: 'water',
      variants: [{ id: 'gaian' }],
    });
    expect(world.traits.biosphere.id).toBe('6');
    expect(world.traits.atmosphere.id).toBe('9');
    expect(dice.rolls).toContainEqual(
      expect.objectContaining({
        step: 'planet.chemistry.secondary',
        modifier: 2,
        value: 8,
      }),
    );
  });

  const types = Object.keys(
    worldTypes.worlds,
  ) as (keyof typeof worldTypes.worlds)[];

  it.each(types)(
    'resolves every numeric and symbolic code in %s at the die bounds',
    (type) => {
      for (const contextEdge of [
        context,
        {
          ...context,
          age: 0.5,
          isDwarfStar: true,
          isBrownDwarf: true,
          spectralType: 'L',
          luminosity: null,
          zone: 'outer' as const,
        },
      ]) {
        for (const edge of ['low', 'high']) {
          const dice = new AstrometricsDice();
          vi.spyOn(dice, 'roll').mockImplementation((sides) =>
            edge === 'high' ? sides : 1,
          );
          const result = new WorldTraits(
            new DiceSession(dice),
            'planet',
            contextEdge,
          ).generate(type, type === 'small-body' ? 'belt' : 'dwarf');
          for (const trait of Object.values(result.traits)) {
            expect(trait.description.length).toBeGreaterThan(0);
          }
        }
      }
    },
  );
});
