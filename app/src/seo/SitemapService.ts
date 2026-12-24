import * as fs from 'node:fs/promises';
import path from 'node:path';
import {
  CmsMdConfigContract,
  type CmsMdConfig,
} from '@forsetius/glitnir-cms-md';
import { SHARED_CONFIG_TOKEN } from '@forsetius/glitnir-config';
import { Inject, Injectable } from '@nestjs/common';
import type { AppModuleOptions } from '../app/types/AppModuleOptions.js';
import { CMS_PUBLIC_ROUTE_PREFIX } from '../appConstants.js';
import { CmsModuleConfigContract } from '../cms/CmsModuleConfigContract.js';
import type { CmsModuleOptions } from '../cms/types/CmsModuleOptions.js';
import { Env } from '../shared/types/Env.js';

const ROBOTS_META_PATTERN =
  /<meta\s+name=["']robots["']\s+content=["'](?<directives>[^"']+)["']\s*\/?>/iu;

@Injectable()
export class SitemapService {
  public constructor(
    @Inject(SHARED_CONFIG_TOKEN)
    private readonly appConfig: Pick<
      AppModuleOptions,
      'env' | 'langs' | 'origin'
    >,
    @Inject(CmsMdConfigContract.token)
    private readonly cmsMdConfig: Pick<
      CmsMdConfig,
      'defaultNamespace' | 'namespaces'
    >,
    @Inject(CmsModuleConfigContract.token)
    private readonly cmsConfig: Pick<CmsModuleOptions, 'legacyRedirects'>,
  ) {}

  public async createXml(): Promise<string> {
    const pageUrls =
      this.appConfig.env === Env.STAGE
        ? []
        : (
            await Promise.all(
              this.appConfig.langs.supported.map(
                async (language) => await this.getIndexablePageUrls(language),
              ),
            )
          )
            .flat()
            .sort();

    const entries = pageUrls
      .map((pageUrl) => `  <url><loc>${this.escapeXml(pageUrl)}</loc></url>`)
      .join('\n');

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/types/sitemap/0.9">',
      entries,
      '</urlset>',
      '',
    ].join('\n');
  }

  private async getIndexablePageUrls(language: string): Promise<string[]> {
    const { defaultNamespace, namespaces } = this.cmsMdConfig;
    const languageOutputDirectory = path.join(
      namespaces[defaultNamespace]!.paths.outputDir,
      language,
    );
    const directoryEntries = await fs.readdir(languageOutputDirectory, {
      withFileTypes: true,
    });

    const pageUrls = await Promise.all(
      directoryEntries
        .filter(
          (directoryEntry) =>
            directoryEntry.isFile() && directoryEntry.name.endsWith('.html'),
        )
        .map(async (directoryEntry) => {
          const publicPath = `${CMS_PUBLIC_ROUTE_PREFIX}/${language}/${directoryEntry.name}`;

          if (this.isLegacyRedirect(publicPath)) {
            return undefined;
          }

          const html = await fs.readFile(
            path.join(languageOutputDirectory, directoryEntry.name),
            'utf8',
          );

          if (!this.isIndexable(html)) {
            return undefined;
          }

          return new URL(publicPath, this.appConfig.origin).toString();
        }),
    );

    return pageUrls.filter((pageUrl) => pageUrl !== undefined);
  }

  private isLegacyRedirect(publicPath: string): boolean {
    return this.cmsConfig.legacyRedirects.some((legacyRedirect) =>
      publicPath.startsWith(legacyRedirect.sourcePathPrefix),
    );
  }

  private isIndexable(html: string): boolean {
    const directives = ROBOTS_META_PATTERN.exec(html)?.groups?.['directives'];

    return (
      directives
        ?.split(',')
        .map((directive) => directive.trim().toLowerCase())
        .includes('index') ?? false
    );
  }

  private escapeXml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;');
  }
}
