import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ReflectionsService } from './reflections.service';
import { SpawnService } from './spawn.service';
import { LoopQueryService } from './loop-query.service';
import { LearningService } from './learning.service';
import {
  BadgesQueryDto,
  CreateReflectionDto,
  ExportQueryDto,
  LearningListQueryDto,
  LibraryQueryDto,
  NeedLearningDto,
  PaginationDto,
  PendingQueryDto,
  ReflectionHistoryQueryDto,
  SpawnBatchDto,
  SpawnDto,
} from './dto/loop.dto';

@ApiTags('Vòng Tri–Hành')
@Controller('loop')
@UseGuards(JwtAuthGuard)
export class LoopController {
  constructor(
    private readonly reflections: ReflectionsService,
    private readonly spawnService: SpawnService,
    private readonly query: LoopQueryService,
    private readonly learning: LearningService,
  ) {}

  @Post('need-learning')
  needLearning(@CurrentUser('id') userId: string, @Body() dto: NeedLearningDto) {
    return this.learning.needLearning(userId, dto);
  }

  @Get('learning')
  learningList(@CurrentUser('id') userId: string, @Query() q: LearningListQueryDto) {
    return this.learning.list(userId, q);
  }

  @Get('objects/:id')
  objectInfo(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.query.objectInfo(userId, id);
  }

  @Post('reflections')
  create(@CurrentUser('id') userId: string, @Body() dto: CreateReflectionDto) {
    return this.reflections.create(userId, dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('reflections/:id/undo')
  undo(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.reflections.undo(userId, id);
  }

  // Khai báo trước ":id" để "pending" không bị hiểu là id
  @Get('reflections/pending')
  pending(@CurrentUser('id') userId: string, @Query() q: PendingQueryDto) {
    return this.reflections.pending(userId, q.limit ?? 20, q.offset ?? 0, new Date(), { spaceId: q.spaceId, courseId: q.courseId });
  }

  @Get('reflections/export')
  async exportMarkdown(@CurrentUser('id') userId: string, @Query() q: ExportQueryDto, @Res({ passthrough: true }) res: Response) {
    const { filename, text } = await this.reflections.exportMarkdown(userId, q.from, q.to);
    res.set({ 'Content-Type': 'text/markdown; charset=utf-8', 'Content-Disposition': `attachment; filename="${filename}"` });
    return text;
  }

  @Get('reflections')
  history(@CurrentUser('id') userId: string, @Query() q: ReflectionHistoryQueryDto) {
    return this.reflections.list(userId, q);
  }

  @Post('spawn')
  spawn(@CurrentUser('id') userId: string, @Body() dto: SpawnDto) {
    return this.spawnService.spawn(userId, dto);
  }

  // Khai báo trước/độc lập với 'spawn' để không bị nhầm đường dẫn
  @Post('spawn/batch')
  spawnBatch(@CurrentUser('id') userId: string, @Body() dto: SpawnBatchDto) {
    return this.spawnService.spawnBatch(userId, dto);
  }

  @Get('library')
  library(@CurrentUser('id') userId: string, @Query() q: LibraryQueryDto) {
    return this.query.library(userId, q);
  }

  @Get('badges')
  badges(@CurrentUser('id') userId: string, @Query() q: BadgesQueryDto) {
    return this.query.badges(userId, q.spaceId);
  }
}
