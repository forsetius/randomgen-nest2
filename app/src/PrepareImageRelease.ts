import fs from 'node:fs/promises';
import path from 'node:path';
import { CmsMdConfigContract, CmsMdModule } from '@forsetius/glitnir-cms-md';
import type { CmsMdConfig } from '@forsetius/glitnir-cms-md';
import type { NestApplicationOptions } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/AppModule.js';
import {
  imageReleaseDirectory,
  imageReleaseMetadataFile,
  ImageReleaseMetadataSchema,
} from './app/config/ImageRelease.js';

class ImageReleaseConfigError extends Error {
  public constructor(public readonly dataDirectory: string | undefined) {
    super(
      `Configure CMS image preparation storage outside ${imageReleaseDirectory} (received ${dataDirectory ?? 'no directory'})`,
    );
  }
}

async function prepareImageRelease(): Promise<void> {
  const options: Pick<NestApplicationOptions, 'logger'> = {
    logger: ['error', 'warn'],
  };
  const app = await NestFactory.create(AppModule, options);
  try {
    const { imageVariants, namespaces } = app.get<CmsMdConfig>(
      CmsMdConfigContract.token,
    );
    if (!imageVariants || imageVariants.dataDir === imageReleaseDirectory) {
      throw new ImageReleaseConfigError(imageVariants?.dataDir);
    }

    await Promise.all(
      Object.values(namespaces).map(({ paths }) =>
        fs.mkdir(paths.outputDir, { recursive: true }),
      ),
    );
    const cms = app.get(CmsMdModule);
    const startTime = performance.now();
    const preparation = await cms.prepareImageVariants();
    const files = await cms.getImageReleaseFiles();
    const destination = await fs.mkdtemp(`${imageReleaseDirectory}-`);
    try {
      for (const relativePath of files) {
        const target = path.join(destination, relativePath);
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.copyFile(
          path.join(imageVariants.dataDir, relativePath),
          target,
        );
      }

      const metadata = ImageReleaseMetadataSchema.parse({
        releaseId: imageVariants.releaseId,
        encoderRevision: imageVariants.encoderRevision,
      });
      await fs.writeFile(
        path.join(destination, imageReleaseMetadataFile),
        JSON.stringify(metadata),
      );
      await fs.rm(imageReleaseDirectory, { recursive: true, force: true });
      await fs.rename(destination, imageReleaseDirectory);
    } finally {
      await fs.rm(destination, { recursive: true, force: true });
    }

    console.log(
      JSON.stringify({
        ...preparation,
        files: files.length,
        elapsedSeconds: Number(
          ((performance.now() - startTime) / 1000).toFixed(2),
        ),
      }),
    );
  } finally {
    await app.close();
  }
}

void prepareImageRelease().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
