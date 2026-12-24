import { RobotsService } from '../../../src/seo/RobotsService.js';
import { Env } from '../../../src/shared/types/Env.js';

describe('RobotsService', () => {
  test('allows production crawling and advertises the sitemap', () => {
    const service = new RobotsService({
      env: Env.PROD,
      origin: 'https://forseti.pl',
    });

    expect(service.createText()).toBe(
      [
        'User-agent: *',
        'Allow: /',
        'Sitemap: https://forseti.pl/sitemap.xml',
        '',
      ].join('\n'),
    );
  });

  test('disallows all crawling outside production', () => {
    const service = new RobotsService({
      env: Env.STAGE,
      origin: 'https://stage.forseti.pl',
    });

    expect(service.createText()).toBe(
      ['User-agent: *', 'Disallow: /', ''].join('\n'),
    );
  });
});
