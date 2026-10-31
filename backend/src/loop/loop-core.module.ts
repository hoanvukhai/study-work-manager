import { Module } from '@nestjs/common';
import { ReflectionContextService } from './reflection-context.service';

/** Phần lõi dùng chung: chỉ phụ thuộc PrismaService (global) nên Object/Notifications/Reports import được mà không vòng. */
@Module({
  providers: [ReflectionContextService],
  exports: [ReflectionContextService],
})
export class LoopCoreModule {}
