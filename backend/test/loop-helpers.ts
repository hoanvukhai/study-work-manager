// Trợ giúp dùng chung cho các e2e của vòng Tri–Hành.
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';

export const H = 3600 * 1000;
export const D = 24 * H;

export async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  await app.init();
  return app;
}

let counter = 0;

export function makeApi(app: INestApplication) {
  const http = request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  async function newUser(prefix = 'loop') {
    counter += 1;
    const email = `${prefix}${counter}-${Date.now()}@test.local`;
    const res = await http.post('/api/v1/auth/register').send({ email, password: 'Password123!', fullName: 'Người Học' }).expect(201);
    return { token: res.body.accessToken as string, id: res.body.user.id as string, email };
  }

  const post = (t: string, url: string, body: object = {}) => http.post(`/api/v1${url}`).set(auth(t)).send(body);
  /** Tải tệp (multipart): không gửi JSON. */
  const up = (t: string, url: string) => http.post(`/api/v1${url}`).set(auth(t));
  const patch = (t: string, url: string, body: object = {}) => http.patch(`/api/v1${url}`).set(auth(t)).send(body);
  const get = (t: string, url: string) => http.get(`/api/v1${url}`).set(auth(t));

  const create = async (t: string, body: Record<string, unknown>) => (await post(t, '/objects', body).expect(201)).body;
  const note = (t: string, title: string, description?: string, spaceId?: string) =>
    create(t, { type: 'NOTE', title, ...(description !== undefined && { description }), ...(spaceId && { spaceId }) });
  const space = async (t: string, name: string, settings?: object) =>
    (await post(t, '/spaces', { name, ...(settings && { settings }) }).expect(201)).body;
  /** Việc đã xong, luôn "đáng đúc kết" (reflectPref ALWAYS) — tiện cho test hàng chờ / báo cáo. */
  const doneTask = (t: string, title: string, extra: Record<string, unknown> = {}) =>
    create(t, { type: 'TASK', title, status: 'DONE', reflectPref: 'ALWAYS', ...extra });

  return { http, auth, newUser, post, up, patch, get, create, note, space, doneTask };
}
