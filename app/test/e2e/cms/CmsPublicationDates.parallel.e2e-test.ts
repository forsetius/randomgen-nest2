import supertest from 'supertest';
import { getBaseUrl } from '../globalAppUrl.js';

const dateOnly = '2025-01-01T00:00:00';
const dateWithTime = '2025-01-02T00:15:00';

function localDateToInstant(date: string): Temporal.Instant {
  return Temporal.PlainDateTime.from(date)
    .toZonedDateTime(Temporal.Now.timeZoneId())
    .toInstant();
}

describe.each([
  {
    lang: 'en',
    dateOnlySlug: 'item-b_subitem-1',
    dateWithTimeSlug: 'item-b_subitem-2',
    dateLabel: 'January 1, 2025',
  },
  {
    lang: 'pl',
    dateOnlySlug: 'poz-b_podpoz-1',
    dateWithTimeSlug: 'poz-b_podpoz-2',
    dateLabel: '1 stycznia 2025',
  },
])(
  'CMS publication dates ($lang)',
  ({ lang, dateOnlySlug, dateWithTimeSlug, dateLabel }) => {
    it('uses UTC for Open Graph and preserves the local card label', async () => {
      const client = supertest(getBaseUrl());
      const dateOnlyPage = await client
        .get(`/pages/${lang}/blog_${dateOnlySlug}.html`)
        .expect(200);
      const dateWithTimePage = await client
        .get(`/pages/${lang}/blog_${dateWithTimeSlug}.html`)
        .expect(200);
      const undatedPage = await client
        .get(`/pages/${lang}/index.html`)
        .expect(200);
      const card = await client
        .get(`/pages/${lang}/fragment/card_${dateOnlySlug}.html`)
        .expect(200);

      for (const [response, date] of [
        [dateOnlyPage, dateOnly],
        [dateWithTimePage, dateWithTime],
      ] as const) {
        const instant = localDateToInstant(date).toString({
          smallestUnit: 'second',
        });
        expect(response.text).toContain(
          `property="article:published_time" content="${instant}"`,
        );
      }

      expect(undatedPage.text).not.toContain('article:published_time');
      expect(card.text).toContain(`class="date">${dateLabel}</span>`);
    });

    it('publishes the full date and time in RSS with GMT and valid XML prolog', async () => {
      const response = await supertest(getBaseUrl())
        .get(`/pages/${lang}/rss.xml`)
        .expect(200);

      expect(response.text.startsWith('<?xml version=')).toBe(true);
      const dates = Array.from(
        response.text.matchAll(/<pubDate>([^<]+)<\/pubDate>/gu),
        (match) => match[1],
      );
      expect(dates).toEqual(
        expect.arrayContaining(
          [dateOnly, dateWithTime].map((date) =>
            new Date(localDateToInstant(date).epochMilliseconds).toUTCString(),
          ),
        ),
      );
    });
  },
);
