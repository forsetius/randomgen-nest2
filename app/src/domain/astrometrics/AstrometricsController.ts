import { ParsedArgs, ZodSchema } from '@forsetius/glitnir-validation';
import { Controller, Get, Header, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AstrometricsViewService } from './views/AstrometricsViewService.js';
import {
  type AstrometricsRequestDto,
  AstrometricsRequestSchema,
  type StellarSystemRequestDto,
  StellarSystemRequestSchema,
} from './dto/AstrometricsRequestDto.js';
import { ExoplanetGenerator } from './generators/ExoplanetGenerator.js';
import { SystemGenerator } from './generators/SystemGenerator.js';
import type { StellarSystem } from './types/StellarSystem.js';

@Controller('astro')
@ZodSchema({ query: AstrometricsRequestSchema })
export class AstrometricsController {
  public constructor(
    private readonly exoplanets: ExoplanetGenerator,
    private readonly systems: SystemGenerator,
    private readonly views: AstrometricsViewService,
  ) {}

  @Get('exoplanet')
  @Header('Cache-Control', 'no-store')
  public generateExoplanet(
    @ParsedArgs() { lang, format }: AstrometricsRequestDto,
    @Res({ passthrough: true }) response: Response,
  ): ReturnType<ExoplanetGenerator['generate']> | Promise<string> {
    const result = this.exoplanets.generate(lang);
    if (format === 'json') {
      return result;
    }
    response.type('html');
    return this.views.renderExoplanet(result, lang);
  }

  @Get('system')
  @Header('Cache-Control', 'no-store')
  @ZodSchema({ query: StellarSystemRequestSchema })
  public generateSystem(
    @ParsedArgs() { lang, format, seed }: StellarSystemRequestDto,
    @Res({ passthrough: true }) response: Response,
  ): StellarSystem | Promise<string> {
    const result = this.systems.generate(lang, seed);
    if (format === 'json') {
      return result;
    }
    response.type('html');
    return this.views.renderSystem(result, lang);
  }
}
