import { test, expect } from '@playwright/test';
import { API, client, newUser, signIn, totpCode } from './helpers';

test('P1 đăng ký bằng giao diện rồi vào Tổng quan', async ({ page }) => {
  const email = `pw-reg-${Date.now()}@test.local`;
  await page.goto('/register');
  await page.getByPlaceholder('ví dụ: Nguyễn Văn An').fill('Người Đăng Ký');
  await page.getByPlaceholder('ví dụ: user@example.com').fill(email);
  await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill('Password123!');
  await page.getByPlaceholder('Nhập lại mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/register/, { timeout: 15000 });
  await expect(page.getByText('Orbit').first()).toBeVisible();
});

test('P2 Trang chủ: thẻ Học tập theo Không gian đang bật Học tập; không còn khối đúc kết hay cần học', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker', settings: { enableReview: true } });
  const deck = await api.post('/objects', { type: 'DECK', title: 'Docker', spaceId: sp.id });
  await api.post(`/study/decks/${deck.id}/cards`, { cards: [{ front: 'Image là gì?', back: 'Khuôn chỉ đọc' }] });
  await signIn(page, u);
  await page.goto('/');
  const card = page.getByRole('region', { name: 'Học tập theo Không gian' });
  await expect(card).toContainText('Học Docker');
  for (const name of ['Chờ đúc kết', 'Cần học', 'Đang áp dụng']) {
    await expect(page.getByRole('region', { name })).toHaveCount(0);
  }
  await card.getByRole('link', { name: /Học Docker/ }).click();
  await expect(page).toHaveURL(/\/review\?.*space=/);
});

test('P3 trang ghi chú chỉ để viết (QD-53): không còn dòng mẹo, cột Thẻ ôn; [[ ]] và «Hỏi :: Đáp» không tự làm gì; ⋯ tạo bản sao, chuyển sang Không gian khác', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker', settings: { enableReview: true } });
  const other = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'NOTE', title: 'Kubernetes', spaceId: sp.id });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', body: 'Image là khuôn.', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  await expect(page.getByText(/Bôi đen một câu/)).toHaveCount(0);
  await expect(page.getByRole('complementary', { name: 'Thẻ ôn' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '＋ Thêm thẻ' })).toHaveCount(0);

  // Gõ [[ ]] và «Hỏi :: Đáp»: chỉ là chữ, không tự nối, không tự tạo thẻ
  const ed = page.getByRole('textbox', { name: 'Nội dung ghi chú' });
  await ed.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Xem [[Kubernetes]].');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Image là gì? :: Khuôn chỉ đọc');
  await expect.poll(async () => (await api.get(`/objects/${note.id}`)).body, { timeout: 8000 }).toContain('Image là gì? :: Khuôn chỉ đọc');
  await expect(page.getByRole('listbox')).toHaveCount(0); // không còn gợi ý [[
  expect(await api.get(`/study/decks?spaceId=${sp.id}`)).toHaveLength(0);
  expect((await api.get(`/relations/object/${note.id}`)).outgoing).toHaveLength(0);

  // ⋯: không còn «Xem trên bản đồ», «Mở khung chi tiết»; tạo bản sao ngay trong Không gian này qua tầng con
  await page.getByRole('button', { name: 'Thêm tuỳ chọn' }).click();
  await expect(page.getByRole('menuitem', { name: /Xem trên bản đồ|Mở khung chi tiết/ })).toHaveCount(0);
  await page.getByRole('menuitem', { name: 'Tạo bản sao ở…' }).click();
  await page.getByRole('menuitem', { name: 'Tạo bản sao ở «Học Docker»' }).click();
  await expect
    .poll(async () => ((await api.get(`/objects?type=NOTE&spaceId=${sp.id}`)) as { title: string }[]).some((n) => n.title === 'Docker cơ bản (bản sao)'))
    .toBe(true);

  // Chuyển sang «Đồ án»: ghi chú về Không gian mới, trang đi theo
  await page.getByRole('button', { name: 'Thêm tuỳ chọn' }).click();
  await page.getByRole('menuitem', { name: 'Chuyển sang Không gian' }).click();
  await page.getByRole('menuitem', { name: 'Chuyển sang «Đồ án»' }).click();
  await expect.poll(async () => (await api.get(`/objects/${note.id}`)).spaceObjects?.[0]?.spaceId).toBe(other.id);
  await expect(page).toHaveURL(new RegExp(`space=${other.id}`));
});

test('P4 Tổng quan Không gian; Việc và Ghi chú theo phạm vi ?space=', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const space = await api.post('/spaces', { name: 'Học Docker' });
  await api.post('/objects', { type: 'TASK', title: 'Việc cần làm', spaceId: space.id });
  await api.post('/objects', { type: 'NOTE', title: 'Ghi chú cần học', spaceId: space.id });
  await signIn(page, u);
  await page.goto(`/?space=${space.id}`);
  await expect(page.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('Học Docker');
  await expect(page.getByRole('region', { name: 'Việc tiếp theo' })).toContainText('Việc cần làm');
  await expect(page.getByRole('region', { name: 'Ghi chú chính' })).toContainText('Ghi chú cần học');
  await page.goto(`/tasks?space=${space.id}`);
  await expect(page.getByText('Việc cần làm').first()).toBeVisible();
  await expect(page.getByText('Ghi chú cần học')).toHaveCount(0);
  await page.goto(`/notes?space=${space.id}`);
  await expect(page.getByText('Ghi chú cần học').first()).toBeVisible();
  // liên kết cũ /spaces/<id> chuyển sang bố cục mới
  await page.goto(`/spaces/${space.id}`);
  await expect(page).toHaveURL(new RegExp(`space=${space.id}`));
});

