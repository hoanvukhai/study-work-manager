import { Module } from '@nestjs/common';
import { CollabCoreModule } from '../collab/collab-core.module';
import { RelationsService } from './relations.service';
import { RelationsController } from './relations.controller';

@Module({
  imports: [CollabCoreModule],
  controllers: [RelationsController],
  providers: [RelationsService],
  exports: [RelationsService],
})
export class RelationsModule {}
