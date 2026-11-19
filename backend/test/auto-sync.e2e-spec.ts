import { INestApplication } from '@nestjs/common';
import { createApp, makeApi } from './helpers';

describe('Tự động hoá giao diện mới: A1b tick checklist · thẻ ôn tự thêm (e2e)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof makeApi>;

  beforeAll(async () => {
    app = await createApp();
    api = makeApi(app);
  });
  afterAll(async () => {
    await app.close();
  });

  it('E-SP-20 xong/mở lại một việc không tự sửa ghi chú nào (đã gỡ tự tick dòng - [ ])', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'Lộ trình', '- [ ] Bước 1\n- [ ] Bước 2');
    const t = await api.create(u.token, { type: 'TASK', title: 'Bước 1' });
    await api.post(u.token, '/relations', { fromObjectId: t.id, toObjectId: n.id, relationType: 'RELATES_TO' }).expect(201);
    await api.patch(u.token, `/objects/${t.id}`, { status: 'DONE' }).expect(200);
    expect((await api.get(u.token, `/objects/${n.id}`).expect(200)).body.description).toBe('- [ ] Bước 1\n- [ ] Bước 2');
  });

  it('E-ST-20 lưu ghi chú có Hỏi :: Đáp thì thẻ tự được tạo/cập nhật; bỏ dòng thì thẻ cũ vẫn còn', async () => {
    const u = await api.newUser();
    const n = await api.note(u.token, 'JWT', '');
    await api.patch(u.token, `/objects/${n.id}`, { description: 'JWT gồm mấy phần? :: 3 phần' }).expect(200);
    let cards = (await api.get(u.token, `/study/notes/${n.id}/cards`).expect(200)).body;
    expect(cards).toHaveLength(1);
    await api.patch(u.token, `/objects/${n.id}`, { description: 'JWT gồm mấy phần? :: Ba phần: header, payload, signature' }).expect(200);
    cards = (await api.get(u.token, `/study/notes/${n.id}/cards`).expect(200)).body;
    expect(cards[0].back).toContain('Ba phần');
    await api.patch(u.token, `/objects/${n.id}`, { description: 'đã xoá hết' }).expect(200);
    expect((await api.get(u.token, `/study/notes/${n.id}/cards`).expect(200)).body).toHaveLength(1);
  });
});
