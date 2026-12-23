import * as fs from 'node:fs';
import path from 'node:path';
import {
  getE2eGlobalRegistry,
  metaFile,
  temporaryE2eDirectory,
  type ServerMeta,
} from './buildApp';

function isInsideTemporaryE2eDirectory(directory: string): boolean {
  const relativeDirectory = path.relative(temporaryE2eDirectory, directory);

  return (
    relativeDirectory !== '' &&
    !relativeDirectory.startsWith('..') &&
    !path.isAbsolute(relativeDirectory)
  );
}

function readCmsFixtureDirectory(): string | undefined {
  try {
    const rawMeta = fs.readFileSync(metaFile, 'utf-8');
    const meta = JSON.parse(rawMeta) as Partial<ServerMeta>;

    return typeof meta.cmsFixtureDirectory === 'string'
      ? meta.cmsFixtureDirectory
      : undefined;
  } catch {
    return undefined;
  }
}

export default async function globalAppTeardown(): Promise<void> {
  const e2eGlobalRegistry = getE2eGlobalRegistry();
  const cmsFixture = e2eGlobalRegistry.__randomgenE2eCmsFixture__;

  try {
    await e2eGlobalRegistry.__randomgenE2eApp__?.close();
    delete e2eGlobalRegistry.__randomgenE2eApp__;
  } finally {
    if (cmsFixture !== undefined) {
      cmsFixture.remove();
      delete e2eGlobalRegistry.__randomgenE2eCmsFixture__;
    } else {
      const cmsFixtureDirectory = readCmsFixtureDirectory();

      if (
        cmsFixtureDirectory !== undefined &&
        isInsideTemporaryE2eDirectory(cmsFixtureDirectory)
      ) {
        fs.rmSync(cmsFixtureDirectory, { recursive: true, force: true });
      }
    }

    fs.rmSync(metaFile, { force: true });
  }
}
