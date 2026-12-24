import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Lang } from '../../../shared/types/Lang.js';
import { AstrometricsDice, DiceSession } from '../AstrometricsDice.js';
import stellar from '../dictionaries/stellar-systems.json' with { type: 'json' };
import worldTypes from '../dictionaries/world-types.json' with { type: 'json' };
import { drawRow, findRow, type TableRow } from '../RollTable.js';
import type { Orbital } from '../types/Orbital.js';
import type { PlanetarySystem } from '../types/PlanetarySystem.js';
import { Ring } from '../types/Ring.js';
import type { Star } from '../types/Star.js';
import type { StellarSystem } from '../types/StellarSystem.js';
import { type StellarCompanion, StellarGenerator } from './StellarGenerator.js';
import {
  type WorldKind,
  WorldGenerator,
  type WorldLocation,
  type Zone,
} from './WorldGenerator.js';

const contentsTables: Readonly<Record<string, readonly TableRow[]>> =
  stellar.orbitContentsRoll;
const satelliteCountRolls: Readonly<
  Record<string, { modifier: number; divisor: number }>
> = stellar.satelliteCountRoll;

interface OrbitBodies {
  readonly count?: number;
  readonly useHalfDie?: boolean;
  readonly minimum?: number;
  readonly promoted?: { readonly kind: string; readonly count: number };
}

const orbitBodies: Readonly<Record<string, OrbitBodies>> = stellar.orbitBodies;

@Injectable()
export class SystemGenerator {
  public constructor(
    private readonly dice: AstrometricsDice,
    private readonly stellarGenerator: StellarGenerator,
    private readonly worldGenerator: WorldGenerator,
  ) {}

  /**
   * Generates one planetary system tree. The same seed replays all its rolls
   * under the same generation rules. A missing seed is generated and returned.
   */
  public generate(
    lang: Lang = Lang.PL,
    seed = randomBytes(8).toString('hex'),
  ): StellarSystem {
    const dice = new DiceSession(this.dice.withSeed(seed), lang);
    const { multiplicity, ageBillionYears, primary, companions } =
      this.stellarGenerator.generate(dice);
    const planetarySystem = this.planetarySystem(
      dice,
      primary,
      ageBillionYears,
      companions,
    );
    this.populateBelts(dice, planetarySystem);

    return {
      seed,
      multiplicity,
      age: ageBillionYears,
      planetarySystem,
    };
  }

  /** Rolls belt populations after all orbital rolls to preserve existing seeded layouts. */
  private populateBelts(dice: DiceSession, planetarySystem: PlanetarySystem) {
    const beltSize = worldTypes.traits.size.Y.name[dice.lang];
    for (
      let system: PlanetarySystem | null = planetarySystem;
      system;
      system = system.zones.distant
    ) {
      for (const zone of ['epistellar', 'inner', 'outer'] as const) {
        for (const object of system.zones[zone]) {
          if (
            'mainBody' in object &&
            object.mainBody.group.id === 'small-body' &&
            object.mainBody.size === beltSize
          ) {
            object.typicalBeltBody = this.worldGenerator.generateTypicalBeltBody(
              dice,
              zone,
            );
          }
        }
      }
    }
  }

  private planetarySystem(
    dice: DiceSession,
    host: Star,
    age: number,
    companions: readonly StellarCompanion[],
  ): PlanetarySystem {
    const {
      tight = [],
      close = [],
      moderate = [],
      distant = [],
    } = Object.groupBy(companions, ({ orbit }) => orbit);
    const tightPair = tight.length === 2;
    const closePair = close.length === 2;
    const moderatePair = moderate.length === 2;
    const rollPrefix = `orbits.${host.id}`;
    const counts = {
      epistellar:
        tight.length || closePair
          ? 0
          : this.orbitCount(
              dice,
              `${rollPrefix}.epistellar.count`,
              host,
              'epistellar',
            ),
      inner:
        tightPair || close.length || moderatePair
          ? 0
          : this.orbitCount(dice, `${rollPrefix}.inner.count`, host, 'inner'),
      outer:
        closePair || moderate.length
          ? 0
          : Math.floor(
              this.orbitCount(
                dice,
                `${rollPrefix}.outer.count`,
                host,
                'outer',
              ) / (tightPair ? 2 : 1),
            ),
    };

    const orbitCount = counts.epistellar + counts.inner + counts.outer;
    const affectedOrbitCount =
      orbitCount > 0 &&
      (host.luminosity?.id === 'III' || host.spectralType.id === 'D')
        ? Math.floor(dice.roll(`${rollPrefix}.stellarExpansion`) / 2)
        : 0;
    let orbitNumber = 0;
    const populateZone = (
      zone: Zone,
      occupants: readonly StellarCompanion[],
    ): Orbital[] | Star[] =>
      occupants.length
        ? occupants.map(({ star }) => star)
        : Array.from({ length: counts[zone] }, () => {
            orbitNumber += 1;
            return this.orbit(
              dice,
              `${rollPrefix}.${zone}.${orbitNumber.toString()}`,
              host,
              age,
              {
                zone,
                affectedByStellarEvolution: orbitNumber <= affectedOrbitCount,
              },
            );
          });

    return {
      star: host,
      orbitCount,
      zones: {
        epistellar: populateZone('epistellar', tight),
        inner: populateZone('inner', close),
        outer: populateZone('outer', moderate),
        distant:
          closePair || moderatePair
            ? null
            : this.distantSystem(dice, age, distant),
      },
    };
  }

