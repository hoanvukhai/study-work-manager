import {
  Controller, Get, Post, Patch, Put, Delete,
  Body, Param, Query, UseGuards, Res,
  ParseUUIDPipe, HttpCode,
} from '@nestjs/common';
import { Response } from 'express';
import { ObjectsService } from './objects.service';
import { CreateObjectDto } from './dto/create-object.dto';
import { UpdateObjectDto } from './dto/update-object.dto';
import { QueryObjectsDto } from './dto/query-objects.dto';
import { LifecycleActionDto } from './dto/lifecycle-action.dto';
import { CopyObjectDto } from './dto/copy-object.dto';
import { SetMilestoneDto } from './dto/set-milestone.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('objects')
@UseGuards(JwtAuthGuard)
export class ObjectsController {
  constructor(private readonly objectsService: ObjectsService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateObjectDto) {
    return this.objectsService.create(userId, dto);
  }

  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: QueryObjectsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const [items, total] = await Promise.all([
      this.objectsService.findAll(userId, query),
      this.objectsService.countAll(userId, query),
    ]);
    res.setHeader('X-Total-Count', String(total));
    return items;
  }

  @Delete('trash/empty')
  emptyTrash(@CurrentUser('id') userId: string) {
    return this.objectsService.emptyTrash(userId);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.objectsService.findAccessible(userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateObjectDto,
  ) {
    return this.objectsService.update(userId, id, dto);
  }

  /** Việc lặp: bỏ qua lần này (thành Đã huỷ), sinh lần sau theo lịch. */
  @Post(':id/skip')
  @HttpCode(200)
  skip(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.objectsService.skipOccurrence(userId, id);
  }

  /** Đặt hoặc gỡ mốc của một việc (thanh chọn nhiều việc, Bảng tính). */
  @Put(':id/milestone')
  setMilestone(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SetMilestoneDto) {
    return this.objectsService.setMilestone(userId, id, dto.milestoneId ?? null);
  }

  @Patch(':id/lifecycle')
  updateLifecycle(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: LifecycleActionDto,
  ) {
    return this.objectsService.updateLifecycle(userId, id, dto.action);
  }

  @Delete(':id')
  remove(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.objectsService.remove(userId, id);
  }

  /** Tạo bản sao (QD-47) ở Không gian `spaceId`, mặc định là Không gian hiện tại. */
  @Post(':id/copy')
  copy(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CopyObjectDto) {
    return this.objectsService.copy(userId, id, dto.spaceId);
  }

  @Post(':id/spaces/:spaceId')
  attachToSpace(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) objectId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
  ) {
    return this.objectsService.attachToSpace(userId, spaceId, objectId);
  }

  @Delete(':id/spaces/:spaceId')
  removeFromSpace(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) objectId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
  ) {
    return this.objectsService.removeFromSpace(userId, spaceId, objectId);
  }
}
