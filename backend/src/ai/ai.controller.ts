import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Logger,
  Post,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AiAttachmentService, MAX_ATTACHMENTS_PER_MESSAGE, MAX_DOC_BYTES } from './ai-attachment.service';
import { AiService } from './ai.service';

export class ChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'], { message: 'Vai trò tin nhắn không hợp lệ' })
  role: 'user' | 'assistant';

  @ApiProperty()
  @IsString()
  @MaxLength(12000, { message: 'Tin nhắn quá dài (tối đa 4.000 ký tự cho câu hỏi)' })
  content: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_ATTACHMENTS_PER_MESSAGE, { message: `Tối đa ${MAX_ATTACHMENTS_PER_MESSAGE} tệp mỗi tin nhắn` })
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  attachmentIds?: string[];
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
  private readonly logger = new Logger(AiController.name);

  constructor(
    private readonly ai: AiService,
    private readonly attachments: AiAttachmentService,
  ) {}

  @Get('status')
  status(@CurrentUser('id') userId: string) {
    return this.ai.status(userId);
  }

  /** Tải tệp đính kèm tạm thời theo phiên (TTL 20 phút, tối đa 3 tệp, ≤ 5MB ảnh / 8MB tài liệu); tối đa 12 lần / phút (QD-93, S-2). */
  @Throttle({ default: { limit: Number(process.env.THROTTLE_AI_UPLOAD_LIMIT ?? 12), ttl: 60000 } })
  @Post('attachments')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FilesInterceptor('files', MAX_ATTACHMENTS_PER_MESSAGE, {
      limits: { fileSize: MAX_DOC_BYTES },
    }),
  )
  uploadAttachments(
    @CurrentUser('id') userId: string,
    @UploadedFiles() files: Array<{ originalname?: string; mimetype?: string; size?: number; buffer?: Buffer }>,
  ) {
    return this.attachments.ingestFiles(userId, files);
  }

  /** Luồng chat AI theo phiên (SSE): hỗ trợ Toàn hệ thống & Trong Không gian, trích nguồn và bản nháp có duyệt. */
  @Post('chat/stream')
  @HttpCode(HttpStatus.OK)
  async chatStream(@CurrentUser('id') userId: string, @Body() dto: ChatStreamDto, @Res() res: Response) {
    const ctrl = new AbortController();
    // Dùng res.on('close') (KHÔNG dùng req.on('close') vì trên Node 18+ req phát 'close' ngay khi đọc xong body POST)
    const onClose = () => {
      if (!res.writableEnded) ctrl.abort();
    };
    res.on('close', onClose);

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
    } catch (e) {
      const status = e instanceof HttpException ? e.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
      // Chỉ trả thông báo của lỗi có chủ đích (HttpException); lỗi nội bộ ghi log, không lộ chi tiết ra ngoài (QD-93, S-8)
      const message = e instanceof HttpException ? e.message : 'Lỗi dịch vụ AI, hãy thử lại';
      if (!(e instanceof HttpException)) this.logger.error(e instanceof Error ? e.stack ?? e.message : String(e));
      if (!sseStarted && !res.headersSent) {
        res.status(status).json({ statusCode: status, message });
      } else {
        writeEvent('error', { message, retryable: status >= 500 || status === 429, remainingToday: 0 });
      }
    } finally {
      res.off('close', onClose);
      if (!res.writableEnded) res.end();
    }
  }
}
