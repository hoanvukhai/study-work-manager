import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class LibraryQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @IsOptional()
  @IsIn(['NOTE', 'REFERENCE'], { message: 'Loại phải là NOTE hoặc REFERENCE' })
  type?: 'NOTE' | 'REFERENCE';

  /** `cards`: chỉ các mục đang có thẻ đến hạn ôn. */
  @IsOptional()
  @IsIn(['cards'], { message: 'Bộ lọc không hợp lệ' })
  has?: 'cards';

  @IsOptional()
  @IsIn(['updated', 'title'], { message: 'Cách sắp xếp không hợp lệ' })
  sort?: 'updated' | 'title';

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
