import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AiService } from './ai.service';

class ObjectIdDto {
  @IsUUID('4', { message: 'Mã mục không hợp lệ' })
  objectId: string;
}
class NoteIdDto {
  @IsUUID('4', { message: 'Mã ghi chú không hợp lệ' })
  noteId: string;
}
class WeekDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(520)
  offset?: number;
}

@ApiTags('Trợ lý AI (có duyệt)')
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get('status')
  status(@CurrentUser('id') userId: string) {
    return this.ai.status(userId);
  }

  @HttpCode(HttpStatus.OK)
  @Post('cards')
  cards(@CurrentUser('id') userId: string, @Body() dto: NoteIdDto) {
    return this.ai.cards(userId, dto.noteId);
  }

  /** ✨ Gợi ý các bước cho một việc (chỉ bản nháp, không lưu). */
  @HttpCode(HttpStatus.OK)
  @Post('steps')
  steps(@CurrentUser('id') userId: string, @Body() dto: ObjectIdDto) {
    return this.ai.steps(userId, dto.objectId);
  }

  @HttpCode(HttpStatus.OK)
  @Post('weekly-summary')
  weekly(@CurrentUser('id') userId: string, @Body() dto: WeekDto) {
    return this.ai.weeklySummary(userId, dto.offset ?? 0);
  }
}
