import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class InviteDto {
  @ApiProperty({ example: 'ban@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(255)
  email!: string;

  @ApiProperty({ enum: ['EDITOR', 'VIEWER'] })
  @IsIn(['EDITOR', 'VIEWER'], { message: 'Vai trò chỉ có thể là EDITOR hoặc VIEWER' })
  role!: 'EDITOR' | 'VIEWER';
}

export class AcceptInviteDto {
  @ApiPropertyOptional({ description: 'Mã trong liên kết mời (qua email)' })
  @ValidateIf((o: AcceptInviteDto) => !o.inviteId)
  @IsString()
  @MinLength(20)
  @MaxLength(100)
  token?: string;

  @ApiPropertyOptional({ description: 'Mã lời mời gửi tới email của chính bạn (xem GET /invites/mine)' })
  @ValidateIf((o: AcceptInviteDto) => !o.token)
  @IsUUID()
  inviteId?: string;
}

export class MemberRoleDto {
  @ApiProperty({ enum: ['EDITOR', 'VIEWER'] })
  @IsIn(['EDITOR', 'VIEWER'], { message: 'Vai trò chỉ có thể là EDITOR hoặc VIEWER' })
  role!: 'EDITOR' | 'VIEWER';
}

export class CommentDto {
  @ApiProperty({ maxLength: 5000 })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Bình luận không được để trống' })
  @MaxLength(5000, { message: 'Bình luận tối đa 5000 ký tự' })
  content!: string;
}

export class ActivityQueryDto {
  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ description: 'Mốc thời gian ISO: chỉ lấy hoạt động cũ hơn mốc này' })
  @IsOptional()
  @IsString()
  before?: string;
}
