import { createHmac } from 'node:crypto';
import { InvalidRandomInputError, roll } from '@forsetius/glitnir-shared';
import { Injectable } from '@nestjs/common';
import { Lang } from '../../shared/types/Lang.js';

interface DiceSource {
  roll(sides: number): number;
}

const drawRange = 2 ** 48;

@Injectable()
export class AstrometricsDice implements DiceSource {
  public roll(sides: number): number {
    return roll(sides);
  }

  /** Starts an independent roll sequence at the first draw for the given seed. */
  public withSeed(seed: string): DiceSource {
    let drawIndex = 0;
    return {
      roll(sides) {
        if (!Number.isInteger(sides) || sides <= 0 || sides >= drawRange) {
          throw new InvalidRandomInputError(
            'seeded roll',
            'expected a positive integer smaller than 2^48',
          );
        }

        // Discard the incomplete range so every die face is equally likely.
        const limit = drawRange - (drawRange % sides);
        let draw: number;
        do {
          draw = createHmac('sha256', seed)
            .update(String(drawIndex++))
            .digest()
            .readUIntBE(0, 6);
        } while (draw >= limit);

        return (draw % sides) + 1;
      },
    };
  }
}

export interface DiceRoll {
  readonly step: string;
  readonly sides: number;
  readonly dice: readonly number[];
  readonly modifier: number;
  readonly value: number;
}

/** Keeps the result language and ordered roll trace for one generation. */
export class DiceSession {
  public readonly rolls: DiceRoll[] = [];

  public constructor(
    private readonly dice: DiceSource,
    public readonly lang: Lang = Lang.PL,
  ) {}

  public roll(step: string, sides = 10, count = 1, modifier = 0): number {
    const dice = Array.from({ length: count }, () => this.dice.roll(sides));
    const value = dice.reduce((sum, die) => sum + die, modifier);
    this.rolls.push({ step, sides, dice, modifier, value });
    return value;
  }
}
