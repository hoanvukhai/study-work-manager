import { INestApplication } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { createApp, makeApi, D } from './helpers';
import { PrismaService } from '../src/prisma/prisma.service';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
type Id = { id: string };

describe('Xoá Không gian vào Thùng rác (e2e, plan/14 §3.11)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  const del = (t: string, url: string) => api.http.delete(`/api/v1${url}`).set(api.auth(t));
  const ids = (list: Id[]) => list.map((x) => x.id);

  /** Người dùng có Không gian mặc định + «Học» chứa một việc, một ghi chú, một sự kiện. */
  async function setup() {
    const u = await api.newUser();
    const space = await api.space(u.token, 'Học');
    const task = await api.create(u.token, { type: 'TASK', title: 'Việc', spaceId: space.id, dueDate: new Date(Date.now() + D).toISOString() });
    const noteObj = await api.note(u.token, 'Ghi chú', 'nội dung', space.id);
    const ev = await api.create(u.token, { type: 'EVENT', title: 'Họp', spaceId: space.id, startAt: new Date(Date.now() + D).toISOString() });
    return { u, space, task, noteObj, ev };
  }

  it('E-ST-01 xoá → Không gian và mục biến khỏi danh sách, lịch, tìm kiếm; không hiện riêng trong Thùng rác mục', async () => {
    const { u, space, task, noteObj, ev } = await setup();
    await del(u.token, `/spaces/${space.id}`).expect(200);

    expect(ids((await api.get(u.token, '/spaces').expect(200)).body)).not.toContain(space.id);
    await api.get(u.token, `/spaces/${space.id}`).expect(404);
    const all = ids((await api.get(u.token, '/objects').expect(200)).body);
    for (const o of [task, noteObj, ev]) expect(all).not.toContain(o.id);
    const cal = (await api.get(u.token, '/views/calendar').expect(200)).body as { title: string }[];
    expect(cal.map((x) => x.title)).not.toContain('Họp');
    expect(ids((await api.get(u.token, '/objects?search=Ghi').expect(200)).body)).not.toContain(noteObj.id);
    // Thùng rác mục không liệt kê riêng các mục đi theo Không gian
    expect((await api.get(u.token, '/objects?lifecycle=TRASH').expect(200)).body).toHaveLength(0);
    // Không gian nằm trong danh sách Không gian đã xoá, kèm số mục
    const trash = (await api.get(u.token, '/spaces/trash').expect(200)).body as { id: string; _count: { spaceObjects: number } }[];
    expect(trash.map((x) => x.id)).toEqual([space.id]);
    expect(trash[0]._count.spaceObjects).toBe(3);
  });

  it('E-ST-02 khôi phục → mục về đúng trạng thái cũ; mục đã ở Thùng rác hoặc Lưu trữ từ trước giữ đúng', async () => {
    const { u, space, task, noteObj } = await setup();
    const alreadyTrash = await api.note(u.token, 'Đã vứt từ trước', undefined, space.id);
    await api.patch(u.token, `/objects/${alreadyTrash.id}/lifecycle`, { action: 'TRASH' }).expect(200);
    await api.patch(u.token, `/objects/${noteObj.id}/lifecycle`, { action: 'ARCHIVE' }).expect(200);

    await del(u.token, `/spaces/${space.id}`).expect(200);
    await api.post(u.token, `/spaces/${space.id}/restore`).expect(200);

    expect((await api.get(u.token, `/spaces/${space.id}`).expect(200)).body.deletedAt).toBeNull();
    expect((await api.get(u.token, `/objects/${task.id}`).expect(200)).body.lifecycle).toBe('ACTIVE');
    expect((await api.get(u.token, `/objects/${noteObj.id}`).expect(200)).body.lifecycle).toBe('ARCHIVED');
    const stillTrash = (await api.get(u.token, `/objects/${alreadyTrash.id}`).expect(200)).body;
    expect(stillTrash.lifecycle).toBe('TRASH');
    expect(stillTrash.metadata?.trashedWithSpace).toBeUndefined();
    expect((await api.get(u.token, `/objects/${task.id}`).expect(200)).body.metadata?.trashedWithSpace).toBeUndefined();
    expect(ids((await api.get(u.token, '/spaces').expect(200)).body)).toContain(space.id);
  });

  it('E-ST-03 khôi phục một mục khi Không gian của nó đang trong Thùng rác → 409', async () => {
    const { u, space, task } = await setup();
    await del(u.token, `/spaces/${space.id}`).expect(200);
    const r = await api.patch(u.token, `/objects/${task.id}/lifecycle`, { action: 'RESTORE' }).expect(409);
    expect(r.body.message).toContain('Khôi phục Không gian «Học» trước');
    await api.post(u.token, `/spaces/${space.id}/restore`).expect(200);
    await api.patch(u.token, `/objects/${task.id}/lifecycle`, { action: 'TRASH' }).expect(200);
    await api.patch(u.token, `/objects/${task.id}/lifecycle`, { action: 'RESTORE' }).expect(200);
  });

  it('E-ST-04 xoá vĩnh viễn hoặc dọn sạch → mất hẳn Không gian và mục, tệp đính kèm bị xoá khỏi đĩa', async () => {
    const { u, space, noteObj, task } = await setup();
    const f = (await api.up(u.token, `/objects/${noteObj.id}/attachments`).attach('file', PNG, 'a.png').expect(201)).body;
    const row = await prisma.attachment.findUnique({ where: { id: f.id } });
    const abs = path.join(process.env.UPLOAD_DIR as string, row!.storageKey);
    expect(fs.existsSync(abs)).toBe(true);

    // chưa vào Thùng rác thì không xoá vĩnh viễn được
    await del(u.token, `/spaces/${space.id}/permanent`).expect(404);
    await del(u.token, `/spaces/${space.id}`).expect(200);
    await del(u.token, `/spaces/${space.id}/permanent`).expect(200);
    expect(fs.existsSync(abs)).toBe(false);
    expect(await prisma.space.count({ where: { id: space.id } })).toBe(0);
    expect(await prisma.object.count({ where: { id: { in: [noteObj.id, task.id] } } })).toBe(0);

    // dọn sạch Thùng rác cũng dọn Không gian đã xoá
    const s2 = await api.space(u.token, 'Sẽ dọn');
    const o2 = await api.note(u.token, 'Trong s2', undefined, s2.id);
    await del(u.token, `/spaces/${s2.id}`).expect(200);
    const res = (await del(u.token, '/objects/trash/empty').expect(200)).body;
    expect(res.count).toBeGreaterThanOrEqual(1);
    expect(await prisma.space.count({ where: { id: s2.id } })).toBe(0);
    expect(await prisma.object.count({ where: { id: o2.id } })).toBe(0);
  });

  it('E-ST-05 Không gian chung bị xoá: thành viên mất quyền ngay; mục của thành viên đi theo; khôi phục thì có lại', async () => {
    const a = await api.newUser();
    const b = await api.newUser();
    const space = await api.space(a.token, 'Nhóm');
    const inv = (await api.post(a.token, `/spaces/${space.id}/invites`, { email: b.email, role: 'EDITOR' }).expect(201)).body;
    await api.post(b.token, '/invites/accept', { token: inv.url.split('/invites/')[1] }).expect(200);
    const theirs = await api.create(b.token, { type: 'NOTE', title: 'Của B trong nhóm', spaceId: space.id });
    await api.get(b.token, `/spaces/${space.id}`).expect(200);
    // chủ có Không gian mặc định nên xoá được Không gian chung
    await del(a.token, `/spaces/${space.id}`).expect(200);

    await api.get(b.token, `/spaces/${space.id}`).expect(404);
    expect(ids((await api.get(b.token, '/spaces').expect(200)).body)).not.toContain(space.id);
    expect(ids((await api.get(b.token, '/objects').expect(200)).body)).not.toContain(theirs.id);
    // B không thấy mục này trong Thùng rác của mình (nó thuộc Không gian đã xoá của A)
    expect((await api.get(b.token, '/objects?lifecycle=TRASH').expect(200)).body).toHaveLength(0);

    await api.post(a.token, `/spaces/${space.id}/restore`).expect(200);
    await api.get(b.token, `/spaces/${space.id}`).expect(200);
    expect(ids((await api.get(b.token, '/objects').expect(200)).body)).toContain(theirs.id);
  });

  it('E-ST-06 chỉ chủ mới xoá / khôi phục / xoá vĩnh viễn; người khác 404', async () => {
    const { u, space } = await setup();
    const other = await api.newUser();
    await del(other.token, `/spaces/${space.id}`).expect(404);
    await del(u.token, `/spaces/${space.id}`).expect(200);
    await api.post(other.token, `/spaces/${space.id}/restore`).expect(404);
    await del(other.token, `/spaces/${space.id}/permanent`).expect(404);
    expect((await api.get(other.token, '/spaces/trash').expect(200)).body).toHaveLength(0);
  });
});
