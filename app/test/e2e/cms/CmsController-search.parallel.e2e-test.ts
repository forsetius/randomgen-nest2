import supertest from 'supertest';
import { getBaseUrl } from '../globalAppUrl.js';

describe('CmsController', () => {
  describe('GET /pages/search', () => {
    it('serves a list item for the compact search in the top bar', async () => {
      const response = await supertest(getBaseUrl())
        .get('/pages/search')
        .query({ term: 'E2E Item C', lang: 'en', form: 'list-item', count: 1 })
        .expect(200);

      const slugs = JSON.parse(response.text) as string[];
      expect(slugs).toHaveLength(1);
      expect(slugs[0]).toMatch(/^fragment\/list-item_/u);

      const fragment = await supertest(getBaseUrl())
        .get(`/pages/en/${slugs[0]!}`)
        .expect(200)
        .expect('Content-Type', /text\/html/u);

      expect(fragment.text).toContain('href="/pages/en/');
    });

    it('returns hits for polish query', async () => {
      const res = await supertest(getBaseUrl())
        .get('/pages/search')
        .query({ term: 'E2E PL Poz C' })
        .expect(200);

      const slugs = JSON.parse(res.text) as string[];
      slugs.sort();
      expect(slugs).toEqual([
        'fragment/card_poz-c.html',
        'fragment/card_poz-c_kol1_poz1.html',
        'fragment/card_poz-c_kol1_poz2.html',
        'fragment/card_poz-c_kol2.html',
        'fragment/card_poz-c_kol2_poz1.html',
      ]);
      expect(slugs).not.toContain('fragment/card_poz-b_podpoz-1.html');
      expect(slugs).not.toContain('fragment/card_item-c.html');
    });

    it('returns hits for english query', async () => {
      const res = await supertest(getBaseUrl())
        .get('/pages/search?lang=en')
        .query({ term: 'E2E Item C' })
        .expect(200);

      const slugs = JSON.parse(res.text) as string[];
      slugs.sort();
      expect(slugs).toEqual([
        'fragment/card_item-c.html',
        'fragment/card_item-c_column1_item1.html',
        'fragment/card_item-c_column1_item2.html',
        'fragment/card_item-c_column2.html',
        'fragment/card_item-c_column2_item1.html',
      ]);
      expect(slugs).not.toContain('fragment/card_item-b_subitem-1.html');
      expect(slugs).not.toContain('fragment/card_poz-c.html');
    });
  });

  describe('GET /pages/tag/:tag', () => {
    it('returns polish pages for a matching tag', async () => {
      const res = await supertest(getBaseUrl())
        .get('/pages/tag/testTagA')
        .query({ lang: 'pl' })
        .expect(200);

      const slugs = JSON.parse(res.text) as string[];
      slugs.sort();
      expect(slugs).toEqual([
        'fragment/card_poz-c_kol1_poz1.html',
        'fragment/card_poz-c_kol1_poz2.html',
      ]);
      expect(slugs).not.toContain('fragment/card_poz-c_kol2.html');
    });
  });
});
