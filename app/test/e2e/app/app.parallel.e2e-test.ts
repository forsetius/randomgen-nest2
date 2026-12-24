import supertest from 'supertest';
import { getBaseUrl } from '../globalAppUrl.js';

describe('AppController (e2e)', () => {
  it('/ping (GET)', () =>
    supertest(getBaseUrl()).get('/ping').expect(200).expect('Hello World!'));

  it.each(['pl', 'en'])(
    'returns the rendered %s error page with status 404',
    async (language) => {
      const errorPage = await supertest(getBaseUrl())
        .get(`/pages/${language}/error-404.html`)
        .expect(200);

      const response = await supertest(getBaseUrl())
        .get('/missing-page')
        .set('Accept-Language', language)
        .expect(404)
        .expect('Content-Type', /text\/html/u);

      expect(response.headers['location']).toBeUndefined();
      expect(response.text).toBe(errorPage.text);
    },
  );

  it('lists indexable pages in the sitemap and omits error pages and fragments', async () => {
    const response = await supertest(getBaseUrl())
      .get('/sitemap.xml')
      .expect(200)
      .expect('Content-Type', /application\/xml/u);

    expect(response.text).toContain(
      '<loc>http://localhost/pages/en/index.html</loc>',
    );
    expect(response.text).toContain(
      '<loc>http://localhost/pages/pl/index.html</loc>',
    );
    expect(response.text).not.toContain('error-404.html');
    expect(response.text).not.toContain('/fragment/');
  });

  it('disallows crawling in the test environment', async () => {
    await supertest(getBaseUrl())
      .get('/robots.txt')
      .expect(200)
      .expect('Content-Type', /text\/plain/u)
      .expect('User-agent: *\nDisallow: /\n');
  });

  it('serves the CMS admin in the test environment', async () => {
    await supertest(getBaseUrl())
      .get('/cms-admin')
      .expect(302)
      .expect('Location', '/cms-admin/pages');

    await supertest(getBaseUrl())
      .get('/cms-admin/pages')
      .expect(200)
      .expect('Content-Type', /text\/html/u);
  });
});
