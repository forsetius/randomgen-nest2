import { Settings as LuxonSettings } from 'luxon';
import { SHARED_CONFIG_TOKEN } from '@forsetius/glitnir-config';
import { stringifyError } from '@forsetius/glitnir-shared';
import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { configureImageReleaseRuntime } from './app/config/ImageRelease';
import type { AppModuleOptions } from './app/types/AppModuleOptions';

async function bootstrap(): Promise<void> {
  LuxonSettings.throwOnInvalid = true;

  try {
    await configureImageReleaseRuntime();
    const { AppModule } = await import('./app/AppModule.js');
    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    app.enableVersioning({ type: VersioningType.URI, prefix: false });
    app.enableShutdownHooks();
    await app.init();
    const port = app.get<AppModuleOptions>(SHARED_CONFIG_TOKEN).port;

    await app.listen(port);
  } catch (error) {
    console.error(
      'Error while starting the application:',
      stringifyError(error),
    );

    process.exit(1);
  }
}

void bootstrap();
