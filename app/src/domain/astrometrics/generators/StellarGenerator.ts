import { Injectable } from '@nestjs/common';
import type { DiceSession } from '../AstrometricsDice';
import stellar from '../dictionaries/stellar-systems.json';
import { describeEntry, drawRow, findRow, toDescription } from '../RollTable';
import { rollStellarMass } from '../StellarMass';
import type { Star } from '../types/Star';

interface StellarPhase {
  readonly min: number;
  readonly max: number;
  readonly outcomes: readonly {
    readonly min: number;
    readonly max: number;
    readonly spectralType: string;
    readonly luminosity?: string;
  }[];
}

const evolution: Readonly<Record<string, readonly StellarPhase[]>> =
  stellar.evolution;
const spectralChoices: Readonly<Record<string, readonly string[]>> =
  stellar.spectralChoices;

export interface StellarCompanion {
  readonly star: Star;
  readonly orbit: keyof typeof stellar.companionOrbits;
}

type StellarCandidate = Omit<Star, 'id' | 'role' | 'mass'>;

@Injectable()
export class StellarGenerator {
  /**
   * Evolves the spectral candidates at a shared age before ranking their current masses.
   * Companion orbit slots are assigned in roll order after the mass ranking.
   */
  public generate(dice: DiceSession) {
    const multiplicity = describeEntry(
      'star count',
      stellar.starCount,
      drawRow(dice, 'stellar.starCount', stellar.starCountRoll).id,
      dice.lang,
    );
    const primaryRoll = dice.roll('stellar.primary.spectralClass', 100);
    const primaryType = this.spectralType(dice, 'stellar.primary', primaryRoll);
    const ageBillionYears = this.age(dice, primaryType, multiplicity.count - 1);
    const referenceStar = this.star(
      dice,
      'primary',
      primaryType,
      ageBillionYears,
    );
    const companionCandidates = Array.from(
      { length: multiplicity.count - 1 },
      (_, index) => {
        const id = `companion-${(index + 1).toString()}`;
        const step = `stellar.${id}`;
        const spectralRoll = dice.roll(
          `${step}.spectralClass`,
          10,
          2,
          primaryRoll,
        );
        const spectralType = this.spectralType(dice, step, spectralRoll);
        const orbit = drawRow(
          dice,
          `${step}.orbit`,
          stellar.companionOrbitRoll,
        );
        return {
          star: this.star(dice, id, spectralType, ageBillionYears),
          orbit: orbit.id as StellarCompanion['orbit'],
        };
      },
    );

    const rankedStars = [
      referenceStar,
      ...companionCandidates.map(({ star }) => star),
    ]
      .map((star, index) => ({
        ...star,
        mass: rollStellarMass(
          dice,
          `stellar.mass.${(index + 1).toString()}`,
          star.spectralType.id,
          star.luminosity?.id ?? null,
        ),
      }))
      .sort((first, second) => second.mass - first.mass);

    const primary: Star = {
      ...rankedStars[0]!,
      id: 'primary',
      role: 'primary',
    };
    const companions = companionCandidates.map(
      ({ orbit }, index): StellarCompanion => ({
        orbit,
        star: {
          ...rankedStars[index + 1]!,
          id: `companion-${(index + 1).toString()}`,
          role: 'companion',
        },
      }),
    );
    return { multiplicity, ageBillionYears, primary, companions };
  }

  private spectralType(dice: DiceSession, step: string, value: number): string {
    // Companion modifiers can exceed the last percentile. Retain the adjusted roll in the trace.
    const { id } = findRow(
      'spectral class',
      stellar.spectralRoll,
      Math.min(100, value),
    );
    const choices = spectralChoices[id];
    return choices
      ? choices[dice.roll(`${step}.spectralType`, choices.length) - 1]!
      : id;
  }

  private age(
    dice: DiceSession,
    primaryType: string,
    companions: number,
  ): number {
    const ageRoll = dice.roll('stellar.age');
    if (stellar.ages.hot.includes(primaryType)) {
      return ageRoll / 2;
    }
    if (primaryType === 'M') {
      return Math.min(ageRoll + companions * 2, stellar.ages.maximum);
    }
    if (stellar.ages.variable.includes(primaryType)) {
      return ageRoll;
    }
    const ageModifier = stellar.ages.solar.includes(primaryType) ? 3 : 5;
    return Math.min(ageRoll + ageModifier, stellar.ages.maximum);
  }

  private star(
    dice: DiceSession,
    id: string,
    progenitorType: string,
    age: number,
  ): StellarCandidate {
    const phases = evolution[progenitorType];
    // Integer-billion-year bands include half-step ages up to the next band.
    const outcomes = phases
      ? findRow('stellar evolution', phases, Math.floor(age)).outcomes
      : undefined;
    const final =
      outcomes &&
      (outcomes.length === 1
        ? outcomes[0]
        : drawRow(dice, `stellar.${id}.evolution`, outcomes));

    return {
      spectralType: toDescription(
        describeEntry(
          'spectral type',
          stellar.spectralTypes,
          final?.spectralType ?? progenitorType,
          dice.lang,
        ),
      ),
      luminosity: final?.luminosity
        ? describeEntry(
            'luminosity',
            stellar.luminosity,
            final.luminosity,
            dice.lang,
          )
        : null,
    };
  }
}
