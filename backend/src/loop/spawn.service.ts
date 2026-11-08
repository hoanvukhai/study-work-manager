import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, Priority, RelationType, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectsService } from '../object/objects.service';
import { CreateObjectDto } from '../object/dto/create-object.dto';
import { SpawnBatchDto, SpawnDto } from './dto/loop.dto';
import { extractTaskTitle, normalizeExcerpt } from './spawn-text';

/** Tạo Việc / Sự kiện từ Ghi chú / Tài liệu mà vẫn giữ nguyên nguồn (spec/03 L2). */
@Injectable()
export class SpawnService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objects: ObjectsService,
  ) {}

  async spawn(userId: string, dto: SpawnDto) {
    const source = await this.prisma.object.findFirst({
      where: { id: dto.sourceId, userId },
      select: { id: true, type: true, lifecycle: true, courseId: true, course: { select: { spaceId: true } }, spaceObjects: { select: { spaceId: true } } },
    });
    if (!source) throw new NotFoundException('Không tìm thấy mục');
    if (source.type !== ObjectType.NOTE && source.type !== ObjectType.REFERENCE) {
      throw new BadRequestException('Chỉ tạo việc từ Ghi chú hoặc Tài liệu');
    }
    if (source.lifecycle !== ObjectLifecycle.ACTIVE) {
      throw new BadRequestException('Chỉ tạo việc từ Ghi chú/Tài liệu đang hoạt động');
    }

    const title = dto.title?.trim() || extractTaskTitle(dto.excerpt ?? '');
    if (!title) throw new BadRequestException('Hãy nhập tên việc');

    const type = dto.type === 'EVENT' ? ObjectType.EVENT : ObjectType.TASK;
    const spaceIds = dto.spaceIds == null ? source.spaceObjects.map((s) => s.spaceId) : dto.spaceIds;
    const label = dto.excerpt ? normalizeExcerpt(dto.excerpt) : null;
    // Việc kế thừa môn của nguồn khi vẫn nằm trong Không gian của môn đó (spec/10 §9.5)
    const courseId = dto.courseId ?? (source.courseId && source.course && spaceIds.includes(source.course.spaceId) ? source.courseId : undefined);

    const createDto = {
      type,
      title,
      priority: dto.priority,
      reflectPref: dto.reflectPref,
      ...(courseId && { courseId }),
      ...(type === ObjectType.TASK && { dueDate: dto.dueDate, estimatedMinutes: dto.estimatedMinutes }),
      ...(type === ObjectType.EVENT && { startAt: dto.startAt, endAt: dto.endAt }),
    } as CreateObjectDto;

    const created = await this.objects.create(userId, createDto, { spaceIds, spawnedFrom: { sourceId: source.id, label } });

    const link = await this.prisma.objectRelation.findFirst({
      where: { fromObjectId: created.id, toObjectId: source.id, relationType: RelationType.SPAWNED_FROM },
      select: { id: true },
    });
    return { ...created, spawnedFrom: { relationId: link?.id ?? null, sourceId: source.id, label } };
  }

  /**
   * A1: tạo nhiều việc từ các dòng `- [ ]` của một ghi chú, tất cả trong MỘT transaction
   * (lỗi một dòng thì huỷ cả lô). `chain` nối tiếp: dòng sau phụ thuộc dòng trước.
   */
  async spawnBatch(userId: string, dto: SpawnBatchDto) {
    const source = await this.prisma.object.findFirst({
      where: { id: dto.sourceId, userId },
      select: { id: true, type: true, lifecycle: true, courseId: true, course: { select: { spaceId: true } }, spaceObjects: { select: { spaceId: true } } },
    });
    if (!source) throw new NotFoundException('Không tìm thấy mục');
    if (source.type !== ObjectType.NOTE && source.type !== ObjectType.REFERENCE) {
      throw new BadRequestException('Chỉ tạo việc từ Ghi chú hoặc Tài liệu');
    }
    if (source.lifecycle !== ObjectLifecycle.ACTIVE) {
      throw new BadRequestException('Chỉ tạo việc từ Ghi chú/Tài liệu đang hoạt động');
    }

    const prepared = dto.items.map((it, i) => {
      const title = it.title?.trim() || extractTaskTitle(it.excerpt);
      if (!title) throw new BadRequestException(`Dòng ${i + 1} không có tên việc`);
      return { title, label: normalizeExcerpt(it.excerpt) };
    });

    const spaceIds = dto.spaceIds == null ? source.spaceObjects.map((s) => s.spaceId) : dto.spaceIds;
    if (spaceIds.length > 0) {
      const found = await this.prisma.space.count({ where: { id: { in: spaceIds }, userId } });
      if (found !== new Set(spaceIds).size) throw new NotFoundException('Không tìm thấy Không gian được chọn');
    }

    const courseId = dto.courseId ?? (source.courseId && source.course && spaceIds.includes(source.course.spaceId) ? source.courseId : undefined);
    const created = await this.prisma.$transaction(async (tx) => {
      const out: { id: string; title: string; relationId: string }[] = [];
      for (const p of prepared) {
        const obj = await tx.object.create({
          data: {
            userId,
            type: ObjectType.TASK,
            title: p.title,
            status: TaskStatus.TODO,
            priority: Priority.MEDIUM,
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
            lifecycle: ObjectLifecycle.ACTIVE,
            ...(courseId && { courseId }),
          },
        });
        if (spaceIds.length > 0) {
          await tx.spaceObject.createMany({ data: [...new Set(spaceIds)].map((spaceId) => ({ spaceId, objectId: obj.id })) });
        }
        const rel = await tx.objectRelation.create({
          data: { fromObjectId: obj.id, toObjectId: source.id, relationType: RelationType.SPAWNED_FROM, label: p.label },
        });
        out.push({ id: obj.id, title: obj.title, relationId: rel.id });
      }
      if (dto.chain && out.length > 1) {
        await tx.objectRelation.createMany({
          data: out.slice(1).map((o, i) => ({ fromObjectId: o.id, toObjectId: out[i].id, relationType: RelationType.DEPENDS_ON })),
        });
      }
      return out;
    });
    return { created };
  }
}
