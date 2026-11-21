import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../collab/access.service';
import { classifyFile, cleanFileName, fixMulterName, MAX_FILE_BYTES, MAX_FILES_PER_OBJECT, MAX_USER_BYTES } from './file-types';

export interface UploadedBinary {
  originalname: string;
  buffer: Buffer;
  size: number;
}

export const uploadRoot = () => path.resolve(process.env.UPLOAD_DIR ?? './uploads');

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accessSvc: AccessService,
  ) {}

  /**
   * Quyền với mục chứa tệp (plan/11 C2, QD-39): thành viên Không gian chung xem được tệp của mục (VR1);
   * chủ mục và Biên tập viên tải lên được. Không có quyền thì 404 để không lộ sự tồn tại.
   */
  private async access(userId: string, objectId: string, need: 'view' | 'edit') {
    const acc = await this.accessSvc.objectAccess(userId, objectId);
    if (!acc || (need === 'edit' && !acc.canEdit)) throw new NotFoundException('Không tìm thấy mục');
    const o = await this.prisma.object.findUnique({ where: { id: objectId }, select: { lifecycle: true } });
    if (!o) throw new NotFoundException('Không tìm thấy mục');
    return { ...acc, lifecycle: o.lifecycle };
  }

  async upload(userId: string, objectId: string, file: UploadedBinary | undefined) {
    if (!file) throw new BadRequestException('Hãy chọn một tệp');
    const obj = await this.access(userId, objectId, 'edit');
    if (obj.lifecycle === ObjectLifecycle.TRASH) throw new BadRequestException('Mục này đang ở Thùng rác');
    if (file.size <= 0) throw new BadRequestException('Tệp rỗng');
    if (file.size > MAX_FILE_BYTES) throw new BadRequestException('Tệp quá lớn (tối đa 10 MB)');

    const fileName = cleanFileName(fixMulterName(file.originalname));
    const kind = classifyFile(fileName, file.buffer);
    if ('reason' in kind) throw new BadRequestException(kind.reason);

    const [countInObject, used] = await Promise.all([
      this.prisma.attachment.count({ where: { objectId } }),
      this.prisma.attachment.aggregate({ where: { userId }, _sum: { sizeBytes: true } }),
    ]);
    if (countInObject >= MAX_FILES_PER_OBJECT) throw new BadRequestException(`Mỗi mục tối đa ${MAX_FILES_PER_OBJECT} tệp`);
    if ((used._sum.sizeBytes ?? 0) + file.size > MAX_USER_BYTES) throw new BadRequestException('Đã hết dung lượng (tối đa 200 MB mỗi người)');

    const storageKey = `${userId}/${randomUUID()}`;
    const abs = path.join(uploadRoot(), storageKey);
    await fs.promises.mkdir(path.dirname(abs), { recursive: true });
    await fs.promises.writeFile(abs, file.buffer);
    try {
      return {
        ...this.shape(
          await this.prisma.attachment.create({
            data: { userId, objectId, fileName, mime: kind.mime, sizeBytes: file.size, storageKey, sha256: createHash('sha256').update(file.buffer).digest('hex') },
          }),
        ),
        canDelete: true,
      };
    } catch (e) {
      await fs.promises.rm(abs, { force: true });
      throw e;
    }
  }

  /** Mọi tệp của mục (kể cả tệp thành viên khác tải lên); xoá được khi là người tải lên hoặc chủ mục. */
  async list(userId: string, objectId: string) {
    const acc = await this.access(userId, objectId, 'view');
    const rows = await this.prisma.attachment.findMany({ where: { objectId }, orderBy: { createdAt: 'asc' } });
    return rows.map((r) => ({ ...this.shape(r), canDelete: r.userId === userId || acc.isOwner }));
  }

  /** Bản ghi + đường dẫn tuyệt đối trên đĩa (đã kiểm tra thuộc về người dùng và nằm trong thư mục lưu trữ). */
  async open(userId: string, id: string) {
    const a = await this.prisma.attachment.findUnique({ where: { id } });
    if (!a) throw new NotFoundException('Không tìm thấy tệp');
    // Tệp của người khác: xem được khi xem được mục chứa nó (thành viên Không gian chung)
    if (a.userId !== userId && !(await this.accessSvc.objectAccess(userId, a.objectId))) throw new NotFoundException('Không tìm thấy tệp');
    const abs = path.resolve(uploadRoot(), a.storageKey);
    if (!abs.startsWith(uploadRoot() + path.sep)) throw new NotFoundException('Không tìm thấy tệp');
    if (!fs.existsSync(abs)) throw new NotFoundException('Tệp không còn trên máy chủ');
    return { attachment: a, abs };
  }

  async remove(userId: string, id: string) {
    const a = await this.prisma.attachment.findUnique({ where: { id } });
    if (!a) throw new NotFoundException('Không tìm thấy tệp');
    // Người tải lên hoặc chủ mục mới xoá được; người khác nhận 404 như thể không có tệp
    if (a.userId !== userId) {
      const acc = await this.accessSvc.objectAccess(userId, a.objectId);
      if (!acc?.isOwner) throw new NotFoundException('Không tìm thấy tệp');
    }
    await this.prisma.attachment.delete({ where: { id } });
    await this.removeFiles([a.storageKey]);
    return { message: 'Đã xoá tệp' };
  }

  /** Khoá lưu trữ của các mục sắp bị xoá vĩnh viễn (gọi TRƯỚC khi xoá mục). */
  async keysOfObjects(where: { objectIds?: string[]; userId?: string; trashedOf?: string }): Promise<string[]> {
    const rows = await this.prisma.attachment.findMany({
      // Theo chủ của mục (không theo người tải lên): tệp thành viên tải lên mục của chủ cũng bị dọn cùng mục
      where: where.trashedOf
        ? { object: { userId: where.trashedOf, lifecycle: ObjectLifecycle.TRASH } }
        : { objectId: { in: where.objectIds ?? [] } },
      select: { storageKey: true },
    });
    return rows.map((r) => r.storageKey);
  }

  /** Xoá tệp trên đĩa; lỗi chỉ ghi log (CSDL đã là nguồn sự thật). */
  async removeFiles(keys: string[]) {
    for (const key of keys) {
      try {
        await fs.promises.rm(path.join(uploadRoot(), key), { force: true });
      } catch (e) {
        this.logger.warn(`Không xoá được tệp ${key}: ${e instanceof Error ? e.message : e}`);
      }
    }
  }

  private shape(a: { id: string; objectId: string; fileName: string; mime: string; sizeBytes: number; createdAt: Date }) {
    return { id: a.id, objectId: a.objectId, fileName: a.fileName, mime: a.mime, sizeBytes: a.sizeBytes, createdAt: a.createdAt, inline: a.mime.startsWith('image/') || a.mime === 'application/pdf' };
  }
}
