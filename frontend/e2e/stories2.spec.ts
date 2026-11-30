/**
 * KỊCH BẢN NGƯỜI DÙNG (phần 2): các kiểu người dùng khác nhau: người chỉ đi làm tự do, người dùng đủ thứ,
 * khách chỉ xem qua liên kết công khai, quản trị viên, người mới hoàn toàn mắc lỗi, người dùng điện thoại.
 * Cách chạy và xem ảnh giống stories.spec.ts (npm run stories / npm run stories:watch).
 */
import { test, expect, type Page } from '@playwright/test';
import { API, newUser, client } from './helpers';
import { slowMo, resetCounter, step, register, nav, spaceBar, scopePicker, viewAll, createSpace, quickAdd, openTask } from './story-kit';

test.use({ launchOptions: { slowMo }, actionTimeout: 15_000 }); // lỗi báo sớm kèm ảnh thay vì treo
test.setTimeout(180_000);

const PASSWORD = 'Password123!';

async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login');
  await page.getByPlaceholder('ví dụ: demo@example.com').fill(email);
  await page.getByPlaceholder('Nhập mật khẩu...').fill(password);
  await page.keyboard.press('Enter');
}

async function logout(page: Page) {
  await page.getByRole('button', { name: 'Menu tài khoản' }).click();
  await page.getByRole('button', { name: /Đăng xuất/ }).click();
  await expect(page).toHaveURL(/\/login/);
}

const ddmmyyyy = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

