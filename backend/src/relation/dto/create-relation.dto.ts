import { IsUUID, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { RelationType } from '@prisma/client';

export class CreateRelationDto {
  @IsUUID('4', { message: 'Mã đối tượng nguồn không hợp lệ' })
  @IsNotEmpty({ message: 'Đối tượng nguồn không được để trống' })
  fromObjectId: string;

  @IsUUID('4', { message: 'Mã đối tượng đích không hợp lệ' })
  @IsNotEmpty({ message: 'Đối tượng đích không được để trống' })
  toObjectId: string;

  /** Đã bỏ các loại cũ (QD-48, QD-84): chỉ còn RELATES_TO và PARENT_OF (gắn việc vào Mốc, QD-46). */
  @IsEnum(RelationType, { message: 'Loại quan hệ phải là RELATES_TO hoặc PARENT_OF' })
  @IsIn(['RELATES_TO', 'PARENT_OF'], { message: 'Loại quan hệ phải là RELATES_TO hoặc PARENT_OF' })
  relationType: RelationType;

  /** Nhãn / đoạn trích (tối đa 300 ký tự). */
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'Nhãn liên kết tối đa 300 ký tự' })
  label?: string;
}
