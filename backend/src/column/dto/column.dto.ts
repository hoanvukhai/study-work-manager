import { ArrayMaxSize, IsArray, IsIn, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class CreateColumnDto {
  @IsString({ message: 'Tên cột phải là chữ' })
  @IsNotEmpty({ message: 'Tên cột không được để trống' })
  @MaxLength(40, { message: 'Tên cột tối đa 40 ký tự' })
  name: string;

  /** Nhóm của cột: Cần làm, Đang làm hoặc Xong (Đã huỷ chỉ có một cột). */
  @IsIn(['TODO', 'IN_PROGRESS', 'DONE'], { message: 'Nhóm phải là TODO, IN_PROGRESS hoặc DONE' })
  group: TaskStatus;
}

export class RenameColumnDto {
  @IsString({ message: 'Tên cột phải là chữ' })
  @IsNotEmpty({ message: 'Tên cột không được để trống' })
  @MaxLength(40, { message: 'Tên cột tối đa 40 ký tự' })
  name: string;
}

export class ReorderColumnsDto {
  /** Mọi cột của Không gian theo thứ tự mới (cột không đổi nhóm). */
  @IsArray({ message: 'Danh sách cột không hợp lệ' })
  @ArrayMaxSize(10, { message: 'Mỗi Không gian tối đa 10 cột' })
  @IsUUID('4', { each: true, message: 'Mã cột không hợp lệ' })
  ids: string[];
}
