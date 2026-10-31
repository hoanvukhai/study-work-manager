import { Module } from '@nestjs/common';
import { ReportsModule } from '../reports/reports.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AI_PROVIDER, createProviderFromEnv } from './ai.provider';

@Module({
  imports: [ReportsModule],
  controllers: [AiController],
  providers: [AiService, { provide: AI_PROVIDER, useFactory: createProviderFromEnv }],
})
export class AiModule {}
