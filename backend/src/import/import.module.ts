import { Module } from '@nestjs/common';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { StudyModule } from '../study/study.module';
import { ImportController } from './import.controller';
import { ImportService } from './import.service';

@Module({
  imports: [KnowledgeModule, StudyModule],
  controllers: [ImportController],
  providers: [ImportService],
})
export class ImportModule {}
