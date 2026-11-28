import { Transform } from 'class-transformer';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class SearchQueryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Từ khoá phải là chuỗi ký tự' })
  @MinLength(2, { message: 'Từ khoá cần ít nhất 2 ký tự' })
  @MaxLength(100, { message: 'Từ khoá tối đa 100 ký tự' })
  q!: string;

  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId!: string;
}
