import { ParsedArgs, ZodSchema } from '@forsetius/glitnir-validation';
import { Controller, Get } from '@nestjs/common';
import {
  type AstrometricsRequestDto,
  AstrometricsRequestSchema,
} from './dto/AstrometricsRequestDto';
import { ExoplanetGenerator } from './generators/ExoplanetGenerator';
import { SystemGenerator } from './generators/SystemGenerator';
import type { StellarSystem } from './types/StellarSystem';

@Controller('astro')
@ZodSchema({ query: AstrometricsRequestSchema })
export class AstrometricsController {
  public constructor(
    private readonly exoplanets: ExoplanetGenerator,
    private readonly systems: SystemGenerator,
  ) {}

  @Get('exoplanet')
  public generateExoplanet(
    @ParsedArgs() { lang }: AstrometricsRequestDto,
  ): ReturnType<ExoplanetGenerator['generate']> {
    return this.exoplanets.generate(lang);
  }

  @Get('system')
  public generateSystem(
    @ParsedArgs() { lang }: AstrometricsRequestDto,
  ): StellarSystem {
    return this.systems.generate(lang);
  }
}
