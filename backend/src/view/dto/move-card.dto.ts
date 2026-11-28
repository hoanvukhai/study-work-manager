import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class MoveCardDto {
  @IsUUID('4', { message: 'Mã việc không hợp lệ' })
  objectId: string;

  @IsEnum(TaskStatus, { message: 'Trạng thái không hợp lệ' })
  status: TaskStatus;

  /** Cột tự đặt nơi thả (QD-49); có thì trạng thái theo nhóm của cột. */
  @IsOptional()
  @IsUUID('4', { message: 'Mã cột không hợp lệ' })
  columnId?: string;

  /** Thẻ nằm ngay TRÊN chỗ thả (không có nếu thả lên đầu cột). */
  @IsOptional()
  @IsUUID('4', { message: 'Mã thẻ phía trên không hợp lệ' })
  beforeId?: string;

  /** Thẻ nằm ngay DƯỚI chỗ thả (không có nếu thả xuống cuối cột). */
  @IsOptional()
  @IsUUID('4', { message: 'Mã thẻ phía dưới không hợp lệ' })
  afterId?: string;
}
