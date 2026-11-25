import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ReviewCardDto {
  @IsIn(['AGAIN', 'HARD', 'GOOD', 'EASY'], { message: 'Mức chấm phải là AGAIN, HARD, GOOD hoặc EASY' })
  grade: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
}

export class CreateSessionDto {
  @IsInt({ message: 'Số phút phải là số nguyên' })
  @Min(1, { message: 'Phiên học tối thiểu 1 phút' })
  @Max(240, { message: 'Phiên học tối đa 240 phút' })
  minutes: number;

  @IsOptional()
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  objectId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;
}

export class StudyScopeDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;
}

export class SessionsQueryDto extends StudyScopeDto {
  @IsOptional()
  @IsDateString({}, { message: 'Mốc bắt đầu không hợp lệ' })
  from?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Mốc kết thúc không hợp lệ' })
  to?: string;
}

export class DueQueryDto extends StudyScopeDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  /** Chỉ ôn một bộ thẻ (QD-66). */
  @IsOptional()
  @IsUUID('4', { message: 'Mã bộ thẻ không hợp lệ' })
  deckId?: string;
}

/** Một thẻ khi thêm (QD-66): hai mặt bắt buộc (máy chủ cắt khoảng trắng, kiểm độ dài), ghi chú nguồn tuỳ chọn. */
export class CardInputDto {
  @IsString({ message: 'Mặt trước phải là chữ' })
  front: string;

  @IsString({ message: 'Mặt sau phải là chữ' })
  back: string;

  @IsOptional()
  @IsUUID('4', { message: 'Mã ghi chú nguồn không hợp lệ' })
  noteId?: string;
}

export class AddCardsDto {
  @IsArray({ message: 'Danh sách thẻ không hợp lệ' })
  @ArrayMinSize(1, { message: 'Chưa có thẻ nào để thêm' })
  @ArrayMaxSize(500, { message: 'Mỗi lần thêm tối đa 500 thẻ' })
  @ValidateNested({ each: true })
  @Type(() => CardInputDto)
  // Khai báo rõ kiểu: plugin Swagger sinh đường dẫn tuyệt đối sai cho lớp lồng nhau khi build (như AcceptBlocksDto)
  @ApiProperty({ type: () => [CardInputDto] })
  cards: CardInputDto[];
}

export class UpdateCardDto {
  @IsOptional()
  @IsString({ message: 'Mặt trước phải là chữ' })
  front?: string;

  @IsOptional()
  @IsString({ message: 'Mặt sau phải là chữ' })
  back?: string;
}
