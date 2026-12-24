import type { DiceSession } from '../AstrometricsDice.js';
import catalog from '../dictionaries/world-types.json' with { type: 'json' };
import { describeExoplanetTaxon } from '../ExoplanetTaxonomy.js';
import { type TableRow, describeEntry, findRow } from '../RollTable.js';
import type { WorldKind, Zone } from './WorldGenerator.js';

export interface WorldContext {
  readonly age: number;
  readonly isDwarfStar: boolean;
  readonly isBrownDwarf: boolean;
  readonly spectralType: string;
  readonly luminosity: string | null;
  readonly zone: Zone;
}

interface ChemistryRow extends TableRow {
  readonly ageModifier: number;
  readonly variants?: readonly string[];
}

interface TraitCodes {
  readonly size: number | 'Y' | 'G';
  readonly atmosphere: number | string;
  readonly hydrosphere: number | string;
  readonly biosphere: number;
  readonly chemistry?: ChemistryRow;
  readonly biospherePotential?: string;
  readonly hydrosphereState?: string;
}

const chemistryTables: Readonly<Record<string, readonly ChemistryRow[]>> =
  catalog.chemistryRoll;
const traitTables: Readonly<Record<string, readonly TableRow[]>> =
  catalog.traitRoll;

function bound(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Evaluates the trait recipes for a single world and resolves its printed trait codes. */
export class WorldTraits {
  public constructor(
    private readonly dice: DiceSession,
    private readonly step: string,
    private readonly context: WorldContext,
  ) {}

  public generate(type: keyof typeof catalog.worlds, kind: WorldKind) {
    const { lang } = this.dice;
    const {
      size,
      atmosphere,
      hydrosphere,
      biosphere,
      chemistry,
      biospherePotential,
      hydrosphereState,
    } = this.evaluate(type, kind);
    const atmosphereCode =
      typeof atmosphere === 'number'
        ? bound(atmosphere, 0, 13).toString(16).toUpperCase()
        : atmosphere;
    return {
      traits: {
        size: describeEntry(
          'size',
          catalog.traits.size,
          typeof size === 'number' ? String(bound(size, 0, 15)) : size,
          lang,
        ),
        atmosphere: describeEntry(
          'atmosphere',
          catalog.traits.atmosphere,
          atmosphereCode,
          lang,
        ),
        hydrosphere: describeEntry(
          'hydrosphere',
          catalog.traits.hydrosphere,
          typeof hydrosphere === 'number'
            ? String(bound(hydrosphere, 0, 11))
            : hydrosphere,
          lang,
        ),
        biosphere: describeEntry(
          'biosphere',
          catalog.traits.biosphere,
          String(bound(biosphere, 0, 13)),
          lang,
        ),
      },
      chemistry: chemistry
        ? {
            ...describeEntry(
              'chemistry',
              catalog.chemistry,
              chemistry.id,
              lang,
            ),
            ageModifierBillionYears: chemistry.ageModifier,
            variants: (chemistry.variants ?? []).map((variant) =>
              describeExoplanetTaxon(variant, lang),
            ),
          }
        : null,
      ...(biospherePotential && {
        biospherePotential: describeEntry(
          'biosphere potential',
          catalog.traitOutcomes,
          biospherePotential,
          lang,
        ),
      }),
      ...(hydrosphereState && {
        hydrosphereState: describeEntry(
          'hydrosphere state',
          catalog.traitOutcomes,
          hydrosphereState,
          lang,
        ),
      }),
    };
  }

  private evaluate(
    type: keyof typeof catalog.worlds,
    kind: WorldKind,
  ): TraitCodes {
    switch (type) {
      case 'acheronian':
        return this.sterile(this.fraction('size', 2) + 4, 1, 0);
      case 'asphodelian':
        return this.sterile(this.fraction('size', 2) + 10, 1, 0);
      case 'arid':
        return this.arid();
      case 'cthonian':
        return this.sterile('G', 1, 0);
      case 'geocyclic':
        return this.geocyclic();
      case 'geotidal':
        return this.geotidal();
      case 'hebean':
        return this.hebean();
      case 'helian':
        return this.helian();
      case 'janilithic':
        return this.sterile(
          this.fraction('size', 2),
          this.traitRoll('janilithic-atmosphere', 'atmosphere'),
          0,
        );
      case 'jovian':
        return this.jovian();
      case 'meltball':
        return this.sterile(this.roll('size') + 2, 1, 'X');
      case 'oceanic':
        return this.oceanic();
      case 'panthalassic':
        return this.panthalassic();
      case 'rockball': {
        const size = this.roll('size') + 2;
        const modifier =
          (this.context.isBrownDwarf ? 1 : 0) + this.zoneModifier(-2, 2);
        return this.sterile(
          size,
          0,
          this.roll('hydrosphere', 10, modifier) + size - 9,
        );
      }
      case 'small-body':
        return this.sterile(kind === 'belt' ? 'Y' : 0, 0, 0);
      case 'snowball':
        return this.snowball();
      case 'stygian':
        return this.sterile(this.roll('size') - 5, 0, 0);
      case 'tectonic':
        return this.tectonic();
      case 'telluric':
        return this.sterile(
          this.roll('size') + 5,
          'C',
          this.traitRoll('telluric-hydrosphere', 'hydrosphere'),
        );
      case 'vesperian':
        return this.vesperian();
    }
  }

  private arid(): TraitCodes {
    // Conditioning a d10 on floor(d10 / 2) >= 5 leaves only a natural 10.
    const size = 5;
    const hydrosphere = this.fraction('hydrosphere', 4);
    const chemistry = this.chemistry('arid');
    const age = this.context.age - chemistry.ageModifier;
    const biosphere =
      age >= 4
        ? this.roll('biosphere', 10, this.dwarfPenalty) + 2
        : age >= this.roll('biosphere.minimumAge', 3)
          ? this.fraction('biosphere', 4)
          : 0;
    const atmosphere =
      biosphere >= 3 && chemistry.id === 'water'
        ? this.roll('atmosphere.acceptedRoll', 8, 1)
        : 0;
    return { size, atmosphere, hydrosphere, biosphere, chemistry };
  }

  private geocyclic(): TraitCodes {
    const size = this.fraction('size', 2);
    const atmosphere = this.traitRoll(
      'geocyclic-atmosphere',
      'atmosphere',
      this.context.isDwarfStar ? -2 : 0,
    );
    const hydrosphere =
      this.roll('hydrosphere', 10, atmosphere === '1' ? -4 : 0) + size - 5;
    const chemistry = this.chemistry('geocyclic');
    const age = this.context.age - chemistry.ageModifier;
    let biosphere = 0;
    if (atmosphere === 'A') {
      biosphere =
        age >= 4
          ? this.roll('biosphere') + size - 6
          : age >= this.roll('biosphere.minimumAge', 3)
            ? this.fraction('biosphere', 4)
            : 0;
    } else if (age >= this.roll('biosphere.minimumAge', 3)) {
      biosphere = this.roll('biosphere') - 8;
    }
    return { size, atmosphere, hydrosphere, biosphere, chemistry };
  }

  private geotidal(): TraitCodes {
    const size = this.roll('size') + 1;
    const chemistry = this.chemistry(
      'geotidal',
      (this.context.isBrownDwarf ? 2 : 0) + this.zoneModifier(-2, 2),
    );
    const biosphere = this.ageDependentLife(chemistry, 4, 2);
    const atmosphere =
      biosphere >= 3 && chemistry.id === 'water'
        ? bound(this.roll('atmosphere') + size - 5, 2, 9)
        : 'A';
    return {
      size,
      atmosphere,
      hydrosphere: this.roll('hydrosphere'),
      biosphere,
      chemistry,
    };
  }

  private hebean(): TraitCodes {
    const size = this.fraction('size', 2);
    const atmosphere = this.roll('atmosphere') + size - 10;
    return this.sterile(
      size,
      atmosphere >= 2 ? 'A' : atmosphere,
      this.roll('hydrosphere') + size - 9,
    );
  }

  private helian(): TraitCodes {
    const size = this.roll('size.acceptedRoll', 6, 4) + 5;
    const outcome = this.traitRoll('helian-hydrosphere', 'hydrosphere.kind');
    const hydrosphere =
      outcome === 'variable' ? this.roll('hydrosphere') : outcome;
    return {
      ...this.sterile(size, 'D', hydrosphere),
      ...(outcome === 'variable' && { hydrosphereState: outcome }),
    };
  }

  private jovian(): TraitCodes {
    const biospherePotential = this.traitRoll(
      'jovian-life',
      'biosphere.viability',
      this.context.zone === 'inner' ? 3 : 0,
    );
    const result = this.sterile('G', 'G', 'G');
    if (biospherePotential === 'no-life') {
      return { ...result, biospherePotential };
    }

    const age = this.context.age;
    const biosphere =
      age >= 7
        ? this.roll('biosphere', 10, this.dwarfPenalty) + 2
        : age >= this.roll('biosphere.minimumAge')
          ? this.fraction('biosphere', 4)
          : 0;
    const chemistry =
      biosphere > 0
        ? this.chemistry(
            'jovian',
            (this.context.isBrownDwarf ? 1 : 0) + this.zoneModifier(-2, 2),
          )
        : undefined;
    return {
      ...result,
      biosphere,
      biospherePotential,
      ...(chemistry && { chemistry }),
    };
  }

  private oceanic(): TraitCodes {
    const size = this.roll('size') + 7;
    const modifier = this.stellarChemistryModifier + this.zoneModifier(0, 2);
    const chemistry = this.chemistry('oceanic', modifier);
    const biosphere = this.ageDependentLife(chemistry, null, 2);
    const atmosphere =
      chemistry.id === 'water'
        ? this.roll('atmosphere') + size - 4
        : this.traitRoll('oceanic-atmosphere', 'atmosphere', modifier);
    return { size, atmosphere, hydrosphere: 11, biosphere, chemistry };
  }

  private panthalassic(): TraitCodes {
    const size = this.roll('size') + 12;
    const chemistry = this.chemistry(
      'panthalassic',
      this.stellarChemistryModifier,
    );
    return {
      size,
      atmosphere: this.roll('atmosphere') + 5,
      hydrosphere: 11,
      biosphere: this.ageDependentLife(chemistry, 4, 2, 0),
      chemistry,
    };
  }

  private snowball(): TraitCodes {
    const size = this.roll('size') + 2;
    const atmosphere = this.traitRoll('snowball-atmosphere', 'atmosphere');
    const hydrosphereState = this.traitRoll(
      'snowball-hydrosphere',
      'hydrosphere.kind',
    );
    const subsurface = hydrosphereState === 'subsurface';
    const hydrosphere = subsurface ? this.roll('hydrosphere') : 11;
    const chemistry = this.chemistry(
      'snowball',
      (this.context.isBrownDwarf ? 2 : 0) + this.zoneModifier(0, 2),
    );
    const age = this.context.age - chemistry.ageModifier;
    const biosphere = !subsurface
      ? 0
      : age < this.roll('biosphere.minimumAge', 6)
        ? this.roll('biosphere') - 7
        : this.roll('biosphere') + size - 6;
    return {
      size,
      atmosphere,
      hydrosphere,
      biosphere,
      chemistry,
      hydrosphereState,
    };
  }

  private tectonic(): TraitCodes {
    const size = this.roll('size') + 5;
    const hydrosphere = this.roll('hydrosphere');
    const chemistry = this.chemistry('tectonic', this.dwarfPenalty);
    const biosphere =
      this.context.age - chemistry.ageModifier >= 4
        ? this.roll('biosphere', 10, this.dwarfPenalty) + 2
        : this.fraction('biosphere', 4);
    const atmosphere = this.livingAtmosphere(size, biosphere, chemistry);
    return { size, atmosphere, hydrosphere, biosphere, chemistry };
  }

  private vesperian(): TraitCodes {
    const size = this.roll('size') + 5;
    const hydrosphere = this.roll('hydrosphere');
    const chemistry = this.chemistry('vesperian');
    const age = this.context.age - chemistry.ageModifier;
    const biosphere =
      age < 3
        ? this.fraction('biosphere', 4)
        : age >= 4
          ? this.roll('biosphere') + 2
          : 0;
    const atmosphere = this.livingAtmosphere(size, biosphere, chemistry);
    return { size, atmosphere, hydrosphere, biosphere, chemistry };
  }

  private livingAtmosphere(
    size: number,
    biosphere: number,
    chemistry: ChemistryRow,
  ): number | string {
    if (biosphere < 3) {
      return 'A';
    }
    if (chemistry.id === 'water') {
      return bound(this.roll('atmosphere') + size - 5, 2, 9);
    }
    return ['sulfur', 'chlorine'].includes(chemistry.id) ? 'B' : 'A';
  }

  /** Applies the mature threshold first because the printed age bands overlap. */
  private ageDependentLife(
    chemistry: ChemistryRow,
    earlyBonus: number | null,
    matureBonus: number,
    penalty = this.dwarfPenalty,
  ): number {
    const age = this.context.age - chemistry.ageModifier;
    if (age >= 4) {
      return this.roll('biosphere', 10, penalty) + matureBonus;
    }
    if (age >= this.roll('biosphere.minimumAge', 3)) {
      return earlyBonus === null ? 1 : this.roll('biosphere') + earlyBonus;
    }
    return 0;
  }

  private chemistry(type: string, modifier = 0): ChemistryRow {
    const rows = chemistryTables[type]!;
    const outcome = this.boundedLookup(rows, 'chemistry', 10, modifier);
    if (outcome.id !== 'secondary') {
      return outcome;
    }
    const secondary = chemistryTables[`${type}Secondary`]!;
    return this.boundedLookup(
      secondary,
      'chemistry.secondary',
      10,
      type === 'tectonic' ? 2 : 0,
    );
  }

  private traitRoll(table: string, step: string, modifier = 0): string {
    return this.boundedLookup(traitTables[table]!, step, 10, modifier).id;
  }

  private boundedLookup<Row extends TableRow>(
    rows: readonly Row[],
    step: string,
    sides: number,
    modifier: number,
  ): Row {
    const rolled = this.roll(step, sides, modifier);
    return findRow(step, rows, bound(rolled, rows[0]!.min, rows.at(-1)!.max));
  }

  private zoneModifier(epistellar: number, outer: number): number {
    return this.context.zone === 'epistellar'
      ? epistellar
      : this.context.zone === 'outer'
        ? outer
        : 0;
  }

  private get stellarChemistryModifier(): number {
    const { spectralType, luminosity } = this.context;
    if (spectralType === 'L' || spectralType === 'N') {
      return 5;
    }
    if (luminosity === 'V') {
      if (spectralType === 'M') {
        return 4;
      }
      if (spectralType === 'K') {
        return 2;
      }
    }
    return 0;
  }

  private get dwarfPenalty(): number {
    return this.context.isDwarfStar ? -3 : 0;
  }

  private roll(step: string, sides = 10, modifier = 0): number {
    return this.dice.roll(`${this.step}.${step}`, sides, 1, modifier);
  }

  private fraction(step: string, divisor: number): number {
    return Math.floor(this.roll(step) / divisor);
  }

  private sterile(
    size: TraitCodes['size'],
    atmosphere: TraitCodes['atmosphere'],
    hydrosphere: TraitCodes['hydrosphere'],
  ): TraitCodes {
    return { size, atmosphere, hydrosphere, biosphere: 0 };
  }
}
