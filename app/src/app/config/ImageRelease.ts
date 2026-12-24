import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { APP_CONFIG_ENV_PREFIX, APP_ROOT } from '../../appConstants.js';
import { Env } from '../../shared/types/Env.js';

export const imageReleaseDirectory = path.join(APP_ROOT, '.cms-images');
export const imageReleaseMetadataFile = 'release.json';

export const ImageReleaseMetadataSchema = z.strictObject({
  releaseId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/u),
  encoderRevision: z.string().trim().min(1),
});

export async function configureImageReleaseRuntime(): Promise<void> {
  const environment = process.env[`${APP_CONFIG_ENV_PREFIX}ENV`];
  if (environment !== Env.STAGE && environment !== Env.PROD) {
    return;
  }

  const metadata = ImageReleaseMetadataSchema.parse(
    JSON.parse(
      await fs.readFile(
        path.join(imageReleaseDirectory, imageReleaseMetadataFile),
        'utf8',
      ),
    ),
  );
  // Glitnir serves variants through Express sendFile, which ignores hidden path segments.
  const runtimeDirectory = path.join('runtime', environment);
  const dataDirectory = path.resolve(APP_ROOT, runtimeDirectory, 'images');
  const pagesDirectory = path.join(runtimeDirectory, 'pages');
  const astroDirectory = path.join(runtimeDirectory, 'astro');
  await Promise.all([
    initializeImageData(dataDirectory),
    fs.mkdir(path.resolve(APP_ROOT, pagesDirectory), { recursive: true }),
    fs.mkdir(path.resolve(APP_ROOT, astroDirectory), { recursive: true }),
  ]);

  Object.assign(process.env, {
    [`${APP_CONFIG_ENV_PREFIX}CMS_IMAGE_DATA_DIR`]: dataDirectory,
    [`${APP_CONFIG_ENV_PREFIX}CMS_IMAGE_MODE`]: 'prepared',
    [`${APP_CONFIG_ENV_PREFIX}CMS_IMAGE_RELEASE_ID`]: metadata.releaseId,
    [`${APP_CONFIG_ENV_PREFIX}CMS_IMAGE_ENCODER_REVISION`]:
      metadata.encoderRevision,
    [`${APP_CONFIG_ENV_PREFIX}CMS_OUTPUT_DIR`]: pagesDirectory,
    [`${APP_CONFIG_ENV_PREFIX}ASTROMETRICS_OUTPUT_DIR`]: astroDirectory,
  });
}

async function initializeImageData(destination: string): Promise<void> {
  if (await hasDirectory(destination)) {
    return;
  }

  await fs.mkdir(path.dirname(destination), { recursive: true });
  const temporaryDirectory = await fs.mkdtemp(`${destination}-`);
  try {
    await fs.cp(imageReleaseDirectory, temporaryDirectory, { recursive: true });
    try {
      await fs.rename(temporaryDirectory, destination);
    } catch (error) {
      // A concurrent startup may have already installed a complete copy.
      if (!(await hasDirectory(destination))) {
        throw error;
      }
    }
  } finally {
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
  }
}

async function hasDirectory(directory: string): Promise<boolean> {
  try {
    return (await fs.stat(directory)).isDirectory();
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}
