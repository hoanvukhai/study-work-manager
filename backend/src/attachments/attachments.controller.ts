import { Controller, Delete, Get, Param, ParseUUIDPipe, Post, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AttachmentsService, UploadedBinary } from './attachments.service';
import { contentDisposition, MAX_FILE_BYTES } from './file-types';

@ApiTags('Tệp đính kèm')
@Controller()
@UseGuards(JwtAuthGuard)
export class AttachmentsController {
  constructor(private readonly service: AttachmentsService) {}

  @Throttle({ default: { limit: Number(process.env.THROTTLE_UPLOAD_LIMIT ?? 10), ttl: 60000 } })
  @Post('objects/:id/attachments')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES + 1 } }))
  upload(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file: UploadedBinary) {
    return this.service.upload(userId, id, file);
  }

  @Get('objects/:id/attachments')
  list(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.list(userId, id);
  }

  @Get('attachments/:id/download')
  async download(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const { attachment, abs } = await this.service.open(userId, id);
    res.set({ 'Content-Type': attachment.mime, 'Content-Disposition': contentDisposition('attachment', attachment.fileName), 'X-Content-Type-Options': 'nosniff' });
    res.sendFile(abs);
  }

  /** Xem ngay trong trình duyệt — chỉ ảnh và pdf, tách biệt bằng CSP sandbox. */
  @Get('attachments/:id/view')
  async view(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const { attachment, abs } = await this.service.open(userId, id);
    if (!(attachment.mime.startsWith('image/') || attachment.mime === 'application/pdf')) {
      res.status(400).json({ statusCode: 400, message: 'Loại tệp này chỉ tải về được', errors: ['Loại tệp này chỉ tải về được'], timestamp: new Date().toISOString() });
      return;
    }
    res.set({
      'Content-Type': attachment.mime,
      'Content-Disposition': contentDisposition('inline', attachment.fileName),
      'Content-Security-Policy': 'sandbox',
      'X-Content-Type-Options': 'nosniff',
    });
    res.sendFile(abs);
  }

  @Delete('attachments/:id')
  remove(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(userId, id);
  }
}
