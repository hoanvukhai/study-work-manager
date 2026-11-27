import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class LibraryQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  /** Chỉ còn ghi chú; giữ tham số cho chỗ gọi cũ. */
  @IsOptional()
  @IsIn(['NOTE'], { message: 'Loại phải là NOTE' })
  type?: 'NOTE';

  /** Lọc theo loại mục trong khu Ghi chú: ghi chú chữ (`note`), liên kết (`link`), hoặc sơ đồ (`diagram`). */
  @IsOptional()
  @IsIn(['note', 'link', 'diagram'], { message: 'Loại ghi chú phải là note, link hoặc diagram' })
  kind?: 'note' | 'link' | 'diagram';

  /** Chỉ ghi chú nối với mục này (việc, sự kiện, bộ thẻ). */
  @IsOptional()
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  linkedTo?: string;

  /** Nối với loại nào: việc, sự kiện, bộ thẻ, hoặc chưa nối với mục nào. */
  @IsOptional()
  @IsIn(['task', 'event', 'deck', 'none'], { message: 'Bộ lọc nối không hợp lệ' })
  link?: 'task' | 'event' | 'deck' | 'none';

  /** `cards`: chỉ các mục đang có thẻ đến hạn ôn; `source`: chỉ ghi chú có gắn nguồn URL. */
  @IsOptional()
  @IsIn(['cards', 'source'], { message: 'Bộ lọc không hợp lệ' })
  has?: 'cards' | 'source';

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
