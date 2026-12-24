import path from 'node:path';
import type { TemplatingConfig } from '@forsetius/glitnir-templating';
import { APP_ROOT, ASTROMETRICS_CONTENT_DIR } from '../../appConstants.js';

export function resolveTemplatingModuleConfig(): TemplatingConfig {
  return {
    paths: [
      path.join(APP_ROOT, 'content', 'cms', 'templates'),
      path.join(ASTROMETRICS_CONTENT_DIR, 'templates'),
    ],
    options: {
      autoescape: false,
      throwOnUndefined: true,
    },
  };
}
