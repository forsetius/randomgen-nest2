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
import {
  APP_CONFIG_ENV_PREFIX,
  CMS_PUBLIC_ROUTE_PREFIX,
} from '../appConstants';
import { Env } from '../shared/types/Env';
import { CmsContactController } from './CmsContactController';
import { CmsContentSecurityPolicyContributor } from './CmsContentSecurityPolicyContributor';
import { ContactSpamCheckInterceptor } from './interceptors/ContactSpamCheckInterceptor';
import { LegacyCmsRedirectMiddleware } from './middleware/LegacyCmsRedirectMiddleware';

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
      apiPrefix: CMS_PUBLIC_ROUTE_PREFIX,
      publicRoutes: true,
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
