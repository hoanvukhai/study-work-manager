import { ReflectionKind, ReflectionSource, ReflectPref, Priority } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateReflectionDto {
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  objectId: string;

  @IsEnum(ReflectionKind, { message: 'Cách ghi bài học không hợp lệ' })
  kind: ReflectionKind;

  @IsOptional()
  @IsUUID('4', { message: 'Mã ghi chú không hợp lệ' })
  noteId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Tiêu đề tối đa 255 ký tự' })
  newNoteTitle?: string;

  /** Độ dài thật được kiểm tra trong service để trả đúng câu thông báo (1–5000 ký tự). */
  @IsOptional()
  @IsString()
  @MaxLength(20000, { message: 'Hãy viết bài học (1–5.000 ký tự)' })
  content?: string;

  @IsOptional()
  @IsBoolean()
  includeObjectNotes?: boolean;

  @IsOptional()
  @IsEnum(ReflectionSource, { message: 'Nguồn đúc kết không hợp lệ' })
  source?: ReflectionSource;
}

export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export class ReflectionHistoryQueryDto {
  @IsOptional()
  @Matches(DAY_KEY, { message: 'Ngày bắt đầu phải có dạng YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(DAY_KEY, { message: 'Ngày kết thúc phải có dạng YYYY-MM-DD' })
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeSkipped?: boolean;

  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsIn(['TASK', 'EVENT', 'REFERENCE'], { message: 'Loại mục không hợp lệ' })
  objectType?: 'TASK' | 'EVENT' | 'REFERENCE';
}

export class SpawnDto {
  @IsUUID('4', { message: 'Mã mục nguồn không hợp lệ' })
  sourceId: string;

  @IsOptional()
  @IsIn(['TASK', 'EVENT'], { message: 'Chỉ tạo được Việc hoặc Sự kiện từ ghi chú' })
  type?: 'TASK' | 'EVENT';

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Tiêu đề tối đa 255 ký tự' })
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000, { message: 'Đoạn trích quá dài' })
  excerpt?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Hạn chót không hợp lệ' })
  dueDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Thời gian bắt đầu không hợp lệ' })
  startAt?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Thời gian kết thúc không hợp lệ' })
  endAt?: string;

  @IsOptional()
  @IsEnum(Priority, { message: 'Mức độ ưu tiên không hợp lệ' })
  priority?: Priority;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10080)
  estimatedMinutes?: number;

  @IsOptional()
  @IsEnum(ReflectPref, { message: 'Tuỳ chọn nhắc đúc kết không hợp lệ' })
  reflectPref?: ReflectPref;

  /** Bỏ trống/null = dùng các Không gian của nguồn; [] = Hộp nhận. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID('4', { each: true, message: 'Mã Không gian không hợp lệ' })
  spaceIds?: string[] | null;
}

export class BadgesQueryDto {
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId: string;
}
