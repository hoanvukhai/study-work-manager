import { Module } from '@nestjs/common';
import { AccessService } from './access.service';

/** Kiểm tra quyền dùng chung: chỉ phụ thuộc PrismaService (global) nên module nào cũng import được mà không vòng. */
@Module({
  providers: [AccessService],
  exports: [AccessService],
})
export class AccessModule {}
