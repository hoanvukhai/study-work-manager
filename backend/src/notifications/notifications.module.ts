import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { LoopCoreModule } from '../loop/loop-core.module';
import { PushModule } from '../push/push.module';

@Module({
  imports: [LoopCoreModule, PushModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
