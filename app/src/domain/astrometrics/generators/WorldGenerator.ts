import { Injectable } from '@nestjs/common';
import type { DiceSession } from '../AstrometricsDice.js';
import stellar from '../dictionaries/stellar-systems.json' with { type: 'json' };
import catalog from '../dictionaries/world-types.json' with { type: 'json' };
import {
  describeExoplanetTaxon,
  listedExoplanetTypes,
  rollExoplanetTaxonomy,
} from '../ExoplanetTaxonomy.js';
import {
  type DescribedEntry,
  type TableRow,
  describeEntry,
  drawRow,
  findRow,
} from '../RollTable.js';
import type { Star } from '../types/Star.js';
import type { World, WorldClassification } from '../types/World.js';
import type { WorldTaxonomy } from '../types/WorldTaxonomy.js';
import { WorldTraits, type WorldContext } from './WorldTraits.js';

type WorldType = keyof typeof catalog.worlds;
export type Zone = keyof typeof stellar.zones;
export type WorldKind = keyof typeof stellar.worldKinds;

const worldTables: Readonly<Record<string, Record<Zone, readonly TableRow[]>>> =
  catalog.worldRoll;
const worldSubtables: Readonly<Record<string, readonly TableRow[]>> =
  catalog.worldSubtables;
const changedWorlds: Readonly<Record<string, string>> = stellar.changedWorlds;

interface WorldRanks {
  readonly group: string;
  readonly class?: string;
  readonly categoryAsType?: boolean;
  readonly classWithChemistry?: string;
  readonly parentTypes?: Readonly<Record<string, string>>;
}

const ranksByCategory: Readonly<Record<WorldType, WorldRanks>> =
  catalog.taxonomy;

type TaxonEntry = DescribedEntry & { readonly id: string };

function describeTaxonomy(
  entry: TaxonEntry,
  additional?: DescribedEntry,
): WorldTaxonomy {
  const paragraphs = [
    entry.description,
    entry.details,
    additional?.description,
    additional?.details,
  ].filter((paragraph) => paragraph !== undefined);
  return {
    id: entry.id,
    name: entry.name,
    description: [...new Set(paragraphs)],
  };
}

export interface WorldLocation {
  readonly zone: Zone;
  readonly parentKind?: WorldKind;
  readonly affectedByStellarEvolution: boolean;
}

@Injectable()
export class WorldGenerator {
  /** Resolves a system world using its orbit, host, and optional satellite context. */
  public generate(
    dice: DiceSession,
    step: string,
    star: Star,
    age: number,
    kind: WorldKind,
    location: WorldLocation,
  ): World {
    const id = this.worldType(dice, step, kind, location);
    const context: WorldContext = {
      age,
      isDwarfStar: stellar.dwarfTypes.includes(star.spectralType.id),
      isBrownDwarf: ['L', 'T'].includes(star.spectralType.id),
      spectralType: star.spectralType.id,
      luminosity: star.luminosity?.id ?? null,
      zone: location.zone,
    };
    const { traits, chemistry } = new WorldTraits(dice, step, context).generate(
      id,
      kind,
    );
    return {
      ...this.taxonomy(dice, step, id, chemistry?.variants ?? []),
      size: traits.size.name,
      atmosphere: traits.atmosphere.name,
      hydrosphere: traits.hydrosphere.name,
      biosphere: traits.biosphere.name,
    };
  }

  /** Rolls a representative asteroid classification using the host's orbital zone. */
  public generateTypicalBeltBody(
    dice: DiceSession,
    zone: Zone,
  ): WorldClassification {
    const { id } = drawRow(
      dice,
      `beltPopulation.${zone}`,
      catalog.beltPopulationRoll[zone],
    );
    const { lang } = dice;
    const vulcanoidal = id === 'vulcanoidal';
    const classId = vulcanoidal ? 'vulcanoidal-class' : 'asteroidal-class';
    const typeId = vulcanoidal ? id : 'asteroidal';
    return {
      group: describeTaxonomy(describeExoplanetTaxon('small-body', lang)),
      class: describeTaxonomy(describeExoplanetTaxon(classId, lang)),
      type: describeTaxonomy(describeExoplanetTaxon(typeId, lang)),
      subtype: vulcanoidal
        ? null
        : describeTaxonomy(describeExoplanetTaxon(id, lang)),
      subdivision: null,
    };
  }

