import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import AdmZip = require('adm-zip');
import { AiAttachmentService, sniffImageMime } from './ai-attachment.service';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const png = (bytes: number) => Buffer.concat([PNG_SIG, Buffer.alloc(Math.max(0, bytes - PNG_SIG.length), 7)]);
const file = (name: string, mimetype: string, buffer: Buffer) => ({ originalname: name, mimetype, size: buffer.length, buffer });

describe('AiAttachmentService — giới hạn tệp đính kèm (QD-93, S-2)', () => {
  it('nhận ra ảnh theo byte đầu tệp', () => {
    expect(sniffImageMime(PNG_SIG)).toBe('image/png');
    expect(sniffImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageMime(Buffer.from('RIFF0000WEBPVP8 ', 'ascii'))).toBe('image/webp');
    expect(sniffImageMime(Buffer.from('<script>alert(1)</script>'))).toBeNull();
  });

  it('tệp đổi đuôi .png nhưng không phải ảnh bị từ chối; ảnh đặt sai đuôi được nhận theo loại thật', () => {
    const svc = new AiAttachmentService();
    expect(() => svc.ingestFiles('u1', [file('anh.png', 'image/png', Buffer.from('khong phai anh'))])).toThrow(BadRequestException);
    const r = svc.ingestFiles('u1', [file('anh.jpg', 'image/jpeg', png(100))]);
    expect(r.items[0].mimeType).toBe('image/png');
  });

  it('«bom zip» trong .docx bị từ chối, không giải nén hết vào bộ nhớ', () => {
    const z = new AdmZip();
    z.addFile('word/document.xml', Buffer.alloc(30 * 1024 * 1024, 0x20));
    const bomb = z.toBuffer();
    expect(bomb.length).toBeLessThan(1024 * 1024);
    const svc = new AiAttachmentService();
    expect(() =>
      svc.ingestFiles('u1', [file('bom.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', bomb)]),
    ).toThrow(/quá lớn/);
  });

  it('mỗi người: vượt dung lượng thì bỏ tệp cũ nhất của chính người đó', () => {
    const svc = new AiAttachmentService();
    svc.limits = { perUserBytes: 3 * 2000, totalBytes: 1_000_000 };
    const first = svc.ingestFiles('u1', [file('a.png', 'image/png', png(1200))]).items[0].id;
    svc.ingestFiles('u1', [file('b.png', 'image/png', png(1200)), file('c.png', 'image/png', png(1200))]);
    // base64 của 1200 byte = 1600 ký tự (+256): đủ chỗ 3 tệp; tệp thứ 4 đẩy tệp đầu ra
    expect(svc.resolveForUser('u1', [first]).found).toHaveLength(1);
    svc.ingestFiles('u1', [file('d.png', 'image/png', png(1200))]);
    expect(svc.resolveForUser('u1', [first]).missingIds).toEqual([first]);
  });

  it('cả máy chủ: đầy thì báo bận, không bỏ tệp của người khác', () => {
    const svc = new AiAttachmentService();
    svc.limits = { perUserBytes: 1_000_000, totalBytes: 2 * 2000 };
    const other = svc.ingestFiles('u1', [file('a.png', 'image/png', png(1200)), file('b.png', 'image/png', png(1200))]).items[0].id;
    expect(() => svc.ingestFiles('u2', [file('c.png', 'image/png', png(1200))])).toThrow(ServiceUnavailableException);
    expect(svc.resolveForUser('u1', [other]).found).toHaveLength(1);
  });
});
