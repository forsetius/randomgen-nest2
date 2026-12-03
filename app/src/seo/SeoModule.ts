import { Module, RequestMethod } from '@nestjs/common';
import type { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { RobotsService } from './RobotsService';
import { SearchEnginePolicyMiddleware } from './SearchEnginePolicyMiddleware';
import { SeoController } from './SeoController';
import { SitemapService } from './SitemapService';

@Module({
  controllers: [SeoController],
  providers: [RobotsService, SearchEnginePolicyMiddleware, SitemapService],
})
export class SeoModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(SearchEnginePolicyMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
