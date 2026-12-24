import { resolve } from 'node:path';
export const APP_CONFIG_ENV_PREFIX = 'FORSETI_PL_';
export const APP_ROOT = resolve(import.meta.dirname, '..');
export const CMS_PUBLIC_ROUTE_PREFIX = '/pages';
export const ASTROMETRICS_CONTENT_DIR = resolve(
  APP_ROOT,
  'content',
  'astrometrics',
);
