import { classifyFile, cleanFileName, contentDisposition, extensionOf } from './file-types';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('Tệp đính kèm (B3)', () => {
  it('U-AT-01 nhận đúng loại theo phần mở rộng và chữ ký', () => {
    expect(classifyFile('a.png', PNG)).toEqual({ ok: true, mime: 'image/png', inline: true });
    expect(classifyFile('b.PDF', Buffer.from('%PDF-1.7'))).toMatchObject({ ok: true, mime: 'application/pdf' });
    expect(classifyFile('c.docx', Buffer.from([0x50, 0x4b, 0x03, 0x04, 1]))).toMatchObject({ ok: true, inline: false });
    expect(classifyFile('d.txt', Buffer.from('xin chào'))).toMatchObject({ ok: true });
  });
  it('U-AT-02 từ chối loại lạ và tệp đổi đuôi', () => {
    expect(classifyFile('x.exe', Buffer.from('MZ'))).toEqual({ ok: false, reason: 'Loại tệp không được hỗ trợ' });
    expect(classifyFile('x.png', Buffer.from('<script>alert(1)</script>'))).toEqual({ ok: false, reason: 'Nội dung tệp không khớp với phần mở rộng' });
    expect(classifyFile('x.txt', Buffer.from([0x41, 0x00, 0x42]))).toMatchObject({ ok: false });
    expect(classifyFile('khong-duoi', PNG)).toMatchObject({ ok: false });
  });
  it('U-AT-03 làm sạch tên tệp và tạo header tải về', () => {
    expect(cleanFileName('..\\..\\etc/pass"wd.txt')).toBe('pass' + 'wd.txt');
    expect(extensionOf('a.tar.GZ')).toBe('gz');
    const h = contentDisposition('attachment', 'Báo cáo.pdf');
    expect(h).toContain('filename="B_o c_o.pdf"'.replace('B_o c_o', 'B_o c_o'));
    expect(h).toContain("filename*=UTF-8''B%C3%A1o%20c%C3%A1o.pdf");
  });
});
