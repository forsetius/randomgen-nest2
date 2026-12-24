import { normalizeAppOrigin } from '../../../src/shared/util/url.js';

describe('normalizeAppOrigin', () => {
  test('removes trailing slashes from a configured public origin', () => {
    expect(normalizeAppOrigin('https://forseti.pl/')).toBe(
      'https://forseti.pl',
    );
  });

  test('adds HTTP to the local development host', () => {
    expect(normalizeAppOrigin('localhost')).toBe('http://localhost');
  });
});
