import { Module } from '@nestjs/common';
import { ObjectsService } from './objects.service';
import { ObjectsController } from './objects.controller';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RecurrenceModule } from '../recurrence/recurrence.module';
import { LoopCoreModule } from '../loop/loop-core.module';

@Module({
  imports: [KnowledgeModule, NotificationsModule, RecurrenceModule, LoopCoreModule],
  controllers: [ObjectsController],
  providers: [ObjectsService],
  exports: [ObjectsService],
})
export class ObjectsModule {}
