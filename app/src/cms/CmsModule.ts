import { CmsMdModule } from '@forsetius/glitnir-cms-md';
import { MailModule } from '@forsetius/glitnir-mail';
import {
  AkismetInterceptor,
  SpamCheckModule,
} from '@forsetius/glitnir-spamcheck';
import { Module } from '@nestjs/common';
import type { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { RequestMethod } from '@nestjs/common';
import { CmsMdAdminModule } from '@forsetius/glitnir-cms-md-admin';
import { APP_CONFIG_ENV_PREFIX } from '../appConstants.js';
import { Env } from '../shared/types/Env.js';
import { CmsContactController } from './CmsContactController.js';
import { CmsContentSecurityPolicyContributor } from './CmsContentSecurityPolicyContributor.js';
import { ContactSpamCheckInterceptor } from './interceptors/ContactSpamCheckInterceptor.js';
import { LegacyCmsRedirectMiddleware } from './middleware/LegacyCmsRedirectMiddleware.js';

export function shouldRegisterCmsAdmin(
  environment: string | undefined,
): boolean {
  return environment !== Env.STAGE && environment !== Env.PROD;
}

const cmsAdminImports = shouldRegisterCmsAdmin(
  process.env[`${APP_CONFIG_ENV_PREFIX}ENV`],
)
  ? [CmsMdAdminModule.forRoot({ path: '/cms-admin' })]
  : [];

@Module({
  imports: [
    CmsMdModule.forRoot({
      publicRoutes: true,
      features: { responsiveImages: true },
      namespaces: {
        pages: { assetPrefixes: { media: 'media', ui: 'ui' } },
        astro: {},
      },
    }),
    ...cmsAdminImports,
    SpamCheckModule,
    MailModule,
  ],
  controllers: [CmsContactController],
  providers: [
    AkismetInterceptor,
    ContactSpamCheckInterceptor,
    CmsContentSecurityPolicyContributor,
    LegacyCmsRedirectMiddleware,
  ],
})
export class CmsModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(LegacyCmsRedirectMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
