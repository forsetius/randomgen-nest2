import path from 'node:path';
import type { CmsMdConfig } from '@forsetius/glitnir-cms-md';
import { ASTROMETRICS_CONTENT_DIR } from '../../appConstants';
import { normalizeAppOrigin } from '../../shared/util/url';
import type { ExternalConfigData } from '../ExternalConfigData';

interface CmsMdConfigOverrides {
  readonly appOrigin: CmsMdConfig['appOrigin'];
  readonly brand: CmsMdConfig['brand'];
  readonly defaultNamespace: CmsMdConfig['defaultNamespace'];
  readonly namespaces: CmsMdConfig['namespaces'];
  readonly templates: Omit<CmsMdConfig['templates'], 'blocks'> & {
    readonly blocks: Omit<CmsMdConfig['templates']['blocks'], 'cardGallery'>;
  };
}

export function resolveCmsMdConfig(
  configData: Readonly<ExternalConfigData>,
): CmsMdConfigOverrides {
  return {
    appOrigin: normalizeAppOrigin(configData.APP_HOST),
    brand: {
      name: 'Forseti: abstract worlds',
      copyright: '© 2026 Marcin Paździora',
      logo: 'logo.svg',
    },
    templates: {
      page: {
        default: 'page/default',
        index: 'page/index',
        noaside: 'page/noaside',
        'default-fantasy': 'page/default-fantasy',
        'default-sf': 'page/default-sf',
        'default-urban': 'page/default-urban',
        'noaside-fantasy': 'page/noaside-fantasy',
        'noaside-sf': 'page/noaside-sf',
        'noaside-urban': 'page/noaside-urban',
        astrometrics: 'astro/page',
      },
      menu: {
        main: 'menu/topbar',
        footer: 'menu/footer',
      },
      blocks: {
        static: {
          plain: 'block/plain',
          'alert-warning': 'block/alert-warning',
          'form-contact': 'block/form-contact',
          'form-full-search': 'block/form-full-search',
          'form-tag': 'block/form-tag',
          'multicolumn-list': 'block/multicolumn-list',
        },
        media: {
          default: 'block/lightbox-image',
          'lightbox-image': 'block/lightbox-image',
          lightbox: 'media-gallery/lightbox',
        },
        apiCall: {
          default: 'block/plain',
          'form-technobabble': 'block/form-technobabble',
          'form-astrometrics': 'astro/generator',
        },
        mediaGallery: {
          gallery: { lightbox: 'media-gallery/lightbox' },
          items: {
            image: 'media-gallery-item/lightbox',
            lightbox: 'media-gallery-item/lightbox',
            url: 'media-gallery-item/url',
            video: 'media-gallery-item/video',
          },
        },
        pageGallery: {
          gallery: {
            gallery: 'page-gallery/default',
            'aside-cards': 'page-gallery/aside-cards',
          },
          items: {
            card: 'fragment/card',
            'list-item': 'fragment/list-item',
          },
        },
      },
      rss: { feed: 'feed/rss' },
    },
    defaultNamespace: 'pages',
    namespaces: {
      pages: {
        paths: {
          sourceDirs: [path.join(configData.CMS_SOURCE_DIR, 'sources')],
          outputDir: path.join(configData.CMS_SOURCE_DIR, 'static', 'pages'),
          mediaDir: path.join(configData.CMS_SOURCE_DIR, 'static', 'media'),
          uiDir: path.join(configData.CMS_SOURCE_DIR, 'static', 'ui'),
        },
      },
      astro: {
        paths: {
          sourceDirs: [path.join(ASTROMETRICS_CONTENT_DIR, 'sources')],
          outputDir: configData.ASTROMETRICS_OUTPUT_DIR,
          mediaDir: path.join(ASTROMETRICS_CONTENT_DIR, 'static', 'media'),
          uiDir: path.join(ASTROMETRICS_CONTENT_DIR, 'static', 'ui'),
        },
      },
    },
  };
}
