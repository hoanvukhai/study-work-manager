import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class ReviewCardDto {
  @IsIn(['AGAIN', 'HARD', 'GOOD', 'EASY'], { message: 'Mức chấm phải là AGAIN, HARD, GOOD hoặc EASY' })
  grade: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
}

export class CreateSessionDto {
  @IsInt({ message: 'Số phút phải là số nguyên' })
  @Min(1, { message: 'Phiên học tối thiểu 1 phút' })
  @Max(240, { message: 'Phiên học tối đa 240 phút' })
  minutes: number;

  @IsOptional()
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  objectId?: string;
}

export class StudyScopeDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;
}

export class DueQueryDto extends StudyScopeDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  /** Chỉ lấy thẻ của các ghi chú này (cách nhau bởi dấu phẩy, tối đa 20). */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').map((v) => v.trim()).filter(Boolean) : value))
  @IsArray()
  @ArrayMaxSize(20, { message: 'Tối đa 20 ghi chú' })
  @IsUUID('4', { each: true, message: 'Mã ghi chú không hợp lệ' })
  noteIds?: string[];
}
