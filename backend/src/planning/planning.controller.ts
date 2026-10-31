import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, UseGuards } from '@nestjs/common';
import { AcceptBlocksDto, QuickAddDto, ScheduleQueryDto } from './quick-add.dto';
import { PlanningService } from './planning.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('planning')
@UseGuards(JwtAuthGuard)
export class PlanningController {
  constructor(private readonly planningService: PlanningService) {}

  @HttpCode(HttpStatus.OK)
  @Post('quick-add/preview')
  quickAddPreview(@CurrentUser('id') userId: string, @Body() dto: QuickAddDto) {
    return this.planningService.quickAddPreview(userId, dto.text);
  }

  @Post('quick-add')
  quickAdd(@CurrentUser('id') userId: string, @Body() dto: QuickAddDto) {
    return this.planningService.quickAdd(userId, dto.text);
  }

  @Get('schedule-suggestions')
  scheduleSuggestions(@CurrentUser('id') userId: string, @Query() q: ScheduleQueryDto) {
    return this.planningService.scheduleSuggestions(userId, q);
  }

  @Post('schedule-suggestions/accept')
  acceptBlocks(@CurrentUser('id') userId: string, @Body() dto: AcceptBlocksDto) {
    return this.planningService.acceptBlocks(userId, dto.blocks);
  }

  @Get('overview')
  getOverview(@CurrentUser('id') userId: string) {
    return this.planningService.getOverview(userId);
  }
}