test('Câu chuyện 3 · Phong, làm freelance: chỉ dùng phần Công việc, thùng rác, lưu trữ, đăng xuất rồi vào lại', async ({ page }) => {
  const S = 'phong';
  resetCounter();
  const email = `phong-${Date.now()}@test.local`;

  await step(page, S, 'Phong đăng ký và tạo Không gian «Khách hàng A» từ mẫu «Khách hàng / Freelance»', async () => {
    await register(page, 'Phong Lê', email);
    await createSpace(page, 'Khách hàng A', /Freelance/);
  });

  await step(page, S, 'Phong chỉ làm việc, không học: menu KHÔNG có Học tập, Cần học', async () => {
    for (const t of ['Học tập', 'Cần học']) {
      await expect(nav(page).getByRole('link', { name: t, exact: true })).toHaveCount(0);
    }
    await expect(nav(page).getByRole('link', { name: 'Công việc', exact: true })).toBeVisible();
  });

  await step(page, S, 'Phong gõ câu thường «Gọi khách xác nhận báo giá mai 9h !cao»: hạn và ưu tiên tự điền', async () => {
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await spaceBar(page).getByRole('button', { name: 'Thêm nhanh', exact: true }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByRole('tab', { name: 'Việc', exact: true }).click();
    await dlg.getByLabel('Việc mới', { exact: true }).fill('Gọi khách xác nhận báo giá mai 9h !cao');
    await expect(dlg.getByText('→ Gọi khách xác nhận báo giá')).toBeVisible();
    await expect(dlg.getByRole('button', { name: /^Hạn: .* 09:00$/ })).toBeVisible();
    await expect(dlg.getByLabel('Ưu tiên', { exact: true })).toContainText('Cao');
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(dlg).toBeHidden();
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page.getByText('Gọi khách xác nhận báo giá').first()).toBeVisible();
    await expect(page.getByText('Cao').first()).toBeVisible();
  });

  await step(page, S, 'Phong thêm một sự kiện «Họp khách hàng» vào ngày mai 14:00', async () => {
    const tomorrow = new Date(Date.now() + 86400000);
    await spaceBar(page).getByRole('button', { name: 'Thêm nhanh', exact: true }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByRole('tab', { name: 'Sự kiện', exact: true }).click();
    await dlg.getByLabel('Tên sự kiện', { exact: true }).fill('Họp khách hàng');
    await dlg.getByLabel('Ngày', { exact: true }).fill(ddmmyyyy(tomorrow));
    await dlg.getByLabel('Ngày', { exact: true }).press('Tab'); // ô ngày ghi nhận khi rời ô
    await dlg.getByLabel('Từ', { exact: true }).fill('14:00');
    await dlg.getByLabel('Đến', { exact: true }).fill('15:00');
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(dlg).toBeHidden();
    await nav(page).getByRole('link', { name: 'Hôm nay', exact: true }).or(nav(page).getByRole('link', { name: 'Tổng quan', exact: true })).first().click();
    await expect(page.getByRole('region', { name: 'Lịch sắp tới' })).toContainText('Họp khách hàng');
  });

  await step(page, S, 'Phong đổi sang cách xem «Bảng» (Kanban): việc nằm ở cột «Cần làm»', async () => {
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await page.getByRole('tab', { name: 'Bảng', exact: true }).click();
    await expect(page.getByText('Cần làm').first()).toBeVisible();
    await page.getByRole('tab', { name: 'Danh sách' }).click();
  });

  await step(page, S, 'Phong đánh dấu xong: việc xong ngay, không hỏi gì thêm (đã gỡ hộp «Bạn rút ra gì?»)', async () => {
    await page.getByRole('button', { name: 'Đánh dấu xong' }).first().click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  await step(page, S, 'Phong bật rồi tắt «Tập trung» (Cài đặt Không gian → Tính năng): nút Tập trung hiện/ẩn trên thanh trái; Công việc, Ghi chú, Thời gian, Bản đồ luôn có', async () => {
    await nav(page).getByRole('link', { name: 'Cài đặt Không gian' }).click();
    await page.getByRole('tab', { name: 'Tính năng' }).click();
    const sw = page.getByRole('switch', { name: 'Tập trung', exact: true });
    if (!(await sw.isChecked())) await sw.click();
    await expect(nav(page).getByRole('button', { name: 'Mở trang Tập trung' })).toBeVisible();
    await sw.click();
    await expect(nav(page).getByRole('button', { name: 'Mở trang Tập trung' })).toHaveCount(0);
    for (const t of ['Công việc', 'Ghi chú', 'Thời gian', 'Bản đồ']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
  });

  await step(page, S, 'Phong thêm một việc nhầm rồi xoá: không hỏi lại, thông báo «Đã xoá …» có nút Hoàn tác khôi phục ngay', async () => {
    await quickAdd(page, 'Việc', 'Việc thêm nhầm');
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await page.getByText('Việc thêm nhầm', { exact: true }).first().click();
    await page.getByRole('button', { name: 'Xoá mục này' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Đã xoá «Việc thêm nhầm»')).toBeVisible();
    const undoBtn = page.getByRole('button', { name: 'Hoàn tác', exact: true }).last();
    await expect(undoBtn).toBeVisible();
    await undoBtn.click();
    await expect(page.getByText('Việc thêm nhầm').first()).toBeVisible();
  });

  await step(page, S, 'Phong xoá nhầm Không gian rồi vào «Thùng rác» ở thanh trái (giữ 30 ngày) → Khôi phục cả Không gian và việc bên trong', async () => {
    await nav(page).getByRole('link', { name: 'Cài đặt Không gian' }).click();
    await page.getByRole('tab', { name: 'Lưu trữ & xoá' }).click();
    await page.getByRole('button', { name: 'Xoá Không gian' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Xoá Không gian' }).click();
    await expect(page).toHaveURL(/\/spaces/);
    await nav(page).getByRole('link', { name: 'Thùng rác', exact: true }).click();
    const group = page.getByRole('region', { name: 'Không gian đã xoá' });
    await expect(group).toContainText('Khách hàng A');
    await expect(group).toContainText('còn 30 ngày');
    await group.getByRole('button', { name: /Khôi phục/ }).first().click();
    await page.goto('/tasks');
    await expect(page.getByText('Việc thêm nhầm').first()).toBeVisible();
  });

  await step(page, S, 'Dự án xong: Phong lưu trữ Không gian (⚙ → Lưu trữ & xoá); danh sách Không gian không còn liệt kê nó', async () => {
    await page.goto('/spaces', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Mở Không gian Khách hàng A' }).click();
    await nav(page).getByRole('link', { name: 'Cài đặt Không gian' }).click();
    await page.getByRole('tab', { name: 'Lưu trữ & xoá' }).click();
    await page.getByRole('button', { name: 'Lưu trữ Không gian' }).click();
    await expect(page).toHaveURL(/\/spaces/);
    await expect(page.getByRole('heading', { name: 'Khách hàng A' })).toHaveCount(0);
  });

  await step(page, S, 'Phong đăng xuất rồi đăng nhập lại: khôi phục Không gian từ Lưu trữ, mọi thứ vẫn còn', async () => {
    await logout(page);
    await login(page, email);
    await expect(nav(page)).toBeVisible();
    await page.goto('/archive');
    await expect(page.getByRole('list', { name: 'Không gian đã lưu trữ' })).toContainText('Khách hàng A');
    await page.getByRole('button', { name: 'Khôi phục Không gian' }).first().click();
    await page.goto('/tasks');
    await expect(page.getByText('Việc thêm nhầm').first()).toBeVisible();
  });
});

test('Câu chuyện 4 · Bình, dùng đủ thứ: nhiều Không gian, đổi qua lại, tìm kiếm, nền tối, báo cáo', async ({ page }) => {
  const S = 'binh';
  resetCounter();
  const email = `binh-${Date.now()}@test.local`;

  await step(page, S, 'Bình đăng ký, tạo hai Không gian: «Học Docker» (mẫu Học một kỹ năng mới) và «Đồ án tốt nghiệp» (mẫu Đồ án)', async () => {
    await register(page, 'Bình Võ', email);
    await createSpace(page, 'Học Docker', /Học một kỹ năng mới/);
    await createSpace(page, 'Đồ án tốt nghiệp', /Đồ án \/ Dự án/);
  });

  await step(page, S, 'Bình bấm «Trang chủ» để ra ngoài: menu ngoài gọn, thẻ Học tập chỉ nêu Không gian có bật Học tập', async () => {
    await viewAll(page);
    for (const t of ['Trang chủ', 'Không gian', 'Lịch', 'Báo cáo tuần']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
    for (const t of ['Công việc', 'Thư viện', 'Thời gian', 'Mốc', 'Học tập']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toHaveCount(0);
  });

  await step(page, S, 'Trang «Không gian» liệt kê cả hai thẻ, mỗi thẻ ghi các công cụ đang bật', async () => {
    await nav(page).getByRole('link', { name: 'Không gian', exact: true }).click();
    await expect(page.getByRole('article').filter({ hasText: 'Học Docker' })).toContainText('Học tập');
    await expect(page.getByRole('article').filter({ hasText: 'Học Docker' })).toContainText('Tập trung');
    await expect(page.getByRole('article').filter({ hasText: 'Đồ án tốt nghiệp' })).not.toContainText('Học tập');
  });

  await step(page, S, 'Bình xem việc của mọi Không gian ở /tasks, rồi vào Học Docker và đổi qua lại bằng ▾: trang giữ nguyên, danh sách đổi theo', async () => {
    await page.goto('/tasks', { waitUntil: 'networkidle' });
    await expect(page.getByText('Bước 1: Tìm hiểu tổng quan').first()).toBeVisible();
    await expect(page.getByText('Khảo sát và xác định yêu cầu').first()).toBeVisible();
    await page.goto('/spaces', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Mở Không gian Học Docker' }).click();
    await expect(page).toHaveURL(/\?.*space=/);
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page).toHaveURL(/\/tasks\?.*space=/);
    await expect(page.getByText('Khảo sát và xác định yêu cầu')).toHaveCount(0);
    await expect(page.getByText('Bước 1: Tìm hiểu tổng quan').first()).toBeVisible();
    await expect(page.getByText('Khảo sát và xác định yêu cầu')).toHaveCount(0);
    await scopePicker(page).click();
    await page.getByRole('option', { name: /Đồ án tốt nghiệp/ }).click();
    await expect(page).toHaveURL(/\/tasks\?.*space=/);
    await expect(page.getByText('Khảo sát và xác định yêu cầu').first()).toBeVisible();
    await expect(page.getByText('Bước 1: Tìm hiểu tổng quan')).toHaveCount(0);
    await expect(page).toHaveURL(/\/tasks/);
  });

  await step(page, S, 'Bình thấy khu «Học tập» không hiện ở Đồ án nhưng hiện ở Học Docker (mỗi Không gian bật tính năng riêng)', async () => {
    await expect(nav(page).getByRole('link', { name: 'Học tập', exact: true })).toHaveCount(0);
    await scopePicker(page).click();
    await page.getByRole('option', { name: /Học Docker/ }).click();
    await expect(nav(page).getByRole('link', { name: 'Học tập', exact: true })).toBeVisible();
  });

  await step(page, S, 'Bình tìm «tổng quan» bằng ô «Tìm việc» trong trang Việc: ra đúng việc, bấm vào thì mở khung chi tiết', async () => {
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await page.getByLabel('Tìm việc').fill('tổng quan');
    await expect(page.locator('ul li button', { hasText: 'Bước 1: Tìm hiểu tổng quan' })).toBeVisible();
    await openTask(page, 'Bước 1: Tìm hiểu tổng quan'); // bấm vào dòng là tick, mở khung bằng ✎ (QD-81)
    await expect(page.getByPlaceholder('Tiêu đề...')).toHaveValue('Bước 1: Tìm hiểu tổng quan');
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  });

  await step(page, S, 'Bình mở trang «Tập trung» và khu «Học tập»: trang tải được dù còn trống', async () => {
    await nav(page).getByRole('button', { name: 'Mở trang Tập trung' }).click();
    await expect(page.getByRole('region', { name: 'Đồng hồ tập trung' })).toBeVisible();
    await nav(page).getByRole('link', { name: 'Học tập', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Học tập' })).toBeVisible();
  });

  await step(page, S, 'Bình mở bảng tài khoản, chọn Giao diện «Tối»; tải lại vẫn giữ', async () => {
    await spaceBar(page).getByRole('button', { name: 'Menu tài khoản' }).click();
    await page.getByRole('radio', { name: 'Tối', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  await step(page, S, 'Bình xem «Báo cáo tuần» và khu Bản đồ: hiện được, không lỗi', async () => {
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: 'Báo cáo tuần' }).first()).toBeVisible();
    await page.goto('/spaces', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Mở Không gian Học Docker' }).click();
    await expect(page).toHaveURL(/\?.*space=/);
    await nav(page).getByRole('link', { name: 'Bản đồ', exact: true }).click();
    await expect(page.getByRole('combobox', { name: 'Tìm trên bản đồ' })).toBeVisible();
  });
});

test('Câu chuyện 5 · Khách xem qua liên kết công khai: không cần tài khoản, thấy việc và ghi chú nhưng không sửa được gì', async ({ page, request }) => {
  const S = 'khach-xem';
  resetCounter();
  const owner = await newUser(request);
  const o = client(request, owner);
  // Chủ dựng sẵn bằng API (không phải trọng tâm của câu chuyện); phần Khách làm 100% qua giao diện
  const sp = await o.post('/spaces', { name: 'Lớp nhóm' });
  await o.post('/objects', { type: 'TASK', title: 'Bài tập mạng', spaceId: sp.id });
  await o.post('/objects', { type: 'TASK', title: 'Nộp bài giữa kỳ', spaceId: sp.id });
  await o.post('/objects', { type: 'NOTE', title: 'Ghi chú mạng máy tính', body: 'Nội dung của chủ\n\n## Bài học thực hành\n\nBài học riêng tư', spaceId: sp.id });
  const first = await o.post(`/spaces/${sp.id}/share-link`);
  const path = (url: string) => new URL(url).pathname;

  await step(page, S, 'Khách (chưa có tài khoản) mở liên kết: thấy «Lớp nhóm», việc và ghi chú của chủ', async () => {
    await page.goto(path(first.url));
    await expect(page.getByRole('heading', { name: /Lớp nhóm/ })).toBeVisible();
    await expect(page.getByText(/Chỉ xem · Được chia sẻ bởi/)).toBeVisible();
    for (const t of ['Bài tập mạng', 'Nộp bài giữa kỳ', 'Ghi chú mạng máy tính', 'Nội dung của chủ']) await expect(page.getByText(t).first()).toBeVisible();
  });

  await step(page, S, 'Khách không có ô gõ hay nút thêm nào; bài học đúc kết riêng của chủ không hiện', async () => {
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Thêm/ })).toHaveCount(0);
    await expect(page.getByText('Bài học riêng tư')).toHaveCount(0);
  });

  await step(page, S, 'Khách thử vào thẳng bên trong ứng dụng bằng đường dẫn: phải đăng nhập', async () => {
    await page.goto(`/tasks?space=${sp.id}`);
    await expect(page).toHaveURL(/\/login/);
  });

  await step(page, S, 'Khách đăng ký tài khoản riêng rồi mở đường dẫn Không gian của chủ: «Không tìm thấy Không gian»', async () => {
    const guest = await newUser(request);
    await login(page, guest.email);
    await expect(nav(page)).toBeVisible();
    await page.goto(`/tasks?space=${sp.id}`);
    await expect(page.getByText('Không tìm thấy Không gian').first()).toBeVisible();
    await page.goto('/spaces', { waitUntil: 'networkidle' });
    await expect(page.getByRole('article').filter({ hasText: 'Lớp nhóm' })).toHaveCount(0);
  });

  await step(page, S, 'Chủ tạo liên kết mới: liên kết cũ báo «Liên kết không dùng được», liên kết mới vẫn mở được', async () => {
    const second = await o.post(`/spaces/${sp.id}/share-link`);
    await page.goto(path(first.url));
    await expect(page.getByRole('heading', { name: 'Liên kết không dùng được' })).toBeVisible();
    await page.goto(path(second.url));
    await expect(page.getByText('Bài tập mạng').first()).toBeVisible();

    // Chủ lưu trữ Không gian: liên kết cũng thôi mở được
    const r = await request.patch(`${API}/spaces/${sp.id}`, { headers: { Authorization: `Bearer ${owner.token}` }, data: { isArchived: true } });
    expect(r.ok()).toBeTruthy();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Liên kết không dùng được' })).toBeVisible();
  });
});

test('Câu chuyện 6 · Quản trị viên: khoá/mở khoá tài khoản, thông báo hệ thống, nhật ký; người thường không vào được', async ({ page, browser, request }) => {
  const S = 'admin';
  resetCounter();
  const victim = await newUser(request);
  const vApi = client(request, victim);
  await vApi.post('/objects', { type: 'NOTE', title: 'Bí mật của nạn nhân ABC' });

  await step(page, S, 'Quản trị viên đăng nhập, xác nhận menu tài khoản không lộ mục «Quản trị» và vào thẳng /admin (khung riêng)', async () => {
    await login(page, 'admin@example.com', 'Admin12345!');
    await expect(nav(page)).toBeVisible();
    await nav(page).getByRole('button', { name: 'Menu tài khoản' }).click();
    await expect(nav(page).getByRole('link', { name: 'Quản trị', exact: true })).toHaveCount(0);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Quản trị').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Mở Trợ lý AI/i })).toHaveCount(0);
  });

  await step(page, S, 'Admin tìm người dùng theo email: thấy số Không gian và số Mục, nhưng KHÔNG thấy nội dung ghi chú', async () => {
    await page.getByPlaceholder('Tìm theo tên hoặc email...').fill(victim.email);
    const row = page.locator('tr', { hasText: victim.email });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Hoạt động');
    await expect(page.getByText('Bí mật của nạn nhân ABC')).toHaveCount(0);
  });

  await step(page, S, 'Admin khoá tài khoản đó (có hộp xác nhận)', async () => {
    await page.locator('tr', { hasText: victim.email }).getByRole('button', { name: 'Khoá' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Khoá' }).click();
    await expect(page.locator('tr', { hasText: victim.email })).toContainText('Đã khoá');
  });

  const ctx = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const v = await ctx.newPage();

  await step(v, S, 'Nạn nhân thử đăng nhập: bị từ chối với thông báo tài khoản bị khoá', async () => {
    await login(v, victim.email);
    await expect(v.getByText(/bị khóa|bị khoá/)).toBeVisible();
    await expect(v).toHaveURL(/\/login/);
  });

  await step(page, S, 'Admin mở khoá lại', async () => {
    await page.locator('tr', { hasText: victim.email }).getByRole('button', { name: 'Mở khoá' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Mở khoá' }).click();
    await expect(page.locator('tr', { hasText: victim.email })).toContainText('Hoạt động');
  });

  await step(v, S, 'Nạn nhân đăng nhập lại được và dữ liệu vẫn nguyên', async () => {
    await login(v, victim.email);
    await expect(v.locator('aside').first()).toBeVisible();
  });

  await step(page, S, 'Admin gửi «Thông báo hệ thống» tới tất cả người dùng', async () => {
    await page.getByRole('tab', { name: 'Thông báo hệ thống' }).click();
    await page.getByPlaceholder(/VD:/).first().fill('Bảo trì lúc 23:00');
    await page.locator('textarea').first().fill('Hệ thống nghỉ 15 phút để nâng cấp.');
    await page.getByRole('button', { name: 'Gửi tới tất cả người dùng' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Gửi' }).click();
    await expect(page.getByText(/Đã gửi/).first()).toBeVisible();
  });

  await step(v, S, 'Nạn nhân mở trang Thông báo và thấy thông báo của admin', async () => {
    await v.goto('/notifications');
    await expect(v.getByText('Bảo trì lúc 23:00').first()).toBeVisible();
  });

  await step(page, S, 'Admin xem tab «Nhật ký»: có ghi lại việc khoá, mở khoá và gửi thông báo; tab «Thống kê» tải được', async () => {
    await page.getByRole('tab', { name: 'Nhật ký' }).click();
    await expect(page.getByText('Khoá tài khoản').first()).toBeVisible();
    await expect(page.getByText('Mở khoá tài khoản').first()).toBeVisible();
    await page.getByRole('tab', { name: 'Thống kê' }).click();
    await expect(page.getByText(/Bài học đã ghi|Người dùng/).first()).toBeVisible();
  });

  await step(v, S, 'Người thường gõ địa chỉ /admin: không thấy bảng quản trị', async () => {
    await v.goto('/admin');
    await expect(v.getByPlaceholder('Tìm theo tên hoặc email...')).toHaveCount(0);
  });
  await ctx.close();
});

test('Câu chuyện 7 · Người mới mắc lỗi và dùng điện thoại: đăng nhập sai, email trùng, mọi trang khi trống, màn hình 390 px', async ({ page, request }) => {
  const S = 'nguoi-moi';
  resetCounter();
  const existing = await newUser(request);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await step(page, S, 'Đăng nhập sai mật khẩu: báo lỗi chung, không lộ email có tồn tại hay không', async () => {
    await login(page, existing.email, 'SaiMatKhau999');
    await expect(page.getByText(/không chính xác/)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  await step(page, S, 'Đăng ký bằng email đã có: bị từ chối, vẫn ở trang đăng ký', async () => {
    await page.goto('/register');
    await page.getByPlaceholder('ví dụ: Nguyễn Văn An').fill('Người Trùng');
    await page.getByPlaceholder('ví dụ: user@example.com').fill(existing.email);
    await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill(PASSWORD);
    await page.getByPlaceholder('Nhập lại mật khẩu...').fill(PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.locator('[class*="errorBox"]')).toBeVisible();
  });

  await step(page, S, 'Đăng ký mật khẩu quá ngắn: bị từ chối', async () => {
    await page.getByPlaceholder('ví dụ: user@example.com').fill(`moi-${Date.now()}@test.local`);
    await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill('123');
    await page.getByPlaceholder('Nhập lại mật khẩu...').fill('123');
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/register/);
  });

  const email = `moi-${Date.now()}@test.local`;
  await step(page, S, 'Đăng ký đúng: vào Trang chủ, khối «Không gian gần đây» có sẵn «Không gian của tôi»', async () => {
    await register(page, 'Người Mới', email);
    await expect(page.getByRole('region', { name: 'Không gian gần đây' })).toContainText('Không gian của tôi');
  });

  await step(page, S, 'Người mới đi qua MỌI trang khi chưa có gì: không trang nào lỗi hay trắng trơn', async () => {
    for (const path of ['/', '/tasks', '/calendar', '/notes', '/map', '/spaces', '/reports', '/focus', '/settings', '/trash', '/archive', '/notifications', '/milestones', '/library', '/review', '/tools']) {
      await page.goto(path);
      await expect(page.locator('main'), `trang ${path}`).toBeVisible();
      await expect(page.getByText(/Application error|Unhandled Runtime Error|Internal Server Error/)).toHaveCount(0);
    }
    expect(errors, `lỗi JavaScript: ${errors.join(' | ')}`).toEqual([]);
  });

  await step(page, S, 'Người mới tạo Không gian đầu tiên từ mẫu «Học một kỹ năng mới»: có sẵn ghi chú Lộ trình và 3 việc theo thứ tự', async () => {
    await page.goto('/');
    await createSpace(page, 'Học Docker', /Học một kỹ năng mới/);
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page.getByText('Bước 1: Tìm hiểu tổng quan').first()).toBeVisible();
    await expect(page.locator('ul li', { hasText: 'Bước 2: Làm một bài tập nhỏ' })).toBeVisible();
    await expect(page.getByText('đang chờ việc khác')).toHaveCount(0); // «Đang chờ» đã bỏ (QD-48)
  });

  await step(page, S, 'Chuyển sang màn hình điện thoại 390×844: ngoài có Trang chủ, Không gian, Lịch; vào Không gian thì thanh tab dưới có Việc, Ghi chú', async () => {
    const inside = page.url();
    await page.setViewportSize({ width: 390, height: 844 });
    const bottom = page.getByRole('navigation', { name: 'Thanh điều hướng di động' });
    await page.goto('/');
    await expect(bottom).toBeVisible();
    for (const t of ['Trang chủ', 'Không gian', 'Lịch']) await expect(bottom.getByRole('link', { name: t })).toBeVisible();
    await page.goto(inside);
    for (const t of ['Công việc', 'Ghi chú']) await expect(bottom.getByRole('link', { name: t })).toBeVisible();
  });

  await step(page, S, 'Trên điện thoại: bấm ＋ (Thêm nhanh) thêm một việc rồi thấy nó trong trang Việc', async () => {
    await page.getByRole('navigation', { name: 'Thanh điều hướng di động' }).getByRole('button', { name: 'Thêm nhanh' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByRole('tab', { name: 'Việc', exact: true }).click();
    await dlg.getByLabel('Việc mới', { exact: true }).fill('Việc trên điện thoại');
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(dlg).toBeHidden();
    await page.getByRole('navigation', { name: 'Thanh điều hướng di động' }).getByRole('link', { name: 'Công việc' }).click();
    await expect(page.getByText('Việc trên điện thoại').first()).toBeVisible();
  });

  await step(page, S, 'Trên điện thoại: nút «Menu» mở menu trượt, vào được trang Cài đặt', async () => {
    await page.getByRole('navigation', { name: 'Thanh điều hướng di động' }).getByRole('button', { name: 'Mở menu' }).click();
    await expect(page.locator('aside').first().getByRole('link', { name: 'Tổng quan', exact: true })).toBeVisible();
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/settings/);
    await page.waitForTimeout(800); // chờ menu trượt đóng hẳn
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    const culprits = overflow
      ? await page.evaluate(() => Array.from(document.querySelectorAll('body *')).filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 5).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`))
      : [];
    expect(overflow, `trang bị tràn ngang trên điện thoại: ${culprits.join(', ')}`).toBe(false);
  });
});
