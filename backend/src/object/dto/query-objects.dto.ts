import { IsOptional, IsEnum, IsUUID, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ObjectType, TaskStatus, Priority, ObjectLifecycle, ObjectKind } from '@prisma/client';

export class QueryObjectsDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

  @IsOptional()
  @IsEnum(ObjectKind, { message: 'Phân loại không hợp lệ' })
  kind?: ObjectKind;

  /** `true` = bỏ Mốc và buổi học (danh sách Việc, Ghi chú thông thường). */
  @IsOptional()
  plain?: any;

  /** `true` = chỉ những mục tạo từ ghi chú (cách xem "Từ việc học"). */
  @IsOptional()
  spawned?: any;

  @IsOptional()
  @IsEnum(ObjectType, { message: 'Loại đối tượng không hợp lệ' })
  type?: ObjectType;

  @IsOptional()
  @IsEnum(TaskStatus, { message: 'Trạng thái không hợp lệ' })
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(Priority, { message: 'Mức độ ưu tiên không hợp lệ' })
  priority?: Priority;

  @IsOptional()
  @IsEnum(ObjectLifecycle, { message: 'Vòng đời không hợp lệ' })
  lifecycle?: ObjectLifecycle;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  unassigned?: any;

  /** C1: chỉ các Việc được giao cho tôi (kể cả ở Không gian chung của người khác). */
  @IsOptional()
  assignedToMe?: any;

  /** Số mục tối đa trả về (mặc định và tối đa 500). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
