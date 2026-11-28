import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LibraryService } from './library.service';
import { LibraryQueryDto } from './dto/library-query.dto';

@ApiTags('Kho ghi chú')
@Controller('library')
@UseGuards(JwtAuthGuard)
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  list(@CurrentUser('id') userId: string, @Query() q: LibraryQueryDto) {
    return this.library.list(userId, q);
  }
}
