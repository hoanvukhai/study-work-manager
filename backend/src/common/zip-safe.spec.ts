import AdmZip = require('adm-zip');
import { openZip, readEntryCapped, ZipTooLargeError, ZipUnreadableError } from './zip-safe';

function zipOf(files: Record<string, Buffer>): Buffer {
  const z = new AdmZip();
  for (const [name, data] of Object.entries(files)) z.addFile(name, data);
  return z.toBuffer();
}

describe('zip-safe (S-2)', () => {
  it('đọc được mục bình thường', () => {
    const zip = openZip(zipOf({ 'word/document.xml': Buffer.from('<w:p>Xin chào</w:p>') }), 10);
    const e = zip.getEntry('word/document.xml')!;
    expect(readEntryCapped(e, 1024).toString('utf8')).toBe('<w:p>Xin chào</w:p>');
  });

  it('«bom zip»: 50 MB số 0 nén còn vài chục KB, giải nén bị chặn ở trần 1 MB', () => {
    const buf = zipOf({ 'bom.xml': Buffer.alloc(50 * 1024 * 1024) });
    expect(buf.length).toBeLessThan(1024 * 1024);
    const zip = openZip(buf, 10);
    expect(() => readEntryCapped(zip.getEntries()[0], 1024 * 1024)).toThrow(ZipTooLargeError);
  });

  it('mục không nén (stored) lớn hơn trần cũng bị chặn', () => {
    const z = new AdmZip();
    z.addFile('a.bin', Buffer.alloc(4096, 1));
    z.getEntries()[0].header.method = 0;
    const zip = openZip(z.toBuffer(), 10);
    expect(() => readEntryCapped(zip.getEntries()[0], 1000)).toThrow(ZipTooLargeError);
    expect(readEntryCapped(zip.getEntries()[0], 5000).length).toBe(4096);
  });

  it('quá nhiều mục hoặc tệp hỏng bị từ chối', () => {
    const many: Record<string, Buffer> = {};
    for (let i = 0; i < 30; i++) many[`f${i}.md`] = Buffer.from('x');
    expect(() => openZip(zipOf(many), 20)).toThrow(ZipTooLargeError);
    expect(() => openZip(Buffer.from('khong phai zip'), 20)).toThrow(ZipUnreadableError);
  });
});
