import { Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ShareService } from './share.service';

@ApiTags('Chia sẻ Không gian (chỉ xem)')
@Controller()
export class ShareController {
  constructor(private readonly share: ShareService) {}

  @UseGuards(JwtAuthGuard)
  @Post('spaces/:id/share-link')
  create(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.share.create(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('spaces/:id/share-link')
  status(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.share.status(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('spaces/:id/share-link')
  revoke(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.share.revoke(userId, id);
  }

  /** Công khai: ai có liên kết thì xem được. Giới hạn tần suất để chống dò token. */
  @Throttle({ default: { limit: Number(process.env.THROTTLE_SHARE_LIMIT ?? 30), ttl: 60000 } })
  @Get('shared/:token')
  view(@Param('token') token: string) {
    return this.share.view(token);
  }
}
