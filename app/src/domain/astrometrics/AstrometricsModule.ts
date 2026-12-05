import { Module } from '@nestjs/common';
import { AstrometricsController } from './AstrometricsController';
import { AstrometricsDice } from './AstrometricsDice';
import { ExoplanetGenerator } from './generators/ExoplanetGenerator';
import { StellarGenerator } from './generators/StellarGenerator';
import { SystemGenerator } from './generators/SystemGenerator';
import { WorldGenerator } from './generators/WorldGenerator';

@Module({
  controllers: [AstrometricsController],
  providers: [
    AstrometricsDice,
    ExoplanetGenerator,
    StellarGenerator,
    SystemGenerator,
    WorldGenerator,
  ],
})
export class AstrometricsModule {}
