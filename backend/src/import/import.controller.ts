import { Body, Controller, Post, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ImportService, UploadedFile } from './import.service';
import { MaxUploadGuard } from '../common/upload-limit';
import { MAX_IMPORT_REQUEST_BYTES } from './markdown-import';

class ImportBodyDto {
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;
}

@ApiTags('Nhập dữ liệu')
@Controller('import')
@UseGuards(JwtAuthGuard)
export class ImportController {
  constructor(private readonly service: ImportService) {}

  /** Tổng ≤ 25 MB mỗi lần (chặn trước khi đọc vào RAM), tối đa 10 lần / phút (A-3, QD-98). */
  @Post('markdown')
  @ApiConsumes('multipart/form-data')
  @Throttle({ default: { limit: Number(process.env.THROTTLE_IMPORT_LIMIT ?? 10), ttl: 60000 } })
  @UseGuards(MaxUploadGuard(MAX_IMPORT_REQUEST_BYTES))
  @UseInterceptors(FilesInterceptor('files', 500, { limits: { fileSize: 5 * 1024 * 1024 } }))
  importMarkdown(@CurrentUser('id') userId: string, @UploadedFiles() files: UploadedFile[], @Body() body: ImportBodyDto) {
    return this.service.importMarkdown(userId, files, body.spaceId);
  }
}
