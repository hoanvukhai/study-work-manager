import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AiService } from './ai.service';

export class ChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'], { message: 'Vai trò tin nhắn không hợp lệ' })
  role: 'user' | 'assistant';

  @ApiProperty()
  @IsString()
  @MinLength(1, { message: 'Nội dung tin nhắn không được để trống' })
  @MaxLength(4000, { message: 'Tin nhắn quá dài' })
  content: string;
}

export class ChatStreamDto {
  @ApiProperty({ enum: ['global', 'space'] })
  @IsIn(['global', 'space'], { message: 'Phạm vi không hợp lệ' })
  scope: 'global' | 'space';

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4', { message: 'Mã mục đang mở không hợp lệ' })
  activeObjectId?: string;

  @ApiProperty({ type: () => [ChatMessageDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Cần ít nhất một tin nhắn' })
  @ArrayMaxSize(12, { message: 'Quá nhiều tin nhắn trong một lượt gửi' })
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages: ChatMessageDto[];
}

@ApiTags('Trợ lý AI')
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get('status')
  status(@CurrentUser('id') userId: string) {
    return this.ai.status(userId);
  }

  /** Luồng chat AI theo phiên (SSE): hỗ trợ Toàn hệ thống & Trong Không gian, trích nguồn và bản nháp có duyệt. */
  @Post('chat/stream')
  @HttpCode(HttpStatus.OK)
  async chatStream(@CurrentUser('id') userId: string, @Body() dto: ChatStreamDto, @Req() req: Request, @Res() res: Response) {
    const ctrl = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) ctrl.abort();
    };
    req.on('close', onClose);

    let sseStarted = false;
    const ensureSseHeaders = () => {
      if (sseStarted) return;
      sseStarted = true;
      res.status(HttpStatus.OK);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
    };

    const writeEvent = (event: string, data: unknown) => {
      if (res.writableEnded || res.destroyed) return;
      ensureSseHeaders();
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      await this.ai.streamChat(
        userId,
        {
          scope: dto.scope,
          spaceId: dto.spaceId,
          activeObjectId: dto.activeObjectId,
          messages: dto.messages,
        },
        {
          status: (stage, label) => writeEvent('status', { stage, label }),
          meta: (data) => writeEvent('meta', data),
          delta: (text) => writeEvent('delta', { text }),
          done: (data) => writeEvent('done', data),
          error: (data) => writeEvent('error', data),
        },
        ctrl.signal,
      );
      if (sseStarted && !res.writableEnded) res.end();
    } catch (e) {
      // Lỗi trước khi mở SSE (chưa bật AI, 429 hết lượt, đang có yêu cầu chạy) → trả JSON lỗi HTTP chuẩn
      if (!sseStarted) throw e;
      writeEvent('error', { message: e instanceof Error ? e.message : 'Lỗi dịch vụ AI', retryable: true, remainingToday: 0 });
      if (!res.writableEnded) res.end();
    } finally {
      req.off('close', onClose);
    }
  }
}
