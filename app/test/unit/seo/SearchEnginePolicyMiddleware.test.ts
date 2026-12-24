import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { SearchEnginePolicyMiddleware } from '../../../src/seo/SearchEnginePolicyMiddleware.js';
import { Env } from '../../../src/shared/types/Env.js';

describe('SearchEnginePolicyMiddleware', () => {
  test('redirects the www host to the canonical production origin', () => {
    const harness = createHarness(Env.PROD, {
      host: 'www.forseti.pl',
      'x-forwarded-proto': 'https',
    });

    harness.middleware.use(
      createRequest('/pages/pl/index.html?source=test', harness.headers),
      harness.response,
      harness.next,
    );

    expect(harness.redirect).toHaveBeenCalledWith(
      301,
      'https://forseti.pl/pages/pl/index.html?source=test',
    );
    expect(harness.next).not.toHaveBeenCalled();
  });

  test('redirects forwarded HTTP traffic to HTTPS', () => {
    const harness = createHarness(Env.PROD, {
      host: 'forseti.pl',
      'x-forwarded-proto': 'http',
    });

    harness.middleware.use(
      createRequest('/pages/en/index.html', harness.headers),
      harness.response,
      harness.next,
    );

    expect(harness.redirect).toHaveBeenCalledWith(
      301,
      'https://forseti.pl/pages/en/index.html',
    );
  });

  test('passes canonical HTTPS production requests through', () => {
    const harness = createHarness(Env.PROD, {
      host: 'forseti.pl',
      'x-forwarded-proto': 'https',
    });

    harness.middleware.use(
      createRequest('/ping', harness.headers),
      harness.response,
      harness.next,
    );

    expect(harness.redirect).not.toHaveBeenCalled();
    expect(harness.next).toHaveBeenCalledTimes(1);
  });

  test('adds a noindex response header throughout staging', () => {
    const harness = createHarness(Env.STAGE, {
      host: 'stage.forseti.pl',
      'x-forwarded-proto': 'https',
    });

    harness.middleware.use(
      createRequest('/pages/pl/index.html', harness.headers),
      harness.response,
      harness.next,
    );

    expect(harness.setHeader).toHaveBeenCalledWith(
      'X-Robots-Tag',
      'noindex, nofollow',
    );
    expect(harness.redirect).not.toHaveBeenCalled();
    expect(harness.next).toHaveBeenCalledTimes(1);
  });
});

type RequestHeaders = Readonly<Record<string, string>>;

function createRequest(originalUrl: string, headers: RequestHeaders): Request {
  return Object.assign(Object.create(express.request) as Request, {
    originalUrl,
    headers,
  });
}

function createHarness(
  environment: (typeof Env)[keyof typeof Env],
  headers: RequestHeaders,
) {
  const setHeader = vi.fn();
  const redirect = vi.fn();
  const next = vi.fn() as NextFunction;
  const response = { setHeader, redirect } as unknown as Response;

  return {
    headers,
    middleware: new SearchEnginePolicyMiddleware({
      env: environment,
      origin: 'https://forseti.pl',
    }),
    next,
    redirect,
    response,
    setHeader,
  };
}
