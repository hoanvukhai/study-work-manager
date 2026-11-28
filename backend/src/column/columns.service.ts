import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../access/access.service';
import { CreateColumnDto, RenameColumnDto } from './dto/column.dto';
import { addError, deleteError, ensureDefaultColumns, nameError, normalizeName, renameError, reorderPositions, sortColumns } from './columns';

const columnSelect = { id: true, spaceId: true, name: true, group: true, position: true, createdAt: true } as const;

/**
 * Cột trạng thái tự đặt của một Không gian (QD-49, QD-51: chỉ nhóm Đang làm): xem, thêm, đổi tên, xếp lại, xoá. Chỉ chủ Không gian.
 * Xoá cột thì việc trong cột tự về cột đầu của cùng nhóm (khoá ngoại đặt column_id = null).
 */
@Injectable()
export class ColumnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  private async assertSpace(userId: string, spaceId: string) {
    if (!(await this.access.spaceRole(userId, spaceId))) throw new NotFoundException('Không tìm thấy Không gian');
  }

  private async load(spaceId: string) {
    await ensureDefaultColumns(this.prisma, spaceId);
    return sortColumns(await this.prisma.taskColumn.findMany({ where: { spaceId }, select: columnSelect }));
  }

  private shape(cols: Awaited<ReturnType<ColumnsService['load']>>) {
    return cols.map((c) => ({ id: c.id, name: c.name, group: c.group, position: c.position }));
  }

  async list(userId: string, spaceId: string) {
    await this.assertSpace(userId, spaceId);
    return this.shape(await this.load(spaceId));
  }

  async create(userId: string, spaceId: string, dto: CreateColumnDto) {
    await this.assertSpace(userId, spaceId);
    const cols = await this.load(spaceId);
    const name = normalizeName(dto.name);
    const err = addError(dto.group, cols) ?? nameError(name, cols);
    if (err) throw new BadRequestException(err);
    const last = cols.filter((c) => c.group === dto.group).reduce((m, c) => Math.max(m, c.position), -1);
    await this.prisma.taskColumn.create({ data: { spaceId, name, group: dto.group, position: last + 1 } });
    return this.shape(await this.load(spaceId));
  }

  async rename(userId: string, spaceId: string, id: string, dto: RenameColumnDto) {
    await this.assertSpace(userId, spaceId);
    const cols = await this.load(spaceId);
    const col = cols.find((c) => c.id === id);
    if (!col) throw new NotFoundException('Không tìm thấy cột');
    const name = normalizeName(dto.name);
    const err = renameError(col) ?? nameError(name, cols, id);
    if (err) throw new BadRequestException(err);
    await this.prisma.taskColumn.update({ where: { id }, data: { name } });
    return this.shape(await this.load(spaceId));
  }

  async reorder(userId: string, spaceId: string, ids: string[]) {
    await this.assertSpace(userId, spaceId);
    const cols = await this.load(spaceId);
    const plan = reorderPositions(cols, ids);
    if (typeof plan === 'string') throw new BadRequestException(plan);
    await this.prisma.$transaction([...plan].map(([cid, position]) => this.prisma.taskColumn.update({ where: { id: cid }, data: { position } })));
    return this.shape(await this.load(spaceId));
  }

  async remove(userId: string, spaceId: string, id: string) {
    await this.assertSpace(userId, spaceId);
    const cols = await this.load(spaceId);
    const col = cols.find((c) => c.id === id);
    if (!col) throw new NotFoundException('Không tìm thấy cột');
    const err = deleteError(col, cols);
    if (err) throw new BadRequestException(err);
    await this.prisma.taskColumn.delete({ where: { id } });
    return this.shape(await this.load(spaceId));
  }
}
