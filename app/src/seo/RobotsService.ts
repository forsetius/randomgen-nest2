import { SHARED_CONFIG_TOKEN } from '@forsetius/glitnir-config';
import { Inject, Injectable } from '@nestjs/common';
import type { AppModuleOptions } from '../app/types/AppModuleOptions.js';
import { Env } from '../shared/types/Env.js';

@Injectable()
export class RobotsService {
  public constructor(
    @Inject(SHARED_CONFIG_TOKEN)
    private readonly appConfig: Pick<AppModuleOptions, 'env' | 'origin'>,
  ) {}

  public createText(): string {
    if (this.appConfig.env !== Env.PROD) {
      return ['User-agent: *', 'Disallow: /', ''].join('\n');
    }

    return [
      'User-agent: *',
      'Allow: /',
      `Sitemap: ${this.appConfig.origin}/sitemap.xml`,
      '',
    ].join('\n');
  }
}
