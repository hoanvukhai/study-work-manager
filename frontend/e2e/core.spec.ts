import { test, expect } from '@playwright/test';
import { client, newUser, signIn } from './helpers';

test('P1 đăng ký bằng giao diện rồi vào Tổng quan', async ({ page }) => {
  const email = `pw-reg-${Date.now()}@test.local`;
  await page.goto('/register');
  await page.getByPlaceholder('ví dụ: Nguyễn Văn An').fill('Người Đăng Ký');
  await page.getByPlaceholder('ví dụ: user@example.com').fill(email);
  await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill('Password123!');
  await page.getByPlaceholder('Nhập lại mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/register/);
  await expect(page.getByText('Tri Hành').first()).toBeVisible();
});

test('P2 Tổng quan chỉ có việc, lịch và thẻ cần ôn; không còn khối đúc kết hay cần học', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Cấu hình Docker', status: 'DONE' });
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker', description: 'Image là gì? :: Khuôn chỉ đọc' });
  await api.post(`/study/notes/${note.id}/sync-cards`);
  await signIn(page, u);
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Ôn tập' })).toBeVisible();
  for (const name of ['Chờ đúc kết', 'Cần học', 'Đang áp dụng']) {
    await expect(page.getByRole('region', { name })).toHaveCount(0);
  }
  await expect(page.getByText(/Xem Đúc kết/)).toHaveCount(0);
});

test('P3 ghi chú: ＋ Thêm thẻ ghi dòng «Hỏi :: Đáp» vào ghi chú và tạo thẻ ôn', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', description: 'Image là khuôn.' });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  await page.getByRole('button', { name: '＋ Thêm thẻ' }).click();
  await page.getByLabel('Mặt trước của thẻ').fill('Container là gì?');
  await page.getByLabel('Mặt sau của thẻ').fill('Bản đang chạy của image');
  await page.getByRole('button', { name: 'Thêm thẻ', exact: true }).click();
  await expect(page.getByText('Container là gì?').first()).toBeVisible();
  const saved = await api.get(`/objects/${note.id}`);
  expect(saved.description).toContain('## Ghi nhớ');
  expect(saved.description).toContain('Container là gì? :: Bản đang chạy của image');
  const cards = await api.get(`/study/notes/${note.id}/cards`);
  expect(cards).toHaveLength(1);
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

test('P5 bản đồ ghi chú: vẽ các liên kết, không còn nút lọc vòng Tri–Hành', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const a = await api.post('/objects', { type: 'NOTE', title: 'Gốc kiến thức', description: 'Một đoạn.' });
  const b = await api.post('/objects', { type: 'TASK', title: 'Việc liên quan' });
  await api.post('/relations', { fromObjectId: b.id, toObjectId: a.id, relationType: 'RELATES_TO' });
  await signIn(page, u);
  await page.goto('/notes?view=map');
  await expect(page.getByText(/Chỉ vòng Tri–Hành/)).toHaveCount(0);
  await expect.poll(() => page.locator('svg circle').count()).toBeGreaterThanOrEqual(2);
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

test('P7 lời mời hiện ở Tổng quan → chấp nhận → vào Không gian chung, thấy mục của chủ', async ({ page, request }) => {
  const owner = await newUser(request);
  const guest = await newUser(request);
  const a = client(request, owner);
  const space = await a.post('/spaces', { name: 'Đồ án nhóm' });
  await a.post('/objects', { type: 'TASK', title: 'Viết chương 3', spaceId: space.id });
  await a.post(`/spaces/${space.id}/invites`, { email: guest.email, role: 'EDITOR' });

  await signIn(page, guest);
  await page.goto('/');
  const card = page.getByRole('region', { name: 'Lời mời tham gia' });
  await expect(card).toContainText('Đồ án nhóm');
  await card.getByRole('button', { name: 'Chấp nhận' }).click();
  await expect(page).toHaveURL(new RegExp(`space=${space.id}`));
  await expect(page.getByText('Viết chương 3').first()).toBeVisible();
  await expect(page.getByText(/^Chung/)).toBeVisible();
});

test('P8 bình luận trong mục của Không gian chung; chủ thấy bình luận', async ({ page, request }) => {
  const owner = await newUser(request);
  const guest = await newUser(request);
  const a = client(request, owner);
  const space = await a.post('/spaces', { name: 'Nhóm' });
  const task = await a.post('/objects', { type: 'TASK', title: 'Làm slide', spaceId: space.id });
  const inv = await a.post(`/spaces/${space.id}/invites`, { email: guest.email, role: 'EDITOR' });
  const g = client(request, guest);
  await g.post('/invites/accept', { token: inv.url.split('/invites/')[1] });

  await signIn(page, guest);
  await page.goto(`/?open=${task.id}`);
  const box = page.getByRole('region', { name: 'Bình luận' });
  await box.getByLabel('Viết bình luận').fill('Mình lo phần mở đầu');
  await box.getByRole('button', { name: 'Gửi' }).click();
  await expect(box).toContainText('Mình lo phần mở đầu');

  const comments = await a.get(`/objects/${task.id}/comments`);
  expect(comments).toHaveLength(1);
});

test('P9 người chỉ xem: không có nút Thêm mục, có biểu ngữ chỉ xem ở khung chi tiết', async ({ page, request }) => {
  const owner = await newUser(request);
  const viewer = await newUser(request);
  const a = client(request, owner);
  const space = await a.post('/spaces', { name: 'Chỉ xem' });
  const task = await a.post('/objects', { type: 'TASK', title: 'Việc của chủ', spaceId: space.id });
  const inv = await a.post(`/spaces/${space.id}/invites`, { email: viewer.email, role: 'VIEWER' });
  await client(request, viewer).post('/invites/accept', { token: inv.url.split('/invites/')[1] });

  await signIn(page, viewer);
  await page.goto(`/spaces/${space.id}`);
  await expect(page.getByText('Việc của chủ').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Thêm mục mới/ })).toHaveCount(0);
  await page.goto(`/?open=${task.id}`);
  await expect(page.getByText(/Bạn chỉ có quyền xem mục này/)).toBeVisible();
});