  /** Refines only the ranks below the type selected by the system tables. */
  private taxonomy(
    dice: DiceSession,
    step: string,
    id: WorldType,
    variants: readonly TaxonEntry[],
  ): WorldClassification {
    const { lang } = dice;
    const category = describeEntry('world type', catalog.worlds, id, lang);
    const ranks = ranksByCategory[id];
    const explicitVariant = variants.length === 1 ? variants[0] : undefined;
    const classId =
      (explicitVariant && ranks.classWithChemistry) ?? ranks.class;
    const listedTypes = listedExoplanetTypes(ranks.group, classId);
    const matchingVariants = variants.filter(({ id }) =>
      listedTypes.includes(id),
    );
    const variant =
      explicitVariant ??
      (matchingVariants.length === 1 ? matchingVariants[0] : undefined);
    const parentType = variant && ranks.parentTypes?.[variant.id];
    const worldClass = describeTaxonomy(
      classId ? describeExoplanetTaxon(classId, lang) : category,
    );
    if (
      worldClass.id !== category.id &&
      !ranks.categoryAsType &&
      !explicitVariant
    ) {
      worldClass.description.push(`${category.name}: ${category.description}`);
    }

    const typeEntry = ranks.categoryAsType
      ? category
      : parentType
        ? describeExoplanetTaxon(parentType, lang)
        : variant;
    const listedType = typeEntry && listedTypes.includes(typeEntry.id);
    const type = typeEntry
      ? describeTaxonomy(
          typeEntry,
          ranks.categoryAsType && listedType
            ? describeExoplanetTaxon(typeEntry.id, lang)
            : undefined,
        )
      : null;
    const knownSubtype = parentType ? variant : undefined;
    const start = knownSubtype?.id ?? (listedType ? typeEntry.id : undefined);
    const refinements = start
      ? rollExoplanetTaxonomy(dice, `${step}.classification`, start, [
          'subtype',
          'division',
        ])
      : [];
    const rolledSubtype = refinements.find(({ rank }) => rank === 'subtype');
    const subdivision = refinements.find(({ rank }) => rank === 'division');
    const subtype =
      knownSubtype ??
      (rolledSubtype && describeExoplanetTaxon(rolledSubtype.id, lang));

    return {
      group: describeTaxonomy(describeExoplanetTaxon(ranks.group, lang)),
      class: worldClass,
      type,
      subtype: subtype ? describeTaxonomy(subtype) : null,
      subdivision: subdivision
        ? describeTaxonomy(describeExoplanetTaxon(subdivision.id, lang))
        : null,
    };
  }

  private worldType(
    dice: DiceSession,
    step: string,
    kind: WorldKind,
    { zone, parentKind, affectedByStellarEvolution }: WorldLocation,
  ): WorldType {
    if (kind === 'belt') {
      return 'small-body';
    }
    const forced = affectedByStellarEvolution ? changedWorlds[kind] : undefined;
    if (forced) {
      return forced as WorldType;
    }

    const rows = worldTables[kind]![zone];
    const automatic = rows.length === 1 ? rows[0] : undefined;
    if (automatic) {
      return automatic.id as WorldType;
    }

    const modifier = this.orbitalModifier(kind, zone, parentKind);
    const value = dice.roll(`${step}.worldType`, 10, 1, modifier);
    const { id } = findRow('world type', rows, Math.max(1, value));
    const childRows = worldSubtables[id];
    return (
      childRows ? drawRow(dice, `${step}.worldSubtype`, childRows).id : id
    ) as WorldType;
  }

  private orbitalModifier(
    kind: WorldKind,
    zone: Zone,
    parentKind?: WorldKind,
  ): number {
    if (kind === 'terrestrial' && zone === 'outer' && parentKind) {
      return 2;
    }
    if (kind === 'dwarf') {
      switch (parentKind) {
        case 'belt':
          return -2;
        case 'helian':
          return 1;
        case 'jovian':
          return 2;
      }
    }
    return 0;
  }
}
