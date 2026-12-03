import { IsOptional, IsUUID } from 'class-validator';

/** Tạo bản sao (QD-47): chủ đề đích; bỏ trống thì chép ngay trong chủ đề hiện tại. */
export class CopyObjectDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã chủ đề không hợp lệ' })
  spaceId?: string;
}