test('P10 thanh bên: một Sidebar duy nhất, menu chia hai nhóm Làm / Học, luôn có mục Không gian; không có Rail, ScopeBar', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await signIn(page, u);
  await page.goto('/');
  const nav = page.locator('aside');
  await expect(nav.getByRole('button', { name: 'Chọn Không gian', exact: true })).toBeVisible();
  // thanh phải: các thứ của riêng người dùng
  const rail = page.getByRole('toolbar', { name: 'Công cụ cá nhân' });
  await expect(rail.getByRole('button', { name: 'Tìm kiếm' })).toBeVisible();
  await expect(rail.getByRole('button', { name: /^Thông báo/ })).toBeVisible();
  await expect(rail.getByRole('button', { name: 'Menu tài khoản' })).toBeVisible();
  await expect(rail.getByRole('button', { name: 'Đổi giao diện sáng tối' })).toBeVisible();
  for (const name of ['Tập trung', 'Cài đặt']) await expect(rail.getByRole('link', { name, exact: true })).toBeVisible();
  // menu trái: chỉ còn chỗ để đi tới
  for (const name of ['Hôm nay', 'Không gian', 'Việc', 'Lịch', 'Ghi chú', 'Báo cáo tuần']) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  }
  for (const name of ['Tập trung', 'Cài đặt']) await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0);
  // hai nhóm Làm / Học luôn mở (không thu/mở), đã gỡ Đúc kết và Cần học
  await expect(nav.getByRole('group', { name: 'Làm' }).or(nav.getByLabel('Làm'))).toBeVisible();
  await expect(nav.getByLabel('Học')).toBeVisible();
  for (const name of ['Đúc kết', 'Cần học']) await expect(nav.getByRole('link', { name })).toHaveCount(0);
  await expect(nav.getByRole('button', { name: /^(Công việc|Học tập)$/ })).toHaveCount(0);
  await expect(page.getByRole('complementary', { name: 'Tài khoản và công cụ' })).toHaveCount(0);
  await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toHaveCount(0);
  // cụm trường học đã gỡ
  for (const name of ['Học hôm nay', 'Môn học', 'Thời khoá biểu', 'Điểm', 'Bảng Kanban', 'Hộp nhận']) {
    await expect(nav.getByRole('link', { name })).toHaveCount(0);
  }
  // vào trong một Không gian thì mục «Không gian» vẫn còn
  const s = await api.post('/spaces', { name: 'Đồ án' });
  await page.goto(`/?space=${s.id}`, { waitUntil: 'networkidle' });
  await expect(nav.getByRole('link', { name: 'Tổng quan' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Không gian' })).toBeVisible();
});

test('P11 ＋ Thêm: gõ câu thường → tự điền hạn, ưu tiên → việc hiện trong trang Việc', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/tasks');
  await page.getByRole('button', { name: '＋ Thêm việc' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Nội dung cần thêm').fill('Nộp chương 2 thứ 6 17h !cao ~90p');
  await expect(dlg.getByText(/Tiêu đề sẽ là/)).toBeVisible();
  await expect(dlg.getByLabel('Hạn')).toHaveValue(/^\d{2}\/\d{2}\/\d{4} 17:00$/);
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(dlg).toBeHidden();
  await expect(page.getByText('Nộp chương 2').first()).toBeVisible();
});

test('P12 phím C mở hộp Thêm; tạo Ghi chú thì chuyển sang trang ghi chú riêng', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/notes', { waitUntil: 'networkidle' });
  await page.keyboard.press('c');
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: /Ghi chú/ }).click();
  await dlg.getByLabel('Nội dung cần thêm').fill('Ghi chú thử');
  await dlg.getByRole('button', { name: /^Thêm/ }).click();
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
  await expect(page.getByLabel('Tiêu đề')).toHaveValue('Ghi chú thử');
});

