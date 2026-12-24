import { Lang } from '../../shared/types/Lang.js';

export const DEFAULT_TECHNOBABBLE_MAX_RESULTS = 20;

export const DEFAULT_TECHNOBABBLE_SUPPORTED_LANGS = [
  Lang.EN,
  Lang.PL,
] as const satisfies readonly Lang[];
