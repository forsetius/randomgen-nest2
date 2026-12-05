import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppConfigModule } from '@forsetius/glitnir-config';
import { SecurityModule } from '@forsetius/glitnir-security';
import { ValidationModule } from '@forsetius/glitnir-validation';
import { AppController } from './AppController';
import { AppService } from './services/AppService';
import { AstrometricsModule } from '../domain/astrometrics/AstrometricsModule';
import { TechnobabbleModule } from '../domain/technobabble/TechnobabbleModule';
import { CmsModule } from '../cms/CmsModule';
import { SeoModule } from '../seo/SeoModule';
import { NotFoundFilter } from '../shared/filters/NotFoundFilter';
import { configBindings } from './ConfigBindings';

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
