import { Module } from '@nestjs/common';
import { LoopCoreModule } from './loop-core.module';
import { CollabCoreModule } from '../collab/collab-core.module';
import { ObjectsModule } from '../object/objects.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { StudyModule } from '../study/study.module';
import { LoopController } from './loop.controller';
import { ReflectionsService } from './reflections.service';
import { SpawnService } from './spawn.service';
import { LoopQueryService } from './loop-query.service';
import { LearningService } from './learning.service';

@Module({
  imports: [LoopCoreModule, CollabCoreModule, ObjectsModule, KnowledgeModule, StudyModule],
  controllers: [LoopController],
  providers: [ReflectionsService, SpawnService, LoopQueryService, LearningService],
})
export class LoopModule {}
