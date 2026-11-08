import { IsOptional, IsUUID } from 'class-validator';

export class KanbanQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã môn học không hợp lệ' })
  courseId?: string;
}
