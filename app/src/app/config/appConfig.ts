import { Lang, Langs } from '../../shared/types/Lang.js';
import { AppModuleOptions } from '../types/AppModuleOptions.js';
import { normalizeAppOrigin } from '../../shared/util/url.js';
import type { ExternalConfigData } from '../ExternalConfigData.js';

export function resolveAppConfig(
  configData: Readonly<ExternalConfigData>,
): AppModuleOptions {
  return {
    env: configData.ENV,
    host: configData.APP_HOST,
    origin: normalizeAppOrigin(configData.APP_HOST),
    port: configData.APP_PORT,
    langs: {
      supported: [...Langs],
      default: Lang.PL,
      charset: 'utf-8',
    },
  };
}
