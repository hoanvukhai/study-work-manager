import { Module } from '@nestjs/common';
import { ViewsService } from './views.service';
import { ViewsController } from './views.controller';
import { ObjectsModule } from '../object/objects.module';
import { CollabCoreModule } from '../collab/collab-core.module';

@Module({
  imports: [ObjectsModule, CollabCoreModule],
  controllers: [ViewsController],
  providers: [ViewsService],
  exports: [ViewsService],
})
export class ViewsModule {}
