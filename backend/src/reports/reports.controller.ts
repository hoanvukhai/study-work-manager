import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

class WeeklyQueryDto {
  /** Số tuần lùi về trước: 0 = tuần này. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(520)
  offset?: number;

  /** Chỉ tính việc, thẻ ôn và phút tập trung của một Không gian. */
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;
}

class ActivityQueryDto {
  /** Số tuần gần nhất cần thống kê (mặc định 16 tuần). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(4)
  @Max(52)
  weeks?: number;

  /** Chỉ tính hoạt động và cơ cấu việc của một Không gian. */
  @IsOptional()
  @IsUUID('4', { message: 'Mã Không gian không hợp lệ' })
  spaceId?: string;
}

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('weekly')
  weekly(@CurrentUser('id') userId: string, @Query() q: WeeklyQueryDto) {
    return this.reportsService.getWeekly(userId, q.offset ?? 0, new Date(), q.spaceId);
  }

  @Get('activity')
  activity(@CurrentUser('id') userId: string, @Query() q: ActivityQueryDto) {
    return this.reportsService.getActivity(userId, q.weeks ?? 16, new Date(), q.spaceId);
  }
}
