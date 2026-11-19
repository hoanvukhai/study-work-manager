import { Module } from '@nestjs/common';
import { CollabCoreModule } from '../collab/collab-core.module';
import { LibraryController } from './library.controller';
import { LibraryService } from './library.service';

@Module({
  imports: [CollabCoreModule],
  controllers: [LibraryController],
  providers: [LibraryService],
})
export class LibraryModule {}
