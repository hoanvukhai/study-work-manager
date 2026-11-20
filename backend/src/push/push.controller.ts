import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { APP_NAME } from '../common/brand';
import { PushService } from './push.service';

class KeysDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  p256dh: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  auth: string;
}

class SubscribeDto {
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'Địa chỉ đăng ký không hợp lệ' })
  @MaxLength(1000)
  endpoint: string;

  @ValidateNested()
  @Type(() => KeysDto)
  keys: KeysDto;
}

class UnsubscribeDto {
  @IsString()
  @IsNotEmpty()
  endpoint: string;
}

@ApiTags('Thông báo đẩy')
@Controller('push')
@UseGuards(JwtAuthGuard)
export class PushController {
  constructor(private readonly push: PushService) {}

  @Get('public-key')
  publicKey() {
    return this.push.publicKey();
  }

  @Get('subscriptions/count')
  count(@CurrentUser('id') userId: string) {
    return this.push.count(userId);
  }

  @Post('subscriptions')
  subscribe(@CurrentUser('id') userId: string, @Body() dto: SubscribeDto, @Headers('user-agent') ua?: string) {
    return this.push.subscribe(userId, dto, ua);
  }

  @Delete('subscriptions')
  unsubscribe(@CurrentUser('id') userId: string, @Body() dto: UnsubscribeDto) {
    return this.push.unsubscribe(userId, dto.endpoint);
  }

  @HttpCode(HttpStatus.OK)
  @Post('test')
  async test(@CurrentUser('id') userId: string) {
    const sent = await this.push.send(userId, { title: APP_NAME, body: 'Thông báo thử: đẩy thông báo đang hoạt động.', url: '/', tag: 'push-test' });
    return { sent, configured: this.push.isConfigured };
  }
}
