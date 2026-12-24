import * as fs from 'node:fs/promises';
import path from 'node:path';
import {
  CmsMdConfigContract,
  type CmsMdConfig,
} from '@forsetius/glitnir-cms-md';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
  NotFoundException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { APP_ROOT } from '../../appConstants.js';
import type { Lang } from '../types/Lang.js';

@Catch(NotFoundException)
export class NotFoundFilter implements ExceptionFilter {
  public constructor(
    @Inject(CmsMdConfigContract.token)
    private readonly cmsMdConfig: Pick<
      CmsMdConfig,
      'defaultNamespace' | 'namespaces'
    >,
  ) {}

  public async catch(
    _exception: NotFoundException,
    host: ArgumentsHost,
  ): Promise<void> {
    const ctx = host.switchToHttp();
    const lang = ctx
      .getRequest<Request>()
      .acceptsLanguages()
      .some((language) => language.toLowerCase().startsWith('pl'))
      ? ('pl' satisfies Lang)
      : ('en' satisfies Lang);
    const res = ctx.getResponse<Response>();
    const { defaultNamespace, namespaces } = this.cmsMdConfig;
    const errorPagePath = path.resolve(
      APP_ROOT,
      namespaces[defaultNamespace]!.paths.outputDir,
      lang,
      'error-404.html',
    );

    const errorPage = await fs.readFile(errorPagePath, 'utf8');

    res.status(HttpStatus.NOT_FOUND).type('html').send(errorPage);
  }
}
