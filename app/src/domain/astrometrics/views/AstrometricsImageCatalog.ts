import type { CmsMdImageUse } from '@forsetius/glitnir-cms-md';
import stellar from '../dictionaries/stellar-systems.json' with { type: 'json' };
import worlds from '../dictionaries/world-types.json' with { type: 'json' };
import { exoplanetTaxonomyPaths } from '../ExoplanetTaxonomy.js';
import {
  stellarAge,
  stellarEvolutionOutcomes,
  stellarSpectralChoices,
} from '../generators/StellarGenerator.js';
import {
  astrometricsImagePlaceholder,
  starImage,
  worldImage,
} from './AstrometricsImages.js';

export const astrometricsImageProfiles = {
  thumbnail: 'thumbnail',
  preview: 'preview',
} as const;

export const astrometricsPictureSizes = {
  dialog: 'calc(min(40rem, 100vw - 1rem) - clamp(1.3rem, 6vw, 2.5rem))',
  exoplanet: '100vw',
};

function systemStarImages(): Set<string> {
  const sources = new Set<string>();
  const companionCounts = new Set(
    stellar.starCountRoll.map(
      ({ id }) =>
        stellar.starCount[id as keyof typeof stellar.starCount].count - 1,
    ),
  );
  for (let percentile = 1; percentile <= 100; percentile++) {
    // All sums of 2d10 are reachable. The companion classification shares
    // the reference roll and age, so its possible ages depend on that roll.
    const companionTypes = new Set(
      Array.from({ length: 19 }, (_, index) =>
        stellarSpectralChoices(percentile + index + 2),
      ).flat(),
    );
    for (const reference of stellarSpectralChoices(percentile)) {
      for (const companions of companionCounts) {
        const types =
          companions > 0
            ? new Set([reference, ...companionTypes])
            : [reference];
        for (let ageRoll = 1; ageRoll <= 10; ageRoll++) {
          const age = stellarAge(ageRoll, reference, companions);
          for (const type of types) {
            for (const outcome of stellarEvolutionOutcomes(type, age) ?? [
              { spectralType: type, luminosity: undefined },
            ]) {
              sources.add(starImage(outcome.spectralType, outcome.luminosity));
            }
          }
        }
      }
    }
  }
  return sources;
}

function systemWorldImages(): string[] {
  // In the system tables only jovians and belts have dedicated illustrations.
  // Dwarf and promoted terrestrial/helian satellites use the shared fallback.
  // Jovians can appear in every zone. Cthonian is also reachable through
  // stellar evolution. The inner-zone jovian life and chemistry rolls can
  // reach all chemistry rows, and the sterile result uses the base jovian.
  const jovianRanks = worlds.taxonomy.jovian;
  const jovianTypes = new Set([
    ...Object.values(worlds.worldRoll.jovian)
      .flat()
      .map(({ id }) => id),
    stellar.changedWorlds.jovian,
  ]);
  return [
    ...Array.from(jovianTypes, (type) => worldImage([jovianRanks.group, type])),
    ...worlds.chemistryRoll.jovian.flatMap(({ variants }) =>
      variants.map((variant) =>
        worldImage([
          jovianRanks.group,
          jovianRanks.classWithChemistry,
          variant,
        ]),
      ),
    ),
    worldImage([worlds.taxonomy['small-body'].group, 'asteroid-belt']),
    ...Object.values(worlds.beltPopulationRoll).flatMap((rows) =>
      rows.map(({ id }) =>
        worldImage([worlds.taxonomy['small-body'].group, id]),
      ),
    ),
  ];
}

export function astrometricsImageCatalog(): Omit<CmsMdImageUse, 'namespace'>[] {
  const system = new Set([...systemStarImages(), ...systemWorldImages()]);
  const exoplanet = exoplanetTaxonomyPaths().map(worldImage);
  const previews = new Set([...system, ...exoplanet]);
  system.delete(astrometricsImagePlaceholder);
  previews.delete(astrometricsImagePlaceholder);
  return [
    ...Array.from(system, (source) => ({
      source,
      profile: astrometricsImageProfiles.thumbnail,
    })),
    ...Array.from(previews, (source) => ({
      source,
      profile: astrometricsImageProfiles.preview,
    })),
  ];
}
