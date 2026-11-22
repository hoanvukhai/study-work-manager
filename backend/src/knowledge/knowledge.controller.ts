import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { IsArray, IsIn, IsOptional, IsUUID } from 'class-validator';
import { Transform } from 'class-transformer';
import { ObjectType } from '@prisma/client';
import { KnowledgeService } from './knowledge.service';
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
}

@Controller('knowledge')
@UseGuards(JwtAuthGuard)
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Get('graph')
  getGraph(@CurrentUser('id') userId: string, @Query() query: GraphQueryDto) {
    return this.knowledgeService.getGraph(userId, query.spaceId, query.types);
  }
}
