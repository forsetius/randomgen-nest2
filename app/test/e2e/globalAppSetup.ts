import * as fs from 'node:fs';
import path from 'node:path';
import type { TestProject } from 'vitest/node';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { buildApp } from './buildApp.js';
import { APP_CONFIG_ENV_PREFIX, APP_ROOT } from '../../src/appConstants.js';

const cmsSourceEnvironmentVariable = `${APP_CONFIG_ENV_PREFIX}CMS_SOURCE_DIR`;
const sourceCmsFixtureDirectory = path.join(
  APP_ROOT,
  'test',
  'e2e',
  'cms',
  '_fixtures',
);
const temporaryE2eDirectory = path.join(APP_ROOT, 'test', 'e2e', '.tmp');

function shouldCopyCmsFixturePath(sourcePath: string): boolean {
  const relativeSourcePath = path.relative(
    sourceCmsFixtureDirectory,
    sourcePath,
  );
  const pagesDirectory = path.join('static', 'pages');

  return (
    relativeSourcePath !== pagesDirectory &&
    !relativeSourcePath.startsWith(`${pagesDirectory}${path.sep}`)
  );
}

function copyCmsFixture(cmsFixtureDirectory: string): void {
  fs.cpSync(sourceCmsFixtureDirectory, cmsFixtureDirectory, {
    recursive: true,
    filter: shouldCopyCmsFixturePath,
  });
  fs.mkdirSync(path.join(cmsFixtureDirectory, 'static', 'pages'), {
    recursive: true,
  });
  fs.mkdirSync(path.join(cmsFixtureDirectory, 'astrometrics-pages'));
}

export default async function globalAppSetup(
  project: TestProject,
): Promise<() => Promise<void>> {
  fs.mkdirSync(temporaryE2eDirectory, { recursive: true });
  const cmsFixture = fs.mkdtempDisposableSync(
    path.join(temporaryE2eDirectory, 'cms-'),
  );
  const { path: cmsFixtureDirectory } = cmsFixture;
  const environment = {
    [cmsSourceEnvironmentVariable]: path.relative(
      APP_ROOT,
      cmsFixtureDirectory,
    ),
    [`${APP_CONFIG_ENV_PREFIX}ASTROMETRICS_OUTPUT_DIR`]: path.relative(
      APP_ROOT,
      path.join(cmsFixtureDirectory, 'astrometrics-pages'),
    ),
    [`${APP_CONFIG_ENV_PREFIX}CMS_IMAGE_DATA_DIR`]: path.join(
      cmsFixtureDirectory,
      'image-data',
    ),
  };
  const previousEnvironment = Object.entries(process.env).filter(([name]) =>
    Object.hasOwn(environment, name),
  );
  let app: NestExpressApplication | undefined;
  const teardown = async (): Promise<void> => {
    try {
      await app?.close();
    } finally {
      cmsFixture.remove();
    }
  };

  try {
    copyCmsFixture(cmsFixtureDirectory);
    Object.assign(process.env, environment);

    app = await buildApp();
    await app.init();
    await app.listen(0, '127.0.0.1');
    project.provide('e2eBaseUrl', await app.getUrl());

    return teardown;
  } catch (error) {
    try {
      await teardown();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        'E2E setup failed and cleanup did not complete',
      );
    }

    throw error;
  } finally {
    for (const name of Object.keys(environment)) {
      Reflect.deleteProperty(process.env, name);
    }
    Object.assign(process.env, Object.fromEntries(previousEnvironment));
  }
}
