import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectKind, ObjectLifecycle, ObjectType, Priority, RelationType, SpaceRole, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../collab/access.service';
import { ObjectsService } from '../object/objects.service';
import { enableSpaceTools } from '../space/space-tools';
import { CreateObjectDto } from '../object/dto/create-object.dto';
import { LearningListQueryDto, NeedLearningDto } from './dto/loop.dto';

/** "Cần học thêm": mục cần học phục vụ một việc, tuỳ chọn khoá việc đó tới khi học xong (spec/10 §9.3). */
@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly objects: ObjectsService,
  ) {}

  async needLearning(userId: string, dto: NeedLearningDto) {
    const acc = await this.access.objectAccess(userId, dto.sourceId);
    if (!acc) throw new NotFoundException('Không tìm thấy mục');
    if (!acc.canEdit) throw new ForbiddenException('Bạn chỉ có quyền xem mục này');
    const source = await this.prisma.object.findUniqueOrThrow({
      where: { id: dto.sourceId },
      select: { id: true, userId: true, type: true, status: true, lifecycle: true, priority: true, spaceObjects: { select: { spaceId: true } } },
    });
    if (source.type !== ObjectType.TASK) throw new BadRequestException('Chỉ thêm mục cần học cho một Việc');
    if (source.lifecycle !== ObjectLifecycle.ACTIVE || source.status === TaskStatus.DONE || source.status === TaskStatus.CANCELLED) {
      throw new BadRequestException('Việc này đã xong hoặc không còn hoạt động');
    }
    if (dto.wait && !acc.isOwner) {
      throw new BadRequestException('Chỉ chủ của việc mới đặt được "chờ học xong", vì việc chung không nên bị khoá bởi mục học riêng');
    }

    // Mục học nằm trong các Không gian của việc mà người bấm được thêm mục vào
    const roles = await this.access.rolesIn(userId, source.spaceObjects.map((s) => s.spaceId));
    const spaceIds = [...roles.entries()].filter(([, r]) => r === SpaceRole.OWNER || r === SpaceRole.EDITOR).map(([id]) => id);
    const created = await this.objects.create(
      userId,
      { type: ObjectType.TASK, title: dto.title.trim(), kind: ObjectKind.LEARNING, priority: source.priority ?? Priority.MEDIUM } as CreateObjectDto,
      { spaceIds },
    );

    await this.prisma.objectRelation.create({ data: { fromObjectId: created.id, toObjectId: source.id, relationType: RelationType.LEARN_FOR } });
    if (dto.wait) {
      await this.prisma.objectRelation.create({ data: { fromObjectId: source.id, toObjectId: created.id, relationType: RelationType.DEPENDS_ON } });
    }
    for (const sid of spaceIds) await enableSpaceTools(this.prisma, userId, sid, ['enableLearning']);

    return { ...(await this.objects.findOne(userId, created.id)), learnFor: [{ id: source.id }], waiting: !!dto.wait };
  }

  async list(userId: string, q: LearningListQueryDto) {
    const sid = q.spaceId;
    const status = q.status === 'done' ? TaskStatus.DONE : { notIn: [TaskStatus.DONE, TaskStatus.CANCELLED] };
    const rows = await this.prisma.object.findMany({
      where: {
        ...(await this.access.ownerFilter(userId, sid)),
        type: ObjectType.TASK,
        kind: ObjectKind.LEARNING,
        lifecycle: ObjectLifecycle.ACTIVE,
        deletedAt: null,
        status,
        ...(sid && { spaceObjects: { some: { spaceId: sid } } }),
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 200,
      include: {
        spaceObjects: { include: { space: { select: { id: true, name: true, icon: true, color: true } } } },
        outgoingRel: { where: { relationType: RelationType.LEARN_FOR }, select: { toObject: { select: { id: true, title: true, status: true } } } },
      },
    });
    const safe = await this.access.redactSpaces(userId, rows);
    return safe.map(({ outgoingRel, ...o }) => ({ ...o, learnFor: outgoingRel.map((r) => r.toObject) }));
  }
}
