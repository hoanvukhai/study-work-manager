import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { CollabController } from './collab.controller';
import { CollabCoreModule } from './collab-core.module';
import { CollabService } from './collab.service';

@Module({
  imports: [CollabCoreModule, NotificationsModule],
  controllers: [CollabController],
  providers: [CollabService],
})
export class CollabModule {}
