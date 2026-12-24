import type { CmsMdImageUse, CmsMdPicture } from '@forsetius/glitnir-cms-md';
import { TemplatingService } from '@forsetius/glitnir-templating';
import { resolveTemplatingModuleConfig } from '../../../../src/app/config/templatingModuleConfig.js';
import type { PlanetarySystem } from '../../../../src/domain/astrometrics/types/PlanetarySystem.js';
import { Ring } from '../../../../src/domain/astrometrics/types/Ring.js';
import type { Star } from '../../../../src/domain/astrometrics/types/Star.js';
import { AstrometricsViewService } from '../../../../src/domain/astrometrics/views/AstrometricsViewService.js';
import { Lang } from '../../../../src/shared/types/Lang.js';

const primary: Star = {
  id: 'primary',
  role: 'primary',
  mass: 1,
  spectralType: { id: 'G', name: 'Typ G', description: 'Żółta gwiazda' },
  luminosity: { id: 'IV', name: 'Podolbrzym', description: 'Klasa IV' },
};
const heavierCompanion: Star = {
  ...primary,
  id: 'companion-1',
  role: 'companion',
  mass: 0.8,
  spectralType: { id: 'K', name: 'Typ K', description: 'Pomarańczowa gwiazda' },
};
const lighterCompanion: Star = {
  ...primary,
  id: 'companion-2',
  role: 'companion',
  mass: 0.3,
  spectralType: { id: 'M', name: 'Typ M', description: 'Czerwona gwiazda' },
};

function planetarySystem(
  star: Star,
  companions: Star[] = [],
  distant: PlanetarySystem | null = null,
): PlanetarySystem {
  return {
    star,
    orbitCount: 0,
    zones: { epistellar: companions, inner: [], outer: [], distant },
  };
}

describe(AstrometricsViewService, () => {
  const getPicture = vi.fn(
    ({ source, profile }: CmsMdImageUse): Promise<CmsMdPicture | undefined> => {
      if (source !== 'bodies/star-g-iv.avif') {
        return Promise.resolve(undefined);
      }
      const width = profile === 'thumbnail' ? 96 : 640;
      return Promise.resolve({
        originalUrl: '/astro/media/bodies/star-g-iv.avif',
        variants: [
          { url: `/ready/g-iv-${String(width)}.avif`, width, format: 'avif' },
          { url: `/ready/g-iv-${String(width)}.webp`, width, format: 'webp' },
        ],
      });
    },
  );
  const views = new AstrometricsViewService(
    new TemplatingService(resolveTemplatingModuleConfig()),
    { get: vi.fn().mockReturnValue({ getPicture }) },
  );

  it.each([
    {
      local: [lighterCompanion],
      remote: planetarySystem(heavierCompanion),
      mainHeading: 'Układ główny A-B',
      distantHeading: 'Odległy układ C',
      heavierLetter: 'C',
    },
    {
      local: [],
      remote: planetarySystem(heavierCompanion, [lighterCompanion]),
      mainHeading: 'Układ główny A',
      distantHeading: 'Odległy układ B-C',
      heavierLetter: 'B',
    },
  ])(
    'renders $mainHeading and $distantHeading using the displayed star letters',
    async ({ local, remote, mainHeading, distantHeading, heavierLetter }) => {
      const html = await views.renderSystem(
        {
          seed: 'test',
          age: 5,
          multiplicity: {
            id: 'triple',
            name: 'Potrójny',
            description: 'Trzy gwiazdy',
            count: 3,
          },
          planetarySystem: planetarySystem(primary, local, remote),
        },
        Lang.PL,
      );

      expect(html).toContain('System gwiezdny A-B-C');
      expect(html).toContain(
        `class="astrometrics-branch-title">${mainHeading}`,
      );
      expect(html).toContain(
        `class="astrometrics-branch-title">${distantHeading}`,
      );
      expect(html).toContain(`<strong>${heavierLetter} · Typ K</strong>`);
      expect(html).toContain(`data-astro-detail="${heavierLetter}"`);
      expect(html).toContain('srcset="/ready/g-iv-96.avif 96w"');
      expect(html).toContain('srcset="/ready/g-iv-640.avif 640w"');
      expect(html).toContain('srcset="/ready/g-iv-640.webp 640w"');
      expect(html).toContain('src="/astro/media/bodies/star-g-iv.avif"');
      expect(html).toContain('src="/astro/media/bodies/placeholder.avif"');
      expect(getPicture).toHaveBeenCalledWith({
        namespace: 'astro',
        source: 'bodies/star-g-iv.avif',
        profile: 'preview',
      });
    },
  );

  it.each([
    [Lang.EN, 'Size', 'Giant size', 'Giant'],
    [Lang.PL, 'Rozmiar', 'Rozmiar olbrzyma', 'Olbrzym'],
    [Lang.PL, 'Rozmiar', '12 800 km', '12 800 km'],
  ])(
    'renders the %s size field as a concise label',
    async (lang, label, size, expected) => {
      const system = planetarySystem(primary);
      const jovian = {
        id: 'jovian',
        name: 'Jovian',
        description: ['Gas giant'],
      };
      system.zones.inner = [
        {
          mainBody: {
            group: jovian,
            class: jovian,
            type: null,
            subtype: null,
            subdivision: null,
            size,
            atmosphere: 'Hydrogen',
            hydrosphere: 'None',
            biosphere: 'Sterile',
          },
          ring: Ring.complex,
          satelliteCount: 0,
          satellites: [],
        },
      ];

      const html = await views.renderSystem(
        {
          seed: 'test',
          age: 5,
          multiplicity: {
            id: 'single',
            name: 'Single',
            description: 'One star',
            count: 1,
          },
          planetarySystem: system,
        },
        lang,
      );

      expect(html).toContain('/astro/media/bodies/jovian-jovian.avif');
      expect(html).toMatch(
        new RegExp(`<dt>${label}</dt>\\s*<dd>${expected}</dd>`, 'u'),
      );
    },
  );
});
