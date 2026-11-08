import { Module } from '@nestjs/common';
import { StudyService } from './study.service';
import { StudyController } from './study.controller';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';
import { CollabCoreModule } from '../collab/collab-core.module';

@Module({
  imports: [CollabCoreModule],
  controllers: [StudyController, CoursesController],
  providers: [StudyService, CoursesService],
  exports: [StudyService, CoursesService],
})
export class StudyModule {}