test('P5 khu Bản đồ (QD-58, QD-65): mục riêng trên thanh trái; mặc định «Đã nối», «Hiện tất cả» ra cả mục chưa nối; chấm tròn, ô vuông; không có việc huỷ; lọc theo loại; tìm ra cả mục đang ẩn; Ghi chú hết tab Bản đồ', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Bản đồ' });
  const a = await api.post('/objects', { type: 'NOTE', title: 'Gốc kiến thức', body: 'Một đoạn.', spaceId: sp.id });
  const b = await api.post('/objects', { type: 'NOTE', title: 'Nhánh', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Ghi chú lẻ', spaceId: sp.id });
  const t = await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc đã huỷ', spaceId: sp.id, status: 'CANCELLED' });
  await api.post('/relations', { fromObjectId: a.id, toObjectId: b.id, relationType: 'RELATES_TO' });
  await api.post('/relations', { fromObjectId: t.id, toObjectId: a.id, relationType: 'RELATES_TO' });
  await signIn(page, u);
  await page.goto(`/?space=${sp.id}`);
  await page.getByRole('navigation', { name: 'Công cụ', exact: true }).getByRole('link', { name: 'Bản đồ', exact: true }).click();
  await expect(page).toHaveURL(/\/map\?/);
  await expect(page.getByRole('heading', { name: 'Bản đồ', exact: true })).toBeVisible();
  // Mặc định «Đã nối»: chỉ các mục có liên kết; dòng đếm báo còn mục chưa nối
  const scope = page.getByRole('group', { name: 'Phạm vi bản đồ' });
  await expect(scope.getByRole('button', { name: 'Đã nối', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('2 ghi chú · 1 việc · 2 liên kết')).toBeVisible();
  await expect(page.getByText('còn 1 mục chưa nối')).toBeVisible();
  await expect(page.locator('svg [data-node-title="Ghi chú lẻ"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hiện tất cả', exact: true }).click();
  await expect(scope.getByRole('button', { name: 'Tất cả', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('3 ghi chú · 1 việc · 2 liên kết')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mạng chấm' })).toHaveCount(0);
  await expect(page.locator('svg [data-node-type="NOTE"] [data-node-shape]')).toHaveCount(3);
  await expect(page.locator('svg [data-node-type="TASK"] [data-node-shape]')).toHaveCount(1);
  await expect(page.locator('svg [data-node-title="Việc đã huỷ"]')).toHaveCount(0);

  // Lọc theo loại
  const types = page.getByRole('group', { name: 'Hiện trên bản đồ' });
  await types.getByRole('button', { name: 'Việc', exact: true }).click();
  await expect(page.getByText('3 ghi chú · 0 việc · 1 liên kết')).toBeVisible();
  await types.getByRole('button', { name: 'Việc', exact: true }).click();
  await scope.getByRole('button', { name: 'Đã nối', exact: true }).click();
  await expect(page.getByText('2 ghi chú · 1 việc · 2 liên kết')).toBeVisible();

  // Ô tìm ra cả mục đang ẩn (không dấu cũng được): chọn là hiện và chọn luôn; Esc bỏ chọn thì ẩn lại
  await page.getByRole('combobox', { name: 'Tìm trên bản đồ' }).fill('ghi chu le');
  const hit = page.getByRole('listbox', { name: 'Kết quả tìm' }).getByRole('option', { name: /Ghi chú lẻ/ });
  await expect(hit).toContainText('chưa nối');
  await hit.click();
  await expect(page.locator('svg [data-node-title="Ghi chú lẻ"][data-selected]')).toHaveCount(1);
  await expect(page.getByRole('complementary', { name: 'Mục đang chọn' }).getByRole('heading', { name: 'Ghi chú lẻ' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Mục đang chọn' })).toHaveCount(0);
  await expect(page.locator('svg [data-node-title="Ghi chú lẻ"]')).toHaveCount(0);

  // Khu Ghi chú chỉ còn danh sách
  await page.goto(`/notes?space=${sp.id}`);
  await expect(page.getByRole('heading', { name: 'Ghi chú', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Bản đồ' })).toHaveCount(0);
});

test('P39 liên kết ghi chú tự đặt (QD-54): ＋ mở ngay danh sách ghi chú; chip mở ghi chú kia, bên kia cũng thấy; × bỏ liên kết', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker' });
  const a = await api.post('/objects', { type: 'NOTE', title: 'Docker', spaceId: sp.id });
  const b = await api.post('/objects', { type: 'NOTE', title: 'Kubernetes', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${a.id}`);
  const links = page.getByRole('group', { name: 'Liên kết' });
  await links.getByRole('button', { name: 'Thêm liên kết' }).click();
  await expect(page.getByRole('option', { name: 'Kubernetes' })).toBeVisible(); // không phải gõ để tìm
  await page.getByRole('option', { name: 'Kubernetes' }).click();
  await expect(links.getByRole('button', { name: 'Kubernetes', exact: true })).toBeVisible();
  await expect.poll(async () => (await api.get(`/relations/object/${a.id}`)).outgoing.length).toBe(1);

  await links.getByRole('button', { name: 'Kubernetes', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/notes/${b.id}`));
  await expect(page.getByRole('group', { name: 'Liên kết' }).getByRole('button', { name: 'Docker', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Bỏ liên kết với «Docker»' }).click();
  await expect.poll(async () => (await api.get(`/relations/object/${a.id}`)).outgoing.length).toBe(0);
});

test('P42 nối trên bản đồ (QD-65): bấm một mục mở khung bên phải, «＋ Nối với…» chọn từ danh sách, nối tiếp nhiều mục; × bỏ liên kết (có Hoàn tác); «Nối trên bản đồ» từ trang ghi chú chọn sẵn mục đó', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Bản đồ' });
  const a = await api.post('/objects', { type: 'NOTE', title: 'Docker', spaceId: sp.id });
  const b = await api.post('/objects', { type: 'NOTE', title: 'Kubernetes', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Image', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/map?space=${sp.id}`);
  const node = (t: string) => page.locator(`svg [data-node-title="${t}"] [data-node-shape]`);
  const panel = page.getByRole('complementary', { name: 'Mục đang chọn' });

  // Chưa có liên kết nào: mở ở «Tất cả», không còn chế độ «Xem | Nối»
  await expect(page.getByText('3 ghi chú · 0 việc · 0 liên kết')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nối', exact: true })).toHaveCount(0);
  await node('Docker').click();
  await expect(panel.getByRole('heading', { name: 'Docker' })).toBeVisible();
  await expect(panel).toContainText('Chưa nối với mục nào');
  await panel.getByRole('button', { name: 'Nối với…' }).click();
  const picker = page.getByRole('dialog', { name: 'Chọn mục để nối với «Docker»' });
  await picker.getByRole('option', { name: 'Kubernetes' }).click();
  await picker.getByRole('option', { name: 'Image' }).click();
  await expect(page.getByText('3 ghi chú · 0 việc · 2 liên kết')).toBeVisible();
  await expect.poll(async () => (await api.get(`/relations/object/${a.id}`)).outgoing.length).toBe(2);
  await expect(panel.getByText('Liên kết (2)')).toBeVisible();

  // × bỏ liên kết; Hoàn tác thì nối lại
  await panel.getByRole('button', { name: 'Bỏ liên kết với «Kubernetes»' }).click();
  await expect(page.getByText('3 ghi chú · 0 việc · 1 liên kết')).toBeVisible();
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(page.getByText('3 ghi chú · 0 việc · 2 liên kết')).toBeVisible();

  // Bấm một dòng liên kết: chuyển sang mục đó
  await panel.getByRole('button', { name: /Image/ }).first().click();
  await expect(panel.getByRole('heading', { name: 'Image' })).toBeVisible();

  // Từ trang ghi chú: «Nối trên bản đồ» vào chế độ nối (QD-78): chọn sẵn ghi chú đó, bấm một mục là nối, bấm lại là bỏ nối
  await page.goto(`/notes/${b.id}`);
  await page.getByRole('link', { name: 'Nối trên bản đồ' }).click();
  await expect(page).toHaveURL(new RegExp(`/map\\?.*from=${b.id}`));
  await expect(panel.getByRole('heading', { name: 'Kubernetes' })).toBeVisible();
  const bar = page.getByRole('status', { name: 'Đang nối' });
  await expect(bar).toContainText('Kubernetes');
  await expect(page.getByRole('dialog', { name: 'Chọn mục để nối với «Kubernetes»' })).toHaveCount(0);
  await node('Image').click(); // chưa nối với Kubernetes: nối
  await expect(page.getByText('3 ghi chú · 0 việc · 3 liên kết')).toBeVisible();
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(page.getByText('3 ghi chú · 0 việc · 2 liên kết')).toBeVisible();
  await node('Docker').click(); // đã nối với Kubernetes: bỏ nối
  await expect(page.getByText('3 ghi chú · 0 việc · 1 liên kết')).toBeVisible();
  // Xong: ra chế độ thường, ghi chú vẫn đang chọn
  await bar.getByRole('button', { name: 'Xong' }).click();
  await expect(bar).toHaveCount(0);
  await expect(page).not.toHaveURL(/from=/);
  await expect(panel.getByRole('heading', { name: 'Kubernetes' })).toBeVisible();
});

test('P43 khu Bản đồ có việc (QD-58, QD-65): bấm việc mở khung bên phải, «Mở» là khung chi tiết; «Nối trên bản đồ» từ khung việc chọn sẵn việc; việc chỉ nối với ghi chú', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const n = await api.post('/objects', { type: 'NOTE', title: 'Dàn ý chương 2', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Vẽ sơ đồ', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/map?space=${sp.id}`);
  await expect(page.getByText('1 ghi chú · 2 việc · 0 liên kết')).toBeVisible();
  const node = (t: string) => page.locator(`svg [data-node-title="${t}"] [data-node-shape]`);
  const panel = page.getByRole('complementary', { name: 'Mục đang chọn' });

  // Bấm việc (ô vuông): khung bên phải; «Mở» là khung chi tiết ngay trên bản đồ
  await node('Viết chương 2').click();
  await expect(panel.getByRole('heading', { name: 'Viết chương 2' })).toBeVisible();
  await panel.getByRole('button', { name: 'Mở', exact: true }).click();
  await expect(page).toHaveURL(/\/map\?/);
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();

  // «Nối trên bản đồ» trong khung việc (QD-78): đóng khung chi tiết, vào chế độ nối với việc đó; việc chỉ nối với ghi chú
  await page.getByRole('button', { name: 'Nối trên bản đồ' }).click();
  const bar = page.getByRole('status', { name: 'Đang nối' });
  await expect(bar).toContainText('Viết chương 2');
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toHaveCount(0);
  await node('Vẽ sơ đồ').click();
  await expect(page.getByText('Việc, sự kiện, bộ thẻ chỉ nối với ghi chú')).toBeVisible();
  await expect(page.getByText('1 ghi chú · 2 việc · 0 liên kết')).toBeVisible();
  await node('Dàn ý chương 2').click();
  await expect(page.getByText('1 ghi chú · 2 việc · 1 liên kết')).toBeVisible();
  await expect.poll(async () => (await api.get(`/relations/object/${n.id}`)).incoming.length).toBe(1);
  await bar.getByRole('button', { name: 'Xong' }).click();

  // Khung chi tiết việc thấy ghi chú vừa nối
  await panel.getByRole('button', { name: 'Mở', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bỏ liên kết với «Dàn ý chương 2»' })).toBeVisible();
});

test('P44 Bản đồ giữ vị trí (QD-59): lần đầu tự xếp rồi lưu; kéo chấm, tải lại vẫn ở chỗ mới; mục mới không làm chấm cũ nhảy; «Xếp lại» có Hoàn tác', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Bản đồ' });
  const a = await api.post('/objects', { type: 'NOTE', title: 'Docker', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Kubernetes', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Cài Docker', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/map?space=${sp.id}`);
  type Pos = { id: string; x: number | null; y: number | null };
  const graph = async () => (await api.get(`/knowledge/graph?spaceId=${sp.id}&types=NOTE,TASK`)).nodes as Pos[];
  const node = (t: string) => page.locator(`svg [data-node-title="${t}"]`);
  const xy = async (t: string) => ((await node(t).getAttribute('transform')) ?? '').match(/-?[\d.]+/g)!.map(Number);
  const near = (p: number[], q: number[]) => Math.abs(p[0] - q[0]) < 0.2 && Math.abs(p[1] - q[1]) < 0.2;

  // Lần đầu: bản đồ tự xếp rồi lưu vị trí mọi mục
  await expect.poll(async () => (await graph()).every((n) => n.x !== null)).toBe(true);

  // Kéo «Docker»: thả tay là lưu; tải lại vẫn ở chỗ mới
  const before = await xy('Docker');
  const box = (await node('Docker').locator('[data-node-shape]').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  const after = await xy('Docker');
  expect(near(after, before)).toBe(false);
  await expect.poll(async () => { const d = (await graph()).find((n) => n.id === a.id)!; return near([d.x!, d.y!], after); }).toBe(true);
  await page.reload();
  await expect(node('Docker')).toBeVisible();
  expect(near(await xy('Docker'), after)).toBe(true);

  // Thêm mục mới: các chấm cũ đứng yên
  const k8s = await xy('Kubernetes');
  await api.post('/objects', { type: 'NOTE', title: 'Helm', spaceId: sp.id });
  await page.reload();
  await expect(node('Helm')).toBeVisible();
  expect(near(await xy('Kubernetes'), k8s)).toBe(true);
  expect(near(await xy('Docker'), after)).toBe(true);

  // «Xếp lại» rồi Hoàn tác: về đúng chỗ cũ, cả trên máy chủ
  await page.getByRole('button', { name: 'Xếp lại', exact: true }).click();
  await expect(page.getByText('Đã xếp lại bản đồ')).toBeVisible();
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect.poll(async () => near(await xy('Docker'), after)).toBe(true);
  await expect.poll(async () => { const d = (await graph()).find((n) => n.id === a.id)!; return near([d.x!, d.y!], after); }).toBe(true);
});

test('P45 giới hạn phóng và kéo trên Bản đồ (QD-60): nút ＋ / − kèm %, tối đa 300%, tối thiểu 30%, dưới 60% ẩn nhãn (rê chuột mới hiện); kéo nền không làm mất bản đồ', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Bản đồ' });
  await api.post('/objects', { type: 'NOTE', title: 'Docker', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Kubernetes', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/map?space=${sp.id}`);
  const shape = (t: string) => page.locator(`svg [data-node-title="${t}"] [data-node-shape]`);
  await expect(shape('Docker')).toBeVisible();
  const zoom = page.getByRole('group', { name: 'Phóng to, thu nhỏ' });
  const plus = zoom.getByRole('button', { name: 'Phóng to' });
  const minus = zoom.getByRole('button', { name: 'Thu nhỏ' });

  for (let i = 0; i < 15 && (await plus.isEnabled()); i++) await plus.click();
  await expect(zoom).toContainText('300%');
  await expect(plus).toBeDisabled();
  for (let i = 0; i < 25 && (await minus.isEnabled()); i++) await minus.click();
  await expect(zoom).toContainText('30%');
  await expect(minus).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Mạng chấm' })).toHaveCount(0);
  await expect(shape('Docker')).toContainText('Docker');

  // Kéo nền thật xa: vẫn còn chấm trong khung
  const frame = (await page.locator('svg[role="img"]').boundingBox())!;
  await page.mouse.move(frame.x + 20, frame.y + 20);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width - 20, frame.y + frame.height - 20, { steps: 10 });
  await page.mouse.up();
  const inside = async (t: string) => {
    const b = (await shape(t).boundingBox())!;
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    return cx > frame.x && cx < frame.x + frame.width && cy > frame.y && cy < frame.y + frame.height;
  };
  expect((await inside('Docker')) || (await inside('Kubernetes'))).toBe(true);
});

test('P47 sự kiện nối với ghi chú (QD-63): khung sự kiện có mục «Ghi chú»; trang ghi chú thấy chip sự kiện, nối thêm sự kiện từ ghi chú; Bản đồ có sự kiện đã nối', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const start = new Date(Date.now() + 86400000);
  start.setHours(14, 0, 0, 0);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Biên bản họp', spaceId: sp.id });
  const ev = await api.post('/objects', { type: 'EVENT', title: 'Họp nhóm', startAt: start.toISOString(), spaceId: sp.id });
  await api.post('/objects', { type: 'EVENT', title: 'Thi giữa kỳ', startAt: new Date(start.getTime() + 3 * 86400000).toISOString(), spaceId: sp.id });
  await signIn(page, u);

  // Khung chi tiết sự kiện: mục «Ghi chú» (không còn «Mục liên quan» kiểu gõ để tìm; thêm bằng «＋ Ghi chú mới» hoặc «Nối trên bản đồ», QD-78)
  await api.post('/relations', { fromObjectId: ev.id, toObjectId: note.id, relationType: 'RELATES_TO' });
  await page.goto(`/calendar?space=${sp.id}&open=${ev.id}`);
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nối trên bản đồ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bỏ liên kết với «Biên bản họp»' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thêm mục liên quan' })).toHaveCount(0);

  // Trang ghi chú: chip sự kiện kèm ngày giờ; nối thêm một sự kiện ngay từ ghi chú
  await page.goto(`/notes/${note.id}`);
  const links = page.getByRole('group', { name: 'Liên kết' });
  await expect(links.getByRole('button', { name: 'Họp nhóm', exact: true })).toBeVisible();
  await expect(links).toContainText('14:00');
  await links.getByRole('button', { name: 'Thêm liên kết' }).click();
  await page.getByRole('listbox', { name: 'Sự kiện' }).getByRole('option', { name: /Thi giữa kỳ/ }).click();
  await expect(links.getByRole('button', { name: 'Thi giữa kỳ', exact: true })).toBeVisible();
  // Bấm chip sự kiện: khung chi tiết mở ngay trên trang ghi chú
  await links.getByRole('button', { name: 'Họp nhóm', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  // Bản đồ: sự kiện đã nối với ghi chú là hình thoi
  await page.goto(`/map?space=${sp.id}`);
  await expect(page.getByText('1 ghi chú · 0 việc · 2 sự kiện · 2 liên kết')).toBeVisible();
  await expect(page.locator('svg [data-node-type="EVENT"]')).toHaveCount(2);
});

test('P48 lịch khu Thời gian (QD-64): Ngày · Tuần · Tháng · Lịch biểu; việc có ô tick; lọc; kéo sự kiện để dời (có Hoàn tác); bấm ô giờ trống để thêm đúng giờ; điện thoại mặc định Lịch biểu', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Lịch học' });
  const at = (h: number, m = 0) => {
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const ev = await api.post('/objects', { type: 'EVENT', title: 'Họp nhóm', startAt: at(10), endAt: at(11), spaceId: sp.id });
  const task = await api.post('/objects', { type: 'TASK', title: 'Nộp bài', dueDate: at(23, 59), spaceId: sp.id });
  const events = async () => (await api.get(`/objects?type=EVENT&spaceId=${sp.id}`)) as { id: string; title: string; startAt: string; endAt: string }[];
  // Ô giờ của lưới (Ngày, Tuần): FullCalendar ghi data-time; ô rộng nhất là làn giờ, không phải nhãn giờ bên trái
  const lane = async (time: string) => {
    const els = page.locator(`[data-time="${time}"]`);
    let best = els.first();
    let width = 0;
    for (let i = 0; i < (await els.count()); i++) {
      const b = await els.nth(i).boundingBox();
      if (b && b.width > width) [best, width] = [els.nth(i), b.width];
    }
    return best;
  };
  await signIn(page, u);
  await page.goto(`/calendar?space=${sp.id}`, { waitUntil: 'networkidle' });

  // Mặc định Tuần trên máy tính; sự kiện là khối, việc có ô tick, tick là xong
  const views = page.getByRole('group', { name: 'Cách xem lịch' });
  await expect(views.getByRole('button', { name: 'Tuần', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Họp nhóm', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Xong «Nộp bài»' }).click();
  await expect
    .poll(async () => ((await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as { id: string; status: string }[]).find((t) => t.id === task.id)?.status)
    .toBe('DONE');
  await expect(page.getByRole('checkbox', { name: 'Xong «Nộp bài»' })).toHaveAttribute('aria-checked', 'true');

  // Lọc: tắt «Việc» thì việc ẩn, sự kiện vẫn còn
  const filters = page.getByRole('group', { name: 'Hiện trên lịch' });
  await filters.getByRole('button', { name: 'Việc', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Xong «Nộp bài»' })).toHaveCount(0);
  await expect(page.getByText('Họp nhóm', { exact: true })).toBeVisible();
  await filters.getByRole('button', { name: 'Việc', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Xong «Nộp bài»' })).toBeVisible();

  // Tháng, Lịch biểu; bấm vào sự kiện là mở khung chi tiết
  for (const v of ['Tháng', 'Lịch biểu']) {
    await views.getByRole('button', { name: v, exact: true }).click();
    await expect(views.getByRole('button', { name: v, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Họp nhóm', { exact: true }).first()).toBeVisible();
  }
  await page.getByText('Họp nhóm', { exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  // Ngày: kéo «Họp nhóm» từ 10:00 xuống 12:00, giữ thời lượng; Hoàn tác trả về 10:00
  await views.getByRole('button', { name: 'Ngày', exact: true }).click();
  const l12 = await lane('12:00:00');
  await l12.scrollIntoViewIfNeeded();
  const title = page.getByText('Họp nhóm', { exact: true });
  await title.scrollIntoViewIfNeeded();
  const from = (await title.boundingBox())!;
  const to = (await l12.boundingBox())!;
  await page.mouse.move(from.x + 8, from.y + 4);
  await page.mouse.down();
  await page.mouse.move(from.x + 8, from.y + 24, { steps: 4 });
  await page.mouse.move(from.x + 8, to.y + 4, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByText('Đã dời «Họp nhóm»')).toBeVisible();
  const meeting = async () => (await events()).find((e) => e.id === ev.id)!;
  await expect.poll(async () => new Date((await meeting()).startAt).getHours()).toBe(12);
  expect(new Date((await meeting()).endAt).getHours()).toBe(13);
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect.poll(async () => new Date((await meeting()).startAt).getHours()).toBe(10);

  // Bấm ô 14:00 trống: hộp «Thêm vào lịch» điền sẵn 14:00–15:00, ghi rõ sự kiện chỉ ở lịch
  const l14 = await lane('14:00:00');
  await l14.scrollIntoViewIfNeeded();
  const box = (await l14.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 4);
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByRole('tab', { name: 'Sự kiện', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(dlg.getByLabel('Từ', { exact: true })).toHaveValue('14:00');
  await expect(dlg.getByLabel('Đến', { exact: true })).toHaveValue('15:00');
  await expect(dlg).toContainText('chỉ hiện ở lịch');
  await dlg.getByLabel('Tên sự kiện', { exact: true }).fill('Ôn thi');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  await expect
    .poll(async () => {
      const e = (await events()).find((x) => x.title === 'Ôn thi');
      return e ? new Date(e.startAt).getHours() : null;
    })
    .toBe(14);

  // «Gợi ý xếp lịch» là nút trên thanh: mở hộp, gợi ý ngay
  await page.getByRole('button', { name: 'Gợi ý xếp lịch' }).click();
  await expect(page.getByRole('dialog')).toContainText('Không có việc nào cần xếp');
  await page.keyboard.press('Escape');

  // Ở ngoài (mọi Không gian): xem được, không thêm bằng cách bấm ô trống, không có «Gợi ý xếp lịch»
  await page.goto('/calendar', { waitUntil: 'networkidle' });
  await views.getByRole('button', { name: 'Ngày', exact: true }).click();
  const o16 = await lane('16:00:00');
  await o16.scrollIntoViewIfNeeded();
  const ob = (await o16.boundingBox())!;
  await page.mouse.click(ob.x + ob.width / 2, ob.y + 4);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Gợi ý xếp lịch' })).toHaveCount(0);

  // Điện thoại: chưa chọn cách xem thì mặc định Lịch biểu
  await page.evaluate(() => localStorage.removeItem('orbit.calendar.view'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'networkidle' });
  await expect(views.getByRole('button', { name: 'Lịch biểu', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Họp nhóm', { exact: true }).first()).toBeVisible();
});

test('P49 Bản đồ (QD-65): sự kiện chưa nối vẫn lên bản đồ (ở «Tất cả» hoặc tìm là thấy); tìm không dấu, Enter chọn; «＋ Nối với…» của sự kiện chỉ có ghi chú, tạo ghi chú mới rồi nối; nhớ «Tất cả» khi tải lại', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const start = new Date(Date.now() + 86400000);
  start.setHours(14, 0, 0, 0);
  const a = await api.post('/objects', { type: 'NOTE', title: 'Docker', spaceId: sp.id });
  const b = await api.post('/objects', { type: 'NOTE', title: 'Kubernetes', spaceId: sp.id });
  await api.post('/relations', { fromObjectId: a.id, toObjectId: b.id, relationType: 'RELATES_TO' });
  const ev = await api.post('/objects', { type: 'EVENT', title: 'Họp nhóm', startAt: start.toISOString(), spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Chuẩn bị slide', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/map?space=${sp.id}`);
  const panel = page.getByRole('complementary', { name: 'Mục đang chọn' });

  // «Đã nối»: chưa thấy sự kiện, dòng đếm báo còn 2 mục chưa nối
  await expect(page.getByText('2 ghi chú · 0 việc · 1 liên kết')).toBeVisible();
  await expect(page.getByText('còn 2 mục chưa nối')).toBeVisible();
  await expect(page.locator('svg [data-node-type="EVENT"]')).toHaveCount(0);

  // Tìm không dấu, Enter chọn kết quả đầu: sự kiện hiện lên (hình thoi), khung ghi ngày giờ
  const search = page.getByRole('combobox', { name: 'Tìm trên bản đồ' });
  await search.fill('hop nhom');
  await expect(page.getByRole('option', { name: /Họp nhóm/ })).toContainText('chưa nối');
  await search.press('Enter');
  await expect(page.locator('svg [data-node-type="EVENT"][data-selected]')).toHaveCount(1);
  await expect(panel.getByRole('heading', { name: 'Họp nhóm' })).toBeVisible();
  await expect(panel).toContainText('Sự kiện');
  await expect(panel).toContainText('14:00');

  // «＋ Nối với…» của sự kiện: chỉ có ghi chú; gõ tên mới rồi «＋ Ghi chú mới» là tạo và nối luôn
  await panel.getByRole('button', { name: 'Nối với…' }).click();
  const picker = page.getByRole('dialog', { name: 'Chọn mục để nối với «Họp nhóm»' });
  await expect(picker.getByRole('option', { name: 'Docker' })).toBeVisible();
  await expect(picker.getByRole('option', { name: 'Chuẩn bị slide' })).toHaveCount(0);
  await picker.getByLabel('Lọc').fill('Biên bản họp');
  await picker.getByRole('button', { name: '＋ Ghi chú mới «Biên bản họp»' }).click();
  await expect(page.getByText('3 ghi chú · 0 việc · 1 sự kiện · 2 liên kết')).toBeVisible();
  await expect.poll(async () => {
    const r = await api.get(`/relations/object/${ev.id}`);
    return [...r.outgoing.map((x: { toObject: { title: string } }) => x.toObject.title), ...r.incoming.map((x: { fromObject: { title: string } }) => x.fromObject.title)];
  }).toContain('Biên bản họp');

  // Esc bỏ chọn (đang gõ trong danh sách thì Esc đầu chỉ đóng danh sách): sự kiện đã nối nên vẫn còn trên bản đồ
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(page.locator('svg [data-node-type="EVENT"]')).toHaveCount(1);

  // «Tất cả» được nhớ khi tải lại; việc chưa nối hiện ra
  await page.getByRole('group', { name: 'Phạm vi bản đồ' }).getByRole('button', { name: 'Tất cả', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('group', { name: 'Phạm vi bản đồ' }).getByRole('button', { name: 'Tất cả', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('svg [data-node-title="Chuẩn bị slide"]')).toHaveCount(1);
});

test('P61 khu Công việc tinh giản & ngăn bên phải: chỉ còn Danh sách | Bảng; bỏ ✎, Ngày bắt đầu, Ước lượng, Đã huỷ; Khung chi tiết ⇄ Trợ lý AI tự nhường chỗ; bấm tab Bảng khi đang mở việc chuyển ngay tức thì', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Đọc tài liệu', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`, { waitUntil: 'networkidle' });

  // Chỉ còn 2 chế độ xem: Danh sách | Bảng (không còn Bảng tính, Dòng thời gian)
  const tabs = page.getByRole('tablist', { name: 'Cách xem' });
  await expect(tabs.getByRole('tab')).toHaveCount(2);
  await expect(tabs.getByRole('tab', { name: 'Danh sách' })).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.getByRole('tab', { name: 'Bảng' })).toBeVisible();
  await expect(tabs.getByRole('tab', { name: 'Bảng tính' })).toHaveCount(0);
  await expect(tabs.getByRole('tab', { name: 'Dòng thời gian' })).toHaveCount(0);

  // Không còn nút ✎ cuối dòng; bấm tên việc mở Khung chi tiết (không có Ngày bắt đầu, Ước lượng, Đã huỷ)
  await expect(page.getByRole('button', { name: /^Sửa «/ })).toHaveCount(0);
  await page.getByText('Viết chương 2', { exact: true }).click();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Viết chương 2');
  await expect(page.getByLabel('Ngày bắt đầu')).toHaveCount(0);
  await expect(page.getByLabel('Ước lượng thời gian')).toHaveCount(0);
  await page.getByRole('button', { name: 'Trạng thái', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Đã huỷ' })).toHaveCount(0);
  // Bấm ngay vùng «Hạn chót» sát bên dưới trong cùng lưới thuộc tính → phải tắt ngay menu Trạng thái
  await page.getByText('Hạn chót', { exact: true }).click();
  await expect(page.getByRole('menu', { name: 'Chọn trạng thái' })).toHaveCount(0);

  // Kiểm tra bộ chọn Độ ưu tiên, bấm sang bên cạnh cũng tắt ngay, chip Hạn chót nhanh & Kiểu lặp lại Popover mới
  await page.getByRole('button', { name: 'Độ ưu tiên', exact: true }).click();
  await page.getByText('Trạng thái', { exact: true }).click();
  await expect(page.getByRole('menu', { name: 'Chọn độ ưu tiên' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Độ ưu tiên', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Khẩn cấp' }).click();
  await expect(page.getByRole('button', { name: 'Độ ưu tiên', exact: true })).toContainText('Khẩn cấp');
  await expect(page.getByRole('button', { name: 'Kiểu lặp lại' })).toBeDisabled();
  await page.getByRole('group', { name: 'Chọn nhanh hạn chót' }).getByRole('button', { name: 'Ngày mai' }).click();
  await expect(page.getByRole('button', { name: 'Kiểu lặp lại' })).toBeEnabled();
  await page.getByRole('button', { name: 'Kiểu lặp lại' }).click();
  await page.getByRole('menuitem', { name: 'Hằng tuần' }).click();
  await expect(page.getByRole('button', { name: 'Kiểu lặp lại' })).toContainText('Hằng tuần');
  await expect(page.getByLabel('Lặp đến hết ngày')).toBeVisible();
  await page.getByRole('button', { name: 'Kiểu lặp lại' }).click();
  await page.getByRole('menuitem', { name: 'Không lặp lại' }).click();
  await page.getByRole('button', { name: 'Xoá ngày' }).click();
  await expect(page.getByLabel('Hạn chót', { exact: true })).toHaveValue('');

  // Mở Trợ lý AI (Ctrl+J) → Khung chi tiết tự đóng ngay, giữ lại chip «Đang xem: Viết chương 2» trong AI
  await page.keyboard.press('Control+j');
  const aiPanel = page.getByRole('complementary', { name: 'Trợ lý AI' });
  await expect(aiPanel).toBeVisible();
  await expect(page.getByLabel('Tiêu đề')).toHaveCount(0);
  await expect(aiPanel.getByText('Viết chương 2')).toBeVisible();

  // Bấm vào một việc khác → Trợ lý AI tự đóng, Khung chi tiết mở ra (không bao giờ đè nhau)
  await page.getByText('Đọc tài liệu', { exact: true }).click();
  await expect(aiPanel).toBeHidden();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Đọc tài liệu');

  // Khi Khung chi tiết đang mở, bấm sang tab «Bảng» → chuyển sang Bảng ngay tức thì và đóng Khung chi tiết
  await tabs.getByRole('tab', { name: 'Bảng' }).click();
  await expect(tabs.getByRole('tab', { name: 'Bảng' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Tiêu đề')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Hiện cột Đã huỷ/ })).toHaveCount(0);
  await expect(page.locator('[data-card-id]', { hasText: 'Viết chương 2' })).toBeVisible();

  // Mở thẻ trên Bảng: kéo trượt mặt bàn không làm tắt nhầm khung, nhưng bấm nhả vào vùng trống bên ngoài là tự lưu & đóng ngay
  await page.locator('[data-card-id]', { hasText: 'Viết chương 2' }).click();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Viết chương 2');
  const vp = page.getByLabel('Mặt bàn Bảng công việc');
  const vpBox = (await vp.boundingBox())!;
  await page.mouse.move(vpBox.x + 120, vpBox.y + vpBox.height - 40);
  await page.mouse.down();
  await page.mouse.move(vpBox.x + 180, vpBox.y + vpBox.height - 40, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Viết chương 2');
  // Nếu bên trong Khung chi tiết đang mở Popover / Bảng lịch hoặc đang đặt con trỏ sửa Tiêu đề / Các bước:
  // click ra vùng trống ngoài cùng lần 1 chỉ đóng Popover / thoát chế độ sửa ô đó (giữ nguyên khung); click lần 2 mới đóng khung
  await page.getByRole('button', { name: 'Độ ưu tiên', exact: true }).click();
  await expect(page.getByRole('menu', { name: 'Chọn độ ưu tiên' })).toBeVisible();
  await page.mouse.click(vpBox.x + 120, vpBox.y + vpBox.height - 40);
  await expect(page.getByRole('menu', { name: 'Chọn độ ưu tiên' })).toHaveCount(0);
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Viết chương 2');

  // Kiểm tra Popover Lịch tiếng Việt mới («Chọn từ lịch»): chọn giờ 17:00, mở lại rồi click ra ngoài lần 1 chỉ tắt Lịch
  await page.getByRole('button', { name: 'Chọn từ lịch' }).click();
  const calPop = page.getByRole('dialog', { name: 'Bảng chọn lịch' });
  await expect(calPop).toBeVisible();
  await calPop.getByRole('button', { name: '17:00' }).click();
  await calPop.getByRole('button', { name: 'Xong' }).click();
  await expect(calPop).toHaveCount(0);
  await expect(page.getByLabel('Hạn chót', { exact: true })).toHaveValue(/\d{2}\/\d{2}\/\d{4} 17:00/);
  await page.getByRole('button', { name: 'Chọn từ lịch' }).click();
  await expect(calPop).toBeVisible();
  await page.mouse.click(vpBox.x + 120, vpBox.y + vpBox.height - 40);
  await expect(calPop).toHaveCount(0);
  await expect(page.getByLabel('Tiêu đề')).toBeVisible();

  // Đang đặt con trỏ sửa «Tiêu đề» → click ra ngoài lần 1 chỉ thoát focus ô Tiêu đề, giữ nguyên Khung chi tiết
  const titleBox = page.getByLabel('Tiêu đề');
  await titleBox.click();
  await titleBox.fill('Viết chương 2 bản mới');
  await expect(titleBox).toBeFocused();
  await page.mouse.click(vpBox.x + 120, vpBox.y + vpBox.height - 40);
  await expect(titleBox).not.toBeFocused();
  await expect(titleBox).toHaveValue('Viết chương 2 bản mới');

  // Đang sửa một bước trong «Các bước» → click ra ngoài lần 1 chốt bước và thoát focus, click lần 2 mới đóng Khung chi tiết
  await page.getByRole('button', { name: 'Thêm bước' }).click();
  await page.getByLabel('Bước mới').fill('Rà soát bố cục');
  await page.getByLabel('Bước mới').press('Enter');
  await page.getByLabel('Bước mới').press('Escape');
  const stepInput = page.getByLabel('Sửa bước Rà soát bố cục');
  await stepInput.click();
  await stepInput.fill('Rà soát bố cục cuối');
  await expect(stepInput).toBeFocused();
  await page.mouse.click(vpBox.x + 120, vpBox.y + vpBox.height - 40);
  await expect(page.getByLabel('Tiêu đề')).toBeVisible();
  await expect(page.getByLabel('Sửa bước Rà soát bố cục cuối')).not.toBeFocused();
  await page.mouse.click(vpBox.x + 120, vpBox.y + vpBox.height - 40);
  await expect(page.getByLabel('Tiêu đề')).toHaveCount(0);
});

test('P62 Mặt bàn Không gian Bảng & Tìm kiếm Đèn rọi: nền 3 vùng viền nét đứt, kéo trượt chặn 2 đầu, thu phóng & Vừa khung, tìm kiếm làm mờ nền + tự lướt Camera tới thẻ khớp (1/N, Enter, Ctrl+Enter) đồng bộ với Danh sách', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Không gian Bảng' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Thiết kế giao diện Bảng', spaceId: sp.id });
  const tStepOnly = await api.post('/objects', {
    type: 'TASK',
    title: 'Chuẩn bị bảo vệ đồ án',
    spaceId: sp.id,
    steps: [
      { text: 'Thiết kế slide thuyết trình', done: false },
      { text: 'Mượn dây HDMI hội trường', done: false },
    ],
  });
  const tTodo = await api.post('/objects', { type: 'TASK', title: 'Thiết kế khung dữ liệu', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Ôn tập kiểm thử tích hợp', spaceId: sp.id });
  // Tạo thêm 3 cột trong nhóm Đang làm để bảng rộng hơn khung nhìn màn hình
  for (const name of ['Đang phác thảo', 'Đang kiểm thử', 'Chờ nghiệm thu']) {
    await api.post(`/spaces/${sp.id}/columns`, { name, group: 'IN_PROGRESS' });
  }
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&view=board`, { waitUntil: 'networkidle' });

  // 3 vùng Cần làm, Đang làm, Xong đều dùng viền nét đứt 2px rõ nét trên lòng khối sáng tách biệt khỏi lưới chấm; các cột con trong Đang làm cao bằng nhau 100%
  for (const g of ['TODO', 'IN_PROGRESS', 'DONE']) {
    const lane = page.locator(`[data-group="${g}"]`);
    const css = await lane.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.borderTopStyle, width: s.borderTopWidth };
    });
    expect(css.style).toBe('dashed');
  }
  const subHeights = await page
    .locator('[data-group="IN_PROGRESS"] [data-column-status="IN_PROGRESS"]')
    .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
  expect(new Set(subHeights).size).toBe(1);

  // Kích thước nội tại của cột Cần làm luôn giữ chuẩn 300px dù có tới 4 cột Đang làm
  const todoCol = page.locator('[data-column-status="TODO"]');
  const doneCol = page.locator('[data-column-status="DONE"]');
  expect(await todoCol.evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(300);

  // Kéo chuột sang phải quá tay: bị chặn cứng ở ranh giới đầu Cần làm (không trôi mất sang phải)
  const vp = page.getByLabel('Mặt bàn Bảng công việc');
  const todoLane = page.locator('[data-group="TODO"]');
  const doneLane = page.locator('[data-group="DONE"]');
  const vpBox = (await vp.boundingBox())!;
  await page.mouse.move(vpBox.x + 200, vpBox.y + 420);
  await page.mouse.down();
  await page.mouse.move(vpBox.x + 900, vpBox.y + 420, { steps: 8 });
  await page.mouse.up();
  const todoBoxAfterRightDrag = (await todoLane.boundingBox())!;
  expect(todoBoxAfterRightDrag.x).toBeLessThanOrEqual(vpBox.x + 36);

  // Kéo chuột sang trái quá tay: dừng cứng ở ranh giới đầu Xong (khối Xong nằm gọn bên phải khung nhìn, không trôi khuất)
  await page.mouse.move(vpBox.x + 800, vpBox.y + 420);
  await page.mouse.down();
  await page.mouse.move(vpBox.x - 1600, vpBox.y + 420, { steps: 12 });
  await page.mouse.up();
  const doneBoxAfterLeftDrag = (await doneLane.boundingBox())!;
  expect(doneBoxAfterLeftDrag.x + doneBoxAfterLeftDrag.width).toBeGreaterThanOrEqual(vpBox.x + vpBox.width - 36);

  // Bấm «Vừa khung» → tự thu nhỏ để cả khối Cần làm (đầu trái) và khối Xong (đầu phải) cùng hiện trọn trên màn hình
  const hud = page.getByRole('toolbar', { name: 'Điều khiển mặt bàn Bảng' });
  await hud.getByRole('button', { name: 'Vừa khung' }).click();
  const zoomText = await hud.getByRole('button', { name: 'Đặt lại thu phóng 100%' }).textContent();
  expect(Number((zoomText ?? '100%').replace('%', ''))).toBeLessThan(100);
  const todoFit = (await todoLane.boundingBox())!;
  const doneFit = (await doneLane.boundingBox())!;
  expect(todoFit.x).toBeGreaterThanOrEqual(vpBox.x);
  expect(doneFit.x + doneFit.width).toBeLessThanOrEqual(vpBox.x + vpBox.width + 4);

  // Ngay cả khi đang thu nhỏ (< 100%), kéo thả thẻ sang cột Xong vẫn chính xác tuyệt đối
  const cardDone = page.locator(`[data-card-id="${t.id}"]`);
  const cardTodo = page.locator(`[data-card-id="${tTodo.id}"]`);
  const cardStepOnly = page.locator(`[data-card-id="${tStepOnly.id}"]`);
  const cardNoise = page.locator('[data-card-id]', { hasText: 'Ôn tập kiểm thử tích hợp' });
  await cardDone.dragTo(doneCol);
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).status).toBe('DONE');

  // Đặt lại 100%: lúc này cột Cần làm ở bên trái còn thẻ ở cột Xong đang nằm khuất ngoài rìa phải màn hình
  await hud.getByRole('button', { name: 'Đặt lại thu phóng 100%' }).click();
  await expect(hud.getByRole('button', { name: 'Đặt lại thu phóng 100%' })).toHaveText('100%');
  const beforeSearchDoneBox = (await cardDone.boundingBox())!;
  expect(beforeSearchDoneBox.x).toBeGreaterThan(vpBox.x + vpBox.width);

  // Tìm kiếm không dấu trên Bảng: KHÔNG làm biến mất thẻ không khớp; ưu tiên thẻ khớp Tên việc (1/3, 2/3) trước thẻ chỉ khớp Bước con (3/3, hiện «↳ Bước: …»)
  const searchInput = page.getByLabel('Tìm việc');
  await searchInput.fill('thiet ke');
  await expect(cardNoise).toBeVisible();
  await expect(cardNoise).not.toHaveAttribute('data-search-match', 'true');
  expect(Number(await cardNoise.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.5);
  await expect(cardTodo).toHaveAttribute('data-search-match', 'true');
  await expect(cardTodo).toHaveAttribute('data-search-focused', 'true');
  await expect(cardTodo.locator('mark')).toHaveText('Thiết kế');
  await expect(cardStepOnly).toHaveAttribute('data-search-match', 'true');
  await expect(cardStepOnly.locator('[data-step-match="true"]')).toContainText('↳ Bước:');
  await expect(cardStepOnly.locator('[data-step-match="true"] mark')).toHaveText('Thiết kế');
  await expect(page.getByRole('search')).toContainText('1/3');
  await expect(page.getByLabel('Tiêu đề')).toHaveCount(0);

  // Nhấn Enter lần 1 → tới thẻ #2 (khớp Tên việc ở cột Xong, tự lướt Camera sang phải); lần 2 → mới tới thẻ #3 (chỉ khớp Bước con ở cột Cần làm)
  await searchInput.press('Enter');
  await expect(page.getByRole('search')).toContainText('2/3');
  await expect(cardDone).toHaveAttribute('data-search-focused', 'true');
  await expect
    .poll(async () => {
      const b = await cardDone.boundingBox();
      return !!b && b.x >= vpBox.x && b.x + b.width <= vpBox.x + vpBox.width;
    })
    .toBe(true);
  await expect(page.getByLabel('Tiêu đề')).toHaveCount(0);

  // Nhấn Ctrl+Enter mở ngay khung chi tiết của thẻ đang được định vị (#2); kiểm tra tiếp bước #3 là thẻ khớp Bước con
  await searchInput.press('Control+Enter');
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Thiết kế giao diện Bảng');
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  await searchInput.focus();
  await searchInput.press('Enter');
  await expect(page.getByRole('search')).toContainText('3/3');
  await expect(cardStepOnly).toHaveAttribute('data-search-focused', 'true');
  await searchInput.press('Escape');
  await expect(searchInput).toHaveValue('');
  await expect(cardStepOnly.locator('[data-step-match="true"]')).toHaveCount(0);

  // Chuyển sang Danh sách: tìm theo bước con hiện dòng «↳ Bước: …» tô vàng; tìm việc đã xong tự bung «Xong gần đây» và Enter mở ngay khung sửa
  await page.getByRole('tab', { name: 'Danh sách' }).click();
  await searchInput.fill('hdmi');
  await expect(page.locator('ul li [data-step-match="true"]')).toContainText('↳ Bước:');
  await expect(page.locator('ul li [data-step-match="true"] mark')).toHaveText('HDMI');
  await searchInput.fill('');
  await expect(page.getByRole('button', { name: /Xong gần đây/ })).toHaveAttribute('aria-expanded', 'false');
  await searchInput.fill('giao dien bang');
  await expect(page.getByRole('button', { name: /Xong gần đây/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('search')).toContainText('1 việc');
  await expect(page.locator('ul li mark')).toHaveText('giao diện Bảng');
  await expect(page.getByText('Không còn việc nào đang chờ')).toHaveCount(0);
  await searchInput.press('Enter');
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Thiết kế giao diện Bảng');
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  await searchInput.fill('');

  // Kiểm tra Responsive Mobile (375×667) & Dark Mode: dải thống kê 1 hàng gọn không rớt tầng, vuốt ngón tay kéo trượt được Bảng
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.setViewportSize({ width: 375, height: 667 });
  const stripBox = (await page.getByLabel('Tổng quan nhanh công việc').boundingBox())!;
  expect(stripBox.height).toBeLessThanOrEqual(36);
  await page.getByRole('tab', { name: 'Bảng' }).click();
  const mobileTodoBefore = (await todoLane.boundingBox())!;
  await vp.evaluate((el) => {
    const mk = (x: number, y: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y, pageX: x, pageY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(300, 320)], changedTouches: [mk(300, 320)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchmove', { touches: [mk(120, 320)], changedTouches: [mk(120, 320)], bubbles: true, cancelable: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(120, 320)], bubbles: true }));
  });
  const mobileTodoAfter = (await todoLane.boundingBox())!;
  expect(mobileTodoAfter.x).toBeLessThan(mobileTodoBefore.x - 80);
});

test('P60 chọn nhiều việc (QD-73): «Chọn nhiều», bấm và Shift chọn một đoạn; Ưu tiên, Xong cho cả nhóm, mỗi thao tác một lần Hoàn tác; «Thôi chọn»', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
  for (const [title, d] of [['Việc 1', 3], ['Việc 2', 4], ['Việc 3', 5], ['Việc 4', 6]] as const) {
    await api.post('/objects', { type: 'TASK', title, spaceId: sp.id, dueDate: inDays(d) });
  }
  type Row = { title: string; priority: string | null; status: string };
  const rows = async () => (await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as Row[];
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`);

  const firstRow = page.locator('ul li', { hasText: 'Việc 1' }).first();
  await expect(firstRow).toBeVisible();
  const yBefore = (await firstRow.boundingBox())!.y;

  // Bấm «Chọn nhiều»: danh sách đứng yên không bị giật dọc, thanh nổi hiện ngay dưới đáy kèm «Chọn tất cả»
  await page.getByRole('button', { name: 'Chọn nhiều' }).click();
  expect(Math.abs((await firstRow.boundingBox())!.y - yBefore)).toBeLessThanOrEqual(1);
  const idleDock = page.getByRole('region', { name: 'Chế độ chọn nhiều' });
  await expect(idleDock).toBeVisible();
  await idleDock.getByRole('button', { name: 'Chọn tất cả (4)' }).click();
  const bar = page.getByRole('toolbar', { name: 'Thao tác với việc đã chọn' });
  await expect(bar.getByText('Đã chọn 4 việc')).toBeVisible();
  await bar.getByRole('button', { name: 'Bỏ hết' }).click();

  await page.getByRole('checkbox', { name: 'Chọn «Việc 1»' }).click();
  await page.getByRole('checkbox', { name: 'Chọn «Việc 3»' }).click({ modifiers: ['Shift'] });
  await expect(bar.getByText('Đã chọn 3 việc')).toBeVisible();

  // Ưu tiên cho cả ba qua Popover bung ngược lên trên, một lần Hoàn tác trả lại cả ba
  await bar.getByRole('button', { name: 'Đặt ưu tiên cho việc đã chọn' }).click();
  await page.getByRole('menuitem', { name: 'Cao' }).click();
  await expect(page.getByText('Đã đặt ưu tiên Cao cho 3 việc')).toBeVisible();
  await expect.poll(async () => (await rows()).filter((t) => t.priority === 'HIGH').length).toBe(3);
  await page.getByRole('button', { name: 'Hoàn tác thao tác trước' }).click();
  await expect.poll(async () => (await rows()).filter((t) => t.priority === 'HIGH').length).toBe(0);

  // Dời hạn hàng loạt qua Popover «Dời hạn» → «Sang ngày mai»
  await bar.getByRole('button', { name: 'Dời hạn các việc đã chọn' }).click();
  await page.getByRole('menuitem', { name: /Sang ngày mai/ }).click();
  await expect(page.getByText('Đã dời 3 việc sang mai')).toBeVisible();

  // Xong cả ba: hết chọn, thanh thao tác ẩn
  await bar.getByRole('button', { name: 'Xong' }).click();
  await expect(page.getByText('Đã xong 3 việc')).toBeVisible();
  await expect(bar).toHaveCount(0);
  await expect.poll(async () => (await rows()).filter((t) => t.status === 'DONE').map((t) => t.title).sort()).toEqual(['Việc 1', 'Việc 2', 'Việc 3']);

  await page.getByRole('button', { name: 'Thôi chọn' }).click();
  await expect(page.getByRole('button', { name: 'Đánh dấu xong' })).toHaveCount(1);
});

test('P59 hoàn tác khi sửa (QD-72): đổi tên ở khung chi tiết, tự lưu xong thì ↶ ghi «Đổi tên …»; hoàn tác trả lại tên cũ, làm lại thì đổi lại', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });
  const name = page.getByLabel('Tiêu đề');
  await name.fill('Viết chương hai');
  await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).title).toBe('Viết chương hai');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  const undoBtn = page.getByRole('button', { name: 'Hoàn tác thao tác trước' });
  await expect(undoBtn).toHaveAttribute('title', 'Hoàn tác: Đổi tên «Viết chương 2» (Ctrl+Z)');
  await undoBtn.click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).title).toBe('Viết chương 2');
  await expect(page.getByRole('button', { name: 'Viết chương 2', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Làm lại thao tác vừa hoàn tác' }).click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).title).toBe('Viết chương hai');
});

test('P58 thời gian tập trung của việc (QD-71): khung chi tiết ghi «Đã tập trung …» cộng các phiên Tập trung gắn với việc; chưa có phiên thì không ghi', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id, estimatedMinutes: 120 });
  const fresh = await api.post('/objects', { type: 'TASK', title: 'Chưa làm gì', spaceId: sp.id });
  await api.post('/study/sessions', { minutes: 50, objectId: t.id });
  await api.post('/study/sessions', { minutes: 25, objectId: t.id });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Đã tập trung 1 giờ 15 phút (2 phiên)')).toBeVisible();
  await page.goto(`/tasks?space=${sp.id}&open=${fresh.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText(/Đã tập trung/)).toHaveCount(0);
});

test('P57 ✨ Gợi ý các bước qua Trợ lý AI thống nhất: bỏ chọn bước không cần rồi Thêm vào việc đang mở; AI tắt thì báo gọn không lỗi', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Viết báo cáo tuần', spaceId: sp.id, steps: [{ text: 'Gom số liệu', done: false }] });
  // Không gọi AI thật: giả trạng thái và luồng SSE bản nháp các bước
  await page.route('**/api/v1/ai/status', (r) =>
    r.fulfill({ json: { enabled: true, provider: 'gemini', model: 'gemini-2.5-flash', dailyLimit: 30, usedToday: 25, remainingToday: 5 } }),
  );
  await page.route('**/api/v1/ai/chat/stream', async (route) => {
    const sse = [
      `event: meta\ndata: ${JSON.stringify({
        scope: 'space',
        scopeLabel: sp.name,
        summaryLabel: `Không gian «${sp.name}»`,
        sources: [],
        activeSpaceId: sp.id,
        activeSpaceName: sp.name,
        activeTaskId: t.id,
        decks: [],
      })}\n\n`,
      `event: delta\ndata: ${JSON.stringify({ text: 'Mình đề xuất 3 bước tiếp theo cho việc này:' })}\n\n`,
      `event: done\ndata: ${JSON.stringify({
        text: 'Mình đề xuất 3 bước tiếp theo cho việc này:',
        draft: {
          kind: 'steps',
          targetTaskId: t.id,
          items: ['Viết phần kết quả', 'Rà lỗi chính tả', 'Gửi thầy'],
        },
        sources: [],
        remainingToday: 4,
      })}\n\n`,
    ].join('');
    await route.fulfill({ status: 200, contentType: 'text/event-stream; charset=utf-8', body: sse });
  });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: /Mở Trợ lý AI/i }).first().click();
  const panel = page.getByRole('complementary', { name: 'Trợ lý AI' });
  await expect(panel).toBeVisible();
  const input = panel.getByRole('textbox', { name: 'Nhập câu hỏi cho Trợ lý AI' });
  await input.fill('Gợi ý các bước cho việc đang mở');
  await input.press('Enter');

  const draft = panel.getByRole('region', { name: 'Bản nháp 3 bước thực hiện' });
  await expect(draft).toBeVisible();
  await draft.getByLabel('Gửi thầy').uncheck();
  await draft.getByRole('button', { name: 'Thêm 2 bước' }).click();
  await expect(panel.getByText(/Đã thêm 2 bước/)).toBeVisible();
  // Ngăn AI và khung chi tiết tự nhường chỗ bên phải → bấm lại tên việc để mở khung chi tiết và xem các bước vừa thêm
  await page.getByText('Viết báo cáo tuần').first().click();
  await expect(page.getByRole('checkbox', { name: 'Viết phần kết quả' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Gửi thầy' })).toHaveCount(0);
  await expect(page.getByText('0/3 bước')).toBeVisible();
  await expect
    .poll(async () => ((await api.get(`/objects/${t.id}`)).steps as { text: string; done: boolean }[]).map((s) => s.text), { timeout: 8000 })
    .toEqual(['Gom số liệu', 'Viết phần kết quả', 'Rà lỗi chính tả']);

  // AI tắt (máy chủ chưa có khoá): mở ngăn AI (phiên mới) báo gọn không cho gửi
  await page.unroute('**/api/v1/ai/status');
  await page.route('**/api/v1/ai/status', (r) =>
    r.fulfill({ json: { enabled: false, provider: null, model: null, dailyLimit: 30, usedToday: 0, remainingToday: 0 } }),
  );
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith('orbit:ai-sessions')) localStorage.removeItem(k);
    }
  });
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('checkbox', { name: 'Viết phần kết quả' })).toBeVisible();
  await page.getByRole('button', { name: /Mở Trợ lý AI/i }).first().click();
  await expect(panel.getByText('AI đang tắt trên máy chủ')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Gửi câu hỏi' })).toBeDisabled();
});

test('P55 gõ lặp lại ở ô thêm việc (QD-68): «mỗi thứ 2 9h» thành việc lặp hằng tuần, hạn thứ Hai 9:00; × bỏ lặp; «hằng ngày» không ghi ngày thì hạn hôm nay', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`);
  const box = page.getByRole('textbox', { name: 'Việc mới' });
  await box.fill('Họp nhóm mỗi thứ 2 9h');
  await expect(page.getByText('Hằng tuần', { exact: true })).toBeVisible();
  await box.press('Enter');
  await expect(page.getByRole('button', { name: /Họp nhóm/ }).first()).toBeVisible();
  await expect(page.getByLabel('Lặp lại: Hằng tuần')).toBeVisible();
  const tasks = await api.get(`/objects?type=TASK&spaceId=${sp.id}`);
  const meet = tasks.find((t: { title: string }) => t.title === 'Họp nhóm');
  expect(meet.recurrence).toMatchObject({ freq: 'WEEKLY', interval: 1 });
  const d = new Date(meet.dueDate);
  expect([d.getDay(), d.getHours(), d.getMinutes()]).toEqual([1, 9, 0]);

  // × trên chip ↻: thêm như việc thường
  await box.fill('Đọc tài liệu hằng tuần');
  await page.getByRole('button', { name: 'Bỏ lặp lại' }).click();
  await box.press('Enter');
  await expect(page.getByRole('button', { name: 'Đọc tài liệu', exact: true })).toBeVisible();
  const read = (await api.get(`/objects?type=TASK&spaceId=${sp.id}`)).find((t: { title: string }) => t.title === 'Đọc tài liệu');
  expect(read.recurrence ?? null).toBeNull();

  // «hằng ngày», không ghi ngày: hạn hôm nay
  await box.fill('Ôn từ vựng hằng ngày');
  await box.press('Enter');
  const daily = async () => (await api.get(`/objects?type=TASK&spaceId=${sp.id}`)).find((t: { title: string }) => t.title === 'Ôn từ vựng');
  await expect.poll(async () => (await daily())?.recurrence?.freq).toBe('DAILY');
  expect(new Date((await daily()).dueDate).toDateString()).toBe(new Date().toDateString());
});

test('P54 dời việc quá hạn (QD-67): đầu nhóm «Quá hạn» dời hết sang hôm nay, giữ giờ, có Hoàn tác; 📅 «Sang mai»; việc lặp chỉ có «Bỏ qua lần này», lần sau đúng giờ; Trang chủ cũng có 📅', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const ago = (days: number, h: number, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const a = await api.post('/objects', { type: 'TASK', title: 'Nộp chương 2', dueDate: ago(2, 17), spaceId: sp.id });
  const b = await api.post('/objects', { type: 'TASK', title: 'Gửi mail thầy', dueDate: ago(1, 9, 30), spaceId: sp.id });
  const r = await api.post('/objects', { type: 'TASK', title: 'Ôn từ vựng', dueDate: ago(1, 20), spaceId: sp.id, recurrence: { freq: 'DAILY', interval: 1 } });
  const dueOf = async (id: string) => new Date((await api.get(`/objects/${id}`)).dueDate);
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`);
  const late = page.getByRole('region', { name: 'Quá hạn' });
  await expect(late.getByRole('listitem')).toHaveCount(3);

  // Đầu nhóm: dời hai việc thường sang hôm nay (việc lặp không dời), giữ giờ; giờ đã qua thì 23:59
  await late.getByRole('button', { name: 'Dời 2 việc sang hôm nay' }).click();
  await expect(page.getByText('Đã dời 2 việc sang hôm nay')).toBeVisible();
  await expect(late.getByRole('listitem')).toHaveCount(1);
  const moved = await dueOf(a.id);
  expect(moved.toDateString()).toBe(new Date().toDateString());
  expect(moved.getHours()).toBe(new Date().getHours() < 17 ? 17 : 23);

  // Hoàn tác: cả hai về hạn cũ
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(late.getByRole('listitem')).toHaveCount(3);
  expect((await dueOf(a.id)).toISOString()).toBe(new Date(a.dueDate).toISOString());

  // 📅 của một việc: «Sang mai», giữ 09:30
  await page.getByRole('button', { name: 'Dời «Gửi mail thầy»' }).click();
  await page.getByRole('menuitem', { name: 'Sang mai' }).click();
  await expect(page.getByText('Đã dời «Gửi mail thầy» sang mai')).toBeVisible();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const bDue = await dueOf(b.id);
  expect(bDue.toDateString()).toBe(tomorrow.toDateString());
  expect([bDue.getHours(), bDue.getMinutes()]).toEqual([9, 30]);

  // Việc lặp: menu chỉ có «Bỏ qua lần này»; lần này thành Đã huỷ, lần sau đúng 20:00 và ở sau bây giờ
  await page.getByRole('button', { name: 'Dời «Ôn từ vựng»' }).click();
  await expect(page.getByRole('menuitem', { name: 'Sang mai' })).toHaveCount(0);
  await page.getByRole('menuitem', { name: /Bỏ qua lần này/ }).click();
  await expect(page.getByText(/Đã bỏ qua «Ôn từ vựng» lần này · lần sau/)).toBeVisible();
  expect((await api.get(`/objects/${r.id}`)).status).toBe('CANCELLED');
  const next = (await api.get(`/objects?type=TASK&spaceId=${sp.id}`)).find((t: { title: string; status: string }) => t.title === 'Ôn từ vựng' && t.status === 'TODO');
  expect(new Date(next.dueDate).getHours()).toBe(20);
  expect(new Date(next.dueDate).getTime()).toBeGreaterThan(Date.now());

  // Trang chủ: việc quá hạn ở khối Hôm nay cũng có 📅
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Dời «Nộp chương 2»' })).toBeVisible();
});

test('P50 Học tập (QD-66): tab «Bộ thẻ» tạo bộ; thêm thẻ bằng Enter, dán nhiều dòng, đảo mặt, sửa, xoá có Hoàn tác; nối bộ với ghi chú; «Ôn bộ này» ôn thẻ mới; bộ thẻ lên Bản đồ và trang ghi chú; xoá bộ có Hoàn tác', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker', settings: { enableReview: true } });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/review?space=${sp.id}`);

  // Chưa có thẻ: «Ôn hôm nay» chỉ sang tab «Bộ thẻ»
  await expect(page.getByText(/Chưa có thẻ nào/)).toBeVisible();
  await page.getByRole('button', { name: 'Đến «Bộ thẻ»' }).click();
  await expect(page).toHaveURL(/view=decks/);
  await expect(page.getByRole('tab', { name: 'Bộ thẻ' })).toHaveAttribute('aria-selected', 'true');

  // «＋ Bộ thẻ»: đặt tên, Enter là tạo rồi mở trang bộ
  await page.getByRole('button', { name: '＋ Bộ thẻ' }).click();
  await page.getByRole('textbox', { name: 'Tên bộ thẻ mới' }).fill('Docker');
  await page.getByRole('textbox', { name: 'Tên bộ thẻ mới' }).press('Enter');
  await expect(page).toHaveURL(/\/review\/decks\/[0-9a-f-]{36}/);
  const deckId = /\/review\/decks\/([0-9a-f-]{36})/.exec(page.url())![1];
  await expect(page.getByRole('heading', { name: 'Docker', exact: true })).toBeVisible();

  // Thêm thẻ bằng bàn phím: Enter ở mặt trước sang mặt sau, Enter ở mặt sau là thêm, con trỏ về mặt trước để gõ tiếp
  const front = page.getByRole('textbox', { name: 'Mặt trước của thẻ mới' });
  await front.fill('Image là gì?');
  await front.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Mặt sau của thẻ mới' })).toBeFocused();
  await page.keyboard.type('Khuôn chỉ đọc');
  await page.keyboard.press('Enter');
  const list = page.getByRole('list', { name: 'Các thẻ' });
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(front).toBeFocused();
  await expect(front).toHaveValue('');

  // «Dán nhiều thẻ»: Tab hoặc « - » giữa hai mặt; dòng không có thì bỏ qua (báo trước khi thêm)
  await page.getByRole('button', { name: 'Dán nhiều thẻ' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('textbox', { name: 'Các thẻ, mỗi dòng một thẻ' }).fill('Container là gì?\tBản đang chạy của image\nVolume - Nơi lưu dữ liệu ngoài container\ndòng không có dấu cách');
  await expect(dlg).toContainText('Sẽ thêm 2 thẻ · bỏ qua 1 dòng');
  await dlg.getByRole('button', { name: 'Thêm 2 thẻ' }).click();
  await expect(dlg).toHaveCount(0);
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByText('3 thẻ · 0 đến hạn · 3 mới · 0% đã thuộc')).toBeVisible();

  // Đảo mặt: hai mặt đổi chỗ
  await list.getByRole('button', { name: 'Đảo mặt thẻ «Volume»' }).click();
  await expect(list.getByRole('button', { name: 'Sửa thẻ «Nơi lưu dữ liệu ngoài container»' })).toBeVisible();

  // Sửa: bút chì, đổi mặt sau, Enter là lưu
  await list.getByRole('button', { name: 'Sửa thẻ «Image là gì?»' }).click();
  await list.getByRole('textbox', { name: 'Sửa mặt sau' }).fill('Khuôn chỉ đọc để tạo container');
  await list.getByRole('textbox', { name: 'Sửa mặt sau' }).press('Enter');
  await expect(list).toContainText('Khuôn chỉ đọc để tạo container');

  // Xoá một thẻ rồi Hoàn tác: thẻ trở lại
  await list.getByRole('button', { name: 'Xoá thẻ «Container là gì?»' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(2);
  const toasts = page.getByRole('region', { name: 'Thông báo hệ thống' });
  await toasts.locator('div', { hasText: 'Đã xoá thẻ «Container là gì?»' }).getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(3);

  // Nối bộ với ghi chú, như việc và sự kiện: «Nối trên bản đồ» (QD-78), bấm ghi chú, «← Về bộ thẻ»
  await page.getByRole('button', { name: 'Nối trên bản đồ' }).click();
  await expect(page.getByRole('status', { name: 'Đang nối' })).toContainText('Docker');
  await page.locator('svg [data-node-title="Docker cơ bản"] [data-node-shape]').click();
  await page.getByRole('link', { name: '← Về bộ thẻ' }).click();
  await expect(page.getByRole('group', { name: 'Ghi chú của bộ thẻ' }).getByRole('button', { name: 'Docker cơ bản', exact: true })).toBeVisible();

  // «Ôn bộ này»: thẻ mới của riêng bộ, theo thứ tự thêm; chấm «Nhớ» thì sang thẻ sau
  await page.getByRole('link', { name: 'Ôn bộ này' }).click();
  await expect(page).toHaveURL(new RegExp(`/review\\?.*deck=${deckId}`));
  await expect(page.getByText('Ôn bộ «Docker»')).toBeVisible();
  await expect(page.getByText('1/3')).toBeVisible();
  await expect(page.getByText('Thẻ mới', { exact: true })).toBeVisible();
  await expect(page.getByText('Image là gì?')).toBeVisible();
  await page.getByRole('button', { name: 'Hiện đáp án' }).click();
  await expect(page.getByText('Khuôn chỉ đọc để tạo container')).toBeVisible();
  await page.getByRole('button', { name: /^Nhớ/ }).click();
  await expect(page.getByText('2/3')).toBeVisible();
  await expect.poll(async () => (await api.get(`/study/decks/${deckId}`)).newCount).toBe(2);

  // Bản đồ: bộ thẻ là hình lục giác, đã nối với ghi chú nên hiện ngay ở «Đã nối»; «Mở» sang trang bộ thẻ
  await page.goto(`/map?space=${sp.id}`);
  await expect(page.getByRole('group', { name: 'Hiện trên bản đồ' }).getByRole('button', { name: 'Bộ thẻ' })).toBeVisible();
  await expect(page.getByText('1 ghi chú · 0 việc · 1 bộ thẻ · 1 liên kết')).toBeVisible();
  await page.locator('svg [data-node-type="DECK"] [data-node-shape]').click();
  const panel = page.getByRole('complementary', { name: 'Mục đang chọn' });
  await expect(panel.getByRole('heading', { name: 'Docker' })).toBeVisible();
  await expect(panel).toContainText('Bộ thẻ');
  await panel.getByRole('button', { name: 'Mở', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/review/decks/${deckId}`));

  // Trang ghi chú: dòng «Liên kết» có chip bộ thẻ, bấm là sang trang bộ
  await page.goto(`/notes/${note.id}`);
  await page.getByRole('group', { name: 'Liên kết', exact: true }).getByRole('button', { name: 'Docker', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/review/decks/${deckId}`));

  // Xoá bộ thẻ: vào Thùng rác (qua menu ⋯, HC-3), về danh sách bộ; Hoàn tác thì bộ trở lại đủ thẻ
  await page.getByRole('button', { name: 'Thêm tuỳ chọn' }).click();
  await page.getByRole('menuitem', { name: 'Xoá bộ thẻ' }).click();
  await expect(page).toHaveURL(/\/review\?.*view=decks/);
  await expect(page.getByText(/Chưa có bộ thẻ nào/)).toBeVisible();
  await toasts.locator('div', { hasText: 'Đã xoá «Docker»' }).getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(page.getByRole('link', { name: /^Docker/ })).toContainText('3 thẻ');
});

test('P41 nối ghi chú với việc (QD-56): trên ghi chú tạo việc mới và tick xong ngay; mở khung chi tiết việc tại chỗ; từ việc thêm ghi chú mới rồi mở trang viết', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Dàn ý chương 2', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Gửi thầy duyệt', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  const links = page.getByRole('group', { name: 'Liên kết' });

  // ＋ → nhóm Việc có sẵn việc của Không gian; gõ tên rồi «＋ Việc mới» là tạo và nối luôn
  await links.getByRole('button', { name: 'Thêm liên kết' }).click();
  await expect(page.getByRole('listbox', { name: 'Việc' }).getByRole('option', { name: /Gửi thầy duyệt/ })).toBeVisible();
  await page.getByLabel('Lọc', { exact: true }).fill('Viết mục 2.1');
  await page.getByRole('button', { name: '＋ Việc mới «Viết mục 2.1»' }).click();
  const tick = links.getByRole('checkbox', { name: 'Xong «Viết mục 2.1»' });
  await expect(tick).toBeVisible();
  const tasks = (await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as { id: string; title: string; status: string }[];
  const t = tasks.find((x) => x.title === 'Viết mục 2.1')!;
  expect(t).toBeTruthy();

  // Tick ngay trên ghi chú: đổi trạng thái của chính việc đó
  await tick.click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).status).toBe('DONE');
  await expect(tick).toHaveAttribute('aria-checked', 'true');

  // Bấm tên việc: khung chi tiết mở ngay trên trang ghi chú, mục «Ghi chú» có ghi chú này
  await links.getByRole('button', { name: 'Viết mục 2.1', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/notes/${note.id}`));
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bỏ liên kết với «Dàn ý chương 2»' })).toBeVisible();

  // Từ việc: «＋ Ghi chú mới» mở trang viết trống nối sẵn với việc (QD-78); chưa gõ gì thì chưa có ghi chú nào
  await page.getByRole('button', { name: 'Ghi chú mới', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/notes/new\\?for=${t.id}`));
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('');
  await expect(page.getByText('Ghi chú này nối với việc «Viết mục 2.1»')).toBeVisible();
  await page.getByLabel('Tiêu đề').fill('Tóm tắt mục 2.1');
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
  await expect(page.getByText('Ghi chú này nối với việc «Viết mục 2.1»')).toBeVisible();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Tóm tắt mục 2.1');
  await expect.poll(async () => (await api.get(`/relations/object/${t.id}`)).outgoing.length).toBeGreaterThan(0);
  await expect(page.getByRole('group', { name: 'Liên kết' }).getByRole('checkbox', { name: 'Xong «Viết mục 2.1»' })).toBeVisible();
});

test('P6 Báo cáo tuần: số liệu việc, ôn tập, tập trung; không còn thẻ Vòng Tri–Hành', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Việc xong', status: 'DONE' });
  await signIn(page, u);
  await page.goto('/reports');
  await expect(page.getByRole('heading', { name: 'Báo cáo tuần' }).first()).toBeVisible();
  await expect(page.getByText('Việc đã hoàn thành')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Vòng Tri–Hành tuần này' })).toHaveCount(0);
  await expect(page.getByText('Đúc kết tuần')).toHaveCount(0);
});

test('P7 Chia sẻ: chủ bật «Công khai» → có liên kết chỉ xem mở được; về «Riêng tư» thì liên kết thôi dùng được', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const space = await api.post('/spaces', { name: 'Đồ án công khai' });
  await api.post('/objects', { type: 'TASK', title: 'Viết chương 3', spaceId: space.id });
  await signIn(page, u);
  const settings = `/space-settings?space=${space.id}&tab=share`;
  await page.goto(settings);
  const modes = page.getByRole('radiogroup', { name: 'Chế độ chia sẻ' });
  await expect(modes.getByRole('radio', { name: /Riêng tư/ })).toHaveAttribute('aria-checked', 'true');
  await modes.getByRole('radio', { name: /Công khai bằng liên kết/ }).click();
  const link = page.getByLabel('Liên kết chia sẻ');
  await expect(link).toHaveValue(/\/shared\//);
  const path = new URL(await link.inputValue()).pathname;
  // Thanh trên báo đang công khai
  await expect(page.getByRole('banner', { name: 'Thanh Không gian' }).getByRole('link', { name: /Công khai/ })).toBeVisible();

  await page.goto(path);
  await expect(page.getByRole('heading', { name: /Đồ án công khai/ })).toBeVisible();
  await expect(page.getByText('Viết chương 3')).toBeVisible();
  await expect(page.getByText(/Chỉ xem/).first()).toBeVisible();

  await page.goto(settings);
  await modes.getByRole('radio', { name: /Riêng tư/ }).click();
  await expect(modes.getByRole('radio', { name: /Riêng tư/ })).toHaveAttribute('aria-checked', 'true');
  await page.goto(path);
  await expect(page.getByRole('heading', { name: 'Liên kết không dùng được' })).toBeVisible();
});

test('P8 không còn mời thành viên: Cài đặt Không gian chỉ có Chung, Tính năng, Chia sẻ, Lưu trữ & xoá; trang Không gian lọc được «Công khai»', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const pub = await api.post('/spaces', { name: 'Đang công khai' });
  await api.post('/spaces', { name: 'Để riêng' });
  await api.post(`/spaces/${pub.id}/share-link`);
  await signIn(page, u);
  await page.goto(`/space-settings?space=${pub.id}`);
  const tabs = page.getByRole('tablist', { name: 'Nhóm cài đặt Không gian' });
  await expect(tabs.getByRole('tab')).toHaveText(['Chung', 'Tính năng', 'Chia sẻ', 'Thùng rác', 'Lưu trữ & xoá']);

  await page.goto('/spaces');
  await page.getByRole('button', { name: 'Công khai', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mở Không gian Đang công khai' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mở Không gian Để riêng' })).toHaveCount(0);
});

test('P10 ngoài là thanh trái (dưới logo: tài khoản, Thông báo); vào Không gian là khung riêng: thanh biểu tượng + thanh trên có tên ▾, Thêm nhanh, Thông báo', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await signIn(page, u);
  await page.goto('/');
  const nav = page.locator('aside');
  const picker = page.getByRole('button', { name: 'Chọn Không gian', exact: true });
  await expect(page.getByRole('toolbar', { name: 'Công cụ cá nhân' })).toHaveCount(0);
  // tầng ngoài
  await expect(picker).toHaveCount(0);
  for (const name of ['Trang chủ', 'Không gian', 'Tất cả việc', 'Lịch', 'Báo cáo tuần', 'Lưu trữ', 'Thùng rác', 'Thông báo']) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  }
  for (const name of ['Công việc', 'Ghi chú', 'Thư viện', 'Thời gian', 'Học tập', 'Mốc', 'Tập trung']) await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Tìm kiếm' })).toHaveCount(0);
  for (const name of ['Không gian mới', 'Menu tài khoản']) {
    await expect(nav.getByRole('button', { name, exact: true })).toBeVisible();
  }
  // Cài đặt, Giao diện và Đăng xuất nằm trong bảng tài khoản (plan/12 7.10)
  await expect(nav.getByRole('link', { name: 'Cài đặt', exact: true })).toHaveCount(0);
  await nav.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  const account = nav.getByRole('region', { name: 'Tài khoản' });
  await expect(account.getByRole('link', { name: 'Cài đặt', exact: true })).toBeVisible();
  await expect(account.getByRole('link', { name: 'Quản trị' })).toHaveCount(0);
  for (const name of ['Sáng', 'Tối', 'Theo máy']) await expect(account.getByRole('radio', { name, exact: true })).toBeVisible();
  await expect(account.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(account).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Thêm nhanh', exact: true })).toHaveCount(0);
  for (const name of ['Học hôm nay', 'Môn học', 'Thời khoá biểu', 'Điểm', 'Bảng Kanban', 'Hộp nhận']) {
    await expect(nav.getByRole('link', { name })).toHaveCount(0);
  }
  // tầng trong
  const s = await api.post('/spaces', { name: 'Đồ án' });
  await page.goto(`/?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(picker).toContainText('Đồ án');
  // Các khu (plan/12 Phần 9): Công việc, Ghi chú, Thời gian, Bản đồ luôn có; Mốc, Tập trung là tính năng nhỏ nên không có mục riêng;
  // Thư viện đã gộp vào Ghi chú (QD-61)
  for (const name of ['Trang chủ', 'Tổng quan', 'Công việc', 'Ghi chú', 'Thời gian', 'Bản đồ']) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  }
  for (const name of ['Việc', 'Lịch', 'Mốc', 'Tập trung', 'Học tập', 'Thư viện']) await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  for (const name of ['Không gian', 'Báo cáo tuần', 'Tất cả việc', 'Lưu trữ', 'Thùng rác']) await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  // Khung riêng (thanh trái thuần Không gian; thanh trên có Chuông Thông báo cạnh Avatar & thích ứng theo từng trang)
  const bar = page.getByRole('banner', { name: 'Thanh Không gian' });
  await expect(bar.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('Đồ án');
  await expect(bar.getByRole('button', { name: 'Tìm trong Không gian (Ctrl+K)' })).toBeVisible();
  const bell = bar.getByRole('button', { name: /^Thông báo/ });
  await expect(bell).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Menu tài khoản', exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Thêm nhanh', exact: true })).toHaveCount(0);
  await expect(bar.getByRole('button', { name: 'Hoàn tác thao tác trước' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: /^Thông báo/ })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Cài đặt Không gian' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Không gian mới', exact: true })).toHaveCount(0);
  // Bấm Chuông Thông báo mở danh sách thả xuống ngay tại chỗ (không bị thoát khỏi Không gian), có tab lọc Tất cả / Không gian này
  await bell.click();
  const notifDialog = page.getByRole('dialog', { name: 'Danh sách thông báo' });
  await expect(notifDialog).toBeVisible();
  await expect(notifDialog.getByRole('tab', { name: 'Tất cả', exact: true })).toBeVisible();
  await expect(notifDialog.getByRole('tab', { name: 'Không gian này', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(notifDialog).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`space=${s.id}`));
  // Sang khu làm việc (Công việc): thanh trên hiện Thêm nhanh & Hoàn tác; sang Cài đặt thì ẩn công cụ thao tác
  await nav.getByRole('link', { name: 'Công việc', exact: true }).click();
  await expect(bar.getByRole('button', { name: 'Thêm nhanh', exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Hoàn tác thao tác trước' })).toBeVisible();
  await nav.getByRole('link', { name: 'Cài đặt Không gian' }).click();
  await expect(bar.getByRole('button', { name: 'Thêm nhanh', exact: true })).toHaveCount(0);
  await expect(bar.getByRole('button', { name: 'Tìm trong Không gian (Ctrl+K)' })).toHaveCount(0);
  // «Trang chủ» đưa ra ngoài
  await nav.getByRole('link', { name: 'Trang chủ', exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(page).not.toHaveURL(/space=/);
});

test('P11 Công việc: dòng thêm việc ở đầu danh sách, gõ như nói → thẻ hạn, ưu tiên tự điền → Enter là thêm, ô vẫn mở để gõ tiếp', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`);
  // Không còn nút «＋ Thêm việc» ở đầu trang: dòng thêm nằm ngay trong danh sách (plan/12 «Thêm theo khu»)
  await expect(page.getByRole('button', { name: '＋ Thêm việc' })).toHaveCount(0);
  const line = page.getByLabel('Việc mới', { exact: true });
  await line.fill('Nộp chương 2 thứ 6 17h !cao');
  await expect(page.getByText('→ Nộp chương 2')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hạn: .*17:00$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ưu tiên', exact: true })).toContainText('Cao');
  await line.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Đã thêm «Nộp chương 2»' })).toBeVisible();
  await expect(line).toHaveValue('');
  await expect(line).toBeFocused();
  await expect(page.locator('ul li', { hasText: 'Nộp chương 2' })).toBeVisible();
  // Kiểm tra dữ liệu đã lưu thật ở máy chủ (ưu tiên Cao; ước lượng thời gian đã bỏ khỏi ứng dụng)
  await expect
    .poll(async () => {
      const list = (await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as Array<{ title: string; priority?: string; estimatedMinutes?: number | null }>;
      const saved = list.find((item) => item.title === 'Nộp chương 2');
      return saved ? { priority: saved.priority, estimatedMinutes: saved.estimatedMinutes } : null;
    })
    .toEqual({ priority: 'HIGH', estimatedMinutes: null });
  // Gõ tiếp việc thứ hai ngay, không mở hộp nào; nút nhanh «Mai» đặt hạn
  await line.fill('Đọc tài liệu');
  await page.getByRole('button', { name: 'Mai', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Hạn: / })).toBeVisible();
  await line.press('Enter');
  await expect(page.locator('ul li', { hasText: 'Đọc tài liệu' })).toBeVisible();
});

test('P11b Bảng: ＋ ở một cột mở ô gõ ngay trong cột, việc mới mang trạng thái của cột', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&view=board`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Thêm việc vào cột Đang làm' }).click();
  const line = page.getByLabel('Việc mới', { exact: true });
  await line.fill('Viết báo cáo');
  await line.press('Enter');
  await expect(page.getByText('Viết báo cáo').first()).toBeVisible();
  await expect
    .poll(async () => ((await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as { title: string; status: string }[]).find((t) => t.title === 'Viết báo cáo')?.status)
    .toBe('IN_PROGRESS');
  await line.press('Escape');
  await expect(page.getByLabel('Việc mới', { exact: true })).toHaveCount(0);
});

test('P12 «Thêm nhanh» ở thanh trên: mặc định loại của khu đang đứng; Ghi chú mở trang viết riêng và tự tạo khi đã có tên', async ({ page, request }) => {
  const u = await newUser(request);
  const sp = await client(request, u).post('/spaces', { name: 'Ghi chép' });
  await signIn(page, u);
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('banner', { name: 'Thanh Không gian' }).getByRole('button', { name: 'Thêm nhanh', exact: true }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByRole('tab', { name: 'Ghi chú', exact: true })).toHaveAttribute('aria-selected', 'true');
  await dlg.getByLabel('Tiêu đề ghi chú', { exact: true }).fill('Ghi chú thử');
  await dlg.getByRole('button', { name: /Mở trang viết/ }).click();
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
  await expect(page.getByLabel('Tiêu đề', { exact: true })).toHaveValue('Ghi chú thử');
});

test('P12b ＋ Ghi chú mới mở trang viết trống: rời đi khi chưa gõ thì không lưu gì; gõ tên thì tạo ghi chú', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Ghi chép' });
  await signIn(page, u);
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '＋ Ghi chú mới' }).click();
  await expect(page).toHaveURL(/\/notes\/new/);
  await expect(page.getByLabel('Tiêu đề', { exact: true })).toBeFocused();
  await page.goBack();
  await page.waitForTimeout(1200);
  expect(await api.get(`/objects?type=NOTE&spaceId=${sp.id}`)).toHaveLength(0);
  await page.getByRole('button', { name: '＋ Ghi chú mới' }).click();
  await page.getByLabel('Tiêu đề', { exact: true }).fill('Ý tưởng chương 4');
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
  await expect(page.getByText('● Đã lưu')).toBeVisible();
  const notes = (await api.get(`/objects?type=NOTE&spaceId=${sp.id}`)) as { title: string }[];
  expect(notes.map((n) => n.title)).toEqual(['Ý tưởng chương 4']);
});

test('P12c Thời gian: ＋ Sự kiện mở hộp «Thêm vào lịch» (Sự kiện hoặc Việc có hạn), giờ gõ dạng 14:00', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Lịch học' });
  await signIn(page, u);
  await page.goto(`/calendar?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '＋ Sự kiện' }).click();
  let dlg = page.getByRole('dialog');
  await expect(dlg.getByRole('tab', { name: 'Sự kiện', exact: true })).toHaveAttribute('aria-selected', 'true');
  await dlg.getByLabel('Tên sự kiện', { exact: true }).fill('Họp nhóm');
  await dlg.getByLabel('Từ', { exact: true }).fill('14:00');
  await dlg.getByLabel('Đến', { exact: true }).fill('15:30');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  const ev = ((await api.get(`/objects?type=EVENT&spaceId=${sp.id}`)) as { title: string; startAt: string; endAt: string }[]).find((e) => e.title === 'Họp nhóm');
  expect(ev).toBeTruthy();
  expect(new Date(ev!.startAt).getHours()).toBe(14);
  expect(new Date(ev!.endAt).getMinutes()).toBe(30);
  // Lựa chọn «Việc có hạn»: việc có hạn đúng ngày đó, không có giờ (23:59)
  await page.getByRole('button', { name: '＋ Sự kiện' }).click();
  dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: 'Việc có hạn', exact: true }).click();
  await dlg.getByLabel('Việc mới', { exact: true }).fill('Nộp báo cáo');
  await dlg.getByLabel('Việc mới', { exact: true }).press('Enter');
  await expect(dlg).toBeHidden();
  const task = ((await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as { title: string; dueDate: string }[]).find((t) => t.title === 'Nộp báo cáo');
  expect(task?.dueDate).toBeTruthy();
  const due = new Date(task!.dueDate);
  expect([due.getDate(), due.getHours(), due.getMinutes()]).toEqual([new Date().getDate(), 23, 59]);

  // TG-5: tự dời giờ kết thúc khi gõ «Từ»; tự gõ «Đến» rồi thì không đè nữa
  await page.getByRole('button', { name: '＋ Sự kiện' }).click();
  dlg = page.getByRole('dialog');
  await dlg.getByLabel('Từ', { exact: true }).fill('9:00');
  await expect(dlg.getByLabel('Đến', { exact: true })).toHaveValue('10:00');
  await dlg.getByLabel('Đến', { exact: true }).fill('11:30');
  await dlg.getByLabel('Từ', { exact: true }).fill('10:00');
  await expect(dlg.getByLabel('Đến', { exact: true })).toHaveValue('11:30');
  await dlg.getByRole('button', { name: 'Huỷ' }).click();
});

test('P12d QD-61 Ghi chú kèm nguồn (URL): dán liên kết, tên tự điền, nhận ra Google Docs; 3 tab Tất cả · Ghi chú · Sơ đồ; /library về Ghi chú', async ({ page, request }) => {
  const u = await newUser(request);
  const sp = await client(request, u).post('/spaces', { name: 'Tài liệu môn học' });
  await signIn(page, u);
  // Đường dẫn cũ của Thư viện (?view=link) chuyển về khu Ghi chú tab Ghi chú (?view=note)
  await page.goto(`/library?space=${sp.id}&view=link`, { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/notes\?.*view=note/);
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: 'Ghi chú kèm nguồn (URL)…' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Liên kết', { exact: true }).fill('example.com/bai-viet-hay');
  await expect(dlg.getByLabel('Tên ghi chú', { exact: true })).toHaveValue('bai viet hay (example.com)');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByText('bai viet hay (example.com)').first()).toBeVisible();

  // Liên kết Google Docs: nhận ra dịch vụ, tên gợi ý theo dịch vụ, thẻ ghi chú ghi «Google Docs»
  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: 'Ghi chú kèm nguồn (URL)…' }).click();
  await expect(dlg.getByRole('button', { name: /Tải tệp/ })).toHaveCount(0);
  await dlg.getByLabel('Liên kết', { exact: true }).fill('https://docs.google.com/document/d/abc123/edit');
  await expect(dlg.getByText('Nhận ra: Google Docs.')).toBeVisible();
  await expect(dlg.getByLabel('Tên ghi chú', { exact: true })).toHaveValue('Tài liệu Google Docs');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: /Tài liệu Google Docs/ }).getByText('Google Docs', { exact: true })).toBeVisible();
  // Phân loại ghi chú gộp gọn: Tất cả · Ghi chú · Sơ đồ
  const tabs = page.getByRole('tablist', { name: 'Phân loại ghi chú' }).getByRole('tab');
  await expect(tabs).toHaveText(['Tất cả', 'Ghi chú', 'Sơ đồ']);
  await page.getByRole('tab', { name: 'Sơ đồ', exact: true }).click();
  await expect(page.getByText('Chưa có gì phù hợp')).toBeVisible();
  await page.getByRole('tab', { name: 'Ghi chú', exact: true }).click();
  await expect(page.getByRole('button', { name: /Tài liệu Google Docs/ })).toBeVisible();
});

test('P46 dòng «Nguồn» trên trang ghi chú: gắn nhiều liên kết, chống trùng, sửa/bỏ có Hoàn tác; danh sách hiện đủ chip & menu Mở nguồn (n)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker' });
  const n = await api.post('/objects', { type: 'NOTE', title: 'Bài giảng Docker', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${n.id}`);
  const source = page.getByRole('group', { name: 'Nguồn' });
  await source.getByRole('button', { name: 'Thêm nguồn' }).click();
  await source.getByLabel('Liên kết nguồn').fill('khong phai lien ket');
  await source.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(source.getByRole('alert')).toContainText('Liên kết chưa đúng');
  await source.getByLabel('Liên kết nguồn').fill('youtube.com/watch?v=abc');
  await source.getByLabel('Liên kết nguồn').press('Enter');
  await expect(source.getByRole('link', { name: /YouTube · youtube\.com/ })).toHaveAttribute('href', 'https://youtube.com/watch?v=abc');
  await expect.poll(async () => (await api.get(`/objects/${n.id}`)).url).toBe('https://youtube.com/watch?v=abc');

  // Gắn thêm nguồn thứ 2 (Google Docs) trên cùng một ghi chú + chặn dán trùng link cũ
  await source.getByRole('button', { name: 'Thêm nguồn' }).click();
  await source.getByLabel('Liên kết nguồn').fill('youtube.com/watch?v=abc');
  await source.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(source.getByRole('alert')).toContainText('đã có trong danh sách nguồn');
  await source.getByLabel('Liên kết nguồn').fill('https://docs.google.com/document/d/slide-docker/edit');
  await source.getByLabel('Liên kết nguồn').press('Enter');
  await expect(source.getByRole('link', { name: /Google Docs · docs\.google\.com/ })).toBeVisible();

  // Bỏ nguồn Google Docs rồi Hoàn tác -> cả 2 nguồn trở lại
  await source.getByRole('button', { name: 'Bỏ nguồn Google Docs' }).click();
  await expect(source.getByRole('link', { name: /Google Docs/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(source.getByRole('link', { name: /Google Docs/ })).toBeVisible();
  await expect(source.getByRole('link', { name: /YouTube/ })).toBeVisible();

  // Danh sách Ghi chú hiện cả 2 nhãn nguồn & nút «Mở nguồn (2)» (đường dẫn cũ ?view=link tự chuyển về ?view=note)
  await page.goto(`/notes?space=${sp.id}&view=link`);
  await expect(page).toHaveURL(/\/notes\?.*view=note/);
  const card = page.locator('article', { hasText: 'Bài giảng Docker' });
  await expect(card.getByText('YouTube', { exact: true })).toBeVisible();
  await expect(card.getByText('Google Docs', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'Mở nguồn đính kèm' }).click();
  await expect(page.getByRole('menuitem', { name: /YouTube · youtube\.com/ })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /Google Docs · docs\.google\.com/ })).toBeVisible();
});

test('P13 trang ghi chú: tự lưu nội dung', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', body: '' });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  await page.getByRole('textbox', { name: 'Nội dung ghi chú' }).click();
  await page.keyboard.type('Image là khuôn.');
  await expect.poll(async () => (await api.get(`/objects/${note.id}`)).body, { timeout: 8000 }).toContain('Image là khuôn');
  await expect(page.getByText('● Đã lưu')).toBeVisible();
});

test('P40 trình soạn ghi chú (QD-55): một chế độ, thanh công cụ; ghi chú Markdown cũ hiện đúng định dạng; lưu vẫn là Markdown', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker' });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker', body: '# Image\n\nLà **khuôn**.\n\n- [ ] Đọc tài liệu', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  const ed = page.getByRole('textbox', { name: 'Nội dung ghi chú' });
  await expect(ed.locator('h1')).toHaveText('Image');
  await expect(ed.locator('strong')).toHaveText('khuôn');
  await expect(ed.getByRole('checkbox')).toHaveCount(1);
  await expect(page.getByRole('tab', { name: 'Soạn' })).toHaveCount(0);
  await expect(page.getByRole('toolbar', { name: 'Định dạng' })).toBeVisible();

  // Thêm một tiêu đề vừa và một câu in đậm bằng thanh công cụ (Enter hai lần để ra khỏi danh sách tick)
  await ed.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Container');
  await page.getByRole('button', { name: 'Kiểu đoạn' }).click();
  await page.getByRole('menuitem', { name: 'Tiêu đề vừa' }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Đậm (Ctrl+B)' }).click();
  await page.keyboard.type('chạy từ image');
  await expect.poll(async () => (await api.get(`/objects/${note.id}`)).body, { timeout: 8000 }).toContain('**chạy từ image**');
  const md = (await api.get(`/objects/${note.id}`)).body as string;
  expect(md).toContain('## Container');
  expect(md).toContain('- [ ] Đọc tài liệu');
  expect(md).toContain('# Image');
});

test('P14 trang Việc đổi cách xem bằng tab: Danh sách / Bảng; Lịch là trang riêng; Bản đồ là khu riêng; Báo cáo tuần ở ngoài', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Học tập' });
  await api.post('/objects', { type: 'TASK', title: 'Việc A', spaceId: s.id, dueDate: new Date(Date.now() + 86400000).toISOString() });
  await signIn(page, u);
  await page.goto(`/tasks?space=${s.id}`);
  await expect(page.getByText('Việc A').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Bảng', exact: true }).click();
  await expect(page).toHaveURL(/view=board/);
  await expect(page.getByText('Cần làm').first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Từ việc học' })).toHaveCount(0);
  await page.goto('/calendar');
  await expect(page.getByRole('heading', { name: /Lịch/ }).first()).toBeVisible();
  await page.goto(`/map?space=${s.id}`);
  await expect(page.getByRole('combobox', { name: 'Tìm trên bản đồ' })).toBeVisible();
  await page.goto('/reflect');
  await expect(page).toHaveURL(/\/reports/);
  await expect(page.getByRole('heading', { name: 'Báo cáo tuần' }).first()).toBeVisible();
});

test('P15 khung chi tiết tự lưu (không còn nút Lưu thay đổi); ô ngày giờ gõ kiểu dd/mm/yyyy', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const task = await api.post('/objects', { type: 'TASK', title: 'Việc tự lưu' });
  await signIn(page, u);
  await page.goto(`/?open=${task.id}`);
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(0);
  const due = page.getByRole('textbox', { name: /dd\/mm|Hạn/ }).first();
  await due.fill('06/11/2026 17:30');
  await due.blur();
  await expect(page.getByText('● Đã lưu').first()).toBeVisible({ timeout: 8000 });
  const saved = await api.get(`/objects/${task.id}`);
  expect(new Date(saved.dueDate).toISOString()).toBe(new Date(2026, 10, 6, 17, 30).toISOString());
});

test('P16 «Thông báo» ngay dưới logo mở trang thông báo; chi tiết việc không làm tối trang', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Việc mở khung' });
  await api.post('/objects', { type: 'TASK', title: 'Việc thứ hai' });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await page.locator('aside').getByRole('link', { name: /^Thông báo/ }).click();
  await expect(page).toHaveURL(/\/notifications/);
  await expect(page.getByRole('heading', { name: 'Thông báo' })).toBeVisible();
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  // chi tiết việc: không có lớp phủ, vẫn bấm được việc khác bằng cách bấm thẳng vào tên việc
  await page.getByText('Việc mở khung', { exact: true }).click();
  await expect(page.locator('body.dock-open')).toHaveCount(1);
  await page.getByText('Việc thứ hai', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Tiêu đề' }).or(page.locator('input[value="Việc thứ hai"]')).first()).toBeVisible();
});

test('P17 trang Việc ngoài có khung lọc: tìm, theo Không gian; không còn «chưa xếp»', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'TASK', title: 'Việc trong đồ án', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc ở Không gian mặc định' });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc ở Không gian mặc định').first()).toBeVisible();
  await expect(page.getByText('Việc trong đồ án').first()).toBeVisible();
  await expect(page.getByLabel('Phạm vi').locator('option[value="unassigned"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lọc theo Không gian' }).click();
  await page.getByRole('menuitem', { name: 'Đồ án' }).click();
  await expect(page.getByText('Việc trong đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc ở Không gian mặc định')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lọc theo Không gian' }).click();
  await page.getByRole('menuitem', { name: 'Mọi Không gian' }).click();
  await page.getByLabel('Tìm việc').fill('mặc định');
  await expect(page.getByText('Việc ở Không gian mặc định').first()).toBeVisible();
  await expect(page.getByText('Việc trong đồ án')).toHaveCount(0);
});

test('P18 ô ▾ trong Không gian: đổi Không gian ở nguyên trang, danh sách đổi theo; tải lại vẫn giữ; Trang chủ đưa ra ngoài', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const a = await api.post('/spaces', { name: 'Đồ án' });
  const b = await api.post('/spaces', { name: 'Freelance' });
  await api.post('/objects', { type: 'TASK', title: 'Việc của đồ án', spaceId: a.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc của freelance', spaceId: b.id });
  await signIn(page, u);
  const picker = page.getByRole('button', { name: 'Chọn Không gian', exact: true });
  await page.goto(`/tasks?space=${a.id}`, { waitUntil: 'networkidle' });
  await expect(picker).toContainText('Đồ án');
  await expect(page.getByText('Việc của đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc của freelance')).toHaveCount(0);

  await picker.click();
  await page.getByRole('option', { name: /Freelance/ }).click();
  await expect(page).toHaveURL(new RegExp(`/tasks\\?.*space=${b.id}`));
  await expect(picker).toContainText('Freelance');
  await expect(page.getByText('Việc của freelance').first()).toBeVisible();
  await expect(page.getByText('Việc của đồ án')).toHaveCount(0);

  await page.reload({ waitUntil: 'networkidle' });
  await expect(picker).toContainText('Freelance');

  await page.locator('aside').getByRole('link', { name: 'Trang chủ', exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(page).not.toHaveURL(/space=/);
});

test('P19 bật tắt tính năng nhỏ: tab Tập trung trong Thời gian hiện hoặc ẩn; tắt rồi bật lại dữ liệu còn nguyên', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Dự án X' });
  await api.post('/study/sessions', { minutes: 25, spaceId: s.id });
  await signIn(page, u);
  const nav = page.locator('aside');
  const features = `/space-settings?space=${s.id}&tab=features`;
  // Chưa bật: trang Thời gian không có tab Tập trung
  await page.goto(`/calendar?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('tab', { name: 'Tập trung' })).toHaveCount(0);
  // Cài đặt → Tính năng xếp theo khu; Tập trung thuộc khu Thời gian
  await page.goto(features, { waitUntil: 'networkidle' });
  await expect(page.getByRole('region', { name: 'Thời gian', exact: true })).toBeVisible();
  await page.getByRole('switch', { name: 'Tập trung' }).click();
  await expect(page.getByRole('switch', { name: 'Tập trung' })).toBeChecked();
  // Tính năng nhỏ không có link khu riêng trên thanh biểu tượng, mà có nút mở trang Tập trung
  await expect(nav.getByRole('link', { name: 'Tập trung' })).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Mở trang Tập trung' })).toBeVisible();
  await nav.getByRole('button', { name: 'Mở trang Tập trung' }).click();
  await expect(page).toHaveURL(/view=focus/);
  await expect(page.getByRole('heading', { name: 'Tập trung' }).first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Lịch' })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Tập trung' })).toHaveCount(0);
  await expect(page.getByText(/25 phút/).first()).toBeVisible();
  // Tắt: nút Tập trung biến khỏi thanh trái (đường dẫn cũ /milestones vẫn chuyển về Công việc)
  await page.goto(features, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Tập trung' }).click();
  await expect(page.getByRole('switch', { name: 'Tập trung' })).not.toBeChecked();
  await expect(nav.getByRole('button', { name: 'Mở trang Tập trung' })).toHaveCount(0);
  await page.goto(`/calendar?space=${s.id}&view=focus`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Thời gian' }).first()).toBeVisible();
  await page.goto(`/milestones?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(new RegExp(`/tasks\\?space=${s.id}`));
  // Bật lại: phiên tập trung cũ còn nguyên
  await page.goto(features, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Tập trung' }).click();
  await expect(page.getByRole('switch', { name: 'Tập trung' })).toBeChecked();
  await page.goto(`/focus?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/calendar\?.*view=focus/);
  await expect(page.getByText(/25 phút/).first()).toBeVisible();
});

test('P20 tạo Không gian: chọn tính năng ngay lúc tạo; vào trong thấy đúng mục trong menu', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/spaces', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '＋ Tạo Không gian' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Tập trung').check();
  await dlg.getByLabel('Học tập').check();
  await dlg.getByPlaceholder(/Đồ án tốt nghiệp/).fill('Dự án nhỏ');
  await dlg.getByRole('button', { name: 'Tạo Không gian' }).click();
  await expect(page).toHaveURL(/space=/);
  const nav = page.locator('aside');
  await expect(nav.getByRole('link', { name: 'Tổng quan' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Thời gian', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Học tập', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Tập trung' })).toHaveCount(0);
  // Tính năng nhỏ đã bật thì hiện đúng chỗ: nút mở trang Tập trung ở thanh trái, thanh trên chưa hiện khi chưa bấm chạy
  await expect(nav.getByRole('button', { name: 'Mở trang Tập trung' })).toBeVisible();
  await expect(page.getByRole('banner', { name: 'Thanh Không gian' }).getByRole('button', { name: /Đồng hồ tập trung/ })).toHaveCount(0);
  await nav.getByRole('button', { name: 'Mở trang Tập trung' }).click();
  await expect(page.getByRole('heading', { name: 'Tập trung' }).first()).toBeVisible();
});

test('P21 trang Không gian dạng thẻ: tìm, lọc Đã ghim, ghim hiện ở Sidebar và còn sau khi tải lại', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/spaces', { name: 'Đồ án tốt nghiệp' });
  await api.post('/spaces', { name: 'Freelance' });
  await signIn(page, u);
  await page.goto('/spaces', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Đồ án tốt nghiệp' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Freelance' })).toBeVisible();
  await page.getByLabel('Tìm Không gian').fill('free');
  await expect(page.getByRole('heading', { name: 'Đồ án tốt nghiệp' })).toHaveCount(0);
  // Tìm không dấu (TQ-5)
  await page.getByLabel('Tìm Không gian').fill('do an');
  await expect(page.getByRole('heading', { name: 'Đồ án tốt nghiệp' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Freelance' })).toHaveCount(0);
  await page.getByLabel('Tìm Không gian').fill('');
  await page.getByRole('article').filter({ hasText: 'Freelance' }).getByRole('button', { name: 'Ghim lên menu' }).click();
  await expect(page.locator('aside').getByRole('button', { name: 'Freelance' })).toBeVisible();
  await page.getByRole('button', { name: 'Đã ghim', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đồ án tốt nghiệp' })).toHaveCount(0);
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('aside').getByRole('button', { name: 'Freelance' })).toBeVisible();
  // bấm thẻ vào Tổng quan Không gian
  await page.getByRole('button', { name: 'Mở Không gian Freelance' }).click();
  await expect(page).toHaveURL(/space=/);
});

test('P22 các đường dẫn cũ của cụm trường học chuyển hướng về trang còn tồn tại', async ({ page, request }) => {
  const u = await newUser(request);
  const sp = await client(request, u).post('/spaces', { name: 'Đồ án' });
  await signIn(page, u);
  for (const [from, to] of [
    ['/study', /\/(review|spaces)/],
    ['/learning', /\/tasks/],
    ['/timetable', /\/calendar/],
    ['/courses', /\/$|\/\?/],
    ['/grades', /\/$|\/\?/],
    [`/graph?space=${sp.id}`, new RegExp(`/map\\?space=${sp.id}`)],
  ] as const) {
    await page.goto(from, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(to);
  }
  await expect(page.getByText('Ghi chú, việc, sự kiện và bộ thẻ của Không gian. Mỗi đường là một liên kết bạn tự đặt.')).toBeVisible();
});

test('P23 Tập trung là tính năng nhỏ của khu Thời gian: nút đồng hồ trên thanh trên, tab Tập trung; ở ngoài /focus đưa về Lịch', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Đồ án', settings: { enableFocus: true } });
  await signIn(page, u);
  await page.goto(`/?space=${s.id}`, { waitUntil: 'networkidle' });
  const nav = page.locator('aside');
  const bar = page.getByRole('banner', { name: 'Thanh Không gian' });
  await expect(nav.getByRole('link', { name: 'Tập trung' })).toHaveCount(0);
  await nav.getByRole('link', { name: 'Thời gian', exact: true }).click();
  await expect(page).toHaveURL(/\/calendar/);
  await expect(page.getByRole('heading', { name: 'Thời gian' }).first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Tập trung' })).toHaveCount(0);
  // Bấm nút Tập trung ở thanh trái chỉ mở trang Tập trung (KHÔNG tự chạy đồng hồ, không còn tab Lịch); chỉ khi bấm Bắt đầu bên trong đồng hồ mới chạy và hiện ở thanh trên
  await nav.getByRole('button', { name: 'Mở trang Tập trung' }).click();
  await expect(page).toHaveURL(/view=focus/);
  await expect(page.getByRole('heading', { name: 'Tập trung' }).first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Lịch' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Đồng hồ tập trung' })).toBeVisible();
  await expect(bar.getByRole('button', { name: /Đồng hồ tập trung \d\d:\d\d/ })).toHaveCount(0);
  await page.getByRole('region', { name: 'Đồng hồ tập trung' }).getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  const running = bar.getByRole('button', { name: /Đồng hồ tập trung \d\d:\d\d/ });
  await expect(running).toBeVisible();
  await running.click();
  const pop = page.getByRole('dialog', { name: 'Đồng hồ tập trung' });
  await expect(pop).toBeVisible();
  await pop.getByRole('button', { name: 'Tạm dừng' }).click();
  await expect(pop.getByRole('button', { name: 'Tiếp tục' })).toBeVisible();
  await expect(pop.getByRole('link', { name: /Quản lý/ })).toBeVisible();
  // Ở ngoài: /focus về Lịch, không có tab Tập trung
  await page.goto('/focus', { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/calendar/);
  await expect(page.getByRole('tab', { name: 'Tập trung' })).toHaveCount(0);
});

test('P25 Báo cáo tuần: lọc theo một Không gian bằng ?only=', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Báo cáo X' });
  await signIn(page, u);
  await page.goto('/reports', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Lọc theo Không gian' }).click();
  await page.getByRole('menuitemradio', { name: /Báo cáo X/ }).click();
  await expect(page).toHaveURL(new RegExp(`only=${s.id}`));
  await expect(page.getByRole('heading', { name: 'Báo cáo tuần' }).first()).toBeVisible();
});

test('P26 Trang chủ gom việc của mọi Không gian, có chip tên Không gian ở Lịch', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const a = await api.post('/spaces', { name: 'Không gian A' });
  const b = await api.post('/spaces', { name: 'Không gian B' });
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  const when = d.toISOString();
  await api.post('/objects', { type: 'EVENT', title: 'Họp A', startAt: when, spaceId: a.id });
  await api.post('/objects', { type: 'EVENT', title: 'Họp B', startAt: when, spaceId: b.id });
  await signIn(page, u);
  await page.goto('/calendar', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Lịch — mọi Không gian' })).toBeVisible();
  await expect(page.getByText('Họp A').first()).toBeVisible();
  await expect(page.getByText('Họp B').first()).toBeVisible();
  await expect(page.getByText(/Không gian A/).first()).toBeVisible();
  await page.goto(`/calendar?space=${a.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Họp A').first()).toBeVisible();
  await expect(page.getByText('Họp B')).toHaveCount(0);
});

test('P27 mỗi mục thuộc một Không gian: khung chi tiết ghi tên Không gian; ⋯ → chuyển, không hỏi, có Hoàn tác (QD-46)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const a = await api.post('/spaces', { name: 'Nguồn' });
  const b = await api.post('/spaces', { name: 'Đích' });
  // Tạo thêm 5 Không gian phụ để kiểm tra khi ≥ 6 Không gian thì menu tầng con tự bật ô tìm không dấu
  for (let i = 1; i <= 5; i++) await api.post('/spaces', { name: `Nhóm phụ ${i}` });
  const task = await api.post('/objects', { type: 'TASK', title: 'Việc cần chuyển', spaceId: a.id });
  await signIn(page, u);
  await page.goto(`/tasks?space=${a.id}`, { waitUntil: 'networkidle' });
  await page.getByText('Việc cần chuyển', { exact: true }).click();
  await expect(page.getByText('Không gian gắn kết')).toHaveCount(0);
  await expect(page.getByLabel('Không gian của mục')).toContainText('Nguồn');
  await page.getByRole('button', { name: 'Thao tác khác' }).click();
  await page.getByRole('menuitem', { name: 'Chuyển sang Không gian' }).click();
  const spaceSearch = page.getByRole('menu', { name: 'Thao tác khác' }).getByLabel('Tìm Không gian');
  await expect(spaceSearch).toBeVisible();
  await spaceSearch.fill('dich');
  await page.getByRole('menuitem', { name: 'Chuyển sang «Đích»' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByText('Đã chuyển «Việc cần chuyển» sang «Đích»')).toBeVisible();
  await expect(page.getByLabel('Không gian của mục')).toContainText('Đích');
  await expect(async () => {
    const o = await api.get(`/objects/${task.id}`);
    expect(o.spaceObjects).toHaveLength(1);
    expect(o.spaceObjects[0].spaceId).toBe(b.id);
  }).toPass();
  // Hoàn tác: về chỗ cũ
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(async () => {
    const o = await api.get(`/objects/${task.id}`);
    expect(o.spaceObjects[0].spaceId).toBe(a.id);
  }).toPass();
});

test('P28 xoá Không gian đi vào Thùng rác cùng các mục; khôi phục đưa tất cả trở lại', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Sẽ xoá' });
  await api.post('/objects', { type: 'TASK', title: 'Việc trong Không gian xoá', spaceId: s.id });
  const del = await request.delete(`${API}/spaces/${s.id}`, { headers: { Authorization: `Bearer ${u.token}` } });
  expect(del.ok()).toBeTruthy();
  await signIn(page, u);
  await page.goto('/trash', { waitUntil: 'networkidle' });
  const block = page.getByRole('region', { name: 'Không gian đã xoá' });
  await expect(block).toContainText('Sẽ xoá');
  await block.getByRole('button', { name: /Khôi phục/ }).click();
  await expect(block).toHaveCount(0);
  await page.goto(`/tasks?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc trong Không gian xoá').first()).toBeVisible();
});

test('P29 không xoá được Không gian cuối cùng', async ({ request }) => {
  const u = await newUser(request);
  const headers = { Authorization: `Bearer ${u.token}` };
  const list = await (await request.get(`${API}/spaces`, { headers })).json();
  expect(list.length).toBeGreaterThanOrEqual(1);
  const only = list.filter((x: { archivedAt?: string | null }) => !x.archivedAt);
  for (const sp of only.slice(1)) expect((await request.delete(`${API}/spaces/${sp.id}`, { headers })).ok()).toBeTruthy();
  const res = await request.delete(`${API}/spaces/${only[0].id}`, { headers });
  expect(res.status()).toBe(400);
  expect(await res.text()).toContain('giữ ít nhất một Không gian');
});

test('P30 ở ngoài chỉ tạo Không gian: không có nút Thêm, phím C và Ctrl+K không mở gì; «Không gian mới» tạo rồi vào trong', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/', { waitUntil: 'networkidle' });
  const nav = page.locator('aside');
  await expect(nav.getByRole('button', { name: 'Thêm nhanh', exact: true })).toHaveCount(0);
  await page.keyboard.press('c');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByLabel('Việc mới', { exact: true })).toHaveCount(0);
  await page.goto('/calendar', { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: '＋ Sự kiện' })).toHaveCount(0);
  await nav.getByRole('button', { name: 'Không gian mới', exact: true }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByPlaceholder(/Đồ án tốt nghiệp/).fill('Việc nhà');
  await dlg.getByRole('button', { name: 'Tạo Không gian' }).click();
  await expect(page.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('Việc nhà');
});

test('P31 trong một Không gian: nút Thêm nhanh luôn thêm vào Không gian đó, hộp thêm không có ô chọn Không gian', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('banner', { name: 'Thanh Không gian' }).getByRole('button', { name: 'Thêm nhanh', exact: true }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByText(/^Vào /)).toContainText('Đồ án');
  await expect(dlg.locator('select').filter({ has: page.locator('option', { hasText: 'Đồ án' }) })).toHaveCount(0);
  await dlg.getByLabel('Việc mới', { exact: true }).fill('Viết chương 3');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  const tasks = await api.get(`/objects?type=TASK&spaceId=${sp.id}`);
  expect(tasks.some((t: { title: string }) => t.title === 'Viết chương 3')).toBeTruthy();
});

test('P32 Trang chủ là các khối tóm tắt: Hôm nay, Lịch 3 ngày, Không gian gần đây, Mới sửa gần đây, Tuần này; không còn thẻ Làm quen', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const soon = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
  await api.post('/objects', { type: 'TASK', title: 'Viết chương 3', spaceId: sp.id, dueDate: soon });
  await api.post('/objects', { type: 'EVENT', title: 'Họp nhóm', spaceId: sp.id, startAt: soon });
  await signIn(page, u);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByText(/Làm quen trong 30 giây/)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Hôm nay' })).toContainText('Viết chương 3');
  await expect(page.getByRole('region', { name: 'Lịch ba ngày' })).toContainText('Họp nhóm');
  await expect(page.getByRole('region', { name: 'Không gian gần đây' })).toContainText('Đồ án');
  await expect(page.getByRole('region', { name: 'Mới sửa gần đây' })).toContainText('Họp nhóm');
  await expect(page.getByRole('region', { name: 'Tuần này' })).toBeVisible();
  // tick xong ngay trên Trang chủ
  await page.getByRole('button', { name: 'Đánh dấu xong «Viết chương 3»' }).click();
  await expect(page.getByRole('region', { name: 'Hôm nay' })).not.toContainText('Viết chương 3');
  // bấm Không gian gần đây thì vào trong, Tổng quan có khối Hoạt động 14 ngày trỏ tới Báo cáo tuần của riêng Không gian
  await page.getByRole('region', { name: 'Không gian gần đây' }).getByRole('link', { name: /Đồ án/ }).click();
  await expect(page).toHaveURL(new RegExp(`space=${sp.id}`));
  await expect(page.getByRole('region', { name: 'Hoạt động 14 ngày' }).getByRole('link', { name: /Báo cáo tuần/ })).toHaveAttribute('href', `/reports?only=${sp.id}`);
});

test('P33 xoá không hỏi lại: khung chi tiết và Bảng xoá ngay, thông báo «Đã xoá …» có Hoàn tác; bấm Hoàn tác thì mục trở lại', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Xoá nhanh' });
  const a = await api.post('/objects', { type: 'TASK', title: 'Việc xoá ở khung', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc xoá ở Bảng', spaceId: sp.id });
  await signIn(page, u);

  await page.goto(`/tasks?space=${sp.id}&open=${a.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Xoá mục này' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByText('Đã xoá «Việc xoá ở khung»')).toBeVisible();
  await expect(page.locator('ul li', { hasText: 'Việc xoá ở khung' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(page.getByText('Đã hoàn tác: Xoá «Việc xoá ở khung»')).toBeVisible();
  await expect(page.locator('ul li', { hasText: 'Việc xoá ở khung' })).toHaveCount(1);
  expect((await api.get(`/objects/${a.id}`)).lifecycle).toBe('ACTIVE');

  await page.goto(`/tasks?space=${sp.id}&view=board`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Thao tác với «Việc xoá ở Bảng»' }).click(); // ⋯ trên thẻ (QD-52)
  await page.getByRole('menuitem', { name: 'Xoá', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByText('Đã xoá «Việc xoá ở Bảng»')).toBeVisible();
  await expect(page.getByText('Việc xoá ở Bảng', { exact: true })).toHaveCount(0);
});

test('P34 tách Thùng rác ngoài và Thùng rác trong Không gian: ngoài chỉ có Không gian đã xoá; trong Không gian chỉ có Ghi chú & Bộ thẻ (không có Việc/Sự kiện); Lưu trữ chỉ còn Không gian', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const headers = { Authorization: `Bearer ${u.token}` };
  const s1 = await api.post('/spaces', { name: 'Nhóm Một' });
  const s2 = await api.post('/spaces', { name: 'Nhóm Hai' });
  const gone = await api.post('/spaces', { name: 'Đã bỏ' });
  const activeTask = await api.post('/objects', { type: 'TASK', title: 'Việc đang mở', spaceId: s1.id });
  const trashedTask = await api.post('/objects', { type: 'TASK', title: 'Việc xoá lẻ', spaceId: s1.id });
  const trashedNote = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú xoá lẻ', spaceId: s1.id });
  const trashedDeck = await api.post('/objects', { type: 'DECK', title: 'Bộ thẻ xoá lẻ', spaceId: s1.id });
  for (const id of [trashedTask.id, trashedNote.id, trashedDeck.id]) {
    expect((await request.patch(`${API}/objects/${id}/lifecycle`, { headers, data: { action: 'TRASH' } })).ok()).toBeTruthy();
  }
  expect((await request.delete(`${API}/spaces/${gone.id}`, { headers })).ok()).toBeTruthy();
  expect((await request.patch(`${API}/spaces/${s2.id}`, { headers, data: { isArchived: true } })).ok()).toBeTruthy();
  await signIn(page, u);

  // Thùng rác tầng ngoài (/trash): chỉ hiện Không gian đã xoá, không trộn mục lẻ bên trong Không gian
  await page.goto('/trash', { waitUntil: 'networkidle' });
  await expect(page.getByText(/Không gian đã xoá nằm ở đây 30 ngày rồi tự xoá hẳn/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Không gian đã xoá' })).toContainText('Đã bỏ');
  await expect(page.getByText('Ghi chú xoá lẻ', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Bộ thẻ xoá lẻ', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Việc xoá lẻ', { exact: true })).toHaveCount(0);

  // Thùng rác trong Không gian (/space-settings?tab=trash): chỉ hiện Ghi chú & Bộ thẻ, không hiện Việc đã xoá
  await page.goto(`/space-settings?space=${s1.id}&tab=trash`, { waitUntil: 'networkidle' });
  const innerList = page.getByRole('list', { name: 'Đã xoá trong Nhóm Một' });
  await expect(innerList).toContainText('Ghi chú xoá lẻ');
  await expect(innerList).toContainText('Bộ thẻ xoá lẻ');
  await expect(innerList).toContainText('còn 30 ngày');
  await expect(page.getByText('Việc xoá lẻ')).toHaveCount(0);

  // Lọc theo loại & khôi phục Ghi chú về Không gian
  const filterGroup = page.getByRole('group', { name: 'Lọc theo loại mục' });
  await filterGroup.getByRole('button', { name: /^Bộ thẻ/ }).click();
  await expect(innerList).toContainText('Bộ thẻ xoá lẻ');
  await expect(innerList).not.toContainText('Ghi chú xoá lẻ');
  await filterGroup.getByRole('button', { name: /^Tất cả/ }).click();
  await innerList.locator('li', { hasText: 'Ghi chú xoá lẻ' }).getByRole('button', { name: /Khôi phục/ }).click();
  await expect(innerList.locator('li', { hasText: 'Ghi chú xoá lẻ' })).toHaveCount(0);

  await page.goto('/archive', { waitUntil: 'networkidle' });
  await expect(page.getByRole('list', { name: 'Không gian đã lưu trữ' })).toContainText('Nhóm Hai');
  await expect(page.getByRole('tab')).toHaveCount(0);

  await page.goto(`/tasks?space=${s1.id}&open=${activeTask.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Xoá mục này' })).toHaveAttribute('title', /Ctrl\+Z/);
  await expect(page.getByTitle(/Lưu trữ/)).toHaveCount(0);
});

test('P35 hoàn tác, làm lại trong phiên: ↶ ↷ và Ctrl+Z với thêm, tick xong, xoá, kéo thẻ; đang gõ thì Ctrl+Z là của ô gõ; tải lại là hết', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Hoàn tác' });
  const T = 'Việc hoàn tác được';
  const find = async () => ((await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as { id: string; title: string; status: string }[]).find((t) => t.title === T);
  const blur = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`, { waitUntil: 'networkidle' });
  const undoBtn = page.getByRole('button', { name: 'Hoàn tác thao tác trước' });
  const redoBtn = page.getByRole('button', { name: 'Làm lại thao tác vừa hoàn tác' });
  const row = page.locator('ul li', { hasText: T });
  await expect(undoBtn).toBeDisabled();
  await expect(redoBtn).toBeDisabled();

  // Thêm → ↶ bỏ việc vừa thêm → ↷ thêm lại (cùng một việc)
  const input = page.getByLabel('Việc mới', { exact: true });
  await input.fill(T);
  await input.press('Enter');
  await expect(row).toHaveCount(1);
  await expect(undoBtn).toHaveAttribute('title', `Hoàn tác: Thêm «${T}» (Ctrl+Z)`);
  await undoBtn.click();
  await expect(page.getByText(`Đã hoàn tác: Thêm «${T}»`)).toBeVisible();
  await expect(row).toHaveCount(0);
  await redoBtn.click();
  await expect(row).toHaveCount(1);
  const id = (await find())!.id;

  // Đang gõ trong ô thì Ctrl+Z để ô tự hoàn tác chữ, không đụng tới việc vừa thêm
  await input.fill('đang gõ');
  await input.press('Control+z');
  await expect(row).toHaveCount(1);
  await input.fill('');

  // Tick xong → Ctrl+Z (không ở ô gõ) → việc mở lại; Ctrl+Shift+Z → xong lại
  await row.getByRole('button', { name: 'Đánh dấu xong' }).click();
  await expect.poll(async () => (await find())?.status).toBe('DONE');
  await blur();
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await find())?.status).toBe('TODO');
  await page.keyboard.press('Control+Shift+z');
  await expect.poll(async () => (await find())?.status).toBe('DONE');
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await find())?.status).toBe('TODO');

  // Xoá ở khung chi tiết → Ctrl+Z khôi phục
  await page.goto(`/tasks?space=${sp.id}&open=${id}`, { waitUntil: 'networkidle' });
  await expect(undoBtn).toBeDisabled(); // tải trang mới (goto) là phiên mới: lịch sử trống
  await page.getByRole('button', { name: 'Xoá mục này' }).click();
  await expect(row).toHaveCount(0);
  await blur();
  await page.keyboard.press('Control+z');
  await expect(row).toHaveCount(1);
  expect((await api.get(`/objects/${id}`)).lifecycle).toBe('ACTIVE');

  // Kéo thẻ sang cột khác ở Bảng → ↶ đưa về cột cũ
  await page.getByRole('tab', { name: 'Bảng', exact: true }).click();
  const card = page.locator('[data-card-id]', { hasText: T });
  const doing = page.locator('[data-column-status="IN_PROGRESS"]');
  await card.dragTo(doing);
  await expect.poll(async () => (await find())?.status).toBe('IN_PROGRESS');
  await undoBtn.click();
  await expect.poll(async () => (await find())?.status).toBe('TODO');

  // Tải lại: hết lịch sử
  await page.reload({ waitUntil: 'networkidle' });
  await expect(undoBtn).toBeDisabled();
});

test('P36 khung chi tiết việc (QD-46, QD-50, QD-76): không đổi loại, không còn mô tả; Các bước là khối riêng, thêm bằng nút, tick được và đếm ở Danh sách; không còn Đang chờ; Mục liên quan; nút Đóng', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Khung việc' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Thầy duyệt dàn ý', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Dàn ý chương 2', spaceId: sp.id, body: 'x' });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });

  // Không còn đổi loại, Soạn/Xem, Tệp đính kèm, Xem trên bản đồ
  await expect(page.getByTitle('Bấm để đổi loại mục')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Soạn' })).toHaveCount(0);
  await expect(page.getByText('Tệp đính kèm')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Xem trên bản đồ' })).toHaveCount(0);

  // Không còn mô tả (QD-76): ghi chú thay cho mô tả
  await expect(page.getByLabel('Mô tả', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Mô tả', { exact: true })).toHaveCount(0);

  // Các bước: khối riêng; thêm hai bước, tick một bước → 1/2 bước, Danh sách có nhãn 1/2
  await page.getByRole('button', { name: 'Thêm bước' }).click();
  await page.getByLabel('Bước mới').fill('Viết mục 2.1');
  await page.getByRole('button', { name: 'Thêm bước' }).click();
  await page.getByLabel('Bước mới').fill('Viết mục 2.2');
  await page.getByText('Các bước', { exact: true }).click(); // bấm ra ngoài là lưu, không cần Enter
  await expect(page.getByText('0/2 bước')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Viết mục 2.1' }).check();
  await expect(page.getByText('1/2 bước')).toBeVisible();
  await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).steps).toContainEqual({ text: 'Viết mục 2.1', done: true });
  await expect(page.locator('ul li', { hasText: 'Viết chương 2' }).getByLabel('1 trên 2 bước đã xong')).toBeVisible();
  // Một chế độ trực tiếp (không cần nút gạt Đánh dấu / Sửa): vừa tick vừa sửa chữ, đổi thứ tự ngay tại chỗ
  await expect(page.getByRole('button', { name: 'Sửa các bước' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Đánh dấu các bước' })).toHaveCount(0);
  await page.getByLabel('Sửa bước Viết mục 2.2').fill('Viết mục 2.2 và 2.3');
  await page.getByLabel('Sửa bước Viết mục 2.2').press('Enter');
  await page.getByRole('button', { name: 'Đưa bước «Viết mục 2.2 và 2.3» lên' }).click();
  // Esc khi đang gõ trong ô bước: huỷ chữ đang gõ và bỏ chọn ô, không đóng khung chi tiết
  await page.getByLabel('Sửa bước Viết mục 2.1').press('Escape');
  await expect(page.getByLabel('Tiêu đề')).toBeVisible();
  await expect(page.locator('[role=checkbox]').first()).toHaveAccessibleName('Viết mục 2.2 và 2.3');
  await page.getByRole('checkbox', { name: 'Viết mục 2.2 và 2.3' }).check();
  await expect(page.getByText('2/2 bước')).toBeVisible();
  await page.getByRole('button', { name: 'Đánh dấu xong việc' }).click();
  await expect(page.getByRole('button', { name: 'Đánh dấu xong việc' })).toHaveCount(0);
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).status, { timeout: 8000 }).toBe('DONE');

  // «Đang chờ» đã bỏ (QD-48)
  await expect(page.getByRole('button', { name: 'Chờ việc khác' })).toHaveCount(0);

  // Mục «Ghi chú» (QD-56, QD-78) thay «Mục liên quan»: hai lối thêm là «＋ Ghi chú mới» và «Nối trên bản đồ», không còn danh sách chọn
  await expect(page.getByRole('button', { name: 'Thêm mục liên quan' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nối trên bản đồ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nối ghi chú với việc' })).toHaveCount(0);

  // Nút cuối khung là «Đóng» (không còn «Xong» dễ lẫn với trạng thái)
  await expect(page.getByRole('button', { name: 'Xong', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Thêm bước' })).toHaveCount(0);
});

test('P37 tạo bản sao (QD-47): ⋯ → «Tạo bản sao ở» Không gian hiện tại; tên thêm «(bản sao)», về Cần làm, các bước bỏ tick; Mở; ↶ bỏ bản sao', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Môn học' });
  await api.post('/spaces', { name: 'Môn khác' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Nộp báo cáo tuần', spaceId: sp.id, status: 'IN_PROGRESS', steps: [{ text: 'Viết', done: true }, { text: 'Gửi', done: false }] });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: 'Thao tác khác' }).click();
  // Menu gốc gọn 2 dòng chính; bấm «Tạo bản sao ở…» mở tầng con (Không gian hiện tại đứng đầu)
  await expect(page.getByRole('menuitem', { name: 'Chuyển sang Không gian' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Tạo bản sao ở…' }).click();
  await page.getByRole('menuitem', { name: 'Tạo bản sao ở «Môn học»' }).click();
  await expect(page.getByText('Đã tạo bản sao «Nộp báo cáo tuần (bản sao)» ở «Môn học»')).toBeVisible();
  await expect(page.locator('ul li', { hasText: 'Nộp báo cáo tuần (bản sao)' })).toHaveCount(1);
  type O = { id: string; title: string; status: string; steps: { text: string; done: boolean }[]; lifecycle: string };
  const copy = ((await api.get(`/objects?type=TASK&spaceId=${sp.id}`)) as O[]).find((o) => o.title === 'Nộp báo cáo tuần (bản sao)')!;
  expect(copy.status).toBe('TODO');
  expect(copy.steps).toEqual([{ text: 'Viết', done: false }, { text: 'Gửi', done: false }]);
  expect((await api.get(`/objects/${t.id}`)).status).toBe('IN_PROGRESS');

  // «Mở» trên thông báo: khung chi tiết chuyển sang bản sao
  await page.getByRole('button', { name: 'Mở', exact: true }).click();
  await expect(page.getByPlaceholder('Tiêu đề...')).toHaveValue('Nộp báo cáo tuần (bản sao)');

  // ↶ bỏ bản sao (đưa vào Thùng rác)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.getByRole('button', { name: 'Hoàn tác thao tác trước' }).click();
  await expect.poll(async () => (await api.get(`/objects/${copy.id}`)).lifecycle).toBe('TRASH');
});

test('P38 cột tự đặt (QD-49, QD-51, QD-52): chỉ nhóm Đang làm chia cột, sửa ngay trên Bảng; ⋯ trên thẻ chuyển cột; chọn cột ở khung chi tiết; Danh sách ghi tên cột; xoá cột thì việc về cột đầu nhóm', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Chương 1 tổng quan', spaceId: sp.id });
  type Col = { id: string; name: string; group: string };
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&view=board`, { waitUntil: 'networkidle' });

  // Mặc định 3 cột (Đã huỷ ẩn), tên thống nhất; không còn «Sửa cột»; Cần làm, Xong tên cố định (không có ⋯ của cột)
  for (const name of ['Cần làm', 'Đang làm', 'Xong']) await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sửa cột' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thao tác với cột Cần làm' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thao tác với cột Xong' })).toHaveCount(0);

  // ＋ cuối nhóm Đang làm → thêm «Chờ thầy xem»; nhóm hiện nhãn «Đang làm» bao hai cột
  await page.getByRole('button', { name: 'Thêm cột vào nhóm Đang làm' }).click();
  await page.getByLabel('Tên cột mới').fill('Chờ thầy xem');
  await page.getByLabel('Tên cột mới').press('Enter');
  const group = page.getByRole('region', { name: 'Nhóm Đang làm' });
  await expect(group.getByRole('heading', { name: 'Chờ thầy xem' })).toBeVisible();
  await expect(group.locator('h3')).toHaveText(['Đang làm', 'Chờ thầy xem']);

  // ⋯ của cột: Đổi tên; Sang trái
  await page.getByRole('button', { name: 'Thao tác với cột Chờ thầy xem' }).click();
  await page.getByRole('menuitem', { name: 'Đổi tên' }).click();
  await page.getByLabel('Tên cột Chờ thầy xem').fill('Chờ duyệt');
  await page.getByLabel('Tên cột Chờ thầy xem').press('Enter');
  await expect(group.getByRole('heading', { name: 'Chờ duyệt' })).toBeVisible();
  await page.getByRole('button', { name: 'Thao tác với cột Chờ duyệt' }).click();
  await page.getByRole('menuitem', { name: 'Sang trái' }).click();
  await expect(group.locator('h3')).toHaveText(['Chờ duyệt', 'Đang làm']);
  const cols = (await api.get(`/spaces/${sp.id}/columns`)) as Col[];
  const cho = cols.find((c) => c.name === 'Chờ duyệt')!;

  // ⋯ trên thẻ: «Sang «Chờ duyệt»» (cách đổi cột không cần kéo, dùng được trên điện thoại)
  await page.getByRole('button', { name: 'Thao tác với «Chương 1 tổng quan»' }).click();
  await page.getByRole('menuitem', { name: 'Sang «Chờ duyệt»' }).click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).columnId).toBe(cho.id);
  expect((await api.get(`/objects/${t.id}`)).status).toBe('IN_PROGRESS');
  await expect(page.locator(`[data-column-id="${cho.id}"]`)).toContainText('Chương 1 tổng quan');

  // Khung chi tiết: ô Trạng thái liệt kê các cột theo nhóm qua Popover Menu
  await page.locator('[data-card-id]', { hasText: 'Chương 1 tổng quan' }).click();
  await page.getByRole('button', { name: 'Trạng thái', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Đang làm', exact: true }).click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).columnId).not.toBe(cho.id);
  await page.getByRole('button', { name: 'Trạng thái', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Chờ duyệt', exact: true }).click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).columnId).toBe(cho.id);
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();

  // Danh sách ghi tên cột
  await page.getByRole('tab', { name: 'Danh sách', exact: true }).click();
  await expect(page.locator('ul li', { hasText: 'Chương 1 tổng quan' }).getByText('Chờ duyệt')).toBeVisible();

  // Xoá cột: việc về cột đầu của nhóm («Đang làm»); còn một cột Đang làm thì «Xoá cột» mờ
  await page.getByRole('tab', { name: 'Bảng', exact: true }).click();
  await page.getByRole('button', { name: 'Thao tác với cột Chờ duyệt' }).click();
  await page.getByRole('menuitem', { name: 'Xoá cột' }).click();
  await expect(page.getByText('Đã xoá cột «Chờ duyệt»; việc trong cột chuyển sang «Đang làm»')).toBeVisible();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).columnId).toBeNull();
  expect((await api.get(`/objects/${t.id}`)).status).toBe('IN_PROGRESS');
  await page.getByRole('button', { name: 'Thao tác với cột Đang làm' }).click();
  await expect(page.getByRole('menuitem', { name: 'Xoá cột' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
});


test('P63 Ghi chú của việc (QD-78): «＋ Ghi chú mới» mở trang viết trống nối sẵn với việc, chưa gõ thì chưa có gì; «Nối trên bản đồ» luôn đưa mục tới bản đồ kể cả việc đã huỷ', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Ghi chú việc' });
  const t = await api.post('/objects', { type: 'TASK', title: 'Viết chương 3', spaceId: sp.id });
  const cancelled = await api.post('/objects', { type: 'TASK', title: 'Việc đã huỷ', spaceId: sp.id, status: 'CANCELLED' });
  await api.post('/objects', { type: 'NOTE', title: 'Dàn ý chương 3', spaceId: sp.id });
  await signIn(page, u);

  // Chưa gõ gì rồi quay về: không có ghi chú, không có liên kết
  await page.goto(`/tasks?space=${sp.id}&open=${t.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Ghi chú mới', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/notes/new\\?.*for=${t.id}`));
  await expect(page.getByText('Ghi chú này nối với việc «Viết chương 3»')).toBeVisible();
  await page.getByRole('link', { name: '← Về việc' }).click();
  await expect(page.getByRole('button', { name: 'Ghi chú mới', exact: true })).toBeVisible();
  expect((await api.get(`/relations/object/${t.id}`)).outgoing).toHaveLength(0);
  expect((await api.get(`/objects?type=NOTE&spaceId=${sp.id}`)) as unknown[]).toHaveLength(1);

  // Gõ tên: ghi chú được tạo và nối với việc trong cùng lần lưu; quay về thấy chip
  await page.getByRole('button', { name: 'Ghi chú mới', exact: true }).click();
  await page.getByLabel('Tiêu đề').fill('Tóm tắt chương 3');
  await expect.poll(async () => (await api.get(`/relations/object/${t.id}`)).outgoing.length, { timeout: 8000 }).toBe(1);
  await page.getByRole('link', { name: '← Về việc' }).click();
  await expect(page.getByRole('button', { name: 'Tóm tắt chương 3', exact: true })).toBeVisible();

  // Từ ngay trong Khung chi tiết việc: thêm nhanh Ghi chú kèm nguồn (URL) & gắn mục có sẵn («Dàn ý chương 3») mà không cần rời trang
  await page.getByRole('button', { name: 'Thêm loại tài liệu khác' }).click();
  await page.getByRole('menuitem', { name: 'Ghi chú kèm nguồn (URL)…' }).click();
  await page.getByLabel('Địa chỉ liên kết đính kèm').fill('https://docs.google.com/document/d/de-cuong');
  await page.getByRole('button', { name: 'Đính kèm', exact: true }).click();
  await expect(page.getByText('Đã thêm ghi chú kèm nguồn')).toBeVisible();
  await page.getByRole('button', { name: 'Gắn mục có sẵn' }).click();
  await page.getByRole('menuitem', { name: 'Dàn ý chương 3' }).click();
  await expect(page.getByRole('button', { name: 'Dàn ý chương 3', exact: true })).toBeVisible();

  // Việc đã huỷ vốn không có trên bản đồ: «Nối trên bản đồ» vẫn đưa nó tới, nối được rồi bỏ nối
  await page.goto(`/map?space=${sp.id}&from=${cancelled.id}`, { waitUntil: 'networkidle' });
  const bar = page.getByRole('status', { name: 'Đang nối' });
  await expect(bar).toContainText('Việc đã huỷ');
  await page.locator('svg [data-node-title="Dàn ý chương 3"] [data-node-shape]').click();
  await expect.poll(async () => (await api.get(`/relations/object/${cancelled.id}`)).outgoing.length).toBe(1);
  await page.locator('svg [data-node-title="Dàn ý chương 3"] [data-node-shape]').click();
  await expect.poll(async () => (await api.get(`/relations/object/${cancelled.id}`)).outgoing.length).toBe(0);
  await page.keyboard.press('Escape');
  await expect(bar).toHaveCount(0);
});

test('P64 Danh sách & Các bước trực tiếp: vòng tròn bên trái tick xong kèm Hoàn tác; bấm tên việc mở khung chỉnh sửa; nhãn x/y gọn gàng; sửa & tick các bước trực tiếp có ↶ Hoàn tác', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Bấm là tick' });
  const b = await api.post('/objects', { type: 'TASK', title: 'Việc bên dưới', spaceId: sp.id });
  const t = await api.post('/objects', {
    type: 'TASK',
    title: 'Viết chương 4',
    spaceId: sp.id,
    steps: [{ text: 'Mục 4.1', done: false }, { text: 'Mục 4.2', done: false }],
  });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}`, { waitUntil: 'networkidle' });
  const row = page.locator('ul li', { hasText: 'Viết chương 4' }).first();
  const below = page.locator('ul li', { hasText: 'Việc bên dưới' }).first();

  // Nhãn x/y trên dòng là huy hiệu tiến độ gọn gàng (không bung khối lồng dưới dòng), không còn nút ✎ cuối dòng
  await expect(row.getByLabel('0 trên 2 bước đã xong')).toBeVisible();
  await expect(row.getByRole('button', { name: '0 trên 2 bước đã xong' })).toHaveCount(0);
  await expect(row.getByRole('button', { name: /^Sửa «/ })).toHaveCount(0);

  // Vòng tròn bên trái: tick xong việc (kèm thông báo Hoàn tác), không mở khung chỉnh sửa
  await below.getByRole('button', { name: 'Đánh dấu xong' }).click();
  await expect.poll(async () => (await api.get(`/objects/${b.id}`)).status).toBe('DONE');
  await expect(page.getByText('Đã xong «Việc bên dưới»')).toBeVisible();
  await expect(page.getByPlaceholder('Tiêu đề...')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect.poll(async () => (await api.get(`/objects/${b.id}`)).status).toBe('TODO');

  // Bấm thẳng vào tên việc trên dòng mở ngay khung chỉnh sửa; tick và sửa bước trực tiếp trong một chế độ
  await row.getByText('Viết chương 4', { exact: true }).click();
  await expect(page.getByPlaceholder('Tiêu đề...')).toHaveValue('Viết chương 4');
  await page.getByRole('checkbox', { name: 'Mục 4.1' }).click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).steps[0].done, { timeout: 8000 }).toBe(true);
  await expect(row.getByLabel('1 trên 2 bước đã xong')).toBeVisible();

  await page.getByLabel('Sửa bước Mục 4.2').fill('Mục 4.2 và 4.3');
  await page.getByLabel('Sửa bước Mục 4.2').press('Enter');
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).steps[1].text, { timeout: 8000 }).toBe('Mục 4.2 và 4.3');
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();

  const undoBtn = page.getByRole('button', { name: 'Hoàn tác thao tác trước' });
  await expect(undoBtn).toHaveAttribute('title', 'Hoàn tác: Sửa các bước «Viết chương 4» (Ctrl+Z)');
  await undoBtn.click();
  await expect.poll(async () => (await api.get(`/objects/${t.id}`)).steps[1].text, { timeout: 8000 }).toBe('Mục 4.2');
});

test('P66 Tìm và lọc ghi chú (G-1): tìm không dấu; thẻ ghi mục đã nối; lọc «Chưa nối»; «Xem tất cả» từ khung việc lọc theo việc; dạng danh sách', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const task = await api.post('/objects', { type: 'TASK', title: 'Nộp đề cương', spaceId: sp.id });
  const n1 = await api.post('/objects', { type: 'NOTE', title: 'Giáo trình Đại số', body: 'Chương một', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Ghi chú trơn', body: 'x', spaceId: sp.id });
  await api.post('/relations', { fromObjectId: n1.id, toObjectId: task.id, relationType: 'RELATES_TO' });
  await signIn(page, u);
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });

  // Tìm không dấu: tô sáng <mark> trên tiêu đề, hiện huy hiệu đếm kết quả, thẻ ghi mục đã nối
  await page.getByRole('textbox', { name: 'Tìm trong kho ghi chú' }).fill('giao trinh');
  const card = page.getByRole('button', { name: /Giáo trình Đại số/ });
  await expect(card).toBeVisible();
  await expect(card.locator('mark')).toHaveText('Giáo trình');
  await expect(page.getByRole('search')).toContainText('1 mục');
  await expect(card.getByText('Nộp đề cương')).toBeVisible();
  await expect(page.getByRole('button', { name: /Ghi chú trơn/ })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Tìm trong kho ghi chú' }).press('Escape');
  await expect(page.getByRole('textbox', { name: 'Tìm trong kho ghi chú' })).toHaveValue('');

  // Lọc «Chưa nối với gì» qua Popover Menu «Nối với»
  await page.getByRole('button', { name: 'Nối với', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Chưa nối với gì' }).click();
  await expect(page.getByRole('button', { name: /Ghi chú trơn/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Giáo trình Đại số/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Nối với', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Nối với: tất cả' }).click();

  // Dạng danh sách vẫn đủ hai ghi chú
  await page.getByRole('button', { name: 'Dạng danh sách' }).click();
  await expect(page.getByRole('button', { name: /Giáo trình Đại số/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ghi chú trơn/ })).toBeVisible();

  // Từ khung việc: «Xem tất cả» đưa sang khu Ghi chú, lọc theo việc đó; ✕ bỏ lọc
  await page.goto(`/tasks?space=${sp.id}&open=${task.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Xem tất cả', exact: true }).click();
  await expect(page).toHaveURL(/\/notes\?.*task=/);
  await expect(page.getByRole('status', { name: 'Đang lọc theo mục' })).toContainText('Nộp đề cương');
  await expect(page.getByRole('button', { name: /Giáo trình Đại số/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ghi chú trơn/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Bỏ lọc theo mục này' }).click();
  await expect(page.getByRole('button', { name: /Ghi chú trơn/ })).toBeVisible();
});

test('P67 Đủ 4 đợt tri thức: Nguồn ghi chú, Bảng/Callout, Bản đồ Bảng thẻ, Sơ đồ tư duy chuẩn MindMeister & Bảng vẽ tự do chuẩn FigJam (chọn/bỏ chọn/nhấp đúp/kéo nhánh không kẹt)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án Sơ đồ' });
  await api.post('/objects', { type: 'TASK', title: 'Hoàn thiện kiến trúc', spaceId: sp.id });
  await api.post('/objects', { type: 'NOTE', title: 'Tài liệu tham khảo', url: 'https://docs.google.com/document/d/abc/edit', spaceId: sp.id });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú bảng biểu', body: '', spaceId: sp.id });
  await signIn(page, u);

  // 1. Đợt 1: Ghi chú có gắn nguồn URL hiện nút Mở nguồn 1 chạm và bộ lọc «Có nguồn» ngay trên danh sách Ghi chú
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('link', { name: /Mở nguồn/ })).toHaveAttribute('href', 'https://docs.google.com/document/d/abc/edit');
  await page.getByRole('button', { name: 'Có nguồn', exact: true }).click();
  await expect(page.getByRole('button', { name: /Tài liệu tham khảo/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ghi chú bảng biểu/ })).toHaveCount(0);

  // 2. Đợt 2: NoteEditor chèn Bảng biểu & Khối nổi bật
  await page.goto(`/notes/${note.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Chèn bảng biểu' }).click();
  await expect(page.getByRole('group', { name: 'Công cụ bảng' })).toBeVisible();
  await page.getByRole('button', { name: 'Khối nổi bật' }).click();
  await page.getByRole('button', { name: /Ghi nhớ/ }).click();
  await expect(page.getByRole('textbox', { name: 'Nội dung ghi chú' })).toContainText('Ghi nhớ:');

  // 3. Đợt 4A: Sơ đồ tư duy chuẩn MindMeister — chọn nhánh, thêm trực tiếp bằng dấu +, bấm nền/Esc bỏ chọn sạch, nhấp đúp sửa chữ, kéo thả nhánh
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: /Sơ đồ tư duy/ }).click();
  await expect(page).toHaveURL(/\/notes\/new\?.*kind=diagram/);
  const editor = page.getByRole('region', { name: 'Trình vẽ sơ đồ tư duy' });
  await expect(editor).toBeVisible();
  await expect(editor.getByRole('button', { name: 'Tạo việc' })).toHaveCount(0);

  // Mới mở không bị kẹt sẵn thanh chọn
  await expect(editor.locator('[data-selected="true"]')).toHaveCount(0);
  await expect(editor.getByRole('toolbar', { name: 'Tuỳ chỉnh nhánh' })).toHaveCount(0);

  // Bấm vào Chủ đề chính -> chọn ngay, hiện dấu + Nhánh con & thanh nổi
  await page.getByLabel('Tiêu đề', { exact: true }).fill('Sơ đồ hệ thống');
  await editor.getByRole('button', { name: 'Chủ đề chính', exact: true }).click();
  await expect(editor.locator('[data-selected="true"]')).toHaveCount(1);
  await expect(editor.getByRole('toolbar', { name: 'Tuỳ chỉnh nhánh' })).toBeVisible();

  await editor.getByRole('button', { name: 'Nhánh con', exact: true }).click();
  const nodeInput = editor.getByLabel('Nội dung nhánh');
  await nodeInput.fill('Kiến trúc API');
  await nodeInput.press('Enter');
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/, { timeout: 8000 });
  await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });

  // Đổi sang nhánh khác, sau đó bấm nền trống -> BỎ CHỌN sạch sẽ (không bao giờ bị mắc kẹt!)
  await editor.getByRole('button', { name: 'Ý chính 2', exact: true }).click();
  await expect(editor.getByRole('button', { name: 'Ý chính 2', exact: true })).toHaveAttribute('data-selected', 'true');
  await editor.click({ position: { x: 24, y: 80 } });
  await expect(editor.locator('[data-selected="true"]')).toHaveCount(0);
  await expect(editor.getByRole('toolbar', { name: 'Tuỳ chỉnh nhánh' })).toHaveCount(0);

  // Bấm chọn lại rồi nhấn Escape -> BỎ CHỌN sạch sẽ
  await editor.getByRole('button', { name: 'Kiến trúc API', exact: true }).click();
  await expect(editor.locator('[data-selected="true"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(editor.locator('[data-selected="true"]')).toHaveCount(0);

  // Nhấp đúp vào nhánh -> mở sửa chữ trực tiếp, kéo thả sang nhánh khác & thu gọn bằng khớp tròn `○`
  await editor.getByRole('button', { name: 'Ý chính 1', exact: true }).dblclick();
  await expect(nodeInput).toBeVisible();
  await nodeInput.fill('Quản lý người dùng');
  await nodeInput.press('Enter');
  await expect(editor.getByRole('button', { name: 'Quản lý người dùng', exact: true })).toBeVisible();

  await editor.getByRole('button', { name: 'Quản lý người dùng', exact: true }).dragTo(
    editor.getByRole('button', { name: 'Ý chính 3', exact: true }),
  );
  const y3 = editor.locator('[data-node="1"]', { hasText: 'Ý chính 3' });
  await expect(y3.getByRole('button', { name: 'Thu gọn nhánh' })).toBeVisible();
  await y3.getByRole('button', { name: 'Thu gọn nhánh' }).click();
  await expect(editor.getByRole('button', { name: 'Quản lý người dùng', exact: true })).toHaveCount(0);
  await y3.getByRole('button', { name: 'Mở rộng nhánh' }).click();
  await expect(editor.getByRole('button', { name: 'Quản lý người dùng', exact: true })).toBeVisible();

  // Trang Sơ đồ thu gọn thanh tiêu đề: không hiện nút cố định «Thêm liên kết» hay «Nối trên bản đồ» khi chưa nối
  await expect(page.getByRole('button', { name: 'Thêm liên kết' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Nối trên bản đồ' })).toHaveCount(0);

  // 4. Đợt 4B: Bảng vẽ tự do chuẩn FigJam — 4 tay nắm góc + 4 chấm neo cạnh, đường nối Không đầu / 1 chiều / 2 chiều, bấm nền/Esc bỏ chọn sạch
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });

  // Nối trực tiếp Sơ đồ từ menu `⋯` trên thẻ ở ngoài danh sách `/notes`
  const diagramCard = page.locator('article', { hasText: 'Sơ đồ hệ thống' });
  await diagramCard.getByRole('button', { name: 'Thao tác khác' }).click();
  await expect(page.getByRole('menuitem', { name: 'Nối trên bản đồ' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Thêm liên kết…' }).click();
  const linkDlg = page.getByRole('dialog', { name: 'Liên kết mục' });
  await expect(linkDlg).toBeVisible();
  await linkDlg.getByRole('option', { name: /Hoàn thiện kiến trúc/ }).click();
  await expect(linkDlg.getByRole('group', { name: 'Đang liên kết' })).toContainText('Hoàn thiện kiến trúc');
  await linkDlg.getByRole('button', { name: 'Xong', exact: true }).click();
  await expect(diagramCard.getByLabel('Đã nối với')).toContainText('Hoàn thiện kiến trúc');

  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: /Bảng vẽ tự do/ }).click();
  const wb = page.getByRole('region', { name: 'Bảng vẽ tự do' });
  await expect(wb).toBeVisible();
  await expect(wb.getByRole('button', { name: 'Căn vừa khung' })).toBeVisible();
  await expect(wb.getByRole('button', { name: /Kéo nền/ })).toBeVisible();
  await expect(wb.getByRole('button', { name: /Tẩy/ })).toBeVisible();
  await expect(wb.getByRole('button', { name: 'Tạo việc' })).toHaveCount(0);

  // Kiểm tra 3 chế độ đầu đường nối: Mũi tên 1 chiều (mặc định) -> Không mũi tên -> Mũi tên 2 chiều
  const firstArrow = wb.locator('[data-arrow-heads]').first();
  await expect(firstArrow).toHaveAttribute('data-arrow-heads', 'end');
  await firstArrow.click();
  await wb.getByRole('button', { name: 'Không mũi tên' }).click();
  await expect(firstArrow).toHaveAttribute('data-arrow-heads', 'none');
  await wb.getByRole('button', { name: 'Mũi tên 2 chiều' }).click();
  await expect(firstArrow).toHaveAttribute('data-arrow-heads', 'both');
  await page.keyboard.press('Escape');

  await wb.locator('[data-shape-id]').first().click();
  await expect(wb.locator('[data-resize-handle]')).toHaveCount(4);
  await expect(wb.locator('[data-anchor-side]')).toHaveCount(4);
  await expect(wb.getByRole('toolbar', { name: 'Tuỳ chỉnh hình đang chọn' })).toBeVisible();

  // Bấm nền trống & nhấn Esc đều bỏ chọn sạch sẽ
  await wb.click({ position: { x: 24, y: 120 } });
  await expect(wb.locator('[data-resize-handle]')).toHaveCount(0);
  await expect(wb.getByRole('toolbar', { name: 'Tuỳ chỉnh hình đang chọn' })).toHaveCount(0);

  await wb.locator('[data-shape-id]').first().click();
  await expect(wb.locator('[data-resize-handle]')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(wb.locator('[data-resize-handle]')).toHaveCount(0);

  // Nhấp đúp sửa chữ trực tiếp trong khối
  await wb.locator('[data-shape-id]').first().dblclick();
  const shapeInput = wb.getByLabel('Nội dung hình');
  await expect(shapeInput).toBeVisible();
  await shapeInput.fill('Khởi tạo hệ thống');
  await shapeInput.press('Enter');
  await expect(wb).toContainText('Khởi tạo hệ thống');

  await page.getByLabel('Tiêu đề', { exact: true }).fill('Lưu đồ đăng nhập');
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/, { timeout: 8000 });
  await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });

  // 5. Đợt 3: Khu Bản đồ hiển thị trực tiếp dạng Bảng thẻ thuần tuý (không còn Mạng chấm) và tick hoàn thành việc ngay trên thẻ
  await page.goto(`/map?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Mạng chấm' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
  const tickBtn = page.getByRole('checkbox', { name: 'Đánh dấu xong «Hoàn thiện kiến trúc»' });
  await expect(tickBtn).toBeVisible();
  await tickBtn.click();
  await expect(page.getByRole('checkbox', { name: 'Mở lại «Hoàn thiện kiến trúc»' })).toBeVisible({ timeout: 8000 });
});

test('P68 Tạo thẻ từ ghi chú (#1): «Tạo thẻ» ở trang ghi chú, bộ thẻ mới tên theo ghi chú, thẻ gắn với ghi chú; thêm tiếp vào bộ đã có', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học Docker', settings: { enableReview: true } });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', body: 'Image là khuôn chỉ đọc.', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}?space=${sp.id}`, { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: 'Tạo thẻ', exact: true }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByLabel('Tên bộ thẻ mới')).toHaveValue('Docker cơ bản');
  await dlg.getByLabel('Mặt trước').fill('Image là gì?');
  await dlg.getByLabel('Mặt sau').fill('Khuôn chỉ đọc');
  await dlg.getByRole('button', { name: 'Thêm thẻ' }).click();
  await expect(dlg.getByRole('button', { name: /Xong \(1 thẻ\)/ })).toBeVisible();

  // Thêm tiếp: bộ thẻ vừa tạo được chọn sẵn
  await dlg.getByLabel('Mặt trước').fill('Container là gì?');
  await dlg.getByLabel('Mặt sau').fill('Bản đang chạy của image');
  await dlg.getByRole('button', { name: 'Thêm thẻ' }).click();
  await expect(dlg.getByRole('button', { name: /Xong \(2 thẻ\)/ })).toBeVisible();
  await dlg.getByRole('button', { name: /Xong/ }).click();

  const decks = await api.get(`/study/decks?spaceId=${sp.id}`);
  expect(decks).toHaveLength(1);
  expect(decks[0]).toMatchObject({ title: 'Docker cơ bản', total: 2 });
  const lib = await api.get(`/library?spaceId=${sp.id}`);
  expect(lib.items.find((x: { id: string }) => x.id === note.id)).toMatchObject({ cards: { total: 2 } });

  // Không gian tắt Học tập thì không hiện nút «Tạo thẻ» (GC-1)
  const spOff = await api.post('/spaces', { name: 'Không học', settings: { enableReview: false } });
  const noteOff = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú thường', spaceId: spOff.id });
  await page.goto(`/notes/${noteOff.id}?space=${spOff.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('textbox', { name: 'Tiêu đề' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tạo thẻ', exact: true })).toHaveCount(0);
});

test('P69 «Có nhắc tới» (#5): nội dung ghi chú nhắc tên một việc chưa nối thì gợi ý nối (không dấu cũng nhận); bấm thì nối; bỏ gợi ý thì ẩn', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'TASK', title: 'Nộp đề cương', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Họp nhóm tuần', spaceId: sp.id });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Nhật ký', body: 'Hôm nay xong phần nop de cuong, mai họp nhóm tuần.', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}?space=${sp.id}`, { waitUntil: 'networkidle' });

  const sugg = page.getByRole('group', { name: 'Có nhắc tới' });
  await expect(sugg.getByRole('button', { name: 'Nối với việc «Nộp đề cương»' })).toBeVisible();
  await expect(sugg.getByRole('button', { name: 'Nối với việc «Họp nhóm tuần»' })).toBeVisible();

  await sugg.getByRole('button', { name: 'Bỏ gợi ý «Họp nhóm tuần»' }).click();
  await expect(sugg.getByRole('button', { name: 'Nối với việc «Họp nhóm tuần»' })).toHaveCount(0);

  await sugg.getByRole('button', { name: 'Nối với việc «Nộp đề cương»' }).click();
  await expect(page.getByRole('group', { name: 'Liên kết' }).getByRole('button', { name: 'Nộp đề cương', exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Có nhắc tới' })).toHaveCount(0);
});

test('P70 Đọc ghi chú trong khung việc (G-2): ▸ ở chip ghi chú thả nội dung xuống ngay trong khung, không rời việc; «Mở ghi chú để sửa» sang trang ghi chú', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  const task = await api.post('/objects', { type: 'TASK', title: 'Viết chương 2', spaceId: sp.id });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Dàn ý chương 2', body: 'Phần một: **cơ sở lý thuyết**', spaceId: sp.id });
  await api.post('/relations', { fromObjectId: task.id, toObjectId: note.id, relationType: 'RELATES_TO' });
  await signIn(page, u);
  await page.goto(`/tasks?space=${sp.id}&open=${task.id}`, { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: 'Đọc ghi chú tại đây' }).click();
  const view = page.getByRole('region', { name: 'Nội dung «Dàn ý chương 2»' });
  await expect(view).toContainText('cơ sở lý thuyết');
  await expect(page).toHaveURL(/\/tasks/);
  await page.getByRole('button', { name: 'Thu gọn ghi chú' }).click();
  await expect(view).toHaveCount(0);

  await page.getByRole('button', { name: 'Đọc ghi chú tại đây' }).click();
  await page.getByRole('button', { name: /Mở ghi chú để sửa/ }).click();
  await expect(page).toHaveURL(new RegExp(`/notes/${note.id}`));
});

test('P71 Mẫu ghi chú và «Hôm nay» (G-3, Y-04): chọn mẫu mở trang viết điền sẵn tiêu đề, nội dung; «Hôm nay» tạo ghi chú của ngày rồi lần sau mở lại đúng ghi chú đó', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await signIn(page, u);
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });

  // Mẫu «Biên bản họp»
  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: 'Biên bản họp' }).click();
  await expect(page).toHaveURL(/\/notes\/(new|[0-9a-f-]{36})/);
  await expect(page.getByRole('textbox', { name: 'Tiêu đề' })).toHaveValue(/^Biên bản họp \d{2}\/\d{2}\/\d{4}$/);
  await expect(page.getByRole('textbox', { name: 'Nội dung ghi chú' })).toContainText('Quyết định');

  // «Hôm nay»: lần đầu tạo, lần sau mở lại cùng ghi chú
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: 'Ghi chú hôm nay' }).first().click();
  await expect(page.getByRole('textbox', { name: 'Tiêu đề' })).toHaveValue(/^Ghi chú ngày \d{2}\/\d{2}\/\d{4}$/);
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/, { timeout: 10_000 });
  const first = page.url();
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Tuỳ chọn tạo mới' }).click();
  await page.getByRole('menuitem', { name: 'Ghi chú hôm nay' }).first().click();
  await expect(page).toHaveURL(first);
});

test('P72 Mục lục và tô màu mã (G-4, G-5): ghi chú từ 3 tiêu đề có «Mục lục» bấm là cuộn tới; khối mã được tô màu mà nội dung không đổi', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học' });
  const body = '# Chương 1\n\nMở đầu\n\n## Mục 1.1\n\nx\n\n## Mục 1.2\n\n```js\nconst a = 12; // ghi chú\n```\n';
  const short = await api.post('/objects', { type: 'NOTE', title: 'Ngắn', body: '# Một\n\nchữ', spaceId: sp.id });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Dài', body, spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${short.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('navigation', { name: 'Mục lục' })).toHaveCount(0);

  await page.goto(`/notes/${note.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByText('Mục lục (3)').click();
  const nav = page.getByRole('navigation', { name: 'Mục lục' });
  await expect(nav.getByRole('button')).toHaveText(['Chương 1', 'Mục 1.1', 'Mục 1.2']);
  await nav.getByRole('button', { name: 'Mục 1.2' }).click();

  const editor = page.getByRole('textbox', { name: 'Nội dung ghi chú' });
  await expect(editor.locator('pre [class*="tokKeyword"]')).toHaveText('const');
  await expect(editor.locator('pre [class*="tokComment"]')).toHaveText('// ghi chú');
  await expect(editor.locator('pre')).toContainText('const a = 12; // ghi chú');
});

test('P73 Tải ghi chú về (G-6): ⋯ → «Tải về (.md)» cho tệp tên theo tiêu đề, dòng đầu là tiêu đề, kèm nội dung', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học' });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Giáo trình: Đại số', body: 'Chương một.', spaceId: sp.id });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  const [dl] = await Promise.all([page.waitForEvent('download'), (async () => {
    await page.getByRole('button', { name: 'Thêm tuỳ chọn' }).click();
    await page.getByRole('menuitem', { name: 'Tải về (.md)' }).click();
  })()]);
  expect(dl.suggestedFilename()).toBe('Giáo trình Đại số.md');
  const path = await dl.path();
  const text = require('fs').readFileSync(path, 'utf8') as string;
  expect(text.startsWith('# Giáo trình: Đại số\n\nChương một.')).toBe(true);
});

test('P74 mở bộ thẻ trong Thùng rác (HC-1): hiện thông báo đang ở Thùng rác, không có nút «Dán nhiều thẻ»', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học', settings: { enableReview: true } });
  const deck = await api.post('/objects', { type: 'DECK', title: 'Bộ thẻ cũ', spaceId: sp.id });
  const trashRes = await request.patch(`${API}/objects/${deck.id}/lifecycle`, {
    headers: { Authorization: `Bearer ${u.token}` },
    data: { action: 'TRASH' },
  });
  expect(trashRes.ok()).toBeTruthy();
  await signIn(page, u);
  await page.goto(`/review/decks/${deck.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText(/Bộ thẻ này đang ở Thùng rác/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Dán nhiều thẻ' })).toHaveCount(0);
});

test('P75 Lịch ba ngày ở Trang chủ ghi «Cả ngày» (TQ-1): việc chỉ có ngày hiện «Cả ngày» và xếp lên đầu ngày, không hiện «23:59»', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học tập' });
  const dueOnly = new Date();
  dueOnly.setHours(23, 59, 0, 0);
  const evAt = new Date();
  evAt.setHours(14, 0, 0, 0);
  await api.post('/objects', { type: 'TASK', title: 'Nộp bài hôm nay', spaceId: sp.id, dueDate: dueOnly.toISOString() });
  await api.post('/objects', { type: 'EVENT', title: 'Họp chiều', spaceId: sp.id, startAt: evAt.toISOString() });
  await signIn(page, u);
  await page.goto('/', { waitUntil: 'networkidle' });
  const cal = page.getByRole('region', { name: 'Lịch ba ngày' });
  await expect(cal).toContainText('Cả ngày');
  await expect(cal).toContainText('14:00');
  await expect(cal).not.toContainText('23:59');
  const text = await cal.innerText();
  expect(text.indexOf('Nộp bài hôm nay')).toBeLessThan(text.indexOf('Họp chiều'));
});

test('P76 Lịch hiện đủ các lần lặp (TG-1): sang tuần sau vẫn thấy sự kiện lặp kèm ↻, bấm mở đúng chuỗi', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Lớp học' });
  const start = new Date();
  start.setHours(10, 0, 0, 0);
  const end = new Date();
  end.setHours(11, 0, 0, 0);
  await api.post('/objects', {
    type: 'EVENT',
    title: 'Lớp tiếng Nhật',
    spaceId: sp.id,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    recurrence: { freq: 'WEEKLY', interval: 1 },
  });
  await signIn(page, u);
  await page.addInitScript(() => {
    localStorage.setItem('orbit.calendar.view', 'timeGridWeek');
  });
  await page.goto(`/calendar?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Lớp tiếng Nhật').first()).toBeVisible();

  await page.getByRole('button', { name: 'Sau', exact: true }).click();
  const nextOcc = page.getByText(/↻\s*Lớp tiếng Nhật/).first();
  await expect(nextOcc).toBeVisible();
  await nextOcc.click();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Lớp tiếng Nhật');
});

test('P77 Phiên tập trung ghi Không gian và danh sách Phiên hôm nay (TG-4)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học tập', settings: { enableFocus: true } });
  const task = await api.post('/objects', { type: 'TASK', title: 'Đọc chương 3', spaceId: sp.id });
  await api.post('/study/sessions', { minutes: 25, spaceId: sp.id });
  await api.post('/study/sessions', { minutes: 25, objectId: task.id, spaceId: sp.id });

  await signIn(page, u);
  await page.goto(`/calendar?space=${sp.id}&view=focus`, { waitUntil: 'networkidle' });
  await expect(page.getByText('50 phút')).toBeVisible();
  await expect(page.getByText(/2 phiên/)).toBeVisible();
  const listPanel = page.getByRole('region', { name: 'Phiên hôm nay' });
  await expect(listPanel).toContainText('Không gắn mục');
  await listPanel.getByRole('button', { name: 'Đọc chương 3' }).click();
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Đọc chương 3');
});

test('P78 Đồng hồ Tập trung giữ qua tải lại trang và tự ghi phiên hết giờ khi đóng trang đúng một lần (TG-2)', async ({ browser, page, request }) => {
  const u1 = await newUser(request);
  const api1 = client(request, u1);
  const s1 = await api1.post('/spaces', { name: 'Tập trung 1', settings: { enableFocus: true } });
  await signIn(page, u1);
  await page.goto(`/calendar?space=${s1.id}&view=focus`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  const bar = page.getByRole('banner', { name: 'Thanh Không gian' });
  await expect(bar.getByRole('button', { name: /Đồng hồ tập trung \d\d:\d\d/ })).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(bar.getByRole('button', { name: /Đồng hồ tập trung \d\d:\d\d/ })).toBeVisible();

  // Ca 3 (TG-6): tuỳ chọn «Âm báo» mặc định bật, bỏ tick thì nhớ trong localStorage; hết giờ đổi tiêu đề tab
  const soundChk = page.getByLabel('Âm báo');
  await expect(soundChk).toBeChecked();
  await soundChk.uncheck();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByLabel('Âm báo')).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('orbit.focus.sound'))).toBe('0');

  const u3 = await newUser(request);
  const api3 = client(request, u3);
  const s3 = await api3.post('/spaces', { name: 'Tập trung 3', settings: { enableFocus: true } });
  const ctx3 = await browser.newContext();
  const page3 = await ctx3.newPage();
  await signIn(page3, u3);
  await page3.addInitScript(([uid, sid]) => {
    const key = `orbit.focus.${uid}`;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          focusMinutes: 25,
          mode: 'focus',
          running: true,
          endAt: Date.now() + 2500,
          secondsLeft: 2,
          objectId: '',
          startedInSpace: sid,
        }),
      );
    }
  }, [u3.user.id, s3.id]);
  await page3.goto(`/?space=${s3.id}`, { waitUntil: 'networkidle' });
  await expect(page3).toHaveTitle(/^⏰ Hết giờ · /, { timeout: 6000 });
  await ctx3.close();

  // Ca 2: phiên đã hết giờ khi trang đóng → tự ghi đúng một lần dù tải lại tiếp
  const u2 = await newUser(request);
  const api2 = client(request, u2);
  const s2 = await api2.post('/spaces', { name: 'Tập trung 2', settings: { enableFocus: true } });
  const ctx = await browser.newContext();
  const page2 = await ctx.newPage();
  await signIn(page2, u2);
  await page2.addInitScript(([uid, sid]) => {
    const key = `orbit.focus.${uid}`;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          focusMinutes: 25,
          mode: 'focus',
          running: true,
          endAt: Date.now() - 60_000,
          secondsLeft: 0,
          objectId: '',
          startedInSpace: sid,
        }),
      );
    }
  }, [u2.user.id, s2.id]);
  await page2.goto(`/?space=${s2.id}`, { waitUntil: 'networkidle' });
  await expect(page2.getByText('Đã ghi 25 phút tập trung')).toBeVisible();
  expect(await api2.get(`/study/sessions?spaceId=${s2.id}`)).toHaveLength(1);
  const meAfterReload = page2.waitForResponse((r) => r.url().includes('/auth/me') && r.ok());
  await page2.reload({ waitUntil: 'networkidle' });
  await meAfterReload;
  expect(await api2.get(`/study/sessions?spaceId=${s2.id}`)).toHaveLength(1);
  await ctx.close();
});

test('P79 Trang Tập trung không còn ô chọn «Đang học / làm gì?»', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Ôn thi', settings: { enableFocus: true } });
  await signIn(page, u);
  await page.goto(`/calendar?space=${sp.id}&view=focus`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('region', { name: 'Đồng hồ tập trung' })).toBeVisible();
  await expect(page.getByLabel(/Đang học/)).toHaveCount(0);
});

test('P80 Tab Kiểm tra: trắc nghiệm không đổi lịch ôn, gõ gần đúng, khoá trắc nghiệm khi dưới 4 đáp án khác nhau (HC-2)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Kiểm tra', settings: { enableReview: true } });

  // Ca 1: bộ 4 thẻ Trắc nghiệm, lưu dueAt trước và sau để chắc không chạm lịch ôn SM-2
  const d4 = await api.post('/objects', { type: 'DECK', title: 'Đếm số', spaceId: sp.id });
  const pairs4 = [
    { front: 'Một', back: '1' },
    { front: 'Hai', back: '2' },
    { front: 'Ba', back: '3' },
    { front: 'Bốn', back: '4' },
  ];
  await api.post(`/study/decks/${d4.id}/cards`, { cards: pairs4 });
  const before = (await api.get(`/study/decks/${d4.id}`)).cards.map((c: { id: string; dueAt: string }) => [c.id, c.dueAt]);

  await signIn(page, u);
  await page.goto(`/review?view=quiz&space=${sp.id}&deck=${d4.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('region', { name: 'Thiết lập bài kiểm tra' })).toBeVisible();
  await page.getByRole('button', { name: 'Tất cả' }).click();
  await page.getByLabel('Đúng / Sai').uncheck();
  await page.getByLabel('Gõ đáp án').uncheck();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();

  const ansMap = new Map(pairs4.map((p) => [p.front, p.back]));
  for (let i = 0; i < 4; i++) {
    const region = page.getByRole('region', { name: 'Câu hỏi' });
    const promptText = (await region.locator('div').first().innerText()).trim();
    const expected = ansMap.get(promptText)!;
    await region.getByRole('button', { name: expected, exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Đúng');
    await page.getByRole('button', { name: i === 3 ? 'Xem kết quả' : 'Câu tiếp' }).click();
  }
  await expect(page.getByText(/Đúng 4\/4/)).toBeVisible();
  const after = (await api.get(`/study/decks/${d4.id}`)).cards.map((c: { id: string; dueAt: string }) => [c.id, c.dueAt]);
  expect(after).toEqual(before);

  // Ca 2 & 3: bộ 2 thẻ khoá Trắc nghiệm; gõ gần đúng «ha noi» → Tính là sai → Làm lại câu sai
  const d2 = await api.post('/objects', { type: 'DECK', title: 'Địa lý', spaceId: sp.id });
  await api.post(`/study/decks/${d2.id}/cards`, {
    cards: [
      { front: 'Thủ đô', back: 'Hà Nội' },
      { front: 'Thành phố lớn phía Nam', back: 'Hồ Chí Minh' },
    ],
  });
  await page.goto(`/review?view=quiz&space=${sp.id}&deck=${d2.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByLabel('Trắc nghiệm')).toBeDisabled();
  await page.getByLabel('Đúng / Sai').uncheck();
  await page.getByRole('button', { name: 'Tất cả' }).click();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();

  for (let i = 0; i < 2; i++) {
    const region = page.getByRole('region', { name: 'Câu hỏi' });
    const prompt = (await region.locator('div').first().innerText()).trim();
    if (prompt === 'Thủ đô') {
      await region.getByLabel('Đáp án của bạn').fill('ha noi');
      await region.getByRole('button', { name: 'Kiểm tra' }).click();
      await expect(page.getByRole('status')).toContainText('Gần đúng');
      await page.getByRole('button', { name: 'Tính là sai' }).click();
    } else {
      await region.getByLabel('Đáp án của bạn').fill('Hồ Chí Minh');
      await region.getByRole('button', { name: 'Kiểm tra' }).click();
      await expect(page.getByRole('status')).toContainText('Đúng');
    }
    await page.getByRole('button', { name: i === 1 ? 'Xem kết quả' : 'Câu tiếp' }).click();
  }
  await expect(page.getByText(/Đúng 1\/2/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Làm lại câu sai' })).toBeVisible();
});

test('P81 Chuyển và tạo bản sao bộ thẻ sang Không gian khác qua menu ⋯ (HC-3)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sA = await api.post('/spaces', { name: 'A', settings: { enableReview: true } });
  const sB = await api.post('/spaces', { name: 'B', settings: { enableReview: true } });
  const deck = await api.post('/objects', { type: 'DECK', title: 'Từ vựng N3', spaceId: sA.id });
  await api.post(`/study/decks/${deck.id}/cards`, {
    cards: [
      { front: '山', back: 'Núi' },
      { front: '川', back: 'Sông' },
    ],
  });

  await signIn(page, u);
  await page.goto(`/review/decks/${deck.id}?space=${sA.id}`, { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: 'Thêm tuỳ chọn' }).click();
  await page.getByRole('menuitem', { name: 'Chuyển sang Không gian' }).click();
  await page.getByRole('menuitem', { name: 'Chuyển sang «B»' }).click();
  await expect(page.getByText(/Hoàn tác/)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`space=${sB.id}`));

  await page.getByRole('button', { name: 'Thêm tuỳ chọn' }).click();
  await page.getByRole('menuitem', { name: 'Tạo bản sao ở…' }).click();
  await page.getByRole('menuitem', { name: 'Tạo bản sao ở «A»' }).click();
  await expect(page).toHaveURL(new RegExp(`space=${sA.id}`));
  await expect(page).not.toHaveURL(new RegExp(deck.id));
  await expect(page.getByText(/2 thẻ/)).toBeVisible();
});

test('P83 Tổng quan khối Việc tiếp theo: ô tick xong kèm Hoàn tác và nhãn Quá hạn (TQ-3)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Công việc' });
  const yesterday = new Date(Date.now() - 86_400_000).toISOString();
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
  await api.post('/objects', { type: 'TASK', title: 'Nộp báo cáo trễ', spaceId: sp.id, dueDate: yesterday });
  await api.post('/objects', { type: 'TASK', title: 'Việc sắp tới', spaceId: sp.id, dueDate: tomorrow });

  await signIn(page, u);
  await page.goto(`/?space=${sp.id}`, { waitUntil: 'networkidle' });
  const card = page.getByRole('region', { name: 'Việc tiếp theo' });
  await expect(card).toContainText('Quá hạn');
  await expect(card).toContainText('Nộp báo cáo trễ');

  await card.getByRole('button', { name: 'Xong «Nộp báo cáo trễ»' }).click();
  await expect(card).not.toContainText('Nộp báo cáo trễ');
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(card).toContainText('Nộp báo cáo trễ');
});

test('P84 Tổng quan: khối Học tập luôn hiện khi bật dù chưa có thẻ đến hạn (TQ-4)', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học ngoại ngữ', settings: { enableReview: true } });

  await signIn(page, u);
  await page.goto(`/?space=${sp.id}`, { waitUntil: 'networkidle' });
  const card = page.getByRole('region', { name: 'Học tập' });
  await expect(card).toContainText('Không có thẻ đến hạn');
  await expect(card).toContainText('0 bộ thẻ');
  await expect(card.getByRole('link', { name: 'Bộ thẻ →' })).toBeVisible();
});

test('P85 Đổi mật khẩu ở Cài đặt → Bảo mật: giữ phiên hiện tại và đăng nhập lại bằng mật khẩu mới (CD-1)', async ({ page, request }) => {
  const u = await newUser(request);
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.getByPlaceholder('ví dụ: demo@example.com').fill(u.email);
  await page.getByPlaceholder('Nhập mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto('/settings?tab=security', { waitUntil: 'networkidle' });
  const pwBoxes = page.getByPlaceholder('••••••••');
  await pwBoxes.nth(0).fill('Password123!');
  await pwBoxes.nth(1).fill('MatKhauMoi2026!');
  await pwBoxes.nth(2).fill('MatKhauMoi2026!');
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  await expect(page.getByText('Đã thay đổi mật khẩu thành công')).toBeVisible();
  await expect(page).toHaveURL(/\/settings/);

  const nav = page.locator('aside');
  await nav.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await nav.getByRole('region', { name: 'Tài khoản' }).getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.getByPlaceholder('ví dụ: demo@example.com').fill(u.email);
  await page.getByPlaceholder('Nhập mật khẩu...').fill('MatKhauMoi2026!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByText('Orbit').first()).toBeVisible();
});

test('P86 Tự xoá tài khoản vĩnh viễn ở Cài đặt → Bảo mật (CD-3)', async ({ page, request }) => {
  const u = await newUser(request);
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.getByPlaceholder('ví dụ: demo@example.com').fill(u.email);
  await page.getByPlaceholder('Nhập mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto('/settings?tab=security', { waitUntil: 'networkidle' });
  await page.getByLabel('Mật khẩu xác nhận xoá tài khoản').fill('Password123!');
  await page.getByLabel('Tôi hiểu sẽ mất toàn bộ dữ liệu').check();
  await page.getByRole('button', { name: 'Xoá tài khoản' }).click();
  await page.getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
  await expect(page).toHaveURL(/\/login\?deleted=1/);
  await expect(page.getByText('Tài khoản đã được xoá.')).toBeVisible();
});

test('P87 Sao chép các thẻ và dán vào bộ thẻ khác giữ đủ số thẻ kể cả mặt sau nhiều dòng (HC-4)', async ({ context, page, request }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Học tập', settings: { enableReview: true } });
  const d1 = await api.post('/objects', { type: 'DECK', title: 'Bộ nguồn', spaceId: sp.id });
  const d2 = await api.post('/objects', { type: 'DECK', title: 'Bộ đích', spaceId: sp.id });
  await api.post(`/study/decks/${d1.id}/cards`, {
    cards: [
      { front: 'HTTP là gì?', back: 'Giao thức truyền\nsiêu văn bản' },
      { front: 'DNS', back: 'Phân giải tên miền' },
      { front: 'TLS', back: 'Bảo mật lớp truyền tải' },
    ],
  });

  await signIn(page, u);
  await page.goto(`/review/decks/${d1.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sao chép các thẻ' }).click();
  await expect(page.getByText('Đã chép 3 thẻ. Dán được vào Quizlet, Anki hay bảng tính.')).toBeVisible();

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('HTTP là gì?\tGiao thức truyền siêu văn bản');

  await page.goto(`/review/decks/${d2.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Dán nhiều thẻ' }).click();
  await page.getByLabel('Các thẻ, mỗi dòng một thẻ').fill(copied);
  await page.getByRole('button', { name: 'Thêm 3 thẻ' }).click();
  await expect(page.getByText(/3 thẻ ·/)).toBeVisible();
  await expect(page.getByText('Giao thức truyền siêu văn bản')).toBeVisible();
});

test('P88 Khu Bản đồ hiện đúng số mục đã nối, chưa nối; Tổng quan bỏ thẻ Bản đồ cho gọn', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Tri thức' });
  const n1 = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú A', spaceId: sp.id });
  const n2 = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú B', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc lẻ', spaceId: sp.id });
  await api.post('/relations', { fromObjectId: n1.id, toObjectId: n2.id, relationType: 'RELATES_TO' });

  await signIn(page, u);
  await page.goto(`/?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('region', { name: 'Bản đồ' })).toHaveCount(0);

  await page.locator('aside').getByRole('link', { name: 'Bản đồ', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/map\\?space=${sp.id}`));
  await expect(page.getByRole('button', { name: 'Đã nối', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('2 ghi chú · 0 việc · 1 liên kết')).toBeVisible();
  await expect(page.getByText('· còn 1 mục chưa nối')).toBeVisible();
});

test('P89 Quản trị viên xoá tài khoản thường phải gõ đúng email, nhập lại mật khẩu của mình (QD-96) và ghi nhật ký DELETE_USER (CD-5)', async ({ page, request }) => {
  const victim = await newUser(request);
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.getByPlaceholder('ví dụ: demo@example.com').fill('admin@example.com');
  await page.getByPlaceholder('Nhập mật khẩu...').fill('Admin12345!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto('/admin', { waitUntil: 'networkidle' });
  await page.getByPlaceholder('Tìm theo tên hoặc email...').fill(victim.email);
  const row = page.locator('tr', { hasText: victim.email });
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: `Xoá tài khoản ${victim.email}` }).click();
  const confirmBtn = page.getByRole('button', { name: 'Xoá vĩnh viễn' });
  await expect(confirmBtn).toBeDisabled();
  await page.getByLabel('Xác nhận email tài khoản cần xoá').fill('sai@example.com');
  await expect(confirmBtn).toBeDisabled();
  await page.getByLabel('Xác nhận email tài khoản cần xoá').fill(victim.email);
  await expect(confirmBtn).toBeDisabled(); // QD-96: còn phải nhập lại mật khẩu của admin
  await page.getByLabel('Mật khẩu quản trị viên').fill('SaiMatKhau1!');
  await confirmBtn.click();
  await expect(page.getByText('Mật khẩu không đúng')).toBeVisible();
  await page.getByLabel('Mật khẩu quản trị viên').fill('Admin12345!');
  await expect(confirmBtn).toBeEnabled();
  await confirmBtn.click();

  await expect(page.getByText(`Đã xoá ${victim.email}`)).toBeVisible();
  await expect(row).toHaveCount(0);

  await page.getByRole('tab', { name: 'Nhật ký' }).click();
  await expect(page.getByText(`Xoá tài khoản — ${victim.email}`).first()).toBeVisible();
});

test('P90 Tìm trong Không gian (DC-1, QD-91): Ctrl+K tìm không dấu, Enter mở ghi chú, bỏ qua khi đang gõ trong trình soạn', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Giải tích', settings: { enableReview: true } });
  const note = await api.post('/objects', {
    type: 'NOTE',
    title: 'Giáo trình Giải tích',
    body: 'Nội dung ôn tập đạo hàm và tích phân.',
    spaceId: sp.id,
  });
  await api.post('/objects', { type: 'TASK', title: 'Đồ án cuối kỳ', spaceId: sp.id });

  await signIn(page, u);
  await page.goto(`/?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Tìm trong Không gian (Ctrl+K)' })).toBeVisible();

  await page.keyboard.press('Control+k');
  const box = page.getByLabel('Tìm trong Không gian', { exact: true });
  await expect(box).toBeVisible();
  await box.fill('giao trinh');

  const listbox = page.getByRole('listbox', { name: 'Kết quả tìm trong Không gian' });
  await expect(listbox.getByRole('option', { name: /Giáo trình Giải tích/ })).toBeVisible();
  await box.press('Enter');

  await expect(page).toHaveURL(new RegExp(`/notes/${note.id}`));
  const ed = page.getByRole('textbox', { name: 'Nội dung ghi chú' });
  await ed.click();
  await page.keyboard.press('Control+k');
  await expect(page.getByLabel('Tìm trong Không gian', { exact: true })).toHaveCount(0);

  // Kiểm tra trường hợp không có kết quả và nút «Tìm» trên thanh trên
  await page.getByRole('button', { name: 'Tìm trong Không gian (Ctrl+K)' }).click();
  await expect(box).toBeVisible();
  await box.fill('zzzzzz');
  await expect(page.getByText('Không tìm thấy gì cho «zzzzzz»')).toBeVisible();
});

test('P91 Tổng quan Bento không cuộn trên màn hình máy tính, thứ tự Việc → Ghi chú → Lịch, có biểu đồ hoạt động & Cài đặt Không gian chọn nhanh icon/màu', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Bento Space', settings: { enableFocus: true, enableReview: true } });
  await api.post('/objects', { type: 'TASK', title: 'Việc đã xong', spaceId: sp.id, status: 'DONE' });
  await api.post('/objects', { type: 'TASK', title: 'Việc đang mở', spaceId: sp.id });

  await signIn(page, u);
  await page.goto(`/?space=${sp.id}`, { waitUntil: 'networkidle' });

  await expect(page.getByRole('region', { name: 'Hoạt động 14 ngày' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Phân tích công việc' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Mốc' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '＋ Thêm việc' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '＋ Ghi chú mới' })).toHaveCount(0);

  // Kiểm tra đúng thứ tự Hàng 2 từ trái sang phải: Việc tiếp theo → Ghi chú → Lịch
  const taskBox = (await page.getByRole('region', { name: 'Việc tiếp theo' }).boundingBox())!;
  const noteBox = (await page.getByRole('region', { name: 'Ghi chú chính' }).boundingBox())!;
  const calBox = (await page.getByRole('region', { name: 'Lịch sắp tới' }).boundingBox())!;
  expect(taskBox.x).toBeLessThan(noteBox.x);
  expect(noteBox.x).toBeLessThan(calBox.x);

  await page.getByRole('tab', { name: 'Ghi chú', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Ghi chú', exact: true })).toHaveAttribute('aria-selected', 'true');

  const noPageScroll = await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight);
  expect(noPageScroll).toBe(true);

  await page.locator('aside').getByRole('link', { name: 'Cài đặt Không gian' }).click();
  await expect(page).toHaveURL(new RegExp(`/space-settings\\?space=${sp.id}`));
  await page.getByRole('button', { name: 'Chọn biểu tượng 🎯' }).click();
  await page.getByRole('button', { name: 'Chọn màu #10b981' }).click();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Đã lưu thay đổi')).toBeVisible();

  await page.locator('aside').getByRole('link', { name: 'Tổng quan', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('🎯');
});

test('P98 xác thực email (QD-94): Trang chủ nhắc xác thực, gửi lại phải đợi, «Để sau» ẩn nhắc; Cài đặt ghi chưa xác thực; liên kết sai báo lỗi', async ({ page, request }) => {
  const u = await newUser(request);
  expect(u.user.emailVerified).toBe(false);
  await signIn(page, u);
  await page.goto('/');

  const notice = page.getByRole('region', { name: 'Xác thực email' });
  await expect(notice).toContainText(u.email);
  await notice.getByRole('button', { name: 'Gửi lại thư' }).click();
  await expect(notice.getByRole('status')).toContainText('đợi 1 phút'); // thư vừa gửi lúc đăng ký
  await notice.getByRole('button', { name: 'Để sau' }).click();
  await expect(page.getByRole('region', { name: 'Xác thực email' })).toHaveCount(0);

  await page.goto('/settings?tab=account');
  await expect(page.getByText('Chưa xác thực', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gửi lại thư xác thực' })).toBeVisible();

  await page.goto(`/verify-email?token=${'0'.repeat(64)}`);
  await expect(page.getByText('không hợp lệ hoặc đã hết hạn')).toBeVisible();
  await expect(page).toHaveURL(/\/verify-email$/); // token đã bị bỏ khỏi thanh địa chỉ
  await expect(page.getByRole('button', { name: 'Gửi lại thư xác thực' })).toBeVisible();
});

test('P99 đăng nhập Google (QD-95): máy chủ chưa bật thì không có nút; bật thì nút Google ở Đăng ký gửi ID token lên máy chủ rồi vào app', async ({ page, request }) => {
  await page.route('**/api/v1/auth/providers', (r) => r.fulfill({ json: { google: null } }));
  await page.goto('/login');
  await expect(page.locator('form button[type="submit"]')).toBeVisible();
  await expect(page.getByTestId('google-signin')).toHaveCount(0);

  // Bật Google: thay thư viện nút Google bằng bản giả (test không gọi Google thật), máy chủ trả phiên của một người dùng thật
  const u = await newUser(request);
  let sentCredential = '';
  await page.unroute('**/api/v1/auth/providers');
  await page.route('**/api/v1/auth/providers', (r) => r.fulfill({ json: { google: { clientId: 'test.apps.googleusercontent.com' } } }));
  await page.route('https://accounts.google.com/gsi/client', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.google = { accounts: { id: {
        initialize(cfg) { window.__gsiCallback = cfg.callback; },
        renderButton(el) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Đăng ký bằng Google'; b.onclick = () => window.__gsiCallback({ credential: 'id-token-gia' }); el.appendChild(b); }
      } } };`,
    }),
  );
  await page.route('**/api/v1/auth/google', async (r) => {
    sentCredential = (r.request().postDataJSON() as { credential: string }).credential;
    await r.fulfill({ json: { message: 'Đăng nhập thành công', created: true, user: u.user, accessToken: u.token } });
  });

  await page.goto('/register');
  await page.getByRole('button', { name: 'Đăng ký bằng Google' }).click();
  await expect(page).not.toHaveURL(/\/register/, { timeout: 15000 });
  expect(sentCredential).toBe('id-token-gia');
});

test('P100 xác thực hai lớp (QD-97): bật ở Cài đặt → Bảo mật bằng mã QR + mã 6 số, nhận 10 mã khôi phục; đăng nhập phải nhập mã, mã sai báo lỗi; tắt cần mật khẩu + mã', async ({ page, request }) => {
  const u = await newUser(request);
  // Đặt phiên một lần (không dùng signIn: script đó chạy lại mỗi lần tải trang nên không đăng xuất được)
  await page.goto('/login');
  await page.evaluate(([t, usr]) => {
    localStorage.setItem('accessToken', t as string);
    localStorage.setItem('user', JSON.stringify(usr));
  }, [u.token, u.user]);

  await page.goto('/settings?tab=security');
  await page.getByRole('button', { name: 'Bật xác thực hai lớp' }).click();
  await expect(page.getByRole('img', { name: 'Mã QR để thêm tài khoản vào ứng dụng xác thực' })).toBeVisible();
  const secret = (await page.getByTestId('totp-secret').innerText()).replace(/\s/g, '');
  await page.getByLabel('Mã 6 số để bật xác thực hai lớp').fill(totpCode(secret));
  await page.getByRole('button', { name: 'Xác nhận và bật' }).click();
  const codes = page.getByRole('list', { name: 'Mã khôi phục' }).getByRole('listitem');
  await expect(codes).toHaveCount(10);
  const recovery = (await codes.first().innerText()).trim();
  await page.getByRole('button', { name: 'Tôi đã lưu, xong' }).click();
  await expect(page.getByText('Đang bật', { exact: true })).toBeVisible();

  // Đăng nhập lại: mật khẩu đúng chưa đủ, phải nhập mã
  await page.evaluate(() => localStorage.clear());
  await page.goto('/login');
  await page.getByPlaceholder('ví dụ: demo@example.com').fill(u.email);
  await page.getByPlaceholder('Nhập mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  const codeInput = page.getByLabel('Mã xác thực', { exact: true });
  await expect(codeInput).toBeVisible();
  await codeInput.fill(totpCode(secret, 5)); // mã của 2,5 phút sau: sai
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByText('Mã xác thực không đúng')).toBeVisible();
  await expect(page).toHaveURL(/\/login/); // lỗi mã không bị coi là hết phiên
  await codeInput.fill(totpCode(secret, 1)); // mã vừa bật đã dùng; mã bước kế tiếp vẫn trong cửa sổ cho phép
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 15000 });

  // Tắt: cần mật khẩu + một mã (ở đây dùng mã khôi phục)
  await page.goto('/settings?tab=security');
  await page.getByLabel('Mật khẩu để tắt xác thực hai lớp').fill('Password123!');
  await page.getByLabel('Mã để tắt xác thực hai lớp').fill(recovery);
  await page.getByRole('button', { name: 'Tắt xác thực hai lớp' }).click();
  await expect(page.getByRole('button', { name: 'Bật xác thực hai lớp' })).toBeVisible();
  const me = await (await request.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${u.token}` } })).json();
  expect(me.twoFactorEnabled).toBe(false);
});

test('P101 Ghi chú: cô lập Hoàn tác theo khu & ẩn trên trang soạn; Thùng rác riêng Ghi chú bảo toàn quan hệ & không xoá Bộ thẻ; cảnh báo ghi chú đã xoá', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const headers = { Authorization: `Bearer ${u.token}` };
  const sp = await api.post('/spaces', { name: 'Khu Ghi Chú', settings: { enableReview: true } });
  const task = await api.post('/objects', { type: 'TASK', title: 'Việc liên kết', spaceId: sp.id });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú quan hệ', body: 'Nội dung quan trọng', spaceId: sp.id });
  const mindmap = await api.post('/objects', {
    type: 'NOTE',
    title: 'Sơ đồ nhánh',
    spaceId: sp.id,
    metadata: {
      kind: 'diagram',
      diagramType: 'mindmap',
      diagramData: { rootId: 'r', nodes: { r: { id: 'r', text: 'Gốc', children: [] } } },
    },
  });
  const deck = await api.post('/objects', { type: 'DECK', title: 'Bộ thẻ trong rác', spaceId: sp.id });
  await api.post('/relations', { fromObjectId: note.id, toObjectId: task.id, relationType: 'RELATES_TO' });
  expect((await request.patch(`${API}/objects/${deck.id}/lifecycle`, { headers, data: { action: 'TRASH' } })).ok()).toBeTruthy();

  await signIn(page, u);

  // 1. Khu Ghi chú (/notes) bỏ hẳn ↶ ↷ ở SpaceTopBar; thao tác ở /tasks không lan sang
  await page.goto(`/tasks?space=${sp.id}`, { waitUntil: 'networkidle' });
  const undoBtn = page.getByRole('button', { name: 'Hoàn tác thao tác trước' });
  await expect(undoBtn).toBeDisabled();
  const taskInput = page.getByLabel('Việc mới', { exact: true });
  await taskInput.fill('Việc kiểm tra cô lập khu');
  await taskInput.press('Enter');
  await expect(undoBtn).toBeEnabled();

  await page.locator('aside').getByRole('link', { name: 'Ghi chú', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/notes\\?space=${sp.id}`));
  await expect(undoBtn).toHaveCount(0);

  // 2. Trang soạn thảo (/notes/[id]) đẩy ↶ ↷ lên thanh tiêu đề phụ phía trên cho cả Ghi chú lẫn Sơ đồ
  await page.getByRole('button', { name: /Ghi chú quan hệ/ }).click();
  await expect(page).toHaveURL(new RegExp(`/notes/${note.id}`));
  await expect(page.getByRole('button', { name: 'Hoàn tác thao tác trước' })).toHaveCount(0);
  const topHistory = page.getByRole('group', { name: 'Hoàn tác soạn thảo' });
  await expect(topHistory.getByRole('button', { name: 'Hoàn tác (Ctrl+Z)', exact: true })).toBeVisible();
  await expect(topHistory.getByRole('button', { name: 'Làm lại (Ctrl+Y)', exact: true })).toBeVisible();

  await page.goto(`/notes/${mindmap.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  await expect(topHistory.getByRole('button', { name: 'Hoàn tác (Ctrl+Z)', exact: true })).toBeVisible();

  // 3. Quay về /notes, xoá Ghi chú qua menu ⋯ trên thẻ -> badge Thùng rác = 1, ẩn quan hệ & Bản đồ
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  const noteCard = page.locator('article', { hasText: 'Ghi chú quan hệ' });
  await noteCard.getByRole('button', { name: 'Thao tác khác' }).click();
  await page.getByRole('menuitem', { name: 'Xoá ghi chú' }).click();
  await expect(noteCard).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thùng rác Ghi chú (1)' })).toBeVisible();

  // Quan hệ tạm ẩn khỏi API /relations/object/:taskId khi ghi chú đang ở Thùng rác
  const relsWhileTrashed = await api.get(`/relations/object/${task.id}`);
  expect(relsWhileTrashed.incoming.length + relsWhileTrashed.outgoing.length).toBe(0);

  // 4. Mở trực tiếp /notes/[id] đang ở Thùng rác -> hiện màn hình cảnh báo thay vì trình soạn
  await page.goto(`/notes/${note.id}?space=${sp.id}`, { waitUntil: 'networkidle' });
  const guard = page.getByRole('status', { name: 'Mục đang ở Thùng rác' });
  await expect(guard).toContainText('Ghi chú này đang ở Thùng rác');
  await expect(guard.getByRole('button', { name: /Khôi phục ngay/ })).toBeVisible();
  await expect(guard.getByRole('button', { name: /Xoá vĩnh viễn/ })).toBeVisible();

  // 5. Mở Thùng rác riêng ở /notes -> không hiện Bộ thẻ, Khôi phục nối lại quan hệ với Việc
  await page.goto(`/notes?space=${sp.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Thùng rác Ghi chú (1)' }).click();
  const dlg = page.getByRole('dialog', { name: 'Thùng rác Ghi chú' });
  await expect(dlg).toContainText('Ghi chú quan hệ');
  await expect(dlg).not.toContainText('Bộ thẻ trong rác');
  await dlg.getByRole('button', { name: /Khôi phục/ }).click();
  await expect(dlg).toContainText('Thùng rác Ghi chú trống');
  await dlg.getByRole('button', { name: 'Xong', exact: true }).click();
  await expect(page.getByRole('button', { name: /Ghi chú quan hệ/ })).toBeVisible();

  await expect.poll(async () => {
    const r = await api.get(`/relations/object/${task.id}`);
    return r.incoming.length + r.outgoing.length;
  }).toBe(1);

  // 6. Xoá Sơ đồ tư duy -> nhãn đúng «Sơ đồ tư duy»; Dọn sạch Thùng rác Ghi chú không xoá Bộ thẻ đã xoá
  const mapCard = page.locator('article', { hasText: 'Sơ đồ nhánh' });
  await mapCard.getByRole('button', { name: 'Thao tác khác' }).click();
  await page.getByRole('menuitem', { name: 'Xoá sơ đồ' }).click();
  await expect(mapCard).toHaveCount(0);

  await page.getByRole('button', { name: 'Thùng rác Ghi chú (1)' }).click();
  await expect(dlg).toContainText('Sơ đồ nhánh');
  await expect(dlg).toContainText('Sơ đồ tư duy');
  await dlg.getByRole('button', { name: /Dọn sạch Thùng rác Ghi chú/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Dọn sạch', exact: true }).click();
  await expect(dlg).toContainText('Thùng rác Ghi chú trống');
  await dlg.getByRole('button', { name: 'Xong', exact: true }).click();

  // Kiểm tra Sơ đồ đã bị xoá hẳn nhưng Bộ thẻ trong Thùng rác Không gian vẫn còn nguyên
  const mindmapRes = await request.get(`${API}/objects/${mindmap.id}`, { headers });
  expect(mindmapRes.status()).toBe(404);
  await page.goto(`/space-settings?space=${sp.id}&tab=trash`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('list', { name: 'Đã xoá trong Khu Ghi Chú' })).toContainText('Bộ thẻ trong rác');
});

