import {
  SpamCheckService,
  type AkismetSpamCheckInput,
} from '@forsetius/glitnir-spamcheck';
import type { HttpRequest } from '@forsetius/glitnir-shared';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';

export const buildApp = async (): Promise<NestExpressApplication> => {
  const { AppModule } = await import('../../src/app/AppModule.js');
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(SpamCheckService)
    .useValue({
      onApplicationBootstrap: () => Promise.resolve(),
      isSpam: (request: HttpRequest<AkismetSpamCheckInput>) =>
        Promise.resolve(
          request.body.authorEmail?.endsWith('@spam.example.test') ?? false,
        ),
    })
    .compile();

  return moduleFixture.createNestApplication<NestExpressApplication>();
};
