import { Controller, Get, Header } from '@nestjs/common';
import { RobotsService } from './RobotsService.js';
import { SitemapService } from './SitemapService.js';

@Controller()
export class SeoController {
  public constructor(
    private readonly robotsService: RobotsService,
    private readonly sitemapService: SitemapService,
  ) {}

  @Get('/robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  public getRobots(): string {
    return this.robotsService.createText();
  }

  @Get('/sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  public async getSitemap(): Promise<string> {
    return await this.sitemapService.createXml();
  }
}
