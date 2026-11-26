import { IsUUID, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { RelationType } from '@prisma/client';

export class CreateRelationDto {
  @IsUUID('4', { message: 'Mã đối tượng nguồn không hợp lệ' })
  @IsNotEmpty({ message: 'Đối tượng nguồn không được để trống' })
  fromObjectId: string;

  @IsUUID('4', { message: 'Mã đối tượng đích không hợp lệ' })
  @IsNotEmpty({ message: 'Đối tượng đích không được để trống' })
  toObjectId: string;

  /** Đã bỏ các loại cũ và PARENT_OF: chỉ còn RELATES_TO. */
  @IsEnum(RelationType, { message: 'Loại quan hệ phải là RELATES_TO' })
  @IsIn(['RELATES_TO'], { message: 'Loại quan hệ phải là RELATES_TO' })
  relationType: RelationType;

  /** Nhãn / đoạn trích (tối đa 300 ký tự). */
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'Nhãn liên kết tối đa 300 ký tự' })
  label?: string;
}
