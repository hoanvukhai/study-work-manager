import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateNested, IsInt, Min, Max, IsString, IsOptional, IsEnum, MaxLength, IsDateString, IsUUID, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { RecurrenceDto } from './recurrence.dto';
import { ObjectType, TaskStatus, Priority, ObjectLifecycle, ReflectPref, ObjectKind } from '@prisma/client';

export class UpdateObjectDto {
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Tiêu đề tối đa 255 ký tự' })
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000, { message: 'Nội dung tối đa 100.000 ký tự' })
  description?: string;

  /** Nhắc đúc kết khi xong (chỉ Việc / Sự kiện). */
  @IsOptional()
  @IsEnum(ReflectPref, { message: 'Tuỳ chọn nhắc đúc kết không hợp lệ' })
  reflectPref?: ReflectPref;

  @IsOptional()
  @IsEnum(TaskStatus, { message: 'Trạng thái không hợp lệ' })
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(Priority, { message: 'Mức độ ưu tiên không hợp lệ' })
  priority?: Priority;

  @IsOptional()
  @IsDateString({}, { message: 'Hạn chót phải đúng định dạng ngày tháng' })
  dueDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Thời gian bắt đầu phải đúng định dạng ngày tháng' })
  startAt?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Thời gian kết thúc phải đúng định dạng ngày tháng' })
  endAt?: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsInt({ message: 'Thời gian ước lượng phải là số phút (số nguyên)' })
  @Min(1)
  @Max(10080)
  estimatedMinutes?: number | null;

  /** Luật lặp lại (chỉ Task có hạn chót / Event có giờ bắt đầu). null = bỏ lặp. */
  @IsOptional()
  @ValidateNested()
  @Type(() => RecurrenceDto)
  @ApiPropertyOptional({ type: () => RecurrenceDto, nullable: true })
  recurrence?: RecurrenceDto | null;

  /** C1: người được giao (chỉ Việc; phải là thành viên Không gian chung chứa việc). null = bỏ giao. */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID(undefined, { message: 'Mã người được giao không hợp lệ' })
  assigneeId?: string | null;

  /** spec/10: đổi phân loại (LEARNING, EXAM, MILESTONE); null = bỏ. Không đổi được từ hay sang CLASS. */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsEnum(ObjectKind, { message: 'Phân loại không hợp lệ' })
  kind?: ObjectKind | null;

  /** spec/10: môn học; null = bỏ khỏi môn. */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string | null;

  @IsOptional()
  metadata?: any;
}
