import { ApiProperty } from '@nestjs/swagger';
import { ReflectionKind, ReflectionSource, ReflectPref, Priority } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ValidateNested,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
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

export class NeedLearningDto {
  @IsUUID('4', { message: 'Mã việc không hợp lệ' })
  sourceId: string;

  @IsString()
  @IsNotEmpty({ message: 'Hãy nhập tên mục cần học' })
  @MaxLength(255, { message: 'Tên tối đa 255 ký tự' })
  title: string;

  /** true = việc gốc chờ học xong (tạo phụ thuộc). */
  @IsOptional()
  @IsBoolean()
  wait?: boolean;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;
}

export class LearningListQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

  @IsOptional()
  @IsIn(['open', 'done'], { message: 'Trạng thái phải là open hoặc done' })
  status?: 'open' | 'done';
}

export class PendingQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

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
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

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
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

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

export class SpawnBatchItemDto {
  @IsString()
  @MaxLength(5000, { message: 'Đoạn trích quá dài' })
  excerpt: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Tiêu đề tối đa 255 ký tự' })
  title?: string;
}

export class SpawnBatchDto {
  @IsUUID('4', { message: 'Mã mục nguồn không hợp lệ' })
  sourceId: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Chọn ít nhất một dòng' })
  @ArrayMaxSize(20, { message: 'Tối đa 20 dòng một lần' })
  @ValidateNested({ each: true })
  @Type(() => SpawnBatchItemDto)
  // Khai báo rõ kiểu: plugin Swagger sinh đường dẫn tuyệt đối sai cho lớp lồng nhau khi build
  @ApiProperty({ type: () => [SpawnBatchItemDto] })
  items: SpawnBatchItemDto[];

  @IsOptional()
  @IsDateString({}, { message: 'Hạn chót không hợp lệ' })
  dueDate?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID('4', { each: true, message: 'Mã Không gian không hợp lệ' })
  spaceIds?: string[] | null;

  /** Dòng sau phụ thuộc dòng trước (DEPENDS_ON). */
  @IsOptional()
  @IsBoolean()
  chain?: boolean;
}

export class ExportQueryDto {
  @IsOptional()
  @Matches(DAY_KEY, { message: 'Ngày bắt đầu phải có dạng YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(DAY_KEY, { message: 'Ngày kết thúc phải có dạng YYYY-MM-DD' })
  to?: string;
}

export class LibraryQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

  @IsOptional()
  @IsIn(['NOTE', 'REFERENCE'], { message: 'Loại phải là NOTE hoặc REFERENCE' })
  type?: 'NOTE' | 'REFERENCE';

  @IsOptional()
  @IsIn(['lessons', 'applied', 'cards'], { message: 'Bộ lọc không hợp lệ' })
  has?: 'lessons' | 'applied' | 'cards';

  @IsOptional()
  @IsIn(['updated', 'lessons', 'recentLesson', 'title'], { message: 'Cách sắp xếp không hợp lệ' })
  sort?: 'updated' | 'lessons' | 'recentLesson' | 'title';

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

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

export class BadgesQueryDto {
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId: string;
}
