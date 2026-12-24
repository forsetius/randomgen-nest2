import { Test } from '@nestjs/testing';
import { AstrometricsDice } from '../../../src/domain/astrometrics/AstrometricsDice.js';
import { ExoplanetGenerator } from '../../../src/domain/astrometrics/generators/ExoplanetGenerator.js';

describe('Nest decorator metadata', () => {
  it('injects the dice service from the generator constructor type', async () => {
    const testingModule = await Test.createTestingModule({
      providers: [AstrometricsDice, ExoplanetGenerator],
    }).compile();

    try {
      const dice = testingModule.get(AstrometricsDice);
      const roll = vi.spyOn(dice, 'roll').mockReturnValue(1);
      const generator = testingModule.get(ExoplanetGenerator);

      expect(generator.generate().classification.length).toBeGreaterThan(0);
      expect(roll).toHaveBeenCalled();
    } finally {
      await testingModule.close();
    }
  });
});
