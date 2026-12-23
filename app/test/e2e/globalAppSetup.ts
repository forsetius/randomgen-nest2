import * as fs from 'node:fs';
import path from 'node:path';
import {
  buildApp,
  getE2eGlobalRegistry,
  metaFile,
  temporaryE2eDirectory,
  type ServerMeta,
} from './buildApp';
import { APP_CONFIG_ENV_PREFIX, APP_ROOT } from '../../src/appConstants';
import globalAppTeardown from './globalAppTeardown';

const cmsSourceEnvironmentVariable = `${APP_CONFIG_ENV_PREFIX}CMS_SOURCE_DIR`;
const sourceCmsFixtureDirectory = path.join(
  APP_ROOT,
  'test',
  'e2e',
  'cms',
  '_fixtures',
);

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

export default async function globalAppCreate(): Promise<void> {
  fs.mkdirSync(temporaryE2eDirectory, { recursive: true });
  const cmsFixture = fs.mkdtempDisposableSync(
    path.join(temporaryE2eDirectory, 'cms-'),
  );
  const { path: cmsFixtureDirectory } = cmsFixture;
  const e2eGlobalRegistry = getE2eGlobalRegistry();
  e2eGlobalRegistry.__randomgenE2eCmsFixture__ = cmsFixture;

  try {
    copyCmsFixture(cmsFixtureDirectory);
    process.env[cmsSourceEnvironmentVariable] = path.relative(
      APP_ROOT,
      cmsFixtureDirectory,
    );
    process.env[`${APP_CONFIG_ENV_PREFIX}ASTROMETRICS_OUTPUT_DIR`] =
      path.relative(
        APP_ROOT,
        path.join(cmsFixtureDirectory, 'astrometrics-pages'),
      );
    process.env[`${APP_CONFIG_ENV_PREFIX}CMS_IMAGE_DATA_DIR`] = path.join(
      cmsFixtureDirectory,
      'image-data',
    );

    const app = await buildApp();
    e2eGlobalRegistry.__randomgenE2eApp__ = app;

    await app.init();
    await app.listen(0);
    const url = await app.getUrl();

    const meta: ServerMeta = {
      port: Number(new URL(url).port),
      cmsFixtureDirectory,
      fileVersion: 1,
    };

    fs.writeFileSync(metaFile, JSON.stringify(meta), { encoding: 'utf-8' });
  } catch (error) {
    try {
      await globalAppTeardown();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        'E2E setup failed and cleanup did not complete',
      );
    }

    throw error;
  }
}
