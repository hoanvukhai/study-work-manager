import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class QuickAddDto {
  @IsString()
  @IsNotEmpty({ message: 'Hãy gõ nội dung việc cần thêm' })
  @MaxLength(500, { message: 'Tối đa 500 ký tự' })
  text: string;
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class ScheduleQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(14)
  days?: number;

  @IsOptional()
  @Matches(HHMM, { message: 'Giờ bắt đầu phải có dạng HH:mm' })
  dayStart?: string;

  @IsOptional()
  @Matches(HHMM, { message: 'Giờ kết thúc phải có dạng HH:mm' })
  dayEnd?: string;

  /** Chỉ xếp việc của một Không gian (gợi ý nằm ở khu Thời gian của Không gian đó, plan/12 7.3). Giờ bận vẫn tính mọi sự kiện. */
  @IsOptional()
  @IsUUID('4', { message: 'Không gian không hợp lệ' })
  spaceId?: string;
}

export class AcceptBlockDto {
  @IsUUID('4', { message: 'Mã việc không hợp lệ' })
  taskId: string;

  @IsDateString({}, { message: 'Giờ bắt đầu không hợp lệ' })
  start: string;

  @IsDateString({}, { message: 'Giờ kết thúc không hợp lệ' })
  end: string;
}

export class AcceptBlocksDto {
  @IsArray()
  @ArrayMaxSize(50, { message: 'Tối đa 50 khối một lần' })
  @ValidateNested({ each: true })
  @Type(() => AcceptBlockDto)
  // Khai báo rõ kiểu: plugin Swagger sinh đường dẫn tuyệt đối sai cho lớp lồng nhau khi build
  @ApiProperty({ type: () => [AcceptBlockDto] })
  blocks: AcceptBlockDto[];
}
