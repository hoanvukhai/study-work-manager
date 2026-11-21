import { Module } from '@nestjs/common';
import { ViewsService } from './views.service';
import { ViewsController } from './views.controller';
import { ObjectsModule } from '../object/objects.module';
import { AccessModule } from '../access/access.module';

@Module({
  imports: [ObjectsModule, AccessModule],
  controllers: [ViewsController],
  providers: [ViewsService],
  exports: [ViewsService],
})
export class ViewsModule {}
