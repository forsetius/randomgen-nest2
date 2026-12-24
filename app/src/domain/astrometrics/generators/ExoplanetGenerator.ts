import { Injectable } from '@nestjs/common';
import { Lang } from '../../../shared/types/Lang.js';
import { AstrometricsDice, DiceSession } from '../AstrometricsDice.js';
import exoplanets from '../dictionaries/exoplanets.json' with { type: 'json' };
import {
  describeExoplanetTaxon,
  exoplanetClassificationTable,
  rollExoplanetTaxonomy,
} from '../ExoplanetTaxonomy.js';

const unrolledDescriptions: Readonly<Record<string, readonly string[]>> =
  exoplanets.unrolledDescriptions;

@Injectable()
export class ExoplanetGenerator {
  public constructor(private readonly dice: AstrometricsDice) {}

  /** Resolves the selected classification from group down to the deepest applicable division. */
  public generate(lang: Lang = Lang.PL) {
    const dice = new DiceSession(this.dice, lang);
    const classification = rollExoplanetTaxonomy(
      dice,
      'classification',
      exoplanetClassificationTable,
    ).map(({ id, rank }) => this.describe(id, rank, lang));

    return { classification, rolls: dice.rolls };
  }

  private describe(id: string, rank: string, lang: Lang) {
    const variants = unrolledDescriptions[id];
    return {
      rank,
      ...describeExoplanetTaxon(id, lang),
      ...(variants && {
        variantsWithoutRoll: variants.map((variant) =>
          describeExoplanetTaxon(variant, lang),
        ),
      }),
    };
  }
}
