import { Module } from '@nestjs/common';
import { ObjectsService } from './objects.service';
import { ObjectsController } from './objects.controller';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RecurrenceModule } from '../recurrence/recurrence.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { AccessModule } from '../access/access.module';
import { SpacesModule } from '../space/spaces.module';

@Module({
  imports: [KnowledgeModule, NotificationsModule, RecurrenceModule, AttachmentsModule, AccessModule, SpacesModule],
  controllers: [ObjectsController],
  providers: [ObjectsService],
  exports: [ObjectsService],
})
export class ObjectsModule {}
