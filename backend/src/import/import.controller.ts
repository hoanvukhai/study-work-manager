import { Body, Controller, Post, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ImportService, UploadedFile } from './import.service';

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

  @Post('markdown')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 500, { limits: { fileSize: 5 * 1024 * 1024 } }))
  importMarkdown(@CurrentUser('id') userId: string, @UploadedFiles() files: UploadedFile[], @Body() body: ImportBodyDto) {
    return this.service.importMarkdown(userId, files, body.spaceId);
  }
}
