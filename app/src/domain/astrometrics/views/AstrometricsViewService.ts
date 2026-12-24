import { CmsMdModule } from '@forsetius/glitnir-cms-md';
import type { CmsMdImageUse, CmsMdPicture } from '@forsetius/glitnir-cms-md';
import { TemplatingService } from '@forsetius/glitnir-templating';
import { Inject, Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { Lang } from '../../../shared/types/Lang.js';
import stellarSystems from '../dictionaries/stellar-systems.json' with { type: 'json' };
import worldTypes from '../dictionaries/world-types.json' with { type: 'json' };
import type { ExoplanetGenerator } from '../generators/ExoplanetGenerator.js';
import type { PlanetarySystem } from '../types/PlanetarySystem.js';
import { Ring } from '../types/Ring.js';
import type { Star } from '../types/Star.js';
import type { StellarSystem } from '../types/StellarSystem.js';
import type { World, WorldClassification } from '../types/World.js';
import {
  astrometricsImagePlaceholder,
  astrometricsOriginalUrl,
  starImage,
  worldImage,
} from './AstrometricsImages.js';
import {
  astrometricsImageProfiles,
  astrometricsPictureSizes,
} from './AstrometricsImageCatalog.js';
import { viewLabels } from './AstrometricsViewLabels.js';

interface BodyPreview {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly leaf: string;
  readonly imageSource: string;
}

interface BodyDetail {
  readonly preview: BodyPreview;
  readonly taxonomy: readonly string[];
  readonly characteristics: readonly { label: string; value: string }[];
  readonly descriptions: readonly string[];
}

interface BodyFamily {
  readonly label: string;
  readonly planet: BodyPreview;
  readonly moons: readonly BodyPreview[];
  readonly moonsLabel: string;
}

interface BodyRow {
  readonly preview: BodyPreview;
  readonly moons: readonly BodyPreview[];
  readonly moonsLabel?: string;
}

interface SystemTree {
  readonly name: string;
  readonly star: BodyPreview;
  readonly zones: readonly {
    id: (typeof zones)[number];
    name: string;
    rows: readonly BodyRow[];
  }[];
  readonly distant: SystemTree | null;
}

type DetailEntry = BodyDetail & { readonly family: BodyFamily | null };

const zones = ['epistellar', 'inner', 'outer'] as const;
const romanOrbits = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

@Injectable()
export class AstrometricsViewService {
  public constructor(
    private readonly templates: TemplatingService,
    @Inject(ModuleRef) private readonly modules: Pick<ModuleRef, 'get'>,
  ) {}

  public async renderSystem(
    system: StellarSystem,
    lang: Lang,
  ): Promise<string> {
    const labels = viewLabels[lang];
    const details: DetailEntry[] = [];
    const tree = describeSystem(system.planetarySystem, lang, details);
    const systemNames = [];
    for (
      let branch: SystemTree | null = tree;
      branch;
      branch = branch.distant
    ) {
      systemNames.push(branch.name);
    }
    const sources = [
      ...new Set(details.map(({ preview }) => preview.imageSource)),
    ];
    const [thumbnails, previews] = await Promise.all([
      this.pictures(sources, astrometricsImageProfiles.thumbnail),
      this.pictures(sources, astrometricsImageProfiles.preview),
    ]);
    return this.templates.render('astro/system', {
      lang,
      labels,
      seed: system.seed,
      systemName: systemNames.join('-'),
      tree,
      details,
      thumbnails,
      previews,
      previewSizes: astrometricsPictureSizes.dialog,
    });
  }

  public async renderExoplanet(
    result: ReturnType<ExoplanetGenerator['generate']>,
    lang: Lang,
  ): Promise<string> {
    const source = worldImage(result.classification.map(({ id }) => id));
    const picture = await this.picture(
      source,
      astrometricsImageProfiles.preview,
    );
    return this.templates.render('astro/exoplanet', {
      ...result,
      lang,
      labels: viewLabels[lang],
      picture,
      previewSizes: astrometricsPictureSizes.exoplanet,
    });
  }

  private async pictures(
    sources: readonly string[],
    profile: CmsMdImageUse['profile'],
  ) {
    return Object.fromEntries(
      await Promise.all(
        sources.map(
          async (source) =>
            [source, await this.picture(source, profile)] as const,
        ),
      ),
    );
  }

  private async picture(source: string, profile: CmsMdImageUse['profile']) {
    const picture: CmsMdPicture | undefined =
      source === astrometricsImagePlaceholder
        ? undefined
        : await this.modules
            .get(CmsMdModule, { strict: false })
            .getPicture({ namespace: 'astro', source, profile });
    return {
      originalUrl: picture?.originalUrl ?? astrometricsOriginalUrl(source),
      sourcesByFormat: Object.groupBy(
        picture?.variants ?? [],
        ({ format }) => format,
      ),
    };
  }
}

function describeSystem(
  system: PlanetarySystem,
  lang: Lang,
  details: DetailEntry[],
  firstStarIndex = 0,
): SystemTree {
  const labels = viewLabels[lang];
  const host = describeStar(system.star, lang, firstStarIndex);
  const companions = zones
    .flatMap((zone) =>
      system.zones[zone].filter((body) => 'spectralType' in body),
    )
    .sort((first, second) => second.mass - first.mass);
  const companionDetails = new Map(
    companions.map((star, index) => [
      star.id,
      describeStar(star, lang, firstStarIndex + index + 1),
    ]),
  );
  const starLetters = [
    host.preview.id,
    ...Array.from(companionDetails.values(), ({ preview }) => preview.id),
  ];
  details.push({ ...host, family: null });
  let orbit = 0;
  return {
    name: starLetters.join('-'),
    star: host.preview,
    zones: zones.flatMap((zone) => {
      const rows = system.zones[zone].map((object): BodyRow => {
        if ('spectralType' in object) {
          const companion = companionDetails.get(object.id)!;
          details.push({ ...companion, family: null });
          return { preview: companion.preview, moons: [] };
        }

        orbit += 1;
        const id = `${host.preview.id}-${romanOrbits[orbit - 1] ?? orbit.toString()}`;
        const planet = describeWorld(
          object.mainBody,
          id,
          id,
          lang,
          object.ring,
        );
        const moons = object.satellites.map((moon, index) => {
          const label = String.fromCharCode(97 + index);
          return describeWorld(moon, `${id} ${label}`, label, lang);
        });
        if (object.typicalBeltBody) {
          moons.unshift(
            describeTypicalBeltBody(object.typicalBeltBody, id, lang),
          );
        }
        const isBelt = isAsteroidBelt(object.mainBody, lang);
        const moonsLabel = isBelt ? labels.beltMembers : labels.moons;
        const moonPreviews = moons.map(({ preview }) => preview);
        const family = moons.length
          ? {
              label: isBelt ? labels.beltFamily : labels.family,
              planet: planet.preview,
              moons: moonPreviews,
              moonsLabel,
            }
          : null;
        details.push(
          { ...planet, family },
          ...moons.map((moon) => ({ ...moon, family })),
        );
        return { preview: planet.preview, moons: moonPreviews, moonsLabel };
      });
      return rows.length
        ? [{ id: zone, name: stellarSystems.zones[zone].name[lang], rows }]
        : [];
    }),
    distant: system.zones.distant
      ? describeSystem(
          system.zones.distant,
          lang,
          details,
          firstStarIndex + starLetters.length,
        )
      : null,
  };
}

function describeStar(star: Star, lang: Lang, index: number): BodyDetail {
  const id = String.fromCharCode(65 + index);
  const { spectralType, luminosity } = star;
  const labels = viewLabels[lang];
  const mass = new Intl.NumberFormat(lang, {
    maximumSignificantDigits: 4,
  }).format(star.mass);
  const title = `${id} · ${spectralType.name}`;

  return {
    preview: {
      id,
      name: title,
      title,
      leaf: '',
      imageSource: starImage(spectralType.id, luminosity?.id),
    },
    taxonomy: [],
    characteristics: [
      { label: labels.spectralType, value: spectralType.id },
      ...(luminosity
        ? [
            {
              label: labels.luminosity,
              value: `${luminosity.id} · ${luminosity.name}`,
            },
          ]
        : []),
      { label: labels.mass, value: `${mass} ${labels.solarMassUnit}` },
    ],
    descriptions: [
      spectralType.description,
      ...(luminosity ? [luminosity.description] : []),
    ],
  };
}

function describeWorld(
  world: World,
  id: string,
  name: string,
  lang: Lang,
  ring: Ring | null = null,
): BodyDetail {
  const labels = viewLabels[lang];
  const size = Object.values(worldTypes.traits.size).find(
    (entry) => entry.name[lang] === world.size,
  );
  const taxonomy = worldTaxa(world);
  const isBelt = isAsteroidBelt(world, lang);
  const leaf = isBelt
    ? world.size
    : (taxonomy.at(-1)?.name ?? world.group.name);
  const imageTaxonomy = isBelt
    ? ['small-body', 'asteroid-belt']
    : taxonomy.map(({ id }) => id);
  return {
    preview: {
      id,
      name,
      title: `${id} · ${leaf}`,
      leaf,
      imageSource: worldImage(imageTaxonomy),
    },
    taxonomy: taxonomy.map((entry) => entry.name),
    characteristics: [
      {
        label: labels.size,
        value: size && 'shortName' in size ? size.shortName[lang] : world.size,
      },
      { label: labels.atmosphere, value: world.atmosphere },
      { label: labels.hydrosphere, value: world.hydrosphere },
      { label: labels.biosphere, value: world.biosphere },
      ...(ring !== null
        ? [
            {
              label: labels.rings,
              value:
                ring === Ring.minor ? labels.minorRings : labels.complexRings,
            },
          ]
        : []),
    ],
    descriptions: [...new Set(taxonomy.flatMap((entry) => entry.description))],
  };
}

function isAsteroidBelt(world: World, lang: Lang): boolean {
  return (
    world.group.id === 'small-body' &&
    world.size === worldTypes.traits.size.Y.name[lang]
  );
}

function worldTaxa({
  group,
  class: worldClass,
  type,
  subtype,
  subdivision,
}: WorldClassification) {
  return [group, worldClass, type, subtype, subdivision].filter(
    (entry) => entry !== null,
  );
}

function describeTypicalBeltBody(
  world: WorldClassification,
  beltId: string,
  lang: Lang,
): BodyDetail {
  const labels = viewLabels[lang];
  const taxonomy = worldTaxa(world);
  const leaf = taxonomy.at(-1)?.name ?? world.group.name;
  return {
    preview: {
      id: `${beltId} typical`,
      name: labels.typicalBeltBodies,
      title: `${labels.typicalBeltBodies} · ${leaf}`,
      leaf,
      imageSource: worldImage(taxonomy.map(({ id }) => id)),
    },
    taxonomy: taxonomy.map(({ name }) => name),
    characteristics: [],
    descriptions: [
      labels.typicalBeltBodyDescription,
      ...new Set(taxonomy.flatMap(({ description }) => description)),
    ],
  };
}
