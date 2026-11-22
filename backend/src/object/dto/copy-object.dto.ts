import { IsOptional, IsUUID } from 'class-validator';

/** Tạo bản sao (QD-47): Không gian đích; bỏ trống thì chép ngay trong Không gian hiện tại. */
export class CopyObjectDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;
}
