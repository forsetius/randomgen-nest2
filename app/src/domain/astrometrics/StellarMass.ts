import type { DiceSession } from './AstrometricsDice.js';
import stellarMasses from './dictionaries/stellar-masses.json' with { type: 'json' };
import { AstrometricsTableError } from './RollTable.js';

interface StellarMassProfile {
  readonly min: number;
  readonly mean: number;
  readonly max: number;
}

const profiles: Readonly<Record<string, StellarMassProfile>> = stellarMasses;
const quantileSteps = 1_000_000;
const massPrecision = 1_000;

/**
 * Rolls the present-day mass in solar masses for an evolved stellar classification.
 * The two triangular halves are weighted to preserve the profile mean, even when
 * the bounds are asymmetric. See dictionaries/stellar-mass-sources.md.
 */
export function rollStellarMass(
  dice: DiceSession,
  step: string,
  spectralType: string,
  luminosity: string | null,
): number {
  const classification = luminosity
    ? `${spectralType}-${luminosity}`
    : spectralType;
  const profile = profiles[classification];
  if (!profile || !Object.hasOwn(profiles, classification)) {
    throw new AstrometricsTableError('stellar mass', classification);
  }

  const quantile = (dice.roll(step, quantileSteps + 1) - 1) / quantileSteps;
  const { min, mean, max } = profile;
  const lowerSpan = mean - min;
  const upperSpan = max - mean;
  const lowerProbability = upperSpan / (max - min);
  const mass =
    quantile < lowerProbability
      ? min + lowerSpan * Math.sqrt(quantile / lowerProbability)
      : mean +
        upperSpan * (1 - Math.sqrt((1 - quantile) / (1 - lowerProbability)));

  return Math.round(mass * massPrecision) / massPrecision;
}
