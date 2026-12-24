import z from 'zod';
import { Lang, Langs } from '../../../shared/types/Lang.js';

export const AstrometricsRequestSchema = z.object({
  lang: z.enum(Langs).default(Lang.PL),
  format: z.enum(['html', 'json']).default('html'),
});

export type AstrometricsRequestDto = z.infer<typeof AstrometricsRequestSchema>;

export const StellarSystemRequestSchema = AstrometricsRequestSchema.extend({
  seed: z.string().trim().min(1).max(128).optional(),
});

export type StellarSystemRequestDto = z.infer<
  typeof StellarSystemRequestSchema
>;
