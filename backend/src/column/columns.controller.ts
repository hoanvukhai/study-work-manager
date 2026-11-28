import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ColumnsService } from './columns.service';
import { CreateColumnDto, RenameColumnDto, ReorderColumnsDto } from './dto/column.dto';

/** Cột trạng thái tự đặt của Không gian (QD-49). Mỗi thao tác trả lại toàn bộ cột theo thứ tự hiển thị. */
@Controller('spaces/:spaceId/columns')
@UseGuards(JwtAuthGuard)
export class ColumnsController {
  constructor(private readonly columns: ColumnsService) {}

  @Get()
  list(@CurrentUser('id') userId: string, @Param('spaceId', ParseUUIDPipe) spaceId: string) {
    return this.columns.list(userId, spaceId);
  }

  @Post()
  create(@CurrentUser('id') userId: string, @Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: CreateColumnDto) {
    return this.columns.create(userId, spaceId, dto);
  }

  @Put('order')
  reorder(@CurrentUser('id') userId: string, @Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: ReorderColumnsDto) {
    return this.columns.reorder(userId, spaceId, dto.ids);
  }

  @Patch(':id')
  rename(
    @CurrentUser('id') userId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RenameColumnDto,
  ) {
    return this.columns.rename(userId, spaceId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser('id') userId: string, @Param('spaceId', ParseUUIDPipe) spaceId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.columns.remove(userId, spaceId, id);
  }
}
