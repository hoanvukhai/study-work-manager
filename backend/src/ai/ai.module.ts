import { Module } from '@nestjs/common';
import { ReportsModule } from '../reports/reports.module';
import { SearchModule } from '../search/search.module';
import { AiController } from './ai.controller';
import { AiContextService } from './ai-context.service';
import { AiService } from './ai.service';
import { AI_PROVIDER, createProviderFromEnv } from './ai.provider';

@Module({
  imports: [ReportsModule, SearchModule],
  controllers: [AiController],
  providers: [AiContextService, AiService, { provide: AI_PROVIDER, useFactory: createProviderFromEnv }],
})
export class AiModule {}