test('P13 trang ghi chú: tự lưu nội dung', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const note = await api.post('/objects', { type: 'NOTE', title: 'Docker cơ bản', description: '' });
  await signIn(page, u);
  await page.goto(`/notes/${note.id}`);
  await page.getByRole('tab', { name: 'Soạn' }).click();
  await page.locator('textarea').first().fill('Image là khuôn.\n\n## Ghi nhớ\nImage là gì? :: Khuôn chỉ đọc');
  await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  const saved = await api.get(`/objects/${note.id}`);
  expect(saved.description).toContain('Image là khuôn');
});

test('P14 trang Việc đổi cách xem bằng tab: Danh sách / Bảng; Lịch là trang riêng; Ghi chú: Thẻ / Bản đồ; Báo cáo tuần là trang riêng', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  await api.post('/objects', { type: 'TASK', title: 'Việc A', dueDate: new Date(Date.now() + 86400000).toISOString() });
  await signIn(page, u);
  await page.goto('/tasks');
  await expect(page.getByText('Việc A').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Bảng' }).click();
  await expect(page).toHaveURL(/view=board/);
  await expect(page.getByText('Cần làm').first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Từ việc học' })).toHaveCount(0);
  await page.goto('/calendar');
  await expect(page.getByRole('heading', { name: 'Lịch' }).first()).toBeVisible();
  await page.goto('/notes?view=map');
  await expect(page.getByText(/Ẩn mục chưa có liên kết/)).toBeVisible();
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

test('P16 chuông thông báo trên Sidebar mở danh sách không tràn; chi tiết việc không làm tối trang', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const task = await api.post('/objects', { type: 'TASK', title: 'Việc mở khung' });
  await api.post('/objects', { type: 'TASK', title: 'Việc thứ hai' });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await page.getByRole('toolbar', { name: 'Công cụ cá nhân' }).getByRole('button', { name: /^Thông báo/ }).click();
  const box = page.getByRole('dialog', { name: 'Danh sách thông báo' });
  await expect(box).toBeVisible();
  const r = await box.boundingBox();
  expect(r && r.x >= 0 && r.x + r.width <= (page.viewportSize()?.width ?? 1280)).toBeTruthy();
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  // chi tiết việc: không có lớp phủ, vẫn bấm được việc khác
  await page.getByText('Việc mở khung').first().click();
  await expect(page.locator('body.dock-open')).toHaveCount(1);
  await page.getByText('Việc thứ hai').first().click();
  await expect(page.getByRole('textbox', { name: 'Tiêu đề' }).or(page.locator('input[value="Việc thứ hai"]')).first()).toBeVisible();
  void task;
});

test('P17 trang Việc có khung lọc: tìm, theo Không gian, chưa xếp', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const sp = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'TASK', title: 'Việc trong đồ án', spaceId: sp.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc lẻ chưa xếp' });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc lẻ chưa xếp').first()).toBeVisible();
  await page.getByLabel('Phạm vi').selectOption('unassigned');
  await expect(page.getByText('Việc lẻ chưa xếp').first()).toBeVisible();
  await expect(page.getByText('Việc trong đồ án')).toHaveCount(0);
  await page.getByLabel('Phạm vi').selectOption('all');
  await page.getByLabel('Tìm việc').fill('đồ án');
  await expect(page.getByText('Việc trong đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc lẻ chưa xếp')).toHaveCount(0);
});

