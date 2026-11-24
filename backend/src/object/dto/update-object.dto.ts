import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateNested, IsInt, Min, Max, IsString, IsOptional, IsEnum, MaxLength, IsDateString, ValidateIf, IsUUID, IsArray, ArrayMaxSize } from 'class-validator';
import { Type } from 'class-transformer';
import { RecurrenceDto } from './recurrence.dto';
import { StepDto } from './step.dto';
import { MAX_STEPS } from '../steps';
import { ObjectType, TaskStatus, Priority, ObjectLifecycle, ObjectKind } from '@prisma/client';

export class UpdateObjectDto {
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Tiêu đề tối đa 255 ký tự' })
  title?: string;

  /** Nội dung ghi chú (chỉ loại NOTE; loại khác gửi chữ không rỗng thì 400, QD-76). */
  @IsOptional()
  @IsString()
  @MaxLength(100000, { message: 'Nội dung tối đa 100.000 ký tự' })
  body?: string;

  /** Các bước của Việc (không phải Mốc; loại khác gửi danh sách không rỗng thì 400, QD-76). */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_STEPS, { message: `Tối đa ${MAX_STEPS} bước` })
  @ValidateNested({ each: true })
  @Type(() => StepDto)
  @ApiPropertyOptional({ type: () => StepDto, isArray: true })
  steps?: StepDto[];

  @IsOptional()
  @IsEnum(TaskStatus, { message: 'Trạng thái không hợp lệ' })
  status?: TaskStatus;

  /** Cột tự đặt (QD-49): đặt việc vào cột, trạng thái theo nhóm của cột. null = về cột đầu của nhóm hiện tại. */
  @IsOptional()
  @IsUUID('4', { message: 'Mã cột không hợp lệ' })
  columnId?: string | null;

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

  /** Đổi phân loại của Việc (LEARNING, MILESTONE); null = bỏ. */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsEnum(ObjectKind, { message: 'Phân loại không hợp lệ' })
  kind?: ObjectKind | null;

  @IsOptional()
  metadata?: any;
}
