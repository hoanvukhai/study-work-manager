import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { StudyService } from './study.service';
import { AddCardsDto, CreateSessionDto, DueQueryDto, ReviewCardDto, SessionsQueryDto, StudyScopeDto, UpdateCardDto } from './dto/study.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

/**
 * Khu Học tập (QD-66): bộ thẻ (mục loại DECK, tạo, đổi tên, xoá qua `/objects` như mọi mục), thẻ trong bộ, ôn hôm nay,
 * số liệu. Không còn tạo thẻ từ dòng «Hỏi :: Đáp» trong ghi chú (QD-53); nhập tệp .md vẫn đọc các dòng đó.
 */
@Controller('study')
@UseGuards(JwtAuthGuard)
export class StudyController {
  constructor(private readonly studyService: StudyService) {}

  @Get('decks')
  listDecks(@CurrentUser('id') userId: string, @Query() query: StudyScopeDto) {
    return this.studyService.listDecks(userId, query);
  }

  @Get('decks/:id')
  getDeck(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.studyService.getDeck(userId, id);
  }

  @Post('decks/:id/cards')
  addCards(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddCardsDto) {
    return this.studyService.addCards(userId, id, dto.cards);
  }

  @Patch('cards/:id')
  updateCard(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCardDto) {
    return this.studyService.updateCard(userId, id, dto);
  }

  @Delete('cards/:id')
  removeCard(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.studyService.removeCard(userId, id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('cards/:id/restore')
  restoreCard(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.studyService.restoreCard(userId, id);
  }

  @Get('due')
  getDue(@CurrentUser('id') userId: string, @Query() query: DueQueryDto) {
    return this.studyService.getDue(userId, query.limit ?? 20, new Date(), { spaceId: query.spaceId, deckId: query.deckId });
  }

  @Get('due-by-space')
  dueBySpace(@CurrentUser('id') userId: string) {
    return this.studyService.dueBySpace(userId);
  }

  @HttpCode(HttpStatus.OK)
  @Post('cards/:id/review')
  review(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewCardDto) {
    return this.studyService.review(userId, id, dto.grade);
  }

  @Get('sessions')
  listSessions(@CurrentUser('id') userId: string, @Query() query: SessionsQueryDto) {
    return this.studyService.listSessions(userId, query);
  }

  @Post('sessions')
  createSession(@CurrentUser('id') userId: string, @Body() dto: CreateSessionDto) {
    return this.studyService.createSession(userId, dto.minutes, dto.objectId, dto.spaceId);
  }

  /** Tổng phút tập trung, số phiên của một mục (khung chi tiết của việc). */
  @Get('objects/:id/focus')
  focusOf(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.studyService.focusOf(userId, id);
  }

  @Get('stats')
  getStats(@CurrentUser('id') userId: string, @Query() query: StudyScopeDto) {
    return this.studyService.getStats(userId, new Date(), query);
  }
}
