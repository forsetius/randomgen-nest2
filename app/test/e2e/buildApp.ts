import { SpamCheckService } from '@forsetius/glitnir-spamcheck';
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
      isSpam: () => Promise.resolve(false),
    })
    .compile();

  return moduleFixture.createNestApplication<NestExpressApplication>();
};
