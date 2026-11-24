import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateNested, IsInt, Min, Max, IsString, IsNotEmpty, IsOptional, IsEnum, MaxLength, IsUUID, IsDateString, IsArray, ArrayMaxSize } from 'class-validator';
import { Type } from 'class-transformer';
import { RecurrenceDto } from './recurrence.dto';
import { StepDto } from './step.dto';
import { MAX_STEPS } from '../steps';
import { ObjectType, TaskStatus, Priority, ObjectKind } from '@prisma/client';

export class CreateObjectDto {
  @IsEnum(ObjectType, { message: 'Loại đối tượng phải là TASK, NOTE, EVENT, DECK hoặc REFERENCE' })
  type: ObjectType;

  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề không được để trống' })
  @MaxLength(255, { message: 'Tiêu đề tối đa 255 ký tự' })
  title: string;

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
  estimatedMinutes?: number;

  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  /** Cột tự đặt (QD-49), phải thuộc Không gian của việc; trạng thái theo nhóm của cột. */
  @IsOptional()
  @IsUUID('4', { message: 'Mã cột không hợp lệ' })
  columnId?: string;

  /** Phân loại thêm, chỉ dùng cho Việc: LEARNING (cũ, không còn dùng) hoặc MILESTONE (Mốc). */
  @IsOptional()
  @IsEnum(ObjectKind, { message: 'Phân loại không hợp lệ' })
  kind?: ObjectKind;

  /** Luật lặp lại (chỉ Task có hạn chót / Event có giờ bắt đầu). null = bỏ lặp. */
  @IsOptional()
  @ValidateNested()
  @Type(() => RecurrenceDto)
  @ApiPropertyOptional({ type: () => RecurrenceDto, nullable: true })
  recurrence?: RecurrenceDto | null;

  @IsOptional()
  metadata?: any;
}
