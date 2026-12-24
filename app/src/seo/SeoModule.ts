import { Module, RequestMethod } from '@nestjs/common';
import type { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { RobotsService } from './RobotsService.js';
import { SearchEnginePolicyMiddleware } from './SearchEnginePolicyMiddleware.js';
import { SeoController } from './SeoController.js';
import { SitemapService } from './SitemapService.js';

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
