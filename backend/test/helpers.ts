// Trợ giúp dùng chung cho các e2e.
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

  async function newUser(prefix = 'u') {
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
  /** Việc đã xong — tiện cho test báo cáo. */
  const doneTask = (t: string, title: string, extra: Record<string, unknown> = {}) =>
    create(t, { type: 'TASK', title, status: 'DONE', ...extra });

  /** Bộ thẻ có thẻ (QD-66); noteId: ghi chú nguồn của các thẻ, bộ cũng nối với ghi chú đó. */
  const deck = async (t: string, title: string, cards: [string, string][], opts: { spaceId?: string; noteId?: string } = {}) => {
    const d = await create(t, { type: 'DECK', title, ...(opts.spaceId && { spaceId: opts.spaceId }) });
    if (cards.length > 0) {
      await post(t, `/study/decks/${d.id}/cards`, { cards: cards.map(([front, back]) => ({ front, back, ...(opts.noteId && { noteId: opts.noteId }) })) }).expect(201);
    }
    if (opts.noteId) await post(t, '/relations', { fromObjectId: d.id, toObjectId: opts.noteId, relationType: 'RELATES_TO' }).expect(201);
    return d as { id: string; title: string };
  };
  /** n thẻ «tag hỏi i / đáp i». */
  const pairs = (n: number, tag: string) => Array.from({ length: n }, (_, i) => [`${tag} hỏi ${i}`, `đáp ${i}`] as [string, string]);

  return { http, auth, newUser, post, up, patch, get, create, note, space, doneTask, deck, pairs };
}
