import {
  AstrometricsDice,
  DiceSession,
} from '../../../../src/domain/astrometrics/AstrometricsDice.js';
import stellarMasses from '../../../../src/domain/astrometrics/dictionaries/stellar-masses.json' with { type: 'json' };
import stellarSystems from '../../../../src/domain/astrometrics/dictionaries/stellar-systems.json' with { type: 'json' };
import { rollStellarMass } from '../../../../src/domain/astrometrics/StellarMass.js';

describe('stellar mass', () => {
  it('covers exactly the classifications produced by stellar evolution', () => {
    const classes = new Set(
      Object.keys(stellarSystems.spectralTypes).filter(
        (spectralType) =>
          !Object.hasOwn(stellarSystems.evolution, spectralType),
      ),
    );
    for (const phases of Object.values(stellarSystems.evolution)) {
      for (const { outcomes } of phases) {
        for (const outcome of outcomes) {
          classes.add(
            'luminosity' in outcome
              ? `${outcome.spectralType}-${outcome.luminosity}`
              : outcome.spectralType,
          );
        }
      }
    }

    expect(new Set(Object.keys(stellarMasses))).toEqual(classes);
  });

  it.each(Object.entries(stellarMasses))(
    'samples %s within its bounds and centers near its configured mean',
    (classification, { min, mean, max }) => {
      const dash = classification.lastIndexOf('-');
      const hasLuminosity = dash >= 0 && classification !== 'black-hole';
      const spectralType = hasLuminosity
        ? classification.slice(0, dash)
        : classification;
      const luminosity = hasLuminosity ? classification.slice(dash + 1) : null;
      const dice = new AstrometricsDice();
      const session = new DiceSession(dice);
      const die = vi.spyOn(dice, 'roll');
      const sample = () =>
        rollStellarMass(session, 'mass', spectralType, luminosity);

      expect(min).toBeGreaterThan(0);
      expect(min).toBeLessThan(mean);
      expect(mean).toBeLessThan(max);

      die.mockReturnValueOnce(1).mockImplementationOnce((sides) => sides);
      expect(sample()).toBe(min);
      expect(sample()).toBe(max);

      const count = 1_000;
      let index = 0;
      die.mockImplementation(
        (sides) => 1 + Math.round(((index++ + 0.5) * (sides - 1)) / count),
      );
      const average = Array.from({ length: count }, sample).reduce(
        (sum, mass) => sum + mass / count,
        0,
      );
      expect(average).toBeCloseTo(mean, 2);
    },
  );
});
