import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class LibraryQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  /** Chỉ còn ghi chú (Thư viện đã gộp vào Ghi chú, QD-61); giữ tham số cho chỗ gọi cũ. */
  @IsOptional()
  @IsIn(['NOTE'], { message: 'Loại phải là NOTE' })
  type?: 'NOTE';

  /** Nguồn của ghi chú (QD-61): video (YouTube) hoặc liên kết web. */
  @IsOptional()
  @IsIn(['video', 'link'], { message: 'Nguồn phải là video hoặc link' })
  kind?: 'video' | 'link';

  /** Chỉ ghi chú nối với mục này (việc, sự kiện, bộ thẻ). */
  @IsOptional()
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  linkedTo?: string;

  /** Nối với loại nào: việc, sự kiện, bộ thẻ, hoặc chưa nối với mục nào. */
  @IsOptional()
  @IsIn(['task', 'event', 'deck', 'none'], { message: 'Bộ lọc nối không hợp lệ' })
  link?: 'task' | 'event' | 'deck' | 'none';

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
