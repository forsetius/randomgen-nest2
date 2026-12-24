import { Module } from '@nestjs/common';
import { TemplatingModule } from '@forsetius/glitnir-templating';
import { AstrometricsController } from './AstrometricsController.js';
import { AstrometricsDice } from './AstrometricsDice.js';
import { ExoplanetGenerator } from './generators/ExoplanetGenerator.js';
import { StellarGenerator } from './generators/StellarGenerator.js';
import { SystemGenerator } from './generators/SystemGenerator.js';
import { WorldGenerator } from './generators/WorldGenerator.js';
import { AstrometricsViewService } from './views/AstrometricsViewService.js';

@Module({
  imports: [TemplatingModule],
  controllers: [AstrometricsController],
  providers: [
    AstrometricsDice,
    ExoplanetGenerator,
    StellarGenerator,
    SystemGenerator,
    WorldGenerator,
    AstrometricsViewService,
  ],
})
export class AstrometricsModule {}
