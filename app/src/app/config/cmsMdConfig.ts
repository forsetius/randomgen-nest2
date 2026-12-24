import path from 'node:path';
import type { CmsMdConfigContract } from '@forsetius/glitnir-cms-md';
import { APP_ROOT, ASTROMETRICS_CONTENT_DIR } from '../../appConstants.js';
import { normalizeAppOrigin } from '../../shared/util/url.js';
import {
  astrometricsImageCatalog,
  astrometricsImageProfiles,
} from '../../domain/astrometrics/views/AstrometricsImageCatalog.js';
import { Env } from '../../shared/types/Env.js';
import type { ExternalConfigData } from '../ExternalConfigData.js';

type CmsMdConfigOverrides = Parameters<typeof CmsMdConfigContract.resolve>[1];

export function resolveCmsMdConfig(
  configData: Readonly<ExternalConfigData>,
): CmsMdConfigOverrides {
  const imageMagickCommand = configData.CMS_IMAGE_MAGICK_COMMAND ?? 'convert';
  const banner = {
    widths: [320, 480, 640, 960, 1280, 1920],
    format: 'avif',
    quality: 75,
    crop: 'center',
    sizes:
      '(min-width: 992px) calc(58.333vw - 99px), (min-width: 576px) calc(100vw - 126px), calc(100vw - 122px)',
  } as const;

  return {
    imageVariants: {
      dataDir: path.resolve(
        APP_ROOT,
        configData.CMS_IMAGE_DATA_DIR ?? 'cms-image-cache',
      ),
      mode:
        configData.CMS_IMAGE_MODE ??
        (configData.ENV === Env.DEV ? 'background' : 'prepared'),
      releaseId: configData.CMS_IMAGE_RELEASE_ID ?? configData.ENV,
      imageMagickCommand,
      encoderRevision:
        configData.CMS_IMAGE_ENCODER_REVISION ??
        `randomgen-im-${imageMagickCommand}-1`,
      concurrency: 2,
      gracePeriodMs: 7 * 24 * 60 * 60 * 1000,
    },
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
          outputDir: configData.CMS_OUTPUT_DIR
            ? path.resolve(APP_ROOT, configData.CMS_OUTPUT_DIR)
            : path.join(configData.CMS_SOURCE_DIR, 'static', 'pages'),
          mediaDir: path.join(configData.CMS_SOURCE_DIR, 'static', 'media'),
          uiDir: path.join(configData.CMS_SOURCE_DIR, 'static', 'ui'),
        },
        images: {
          defaultProfile: 'body',
          generatorCatalog: [],
          profiles: {
            banner: { ...banner, widths: [...banner.widths] },
            card: {
              widths: [240, 360, 480, 720],
              format: 'avif',
              quality: 75,
              crop: 'center',
              sizes:
                'auto, (min-width: 992px) 25vw, (min-width: 576px) 45vw, 90vw',
            },
            body: {
              widths: [320, 640, 960, 1280],
              format: 'avif',
              quality: 75,
              crop: 'center',
              sizes: '(min-width: 992px) 60vw, 90vw',
            },
          },
        },
      },
      astro: {
        paths: {
          sourceDirs: [path.join(ASTROMETRICS_CONTENT_DIR, 'sources')],
          outputDir: configData.ASTROMETRICS_OUTPUT_DIR,
          mediaDir: path.join(ASTROMETRICS_CONTENT_DIR, 'static', 'media'),
          uiDir: path.join(ASTROMETRICS_CONTENT_DIR, 'static', 'ui'),
        },
        images: {
          generatorCatalog: astrometricsImageCatalog(),
          profiles: {
            banner: { ...banner, widths: [...banner.widths] },
            [astrometricsImageProfiles.thumbnail]: {
              widths: [32, 64, 96, 144, 216],
              aspectRatio: [1, 1],
              format: 'avif',
              quality: 75,
              crop: 'center',
            },
            [astrometricsImageProfiles.preview]: {
              widths: [320, 480, 640, 960, 1280],
              aspectRatio: [16, 9],
              format: 'avif',
              quality: 75,
              crop: 'center',
            },
          },
        },
      },
    },
  };
}
