import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto, CreateTimetableDto, GradeItemDto, ListCoursesQueryDto, UpdateCourseDto, UpdateGradeItemDto, UpdateSeriesDto } from './dto/course.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

const truthy = (v: unknown) => v === true || v === 'true';

@Controller()
@UseGuards(JwtAuthGuard)
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get('courses')
  list(@CurrentUser('id') userId: string, @Query() q: ListCoursesQueryDto) {
    return this.courses.list(userId, { spaceId: q.spaceId, includeArchived: truthy(q.includeArchived) });
  }

  // Khai báo trước ":id" để "summary" không bị hiểu là id
  @Get('courses/summary')
  summary(@CurrentUser('id') userId: string, @Query() q: ListCoursesQueryDto) {
    return this.courses.summary(userId, q.spaceId);
  }

  @Post('courses')
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCourseDto) {
    return this.courses.create(userId, dto);
  }

  @Get('courses/:id')
  get(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.courses.get(userId, id);
  }

  @Patch('courses/:id')
  update(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCourseDto) {
    return this.courses.update(userId, id, dto);
  }

  @Delete('courses/:id')
  remove(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.courses.remove(userId, id);
  }

  @Post('courses/:id/grades')
  addGrade(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: GradeItemDto) {
    return this.courses.addGrade(userId, id, dto);
  }

  @Patch('grades/:id')
  updateGrade(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateGradeItemDto) {
    return this.courses.updateGrade(userId, id, dto);
  }

  @Delete('grades/:id')
  removeGrade(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.courses.removeGrade(userId, id);
  }

  @Get('courses/:id/timetable')
  timetable(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.courses.listTimetable(userId, id);
  }

  @Post('courses/:id/timetable')
  createTimetable(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateTimetableDto) {
    return this.courses.createTimetable(userId, id, dto);
  }

  @Patch('timetable/series/:seriesId')
  updateSeries(@CurrentUser('id') userId: string, @Param('seriesId', ParseUUIDPipe) seriesId: string, @Body() dto: UpdateSeriesDto) {
    return this.courses.updateSeries(userId, seriesId, dto);
  }

  @Delete('timetable/series/:seriesId')
  removeSeries(@CurrentUser('id') userId: string, @Param('seriesId', ParseUUIDPipe) seriesId: string) {
    return this.courses.removeSeries(userId, seriesId);
  }
}
