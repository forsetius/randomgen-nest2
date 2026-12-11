import z from 'zod';
import { Lang, Langs } from '../../../shared/types/Lang';

export const AstrometricsRequestSchema = z.object({
  lang: z.enum(Langs).default(Lang.PL),
  format: z.enum(['html', 'json']).default('html'),
});

export type AstrometricsRequestDto = z.infer<typeof AstrometricsRequestSchema>;
