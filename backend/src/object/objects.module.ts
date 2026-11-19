import { Module } from '@nestjs/common';
import { ObjectsService } from './objects.service';
import { ObjectsController } from './objects.controller';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RecurrenceModule } from '../recurrence/recurrence.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { CollabCoreModule } from '../collab/collab-core.module';
import { SpacesModule } from '../space/spaces.module';

@Module({
  imports: [KnowledgeModule, NotificationsModule, RecurrenceModule, AttachmentsModule, CollabCoreModule, SpacesModule],
  controllers: [ObjectsController],
  providers: [ObjectsService],
  exports: [ObjectsService],
})
export class ObjectsModule {}
