import { IsOptional, IsUUID, IsDateString, IsString } from 'class-validator';

export class CalendarQueryDto {
  @IsOptional()
  @IsDateString({}, { message: 'Từ ngày phải đúng định dạng ngày tháng' })
  from?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Đến ngày phải đúng định dạng ngày tháng' })
  to?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;

  /** Lọc theo loại, cách nhau bằng dấu phẩy: CLASS,EXAM (thời khoá biểu) hoặc `plain` = bỏ buổi học và thi. */
  @IsOptional()
  @IsString()
  kinds?: string;
}
