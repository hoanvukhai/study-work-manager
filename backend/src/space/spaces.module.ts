import { Module } from '@nestjs/common';
import { SpacesService } from './spaces.service';
import { SpacesController } from './spaces.controller';
import { CollabCoreModule } from '../collab/collab-core.module';
import { AttachmentsModule } from '../attachments/attachments.module';

@Module({
  imports: [CollabCoreModule, AttachmentsModule],
  controllers: [SpacesController],
  providers: [SpacesService],
  exports: [SpacesService],
})
export class SpacesModule {}
