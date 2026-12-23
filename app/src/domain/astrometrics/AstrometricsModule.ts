import { Module } from '@nestjs/common';
import { TemplatingModule } from '@forsetius/glitnir-templating';
import { AstrometricsController } from './AstrometricsController';
import { AstrometricsDice } from './AstrometricsDice';
import { ExoplanetGenerator } from './generators/ExoplanetGenerator';
import { StellarGenerator } from './generators/StellarGenerator';
import { SystemGenerator } from './generators/SystemGenerator';
import { WorldGenerator } from './generators/WorldGenerator';
import { AstrometricsViewService } from './views/AstrometricsViewService';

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
