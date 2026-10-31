import { Module } from '@nestjs/common';
import { AccessService } from './access.service';
import { ActivityService } from './activity.service';

/** Phần lõi cộng tác: chỉ phụ thuộc PrismaService (global) nên Object/Space import được mà không vòng. */
@Module({
  providers: [AccessService, ActivityService],
  exports: [AccessService, ActivityService],
})
export class CollabCoreModule {}
