import { SHARED_CONFIG_TOKEN } from '@forsetius/glitnir-config';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { AppModuleOptions } from '../app/types/AppModuleOptions.js';
import { Env } from '../shared/types/Env.js';

@Injectable()
export class SearchEnginePolicyMiddleware implements NestMiddleware {
  public constructor(
    @Inject(SHARED_CONFIG_TOKEN)
    private readonly appConfig: Pick<AppModuleOptions, 'env' | 'origin'>,
  ) {}

  public use(request: Request, response: Response, next: NextFunction): void {
    if (this.appConfig.env === Env.STAGE) {
      response.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    const redirectUrl = this.getCanonicalRedirectUrl(request);

    if (redirectUrl !== undefined) {
      response.redirect(HttpStatus.MOVED_PERMANENTLY, redirectUrl);
      return;
    }

    next();
  }

  private getCanonicalRedirectUrl(request: Request): string | undefined {
    if (this.appConfig.env !== Env.PROD) {
      return undefined;
    }

    const canonicalOrigin = new URL(this.appConfig.origin);
    const requestHost = request.get('host');
    const requestHostname = requestHost
      ? new URL(`http://${requestHost}`).hostname
      : undefined;
    const forwardedProtocol = request
      .get('x-forwarded-proto')
      ?.split(',', 1)[0]
      ?.trim()
      .toLowerCase();

    if (
      requestHostname?.toLowerCase() ===
        canonicalOrigin.hostname.toLowerCase() &&
      forwardedProtocol !== 'http'
    ) {
      return undefined;
    }

    return `${canonicalOrigin.origin}${request.originalUrl}`;
  }
}
