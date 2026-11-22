import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class ListNotificationsDto {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  unreadOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class UpdateNotificationSettingsDto {
  @IsOptional()
  @IsInt({ message: 'Thời gian nhắc trước phải là số phút' })
  @Min(5, { message: 'Nhắc trước tối thiểu 5 phút' })
  @Max(10080, { message: 'Nhắc trước tối đa 7 ngày' })
  remindBeforeMinutes?: number;

  @IsOptional()
  @IsBoolean()
  quietHoursEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1439)
  quietStartMinute?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1439)
  quietEndMinute?: number;

  @IsOptional()
  @IsBoolean()
  enableDeadline?: boolean;

  @IsOptional()
  @IsBoolean()
  enableOverdue?: boolean;

  @IsOptional()
  @IsBoolean()
  enableEvent?: boolean;

  @IsOptional()
  @IsBoolean()
  enableDigest?: boolean;

  @IsOptional()
  @IsBoolean()
  enableStudy?: boolean;

  /** Cờ cũ (thông báo «việc được mở khoá» đã bỏ cùng «Đang chờ», QD-48), giữ để tương thích. */
  @IsOptional()
  @IsBoolean()
  enableUnblocked?: boolean;

  /** Gửi bản tin sáng qua email (cần cấu hình SMTP). */
  @IsOptional()
  @IsBoolean()
  emailDigest?: boolean;

  /** Cờ cũ (nhắc đúc kết đã gỡ), giữ để tương thích. */
  @IsOptional()
  @IsBoolean()
  emailWeekly?: boolean;
}
