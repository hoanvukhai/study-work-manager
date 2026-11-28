import { Logger } from '@nestjs/common';
import { maskEmail, MailService } from './mail.service';

describe('MailService khi chưa cấu hình SMTP (S-5)', () => {
  const saved = { env: process.env.NODE_ENV, host: process.env.SMTP_HOST };
  afterEach(() => {
    process.env.NODE_ENV = saved.env;
    if (saved.host === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = saved.host;
    jest.restoreAllMocks();
  });

  it('chạy thật: không ghi nội dung thư (có thể chứa liên kết bí mật) vào log', async () => {
    delete process.env.SMTP_HOST;
    process.env.NODE_ENV = 'production';
    const logs: string[] = [];
    jest.spyOn(Logger.prototype, 'error').mockImplementation((m: unknown) => void logs.push(String(m)));
    jest.spyOn(Logger.prototype, 'warn').mockImplementation((m: unknown) => void logs.push(String(m)));
    const mail = new MailService();
    await mail.send({ to: 'an@example.com', subject: 'Đặt lại mật khẩu', text: 'https://x/reset-password?token=BI-MAT-123' });
    expect(logs.join('\n')).not.toContain('BI-MAT-123');
    expect(logs.join('\n')).not.toContain('an@example.com');
    expect(logs.join('\n')).toContain('a***@example.com');
  });

  it('máy phát triển: vẫn ghi đủ thư để thử luồng không cần SMTP', async () => {
    delete process.env.SMTP_HOST;
    process.env.NODE_ENV = 'development';
    const logs: string[] = [];
    jest.spyOn(Logger.prototype, 'warn').mockImplementation((m: unknown) => void logs.push(String(m)));
    await new MailService().send({ to: 'an@example.com', subject: 'S', text: 'token=ABC' });
    expect(logs.join('\n')).toContain('token=ABC');
  });

  it('maskEmail', () => {
    expect(maskEmail('an@example.com')).toBe('a***@example.com');
    expect(maskEmail('khong-co-a-cong')).toBe('***');
  });
});
