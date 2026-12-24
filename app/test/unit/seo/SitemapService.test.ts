import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { CmsMdConfig } from '@forsetius/glitnir-cms-md';
import { SitemapService } from '../../../src/seo/SitemapService.js';
import { Lang } from '../../../src/shared/types/Lang.js';
import { Env } from '../../../src/shared/types/Env.js';

describe('SitemapService', () => {
  let outputDirectory: string;

  beforeEach(async () => {
    outputDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'sitemap-test-'));
    await Promise.all(
      [Lang.EN, Lang.PL].map(async (language) => {
        await fs.mkdir(path.join(outputDirectory, language));
      }),
    );
  });

  afterEach(async () => {
    await fs.rm(outputDirectory, { recursive: true, force: true });
  });

  test('lists only indexable HTML pages that do not redirect', async () => {
    await Promise.all([
      writePage(outputDirectory, Lang.EN, 'index.html', 'index,follow'),
      writePage(outputDirectory, Lang.EN, 'search.html', 'noindex,follow'),
      writePage(outputDirectory, Lang.PL, 'index.html', 'index,follow'),
      writePage(outputDirectory, Lang.PL, 'legacy.html', 'index,follow'),
      fs.writeFile(path.join(outputDirectory, Lang.EN, 'rss.xml'), '<rss />'),
    ]);

    const service = new SitemapService(
      {
        env: Env.PROD,
        origin: 'https://forseti.pl',
        langs: {
          supported: [Lang.EN, Lang.PL],
          default: Lang.PL,
          charset: 'utf-8',
        },
      },
      createCmsConfig(outputDirectory),
      {
        legacyRedirects: [
          {
            sourcePathPrefix: '/pages/pl/legacy',
            targetOrigin: 'https://example.com',
            statusCode: 301,
          },
        ],
      },
    );

    await expect(service.createXml()).resolves.toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/types/sitemap/0.9">',
        '  <url><loc>https://forseti.pl/pages/en/index.html</loc></url>',
        '  <url><loc>https://forseti.pl/pages/pl/index.html</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    );
  });

  test('omits pages without an explicit index directive', async () => {
    await Promise.all([
      fs.writeFile(
        path.join(outputDirectory, Lang.EN, 'missing-meta.html'),
        '<html></html>',
      ),
      writePage(outputDirectory, Lang.PL, 'index.html', 'index,follow'),
    ]);

    const service = new SitemapService(
      {
        env: Env.PROD,
        origin: 'https://forseti.pl',
        langs: {
          supported: [Lang.EN, Lang.PL],
          default: Lang.PL,
          charset: 'utf-8',
        },
      },
      createCmsConfig(outputDirectory),
      { legacyRedirects: [] },
    );

    const sitemap = await service.createXml();

    expect(sitemap).not.toContain('missing-meta.html');
    expect(sitemap).toContain('https://forseti.pl/pages/pl/index.html');
  });

  test('does not publish staging URLs', async () => {
    await writePage(outputDirectory, Lang.PL, 'index.html', 'index,follow');

    const service = new SitemapService(
      {
        env: Env.STAGE,
        origin: 'https://stage.forseti.pl',
        langs: {
          supported: [Lang.EN, Lang.PL],
          default: Lang.PL,
          charset: 'utf-8',
        },
      },
      createCmsConfig(outputDirectory),
      { legacyRedirects: [] },
    );

    const sitemap = await service.createXml();

    expect(sitemap).not.toContain('<loc>');
    expect(sitemap).not.toContain('stage.forseti.pl');
  });
});

function createCmsConfig(
  outputDirectory: string,
): Pick<CmsMdConfig, 'defaultNamespace' | 'namespaces'> {
  return {
    defaultNamespace: 'pages',
    namespaces: {
      pages: {
        paths: {
          sourceDirs: [outputDirectory],
          outputDir: outputDirectory,
          mediaDir: outputDirectory,
          uiDir: outputDirectory,
        },
      },
    },
  };
}

async function writePage(
  outputDirectory: string,
  language: string,
  filename: string,
  robots: string,
): Promise<void> {
  await fs.writeFile(
    path.join(outputDirectory, language, filename),
    `<html><head><meta name="robots" content="${robots}"></head></html>`,
  );
}
