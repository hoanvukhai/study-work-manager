import { IsOptional, IsUUID } from 'class-validator';

/** Đặt mốc cho một việc (24/11): `milestoneId` bỏ trống hoặc null là gỡ khỏi mốc. */
export class SetMilestoneDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã mốc không hợp lệ' })
  milestoneId?: string | null;
}
