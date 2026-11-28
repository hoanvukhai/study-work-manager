import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { MailMessage, MailService } from '../src/mail/mail.service';

describe('Phiên đăng nhập và thu hồi token (e2e, QD-32)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  const outbox: MailMessage[] = [];

  const register = (email: string) =>
    http.post('/api/v1/auth/register').send({ email, password: 'Password123!', fullName: 'Người Dùng' }).expect(201);
  const login = (email: string, password: string) =>
    http.post('/api/v1/auth/login').send({ email, password });
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ isConfigured: true, send: async (m: MailMessage) => void outbox.push(m) })
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  it('E-AUTH-01 & E-AUTH-05: đổi mật khẩu thu hồi token cũ, trả token mới, gửi thư cảnh báo và đăng nhập được bằng mật khẩu mới', async () => {
    const email = `as1-${Date.now()}@test.local`;
    const reg = await register(email);
    const oldToken = reg.body.accessToken as string;
    const beforeMail = outbox.length;

    const changed = await http
      .post('/api/v1/auth/change-password')
      .set(auth(oldToken))
      .send({ oldPassword: 'Password123!', newPassword: 'MatKhauMoi2026!' })
      .expect(200);

    const newToken = changed.body.accessToken as string;
    expect(typeof newToken).toBe('string');

    await http.get('/api/v1/auth/me').set(auth(oldToken)).expect(401);
    await http.get('/api/v1/auth/me').set(auth(newToken)).expect(200);
    await login(email, 'MatKhauMoi2026!').expect(200);

    const mail = outbox.slice(beforeMail).find((m) => m.to === email && m.subject.includes('vừa được đổi'));
    expect(mail).toBeDefined();
  });

  it('E-AUTH-02: sai mật khẩu hiện tại hoặc gửi trường lạ bị 400', async () => {
    const email = `as2-${Date.now()}@test.local`;
    const reg = await register(email);
    const token = reg.body.accessToken as string;

    await http
      .post('/api/v1/auth/change-password')
      .set(auth(token))
      .send({ oldPassword: 'SaiMatKhau1!', newPassword: 'MatKhauMoi2026!' })
      .expect(400);

    await http
      .post('/api/v1/auth/change-password')
      .set(auth(token))
      .send({ currentPassword: 'Password123!', newPassword: 'MatKhauMoi2026!' })
      .expect(400);
  });

  it('E-AUTH-03 & E-AUTH-05: đặt lại mật khẩu thu hồi mọi token cũ và gửi thư vừa được đổi', async () => {
    const email = `as3-${Date.now()}@test.local`;
    const reg = await register(email);
    const oldToken = reg.body.accessToken as string;

    await http.post('/api/v1/auth/forgot-password').send({ email }).expect(200);
    const resetMail = [...outbox].reverse().find((m) => m.to === email && m.text.includes('token='));
    const resetToken = /token=([0-9a-f]{64})/.exec(resetMail!.text)![1];

    const beforeChangeMail = outbox.length;
    await http.post('/api/v1/auth/reset-password').send({ token: resetToken, newPassword: 'MatKhauReset2026!' }).expect(200);

    await http.get('/api/v1/auth/me').set(auth(oldToken)).expect(401);
    const changedMail = outbox.slice(beforeChangeMail).find((m) => m.to === email && m.subject.includes('vừa được đổi'));
    expect(changedMail).toBeDefined();
  });

  it('E-AUTH-04: POST /auth/logout-all vô hiệu hoá token đang dùng', async () => {
    const email = `as4-${Date.now()}@test.local`;
    const reg = await register(email);
    const token = reg.body.accessToken as string;

    await http.post('/api/v1/auth/logout-all').set(auth(token)).expect(200);
    await http.get('/api/v1/auth/me').set(auth(token)).expect(401);
  });

  it('CD-2: đăng ký bằng mật khẩu chỉ có số hoặc quá phổ biến bị 400 kèm đúng lỗi', async () => {
    const r1 = await http
      .post('/api/v1/auth/register')
      .send({ email: `weak1-${Date.now()}@test.local`, password: '12345678', fullName: 'Yếu 1' })
      .expect(400);
    expect(r1.body.message).toContain('Mật khẩu cần có cả chữ và số');

    const r2 = await http
      .post('/api/v1/auth/register')
      .send({ email: `weak2-${Date.now()}@test.local`, password: 'matkhau123', fullName: 'Yếu 2' })
      .expect(400);
    expect(r2.body.message).toContain('Mật khẩu này quá phổ biến');
  });
});