test('P18 ô chọn Không gian: ở nguyên trang, danh sách đổi theo, bỏ chọn thì về Tất cả; tải lại vẫn giữ', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const a = await api.post('/spaces', { name: 'Đồ án' });
  const b = await api.post('/spaces', { name: 'Freelance' });
  await api.post('/objects', { type: 'TASK', title: 'Việc của đồ án', spaceId: a.id });
  await api.post('/objects', { type: 'TASK', title: 'Việc của freelance', spaceId: b.id });
  await signIn(page, u);
  await page.goto('/tasks', { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc của đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc của freelance').first()).toBeVisible();

  await page.getByRole('button', { name: 'Chọn Không gian', exact: true }).click();
  await page.getByRole('option', { name: /Đồ án/ }).click();
  await expect(page).toHaveURL(/\/tasks\?.*space=/);
  await expect(page.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('Đồ án');
  await expect(page.getByText('Việc của đồ án').first()).toBeVisible();
  await expect(page.getByText('Việc của freelance')).toHaveCount(0);

  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('Đồ án');
  await expect(page.getByText('Việc của freelance')).toHaveCount(0);

  await page.getByRole('button', { name: 'Chọn Không gian', exact: true }).click();
  await page.getByRole('option', { name: 'Tất cả' }).click();
  await expect(page.getByText('Việc của freelance').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chọn Không gian', exact: true })).toContainText('Tất cả');
});

test('P19 bật tắt chức năng: menu đổi ngay; tắt rồi bật lại dữ liệu còn nguyên', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Dự án X' });
  await api.post('/objects', { type: 'TASK', title: 'Mốc đầu', kind: 'MILESTONE', spaceId: s.id });
  await signIn(page, u);
  await page.goto(`/tools?space=${s.id}`, { waitUntil: 'networkidle' });
  const nav = page.locator('aside');
  await expect(nav.getByRole('link', { name: 'Mốc' })).toHaveCount(0);
  await page.getByRole('switch', { name: 'Mốc' }).click();
  await expect(page.getByRole('switch', { name: 'Mốc' })).toBeChecked();
  await expect(nav.getByRole('link', { name: 'Mốc' })).toBeVisible();
  await nav.getByRole('link', { name: 'Mốc' }).click();
  await expect(page.getByText('Mốc đầu').first()).toBeVisible();
  await page.goto(`/tools?space=${s.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('switch', { name: 'Mốc' }).click();
  await expect(page.getByRole('switch', { name: 'Mốc' })).not.toBeChecked();
  await expect(nav.getByRole('link', { name: 'Mốc' })).toHaveCount(0);
  await page.getByRole('switch', { name: 'Mốc' }).click();
  await expect(page.getByRole('switch', { name: 'Mốc' })).toBeChecked();
  await nav.getByRole('link', { name: 'Mốc' }).click();
  await expect(page.getByText('Mốc đầu').first()).toBeVisible();
});

test('P20 mẫu Không gian điền sẵn công cụ; tắt «Lịch» ngay lúc tạo thì trong Không gian không có mục Lịch', async ({ page, request }) => {
  const u = await newUser(request);
  await signIn(page, u);
  await page.goto('/spaces', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '＋ Tạo Không gian' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Lịch').uncheck();
  await dlg.getByLabel('Mốc').check();
  await dlg.getByPlaceholder(/Đồ án tốt nghiệp/).fill('Dự án nhỏ');
  await dlg.getByRole('button', { name: 'Tạo Không gian' }).click();
  await expect(page).toHaveURL(/space=/);
  const nav = page.locator('aside');
  await expect(nav.getByRole('link', { name: 'Tổng quan' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Lịch' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Mốc' })).toBeVisible();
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
  await signIn(page, u);
  for (const [from, to] of [['/study', /\/review/], ['/learning', /\/tasks/], ['/timetable', /\/calendar/], ['/courses', /\/$|\/\?/], ['/grades', /\/$|\/\?/]] as const) {
    await page.goto(from, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(to);
  }
});

test('P23 Học và làm tách riêng: Ghi chú/Ôn tập/Tập trung ở nhóm Học, Việc/Lịch/Mốc ở nhóm Làm; /focus có đồng hồ', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Đồ án' });
  await api.post('/objects', { type: 'TASK', title: 'Viết module Space', spaceId: s.id });
  await signIn(page, u);
  await page.goto(`/tasks?space=${s.id}`, { waitUntil: 'networkidle' });
  const nav = page.locator('aside');
  await expect(nav.getByLabel('Làm').getByRole('link', { name: 'Việc' })).toBeVisible();
  await expect(nav.getByLabel('Học').getByRole('link', { name: 'Ghi chú' })).toBeVisible();
  await expect(page.getByText('đang chờ việc khác')).toHaveCount(0);
  await page.getByRole('toolbar', { name: 'Công cụ cá nhân' }).getByRole('link', { name: 'Tập trung' }).click();
  await expect(page).toHaveURL(/\/focus/);
  await expect(page.getByRole('heading', { name: 'Tập trung' }).first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Đồng hồ tập trung' })).toBeVisible();
});

test('P24 thành viên không gian chung thấy mục của chủ ở Bảng', async ({ page, request }) => {
  const owner = await newUser(request);
  const guest = await newUser(request);
  const a = client(request, owner);
  const s = await a.post('/spaces', { name: 'Nhóm' });
  await a.post('/objects', { type: 'TASK', title: 'Việc của chủ', spaceId: s.id });
  const inv = await a.post(`/spaces/${s.id}/invites`, { email: guest.email, role: 'EDITOR' });
  const g = client(request, guest);
  await g.post('/invites/accept', { token: String(inv.url).split('/invites/')[1] });
  await signIn(page, guest);
  await page.goto(`/tasks?space=${s.id}&view=board`, { waitUntil: 'networkidle' });
  await expect(page.getByText('Việc của chủ').first()).toBeVisible();
});

test('P25 thanh công cụ của Không gian: bật/tắt chip đổi menu ngay; chỉ hiện khi đã chọn Không gian', async ({ page, request }) => {
  const u = await newUser(request);
  const api = client(request, u);
  const s = await api.post('/spaces', { name: 'Dự án Y' });
  await signIn(page, u);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('toolbar', { name: /^Công cụ của/ })).toHaveCount(0);
  await page.goto(`/tasks?space=${s.id}`, { waitUntil: 'networkidle' });
  const bar = page.getByRole('toolbar', { name: 'Công cụ của Dự án Y' });
  await expect(bar).toBeVisible();
  const nav = page.locator('aside');
  await expect(nav.getByRole('link', { name: 'Mốc', exact: true })).toHaveCount(0);
  await bar.getByRole('button', { name: 'Mốc' }).click();
  await expect(bar.getByRole('button', { name: 'Mốc' })).toHaveAttribute('aria-pressed', 'true');
  await expect(nav.getByRole('link', { name: 'Mốc', exact: true })).toBeVisible();
  await bar.getByRole('button', { name: 'Mốc' }).click();
  await expect(nav.getByRole('link', { name: 'Mốc', exact: true })).toHaveCount(0);
});
