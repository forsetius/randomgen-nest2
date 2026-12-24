import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppConfigModule } from '@forsetius/glitnir-config';
import { SecurityModule } from '@forsetius/glitnir-security';
import { ValidationModule } from '@forsetius/glitnir-validation';
import { AppController } from './AppController.js';
import { AppService } from './services/AppService.js';
import { AstrometricsModule } from '../domain/astrometrics/AstrometricsModule.js';
import { TechnobabbleModule } from '../domain/technobabble/TechnobabbleModule.js';
import { CmsModule } from '../cms/CmsModule.js';
import { SeoModule } from '../seo/SeoModule.js';
import { NotFoundFilter } from '../shared/filters/NotFoundFilter.js';
import { configBindings } from './ConfigBindings.js';

@Module({
  imports: [
    AppConfigModule.forRoot(configBindings),
    ValidationModule,
    SecurityModule,
    CmsModule,
    SeoModule,
    AstrometricsModule,
    TechnobabbleModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_FILTER, useClass: NotFoundFilter }],
})
export class AppModule {}
