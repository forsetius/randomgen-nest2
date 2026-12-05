import { roll } from '@forsetius/glitnir-shared';
import { Injectable } from '@nestjs/common';
import { Lang } from '../../shared/types/Lang';

@Injectable()
export class AstrometricsDice {
  public roll(sides: number): number {
    return roll(sides);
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
    private readonly dice: AstrometricsDice,
    public readonly lang: Lang = Lang.PL,
  ) {}

  public roll(step: string, sides = 10, count = 1, modifier = 0): number {
    const dice = Array.from({ length: count }, () => this.dice.roll(sides));
    const value = dice.reduce((sum, die) => sum + die, modifier);
    this.rolls.push({ step, sides, dice, modifier, value });
    return value;
  }
}
