import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectKind, ObjectLifecycle, ObjectType, Prisma, SpaceRole, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../collab/access.service';
import { NOT_MILESTONE } from '../common/kinds';
import { computeGrade, neededForTarget, semesterAverage, type GradeInput } from './grades';
import { buildSessions, vnDateKey, vnTimeOf, atVn, weekdayOfDateKey } from './timetable';
import { CreateCourseDto, CreateTimetableDto, GradeItemDto, UpdateCourseDto, UpdateGradeItemDto, UpdateSeriesDto } from './dto/course.dto';

type Role = SpaceRole;
const WRITERS: Role[] = [SpaceRole.OWNER, SpaceRole.EDITOR];

const num = (d: Prisma.Decimal | null | undefined) => (d === null || d === undefined ? null : Number(d));
const toInput = (g: { weight: Prisma.Decimal; score: Prisma.Decimal | null; maxScore: Prisma.Decimal }): GradeInput => ({
  weight: Number(g.weight),
  score: num(g.score),
  maxScore: Number(g.maxScore),
});

/** Môn học, thành phần điểm và thời khoá biểu (spec/10 §9, §10.2). */
@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService, private readonly access: AccessService) {}

  /** Không có vai trò thì 404 (không lộ sự tồn tại); có nhưng không đủ quyền thì 403. */
  private async requireRole(userId: string, spaceId: string, allowed: Role[], denied = 'Bạn chỉ có quyền xem Không gian này') {
    const role = await this.access.spaceRole(userId, spaceId);
    if (!role) throw new NotFoundException('Không tìm thấy môn học');
    if (!allowed.includes(role)) throw new ForbiddenException(denied);
    return role;
  }

  private async loadCourse(userId: string, id: string, allowed: Role[] = [SpaceRole.OWNER, SpaceRole.EDITOR, SpaceRole.VIEWER], denied?: string) {
    const course = await this.prisma.course.findUnique({ where: { id }, include: { gradeItems: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] } } });
    if (!course) throw new NotFoundException('Không tìm thấy môn học');
    await this.requireRole(userId, course.spaceId, allowed, denied);
    return course;
  }

  private gradeOf(items: { weight: Prisma.Decimal; score: Prisma.Decimal | null; maxScore: Prisma.Decimal }[], target: Prisma.Decimal | null) {
    const inputs = items.map(toInput);
    return { grade: computeGrade(inputs), needed: neededForTarget(inputs, num(target)) };
  }

  private serialize(c: Prisma.CourseGetPayload<{ include: { gradeItems: true } }> | Prisma.CourseGetPayload<object>) {
    return { ...c, targetGrade: num(c.targetGrade) };
  }

  async list(userId: string, opts: { spaceId?: string; includeArchived?: boolean; now?: Date }) {
    const now = opts.now ?? new Date();
    let spaceIds: string[];
    if (opts.spaceId) {
      await this.requireRole(userId, opts.spaceId, [SpaceRole.OWNER, SpaceRole.EDITOR, SpaceRole.VIEWER]);
      spaceIds = [opts.spaceId];
    } else {
      const spaces = await this.prisma.space.findMany({
        where: { archivedAt: null, OR: [{ userId }, { members: { some: { userId } } }] },
        select: { id: true },
      });
      spaceIds = spaces.map((s) => s.id);
    }
    const courses = await this.prisma.course.findMany({
      where: { spaceId: { in: spaceIds }, ...(opts.includeArchived ? {} : { archivedAt: null }) },
      orderBy: [{ semester: 'desc' }, { name: 'asc' }],
      include: { gradeItems: true, space: { select: { id: true, name: true } } },
    });
    if (courses.length === 0) return [];
    const ids = courses.map((c) => c.id);

    const [taskRows, cards, classes] = await Promise.all([
      this.prisma.object.groupBy({
        by: ['courseId', 'status'],
        where: { courseId: { in: ids }, type: ObjectType.TASK, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, status: { not: TaskStatus.CANCELLED }, ...NOT_MILESTONE },
        _count: { _all: true },
      }),
      this.prisma.flashcard.findMany({
        where: { userId, dueAt: { lte: now }, object: { courseId: { in: ids }, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null } },
        select: { object: { select: { courseId: true } } },
      }),
      this.prisma.object.findMany({
        where: { courseId: { in: ids }, kind: ObjectKind.CLASS, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, startAt: { gte: now } },
        orderBy: { startAt: 'asc' },
        select: { courseId: true, startAt: true },
        take: 500,
      }),
    ]);

    return courses.map((c) => {
      const rows = taskRows.filter((r) => r.courseId === c.id);
      const total = rows.reduce((s, r) => s + r._count._all, 0);
      const done = rows.filter((r) => r.status === TaskStatus.DONE).reduce((s, r) => s + r._count._all, 0);
      return {
        ...this.serialize(c),
        gradeItems: undefined,
        spaceName: c.space.name,
        tasks: { done, total },
        dueCards: cards.filter((x) => x.object.courseId === c.id).length,
        nextClassAt: classes.find((x) => x.courseId === c.id)?.startAt ?? null,
        ...this.gradeOf(c.gradeItems, c.targetGrade),
      };
    });
  }

  async summary(userId: string, spaceId?: string) {
    const courses = await this.list(userId, { spaceId });
    const bySemester = new Map<string, typeof courses>();
    for (const c of courses) {
      const key = c.semester ?? '';
      bySemester.set(key, [...(bySemester.get(key) ?? []), c]);
    }
    return [...bySemester.entries()].map(([semester, list]) => ({
      semester: semester || null,
      credits: list.reduce((s, c) => s + (c.credits ?? 0), 0),
      average: semesterAverage(list.map((c) => ({ credits: c.credits, value: c.grade.value, complete: c.grade.complete }))),
      courses: list.length,
    }));
  }

  async create(userId: string, dto: CreateCourseDto) {
    await this.requireRole(userId, dto.spaceId, WRITERS);
    const course = await this.prisma.course.create({
      data: {
        spaceId: dto.spaceId,
        createdById: userId,
        name: dto.name.trim(),
        code: dto.code?.trim() || null,
        teacher: dto.teacher?.trim() || null,
        credits: dto.credits ?? null,
        semester: dto.semester?.trim() || null,
        targetGrade: dto.targetGrade ?? null,
      },
    });
    await this.enableTool(userId, dto.spaceId, ['enableCourses']);
    return this.serialize(course);
  }

  /** TL7: chức năng tự bật khi người dùng bắt đầu dùng (chỉ chủ Không gian mới đổi được cài đặt). */
  async enableTool(userId: string, spaceId: string, keys: string[]) {
    const space = await this.prisma.space.findFirst({ where: { id: spaceId, userId }, select: { settings: true } });
    if (!space) return;
    const cur = (space.settings && typeof space.settings === 'object' ? space.settings : {}) as Record<string, unknown>;
    if (keys.every((k) => cur[k] === true)) return;
    await this.prisma.space.update({ where: { id: spaceId }, data: { settings: { ...cur, ...Object.fromEntries(keys.map((k) => [k, true])) } as Prisma.InputJsonValue } });
  }

  async get(userId: string, id: string) {
    const course = await this.loadCourse(userId, id);
    return {
      ...this.serialize(course),
      gradeItems: course.gradeItems.map((g) => ({ ...g, weight: Number(g.weight), score: num(g.score), maxScore: Number(g.maxScore) })),
      ...this.gradeOf(course.gradeItems, course.targetGrade),
    };
  }

  async update(userId: string, id: string, dto: UpdateCourseDto) {
    await this.loadCourse(userId, id, WRITERS);
    const updated = await this.prisma.course.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.code !== undefined && { code: dto.code?.trim() || null }),
        ...(dto.teacher !== undefined && { teacher: dto.teacher?.trim() || null }),
        ...(dto.credits !== undefined && { credits: dto.credits }),
        ...(dto.semester !== undefined && { semester: dto.semester?.trim() || null }),
        ...(dto.targetGrade !== undefined && { targetGrade: dto.targetGrade }),
        ...(dto.isArchived !== undefined && { archivedAt: dto.isArchived ? new Date() : null }),
      },
    });
    return this.serialize(updated);
  }

  /** DR4: mục giữ nguyên; thành phần điểm xoá theo; buổi học chưa diễn ra do người xoá tạo vào Thùng rác. */
  async remove(userId: string, id: string) {
    await this.loadCourse(userId, id, [SpaceRole.OWNER], 'Chỉ chủ Không gian mới xoá được môn học');
    const now = new Date();
    const trashed = await this.prisma.object.updateMany({
      where: { courseId: id, kind: ObjectKind.CLASS, userId, startAt: { gt: now }, lifecycle: ObjectLifecycle.ACTIVE },
      data: { lifecycle: ObjectLifecycle.TRASH, deletedAt: now },
    });
    await this.prisma.course.delete({ where: { id } });
    return { message: 'Đã xoá môn học. Các mục bên trong vẫn được giữ lại.', trashedClasses: trashed.count };
  }

  // ---- Điểm ----

  private async assertWeightRoom(courseId: string, add: number, exceptId?: string) {
    const rows = await this.prisma.gradeItem.findMany({ where: { courseId, ...(exceptId && { id: { not: exceptId } }) }, select: { weight: true } });
    const total = rows.reduce((s, r) => s + Number(r.weight), 0) + add;
    if (total > 100.0001) throw new BadRequestException(`Tổng trọng số các thành phần không được quá 100 (hiện sẽ là ${Math.round(total * 100) / 100})`);
  }

  private async assertScoreFits(score: number | null | undefined, max: number) {
    if (score !== null && score !== undefined && score > max) throw new BadRequestException('Điểm không được lớn hơn thang điểm');
  }

  async addGrade(userId: string, courseId: string, dto: GradeItemDto) {
    const course = await this.loadCourse(userId, courseId, WRITERS);
    await this.assertWeightRoom(courseId, dto.weight);
    await this.assertScoreFits(dto.score, dto.maxScore ?? 10);
    if (dto.objectId) await this.assertObjectInCourseSpace(userId, dto.objectId, course.spaceId);
    const created = await this.prisma.gradeItem.create({
      data: {
        courseId,
        name: dto.name.trim(),
        weight: dto.weight,
        score: dto.score ?? null,
        maxScore: dto.maxScore ?? 10,
        objectId: dto.objectId ?? null,
        position: course.gradeItems.length,
      },
    });
    await this.enableTool(userId, course.spaceId, ['enableGrades']);
    return this.gradeJson(created);
  }

  private async assertObjectInCourseSpace(userId: string, objectId: string, spaceId: string) {
    const acc = await this.access.objectAccess(userId, objectId);
    if (!acc || !acc.visibleSpaceIds.includes(spaceId)) throw new BadRequestException('Mục liên kết phải nằm trong cùng Không gian với môn học');
  }

  private gradeJson(g: { weight: Prisma.Decimal; score: Prisma.Decimal | null; maxScore: Prisma.Decimal } & Record<string, unknown>) {
    return { ...g, weight: Number(g.weight), score: num(g.score), maxScore: Number(g.maxScore) };
  }

  async updateGrade(userId: string, id: string, dto: UpdateGradeItemDto) {
    const item = await this.prisma.gradeItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Không tìm thấy thành phần điểm');
    const course = await this.loadCourse(userId, item.courseId, WRITERS);
    if (dto.weight !== undefined) await this.assertWeightRoom(item.courseId, dto.weight, id);
    const max = dto.maxScore ?? Number(item.maxScore);
    await this.assertScoreFits(dto.score !== undefined ? dto.score : num(item.score), max);
    if (dto.objectId) await this.assertObjectInCourseSpace(userId, dto.objectId, course.spaceId);
    const updated = await this.prisma.gradeItem.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.weight !== undefined && { weight: dto.weight }),
        ...(dto.score !== undefined && { score: dto.score }),
        ...(dto.maxScore !== undefined && { maxScore: dto.maxScore }),
        ...(dto.objectId !== undefined && { objectId: dto.objectId }),
      },
    });
    return this.gradeJson(updated);
  }

  async removeGrade(userId: string, id: string) {
    const item = await this.prisma.gradeItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Không tìm thấy thành phần điểm');
    await this.loadCourse(userId, item.courseId, WRITERS);
    await this.prisma.gradeItem.delete({ where: { id } });
    return { message: 'Đã xoá thành phần điểm' };
  }

  // ---- Thời khoá biểu ----

  async listTimetable(userId: string, courseId: string, now: Date = new Date()) {
    await this.loadCourse(userId, courseId);
    const rows = await this.prisma.object.findMany({
      where: { courseId, kind: ObjectKind.CLASS, seriesId: { not: null }, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null },
      orderBy: { startAt: 'asc' },
      select: { id: true, title: true, seriesId: true, startAt: true, endAt: true, metadata: true },
    });
    const series = new Map<string, typeof rows>();
    for (const r of rows) series.set(r.seriesId as string, [...(series.get(r.seriesId as string) ?? []), r]);
    return [...series.entries()].map(([seriesId, list]) => {
      const first = list[0];
      const start = first.startAt as Date;
      return {
        seriesId,
        title: first.title,
        weekdays: [...new Set(list.map((x) => weekdayOfDateKey(vnDateKey(x.startAt as Date))))].sort((a, b) => a - b),
        startTime: vnTimeOf(start),
        endTime: vnTimeOf((first.endAt ?? start) as Date),
        location: ((first.metadata as { location?: string } | null)?.location ?? null) as string | null,
        total: list.length,
        upcoming: list.filter((x) => (x.startAt as Date).getTime() > now.getTime()).length,
        first: list[0].startAt,
        last: list[list.length - 1].startAt,
      };
    });
  }

  async createTimetable(userId: string, courseId: string, dto: CreateTimetableDto) {
    const course = await this.loadCourse(userId, courseId, WRITERS);
    const plan = buildSessions(dto);
    const seriesId = crypto.randomUUID();
    const title = dto.title?.trim() || course.name;
    const created = await this.prisma.$transaction(async (tx) => {
      for (const s of plan) {
        const o = await tx.object.create({
          data: {
            userId,
            type: ObjectType.EVENT,
            kind: ObjectKind.CLASS,
            title,
            startAt: s.startAt,
            endAt: s.endAt,
            priority: 'MEDIUM',
            lifecycle: ObjectLifecycle.ACTIVE,
            courseId,
            seriesId,
            metadata: { sessionNo: s.no, ...(dto.location?.trim() && { location: dto.location.trim() }) },
          },
        });
        await tx.spaceObject.create({ data: { spaceId: course.spaceId, objectId: o.id } });
      }
      return plan.length;
    });
    await this.enableTool(userId, course.spaceId, ['enableTimetable']);
    return { seriesId, created };
  }

  private async loadSeries(userId: string, seriesId: string) {
    const first = await this.prisma.object.findFirst({ where: { seriesId, kind: ObjectKind.CLASS }, select: { courseId: true } });
    if (!first?.courseId) throw new NotFoundException('Không tìm thấy lịch học');
    await this.loadCourse(userId, first.courseId, WRITERS);
    return first.courseId;
  }

  /** Chỉ đổi các buổi chưa diễn ra. */
  async updateSeries(userId: string, seriesId: string, dto: UpdateSeriesDto, now: Date = new Date()) {
    await this.loadSeries(userId, seriesId);
    const upcoming = await this.prisma.object.findMany({
      where: { seriesId, kind: ObjectKind.CLASS, lifecycle: ObjectLifecycle.ACTIVE, deletedAt: null, startAt: { gt: now } },
      select: { id: true, startAt: true, endAt: true, metadata: true },
    });
    if (dto.startTime && dto.endTime && dto.endTime <= dto.startTime) throw new BadRequestException('Giờ kết thúc phải sau giờ bắt đầu');
    await this.prisma.$transaction(
      upcoming.map((o) => {
        const day = vnDateKey(o.startAt as Date);
        const st = dto.startTime ?? vnTimeOf(o.startAt as Date);
        const en = dto.endTime ?? vnTimeOf((o.endAt ?? o.startAt) as Date);
        if (en <= st) throw new BadRequestException('Giờ kết thúc phải sau giờ bắt đầu');
        const meta = { ...((o.metadata as Record<string, unknown>) ?? {}) };
        if (dto.location !== undefined) {
          if (dto.location) meta.location = dto.location;
          else delete meta.location;
        }
        return this.prisma.object.update({
          where: { id: o.id },
          data: {
            startAt: atVn(day, st),
            endAt: atVn(day, en),
            ...(dto.title !== undefined && { title: dto.title.trim() }),
            metadata: meta as Prisma.InputJsonValue,
          },
        });
      }),
    );
    return { updated: upcoming.length };
  }

  async removeSeries(userId: string, seriesId: string, now: Date = new Date()) {
    await this.loadSeries(userId, seriesId);
    const r = await this.prisma.object.updateMany({
      where: { seriesId, kind: ObjectKind.CLASS, lifecycle: ObjectLifecycle.ACTIVE, startAt: { gt: now } },
      data: { lifecycle: ObjectLifecycle.TRASH, deletedAt: now },
    });
    return { trashed: r.count };
  }
}
