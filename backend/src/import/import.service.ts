import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ObjectLifecycle, ObjectType } from '@prisma/client';
import AdmZip = require('adm-zip');
import { PrismaService } from '../prisma/prisma.service';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { StudyService } from '../study/study.service';
import { ensureDefaultSpace } from '../space/default-space';
import { fixMulterName } from './file-name';
import {
  decodeNoteText,
  MAX_FILES,
  MAX_NOTE_CHARS,
  MAX_UNZIPPED_BYTES,
  MAX_ZIP_BYTES,
  MAX_ZIP_ENTRIES,
  NOTE_FILE_RE,
  parseMarkdownNote,
  safeNoteFileName,
} from './markdown-import';
import { openZip, readEntryCapped, ZipTooLargeError } from '../common/zip-safe';

export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  size: number;
}

@Injectable()
export class ImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly knowledge: KnowledgeService,
    private readonly study: StudyService,
  ) {}

  /** Nhập nhiều tệp `.md` / `.txt` hoặc một `.zip` thành Ghi chú (QD-100); `[[ ]]` giữa các tệp được nối sau khi tạo hết. */
  async importMarkdown(userId: string, files: UploadedFile[], spaceId?: string) {
    if (!files || files.length === 0) throw new BadRequestException('Hãy chọn ít nhất một tệp .md, .txt hoặc một tệp .zip');
    if (spaceId) {
      const sp = await this.prisma.space.findFirst({ where: { id: spaceId, userId, deletedAt: null }, select: { id: true } });
      if (!sp) throw new NotFoundException('Không tìm thấy Không gian được chọn');
    }

    const skipped: { file: string; reason: string }[] = [];
    const entries: { name: string; text: string }[] = [];

    for (const f of files) {
      const name = fixMulterName(f.originalname);
      if (/\.zip$/i.test(name)) {
        if (f.size > MAX_ZIP_BYTES) {
          skipped.push({ file: name, reason: 'Tệp zip quá lớn (tối đa 5 MB)' });
          continue;
        }
        let zip: AdmZip;
        try {
          zip = openZip(f.buffer, MAX_ZIP_ENTRIES);
        } catch (err) {
          skipped.push({ file: name, reason: err instanceof ZipTooLargeError ? `Tệp zip có quá ${MAX_ZIP_ENTRIES} mục` : 'Không đọc được tệp zip' });
          continue;
        }
        // Đếm theo số byte giải nén THẬT (không tin kích thước khai báo trong tệp zip): chống «bom zip» (A-3, QD-98)
        let total = 0;
        for (const e of zip.getEntries()) {
          if (e.isDirectory) continue;
          if (!safeNoteFileName(e.entryName)) {
            if (NOTE_FILE_RE.test(e.entryName)) skipped.push({ file: e.entryName, reason: 'Đường dẫn không an toàn hoặc tệp ẩn' });
            continue;
          }
          let data: Buffer;
          try {
            data = readEntryCapped(e, MAX_UNZIPPED_BYTES - total);
          } catch (err) {
            if (err instanceof ZipTooLargeError) throw new BadRequestException('Giải nén vượt 20 MB');
            skipped.push({ file: e.entryName, reason: 'Không giải nén được' });
            continue;
          }
          total += data.length;
          entries.push({ name: e.entryName, text: decodeNoteText(data) });
        }
      } else if (NOTE_FILE_RE.test(name)) {
        entries.push({ name, text: decodeNoteText(f.buffer) });
      } else {
        skipped.push({ file: name, reason: 'Chỉ nhận .md, .txt hoặc .zip' });
      }
    }
    if (entries.length > MAX_FILES) throw new BadRequestException(`Tối đa ${MAX_FILES} ghi chú một lần`);

    const created: { id: string; title: string }[] = [];
    let targetSpaceId: string | undefined = spaceId;
    await this.prisma.$transaction(async (tx) => {
      for (const e of entries) {
        const parsed = parseMarkdownNote(e.name, e.text);
        if (!parsed || (!parsed.body && !e.text.trim())) {
          skipped.push({ file: e.name, reason: 'Tệp rỗng' });
          continue;
        }
        if (parsed.body.length > MAX_NOTE_CHARS) {
          skipped.push({ file: e.name, reason: 'Nội dung quá dài (tối đa 100.000 ký tự)' });
          continue;
        }
        const note = await tx.object.create({
          data: { userId, type: ObjectType.NOTE, title: parsed.title, body: parsed.body || null, lifecycle: ObjectLifecycle.ACTIVE },
        });
        // Mỗi mục một Không gian: không nêu thì vào Không gian mặc định
        targetSpaceId ??= (await ensureDefaultSpace(tx, userId)).id;
        await tx.spaceObject.create({ data: { spaceId: targetSpaceId, objectId: note.id } });
        created.push({ id: note.id, title: note.title });
      }
    });

    // Hai lượt không cần: tất cả đã tồn tại nên [[ ]] trỏ được tới nhau ngay ở lượt này
    for (const c of created) {
      const row = await this.prisma.object.findUnique({ where: { id: c.id }, select: { body: true } });
      await this.knowledge.linkMentions(userId, c.id, row?.body);
      // Dòng «Hỏi :: Đáp» (cách viết thẻ của Obsidian) thành thẻ trong bộ cùng tên, nối với ghi chú (QD-66)
      await this.study.importCardsFromNote(userId, c.id);
    }
    return { created: created.length, notes: created, skipped };
  }
}
