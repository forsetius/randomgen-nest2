import { flipCoin } from '@forsetius/glitnir-shared';
import { Inject, Injectable } from '@nestjs/common';
import { BaseGenerator } from './BaseGenerator.js';
import {
  AdjectiveForms,
  Gender,
  NounForms,
  SourcePl,
} from '../types/SourcePl.js';
import type { Lang } from '../../../shared/types/Lang.js';
import {
  type TechnobabbleModuleConfig,
  TechnobabbleModuleConfigContract,
} from '../types/TechnobabbleModuleConfigContract.js';

@Injectable()
export class PolishGenerator extends BaseGenerator<SourcePl> {
  public constructor(
    @Inject(TechnobabbleModuleConfigContract.token)
    config: TechnobabbleModuleConfig,
  ) {
    super(config, 'pl' satisfies Lang);
  }

  public generate(datasetName: string): string {
    const dataset = this.getDataset(datasetName);

    const action = dataset.action.getRandom();
    const descriptor = dataset.descriptor.getRandom();
    const source = dataset.source.getRandom();
    const effect = dataset.effect.getRandom();
    const device = dataset.device.getRandom();

    const isEffectPlural = flipCoin();
    const isDevicePlural = flipCoin();

    return [
      action,
      this.pickAdjectiveForm(descriptor, device.gender, isDevicePlural),
      this.pickNounForm(device, isDevicePlural),
      this.pickNounForm(effect, isEffectPlural),
      this.pickAdjectiveForm(source, effect.gender, isEffectPlural),
    ].join(' ');
  }

  private pickAdjectiveForm(
    forms: AdjectiveForms,
    gender: Gender,
    isPlural: boolean,
  ) {
    return isPlural ? forms.pl : forms[gender];
  }

  private pickNounForm(forms: NounForms, isPlural: boolean) {
    return isPlural ? forms.pl : forms.sing;
  }
}
