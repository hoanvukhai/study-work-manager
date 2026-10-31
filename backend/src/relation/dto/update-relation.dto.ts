import { IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdateRelationDto {
  /** Nhãn "vì sao nối" (tối đa 300 ký tự); chuỗi rỗng hoặc null = xoá nhãn. */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(300, { message: 'Nhãn liên kết tối đa 300 ký tự' })
  label?: string | null;
}
