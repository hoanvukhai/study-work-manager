import { Body, Controller, Get, Put, Query, UseGuards } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsIn, IsNumber, IsOptional, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ObjectType } from '@prisma/client';
import { KnowledgeService, MAX_GRAPH_NODES } from './knowledge.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

class GraphQueryDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  /** Các loại mục trên bản đồ, cách nhau bởi dấu phẩy (khu Bản đồ: `NOTE,TASK`, QD-58). Bỏ trống: mọi loại. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').map((v) => v.trim()).filter(Boolean) : value))
  @IsArray()
  @IsIn(Object.values(ObjectType), { each: true, message: 'Loại mục không hợp lệ' })
  types?: ObjectType[];

  /** Mục đang nối trên bản đồ (QD-78): luôn có trong kết quả, kể cả khi bình thường bị ẩn (việc đã huỷ, khối giờ, lần cũ của sự kiện lặp). */
  @IsOptional()
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  includeId?: string;
}

/** Toạ độ trên bản đồ: giới hạn rộng để chặn số vô lý, không ràng cỡ khung (mỗi máy một cỡ). */
const COORD_LIMIT = 1_000_000;

class MapPositionDto {
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  id: string;

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Toạ độ phải là số' })
  @Min(-COORD_LIMIT)
  @Max(COORD_LIMIT)
  x: number;

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Toạ độ phải là số' })
  @Min(-COORD_LIMIT)
  @Max(COORD_LIMIT)
  y: number;
}

/** Lưu vị trí các mục trên Bản đồ (QD-59): chấm vừa kéo, mục mới tự đặt, hoặc cả bản đồ khi «Xếp lại». */
class SavePositionsDto {
  @IsArray()
  @ArrayMaxSize(MAX_GRAPH_NODES, { message: `Tối đa ${MAX_GRAPH_NODES} mục một lần` })
  @ValidateNested({ each: true })
  @Type(() => MapPositionDto)
  positions: MapPositionDto[];
}

@Controller('knowledge')
@UseGuards(JwtAuthGuard)
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Get('graph')
  getGraph(@CurrentUser('id') userId: string, @Query() query: GraphQueryDto) {
    return this.knowledgeService.getGraph(userId, query.spaceId, query.types, query.includeId);
  }

  @Put('positions')
  savePositions(@CurrentUser('id') userId: string, @Body() dto: SavePositionsDto) {
    return this.knowledgeService.savePositions(userId, dto.positions);
  }
}
