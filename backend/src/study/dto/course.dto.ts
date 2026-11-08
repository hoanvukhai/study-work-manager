import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class CreateCourseDto {
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId: string;

  @IsString()
  @IsNotEmpty({ message: 'Tên môn học không được để trống' })
  @MaxLength(100, { message: 'Tên môn học tối đa 100 ký tự' })
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  teacher?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  credits?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  semester?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  targetGrade?: number;
}

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tên môn học không được để trống' })
  @MaxLength(100, { message: 'Tên môn học tối đa 100 ký tự' })
  name?: string;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(30)
  code?: string | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(100)
  teacher?: string | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  credits?: number | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(30)
  semester?: string | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  targetGrade?: number | null;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;
}

export class ListCoursesQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  includeArchived?: any;
}

export class GradeItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên thành phần điểm không được để trống' })
  @MaxLength(100)
  name: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01, { message: 'Trọng số phải lớn hơn 0' })
  @Max(100, { message: 'Trọng số tối đa 100' })
  weight: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  score?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  maxScore?: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID('4')
  objectId?: string | null;
}

export class UpdateGradeItemDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01, { message: 'Trọng số phải lớn hơn 0' })
  @Max(100, { message: 'Trọng số tối đa 100' })
  weight?: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  score?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  maxScore?: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID('4')
  objectId?: string | null;
}

export class CreateTimetableDto {
  @IsArray()
  @ArrayMaxSize(7)
  @Type(() => Number)
  @IsInt({ each: true })
  weekdays: number[];

  @Matches(HHMM, { message: 'Giờ bắt đầu phải có dạng HH:mm' })
  startTime: string;

  @Matches(HHMM, { message: 'Giờ kết thúc phải có dạng HH:mm' })
  endTime: string;

  @Matches(DAY, { message: 'Từ ngày phải có dạng YYYY-MM-DD' })
  fromDate: string;

  @Matches(DAY, { message: 'Đến ngày phải có dạng YYYY-MM-DD' })
  toDate: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  location?: string;
}

export class UpdateSeriesDto {
  @IsOptional()
  @Matches(HHMM, { message: 'Giờ bắt đầu phải có dạng HH:mm' })
  startTime?: string;

  @IsOptional()
  @Matches(HHMM, { message: 'Giờ kết thúc phải có dạng HH:mm' })
  endTime?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(100)
  location?: string | null;
}