  /** The distant companions arrive in descending mass order. */
  private distantSystem(
    dice: DiceSession,
    age: number,
    companions: readonly StellarCompanion[],
  ): PlanetarySystem | null {
    const [host, companion] = companions;
    if (!host) {
      return null;
    }
    const tightCompanions: StellarCompanion[] = companion
      ? [{ star: companion.star, orbit: 'tight' }]
      : [];
    return this.planetarySystem(dice, host.star, age, tightCompanions);
  }

  private orbitCount(
    dice: DiceSession,
    step: string,
    host: Star,
    zone: Zone,
  ): number {
    const spectralType = host.spectralType.id;
    const redMainSequence = spectralType === 'M' && host.luminosity?.id === 'V';
    if (zone === 'epistellar') {
      return stellar.epistellarEmptyTypes.includes(spectralType)
        ? 0
        : dice.roll(step, redMainSequence ? 2 : 3, 1, -1);
    }
    const lDwarf = spectralType === 'L';
    const modifier = redMainSequence || (lDwarf && zone === 'outer') ? -1 : 0;
    const divisor = lDwarf && zone === 'inner' ? 4 : 2;
    return Math.floor(dice.roll(step, 10, 1, modifier) / divisor);
  }

  private orbit(
    dice: DiceSession,
    step: string,
    host: Star,
    age: number,
    location: WorldLocation,
  ): Orbital {
    const modifier = host.spectralType.id === 'L' ? -1 : 0;
    const value = dice.roll(`${step}.contents`, 10, 1, modifier);
    const { id } = findRow('orbital contents', stellar.worldKindRoll, value);
    const kind = id as WorldKind;
    const arrangement = drawRow(
      dice,
      `${step}.arrangement`,
      contentsTables[kind]!,
    );
    const companions = this.orbitCompanions(dice, step, kind, arrangement.id);
    let ring: Ring | null = null;
    if (kind === 'jovian') {
      const row = drawRow(dice, `${step}.rings`, stellar.ringsRoll);
      ring = row.id === 'minor-ring' ? Ring.minor : Ring.complex;
    }
    const body = this.worldGenerator.generate(
      dice,
      `${step}.body`,
      host,
      age,
      kind,
      location,
    );
    const secondaryBodies = companions.map((satellite, index) =>
      this.worldGenerator.generate(
        dice,
        `${step}.secondary.${(index + 1).toString()}`,
        host,
        age,
        satellite,
        {
          ...location,
          parentKind: kind,
        },
      ),
    );

    return {
      mainBody: body,
      ring,
      satelliteCount: secondaryBodies.length,
      satellites: secondaryBodies,
    };
  }

  private orbitCompanions(
    dice: DiceSession,
    step: string,
    kind: WorldKind,
    arrangement: string,
  ): WorldKind[] {
    const rule = orbitBodies[arrangement];
    const countRule = satelliteCountRolls[kind];
    const count = countRule
      ? Math.floor(
          dice.roll(`${step}.satelliteCount`, 10, 1, countRule.modifier) /
            countRule.divisor,
        )
      : rule?.useHalfDie
        ? Math.floor(dice.roll(`${step}.secondaryCount`) / 2)
        : (rule?.count ?? 0);
    const promoted = rule?.promoted;
    const promotedCount = promoted?.count ?? 0;
    const total = Math.max(count, rule?.minimum ?? 0, promotedCount);
    return Array.from({ length: total }, (_, index) =>
      promoted && index < promotedCount
        ? (promoted.kind as WorldKind)
        : 'dwarf',
    );
  }
}
