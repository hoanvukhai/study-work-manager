import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType, RelationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectsService } from '../object/objects.service';
import { CreateObjectDto } from '../object/dto/create-object.dto';
import { SpawnDto } from './dto/loop.dto';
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
      select: { id: true, type: true, lifecycle: true, spaceObjects: { select: { spaceId: true } } },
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

    const createDto = {
      type,
      title,
      priority: dto.priority,
      reflectPref: dto.reflectPref,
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
}
