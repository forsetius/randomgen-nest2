import { Module } from '@nestjs/common';
import { EnglishGenerator } from './generators/EnglishGenerator.js';
import { PolishGenerator } from './generators/PolishGenerator.js';
import { TechnobabbleController } from './TechnobabbleController.js';

@Module({
  controllers: [TechnobabbleController],
  providers: [PolishGenerator, EnglishGenerator],
})
export class TechnobabbleModule {}
