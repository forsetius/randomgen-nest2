import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { Mock } from 'vitest';
import { LegacyCmsRedirectMiddleware } from '../../../src/cms/middleware/LegacyCmsRedirectMiddleware.js';
import type { CmsModuleOptions } from '../../../src/cms/types/CmsModuleOptions.js';

function createMiddleware(
  config: Pick<CmsModuleOptions, 'legacyRedirects'>,
): LegacyCmsRedirectMiddleware {
  return new LegacyCmsRedirectMiddleware(config);
}

function createRequest(
  path: string,
  originalUrl: string = path,
  method = 'GET',
): Request {
  return Object.assign(Object.create(express.request) as Request, {
    method,
    url: path,
    originalUrl,
  });
}

interface ResponseDouble {
  readonly response: Response;
  readonly redirect: Mock;
}

function createResponse(): ResponseDouble {
  const redirect = vi.fn();

  return {
    response: {
      redirect,
    } as unknown as Response,
    redirect,
  };
}

describe('LegacyCmsRedirectMiddleware', () => {
  test('redirects matching legacy CMS paths to a configured target origin', () => {
    const middleware = createMiddleware({
      legacyRedirects: [
        {
          sourcePathPrefix: '/pages/pl/eclipse-phase',
          targetOrigin: 'https://rpg.forseti.pl/',
          statusCode: 301,
        },
      ],
    });
    const { response, redirect } = createResponse();
    const next: NextFunction = vi.fn();

    middleware.use(
      createRequest(
        '/pages/pl/eclipse-phase.html',
        '/pages/pl/eclipse-phase.html?source=randomgen',
      ),
      response,
      next,
    );

    expect(redirect).toHaveBeenCalledWith(
      301,
      'https://rpg.forseti.pl/pages/pl/eclipse-phase.html?source=randomgen',
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('passes through unmatched or non-idempotent requests', () => {
    const middleware = createMiddleware({
      legacyRedirects: [
        {
          sourcePathPrefix: '/pages/pl/eclipse-phase',
          targetOrigin: 'https://rpg.forseti.pl',
          statusCode: 301,
        },
      ],
    });
    const { response, redirect } = createResponse();
    const next: NextFunction = vi.fn();

    middleware.use(createRequest('/pages/pl/index.html'), response, next);
    middleware.use(
      createRequest(
        '/pages/pl/eclipse-phase.html',
        '/pages/pl/eclipse-phase.html',
        'POST',
      ),
      response,
      next,
    );

    expect(redirect).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(2);
  });
});
