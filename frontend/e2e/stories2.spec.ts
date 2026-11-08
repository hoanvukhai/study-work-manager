/**
 * KỊCH BẢN NGƯỜI DÙNG (phần 2): các kiểu người dùng khác nhau: người chỉ đi làm tự do, người dùng đủ thứ,
 * người chỉ được xem, quản trị viên, người mới hoàn toàn mắc lỗi, người dùng điện thoại.
 * Cách chạy và xem ảnh giống stories.spec.ts (npm run stories / npm run stories:watch).
 */
import { test, expect, type Page } from '@playwright/test';
import { API, newUser, client } from './helpers';
import { slowMo, resetCounter, step, register, nav, createSpace, quickAdd, openTask } from './story-kit';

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

  await step(page, S, 'Phong chỉ làm việc, không học: menu KHÔNG có Môn học, Học hôm nay, Thời khoá biểu, Điểm', async () => {
    for (const t of ['Môn học', 'Học hôm nay', 'Thời khoá biểu', 'Điểm', 'Cần học']) {
      await expect(nav(page).getByRole('link', { name: t, exact: true })).toHaveCount(0);
    }
    await expect(nav(page).getByRole('link', { name: 'Việc', exact: true })).toBeVisible();
  });

  await step(page, S, 'Phong gõ câu thường «Gọi khách xác nhận báo giá mai 9h !cao ~30p»: hạn, ưu tiên, ước lượng tự điền', async () => {
    await page.keyboard.press('c');
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Nội dung cần thêm').fill('Gọi khách xác nhận báo giá mai 9h !cao ~30p');
    await expect(dlg.getByText(/Tiêu đề sẽ là/)).toBeVisible();
    await expect(dlg.getByLabel('Hạn')).toHaveValue(/ 09:00$/);
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(dlg).toBeHidden();
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Gọi khách xác nhận báo giá').first()).toBeVisible();
    await expect(page.getByText('Cao').first()).toBeVisible();
    await expect(page.getByText('30 phút').first()).toBeVisible();
  });

  await step(page, S, 'Phong thêm một sự kiện «Họp khách hàng» vào ngày mai 14:00', async () => {
    const tomorrow = new Date(Date.now() + 86400000);
    await page.keyboard.press('c');
    const dlg = page.getByRole('dialog');
    await dlg.getByRole('tab', { name: /Sự kiện/ }).click();
    await dlg.getByLabel('Nội dung cần thêm').fill('Họp khách hàng');
    await dlg.getByLabel('Bắt đầu').fill(`${ddmmyyyy(tomorrow)} 14:00`);
    await dlg.getByLabel('Bắt đầu').press('Tab'); // ô ngày giờ ghi nhận khi rời ô
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(dlg).toBeHidden();
    await nav(page).getByRole('link', { name: 'Hôm nay', exact: true }).or(nav(page).getByRole('link', { name: 'Tổng quan', exact: true })).first().click();
    await expect(page.getByRole('region', { name: 'Lịch sắp tới' })).toContainText('Họp khách hàng');
  });

  await step(page, S, 'Phong đổi sang cách xem «Bảng» (Kanban): việc nằm ở cột «Cần làm»', async () => {
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await page.getByRole('tab', { name: 'Bảng' }).click();
    await expect(page.getByText('Cần làm').first()).toBeVisible();
    await page.getByRole('tab', { name: 'Danh sách' }).click();
  });

  await step(page, S, 'Phong đánh dấu xong: Không gian freelance bật «nhắc đúc kết» nên được hỏi «Bạn rút ra gì?»; Phong chọn Bỏ qua', async () => {
    await page.getByRole('button', { name: 'Đánh dấu xong' }).first().click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByText('Bạn rút ra được gì?')).toBeVisible();
    await dlg.getByRole('button', { name: 'Bỏ qua' }).click();
    await expect(dlg).toBeHidden();
  });

  await step(page, S, 'Phong tắt chức năng «Lịch» của Không gian: mục Lịch biến khỏi menu; bật lại thì quay lại', async () => {
    await nav(page).getByRole('link', { name: 'Thêm chức năng' }).click();
    await page.getByRole('switch', { name: 'Lịch', exact: true }).click();
    await expect(nav(page).getByRole('link', { name: 'Lịch', exact: true })).toHaveCount(0);
    await page.getByRole('switch', { name: 'Lịch', exact: true }).click();
    await expect(nav(page).getByRole('link', { name: 'Lịch', exact: true })).toBeVisible();
  });

  await step(page, S, 'Phong thêm một việc nhầm rồi bỏ vào thùng rác', async () => {
    await quickAdd(page, 'Việc', 'Việc thêm nhầm');
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await openTask(page, 'Việc thêm nhầm');
    await page.getByTitle('Chuyển vào thùng rác').click();
    await expect(page.locator('ul li button', { hasText: 'Việc thêm nhầm' })).toHaveCount(0);
  });

  await step(page, S, 'Phong đổi ý: Cài đặt → Dữ liệu → Thùng rác → Khôi phục; việc quay về danh sách', async () => {
    await page.goto('/settings?tab=data');
    await page.getByRole('link', { name: /Thùng rác/ }).click();
    await expect(page.getByText('Việc thêm nhầm')).toBeVisible();
    await page.getByRole('button', { name: /Khôi phục/ }).first().click();
    await page.goto('/tasks');
    await expect(page.getByText('Việc thêm nhầm').first()).toBeVisible();
  });

  await step(page, S, 'Dự án xong: Phong lưu trữ Không gian (⋯ → Lưu trữ); ô chọn không còn liệt kê nó', async () => {
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: /Khách hàng A/ }).click();
    await page.getByRole('button', { name: 'Tuỳ chọn Không gian' }).click();
    await page.getByText('Lưu trữ Không gian').click();
    await expect(page).toHaveURL(/localhost:3000\/?$/);
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await expect(page.getByRole('option', { name: /Khách hàng A/ })).toHaveCount(0);
    await page.keyboard.press('Escape');
  });

  await step(page, S, 'Phong đăng xuất rồi đăng nhập lại: mọi thứ vẫn còn', async () => {
    await logout(page);
    await login(page, email);
    await expect(nav(page)).toBeVisible();
    await page.goto('/tasks');
    await expect(page.getByText('Việc thêm nhầm').first()).toBeVisible();
  });
});

test('Câu chuyện 4 · Bình, dùng đủ thứ: nhiều Không gian, đổi qua lại, tìm kiếm, nền tối, báo cáo', async ({ page }) => {
  const S = 'binh';
  resetCounter();
  const email = `binh-${Date.now()}@test.local`;

  await step(page, S, 'Bình đăng ký, tạo hai Không gian: «Học kỳ 1» (mẫu Học tập) và «Đồ án tốt nghiệp» (mẫu Đồ án)', async () => {
    await register(page, 'Bình Võ', email);
    await createSpace(page, 'Học kỳ 1', /Học tập/);
    await createSpace(page, 'Đồ án tốt nghiệp', /Đồ án \/ Dự án/);
  });

  await step(page, S, 'Ở «Tất cả», menu có cả nhóm Công việc lẫn Học tập', async () => {
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: 'Tất cả' }).click();
    await expect(nav(page).getByRole('link', { name: 'Môn học', exact: true })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Mốc', exact: true })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Học hôm nay', exact: true })).toBeVisible();
  });

  await step(page, S, 'Trang «Không gian» liệt kê cả hai, mỗi thẻ ghi các chức năng đang bật', async () => {
    await nav(page).getByRole('link', { name: 'Không gian', exact: true }).click();
    await expect(page.getByRole('button', { name: /Học kỳ 1/ })).toContainText('Môn học');
    await expect(page.getByRole('button', { name: /Đồ án tốt nghiệp/ })).toContainText('Mốc');
  });

  await step(page, S, 'Bình ở trang Việc, đổi qua lại giữa hai Không gian: trang giữ nguyên, danh sách đổi theo', async () => {
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Đọc giáo trình chương 1').first()).toBeVisible();
    await expect(page.getByText('Khảo sát và xác định yêu cầu').first()).toBeVisible();
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: /Học kỳ 1/ }).click();
    await expect(page.getByText('Đọc giáo trình chương 1').first()).toBeVisible();
    await expect(page.getByText('Khảo sát và xác định yêu cầu')).toHaveCount(0);
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: /Đồ án tốt nghiệp/ }).click();
    await expect(page.getByText('Khảo sát và xác định yêu cầu').first()).toBeVisible();
    await expect(page.getByText('Đọc giáo trình chương 1')).toHaveCount(0);
    await expect(page).toHaveURL(/\/tasks/);
  });

  await step(page, S, 'Bình thấy «Mốc» còn ở Đồ án nhưng không còn ở Học kỳ 1 (mỗi Không gian bật chức năng riêng)', async () => {
    await expect(nav(page).getByRole('link', { name: 'Mốc', exact: true })).toBeVisible();
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await page.getByRole('option', { name: /Học kỳ 1/ }).click();
    await expect(nav(page).getByRole('link', { name: 'Mốc', exact: true })).toHaveCount(0);
    await expect(nav(page).getByRole('link', { name: 'Thời khoá biểu', exact: true })).toBeVisible();
  });

  await step(page, S, 'Bình tìm «giáo trình» bằng Ctrl+K: ra đúng việc, bấm vào thì mở khung chi tiết', async () => {
    await page.keyboard.press('Control+k');
    await page.getByPlaceholder(/Tìm/).last().fill('giáo trình');
    await expect(page.getByText('Đọc giáo trình chương 1').last()).toBeVisible();
    await page.getByText('Đọc giáo trình chương 1').last().click();
    await expect(page.getByPlaceholder('Tiêu đề...')).toHaveValue('Đọc giáo trình chương 1');
    await page.getByRole('button', { name: 'Xong', exact: true }).click();
  });

  await step(page, S, 'Bình mở «Học hôm nay» và «Môn học»: trang tải được dù chưa có lịch học', async () => {
    await nav(page).getByRole('link', { name: 'Học hôm nay', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Học hôm nay' })).toBeVisible();
    await nav(page).getByRole('link', { name: 'Môn học', exact: true }).click();
    await expect(page.getByText('Học kỳ 1').first()).toBeVisible();
  });

  await step(page, S, 'Bình bật nền tối bằng nút đổi giao diện; tải lại vẫn giữ', async () => {
    await page.getByRole('button', { name: /sáng tối|Sáng|Tối/i }).first().click();
    const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme') ?? document.documentElement.className);
    expect(theme).toBeTruthy();
    await page.reload();
    const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme') ?? document.documentElement.className);
    expect(after).toBe(theme);
  });

  await step(page, S, 'Bình xem «Đúc kết»: báo cáo tuần và bản đồ ghi chú hiện được, không lỗi', async () => {
    await page.goto('/reflect');
    await expect(page.getByRole('region', { name: 'Vòng Tri–Hành tuần này' })).toBeVisible();
    await page.goto('/notes?view=map');
    await expect(page.getByText(/Chỉ vòng Tri–Hành/)).toBeVisible();
  });
});

test('Câu chuyện 5 · Khách, được mời với quyền «Chỉ xem»: thấy hết nhưng không sửa được gì', async ({ page, request }) => {
  const S = 'khach-xem';
  resetCounter();
  const owner = await newUser(request);
  const guest = await newUser(request);
  const o = client(request, owner);
  // Chủ dựng sẵn bằng API (không phải trọng tâm của câu chuyện); phần Khách làm 100% qua giao diện
  const sp = await o.post('/spaces', { name: 'Lớp nhóm', settings: { enableCourses: true, enableGrades: true } });
  const course = await o.post('/courses', { spaceId: sp.id, name: 'Mạng máy tính', targetGrade: 8 });
  await o.post(`/courses/${course.id}/grades`, { name: 'Giữa kỳ', weight: 40, score: 7 });
  await o.post('/objects', { type: 'TASK', title: 'Bài tập mạng', spaceId: sp.id, courseId: course.id });
  const inv = await o.post(`/spaces/${sp.id}/invites`, { email: guest.email, role: 'VIEWER' });
  await client(request, guest).post('/invites/accept', { token: String(inv.url).split('/invites/')[1] });

  await step(page, S, 'Khách đăng nhập và thấy Không gian «Lớp nhóm» trong ô chọn, có nhãn «Chung»', async () => {
    await login(page, guest.email);
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await expect(page.getByRole('option', { name: /Lớp nhóm/ })).toContainText('Chung');
    await page.getByRole('option', { name: /Lớp nhóm/ }).click();
  });

  await step(page, S, 'Khách thấy việc và môn của chủ', async () => {
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Bài tập mạng').first()).toBeVisible();
    await nav(page).getByRole('link', { name: 'Môn học', exact: true }).click();
    await expect(page.getByRole('link', { name: /Mạng máy tính/ })).toBeVisible();
  });

  await step(page, S, 'Khách KHÔNG có nút ＋ Thêm môn, ＋ Thêm việc, và không có «Thêm chức năng»', async () => {
    await expect(page.getByRole('button', { name: '＋ Thêm môn' })).toHaveCount(0);
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByRole('button', { name: '＋ Thêm việc' })).toHaveCount(0);
    await expect(nav(page).getByRole('link', { name: 'Thêm chức năng' })).toHaveCount(0);
  });

  await step(page, S, 'Khách xem điểm của môn nhưng các ô nhập bị khoá, không có nút Xoá', async () => {
    await page.goto(`/grades?space=${sp.id}&course=${course.id}`);
    await expect(page.getByLabel('Tên thành phần', { exact: true })).toBeDisabled();
    await expect(page.getByLabel('Điểm', { exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: /^Xoá / })).toHaveCount(0);
  });

  await step(page, S, 'Khách mở một việc: thấy biểu ngữ chỉ xem; menu ⋯ của Không gian chỉ có «Thành viên»', async () => {
    await page.goto(`/tasks?space=${sp.id}`);
    await openTask(page, 'Bài tập mạng');
    await expect(page.getByText(/chỉ có quyền xem|Chỉ xem/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Xong', exact: true }).click().catch(() => undefined);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Tuỳ chọn Không gian' }).click();
    await expect(page.getByText('Xoá Không gian')).toHaveCount(0);
    await expect(page.getByText('Thành viên', { exact: true })).toBeVisible();
  });

  await step(page, S, 'Chủ đổi quyền Khách thành «Biên tập viên» → Khách tải lại thì có nút ＋ Thêm việc', async () => {
    await o.post(`/spaces/${sp.id}/members/${guest.user.id}`, {}).catch(() => undefined);
    const r = await request.patch(`${API}/spaces/${sp.id}/members/${guest.user.id}`, { headers: { Authorization: `Bearer ${owner.token}` }, data: { role: 'EDITOR' } });
    expect(r.ok()).toBeTruthy();
    await page.goto(`/tasks?space=${sp.id}`);
    await expect(page.getByRole('button', { name: '＋ Thêm việc' })).toBeVisible();
  });

  await step(page, S, 'Chủ «Mời ra» Khách → Khách tải lại thì Không gian biến mất, trang báo không tìm thấy', async () => {
    const r = await request.delete(`${API}/spaces/${sp.id}/members/${guest.user.id}`, { headers: { Authorization: `Bearer ${owner.token}` } });
    expect(r.ok()).toBeTruthy();
    await page.goto(`/tasks?space=${sp.id}`);
    await expect(page.getByRole('status', { name: 'Phạm vi đang xem' })).toHaveCount(0);
    await nav(page).getByRole('button', { name: 'Chọn Không gian' }).click();
    await expect(page.getByRole('option', { name: /Lớp nhóm/ })).toHaveCount(0);
  });
});

test('Câu chuyện 6 · Quản trị viên: khoá/mở khoá tài khoản, thông báo hệ thống, nhật ký; người thường không vào được', async ({ page, browser, request }) => {
  const S = 'admin';
  resetCounter();
  const victim = await newUser(request);
  const vApi = client(request, victim);
  await vApi.post('/objects', { type: 'NOTE', title: 'Bí mật của nạn nhân ABC' });

  await step(page, S, 'Quản trị viên đăng nhập, mở menu tài khoản → «Khu vực quản trị»', async () => {
    await login(page, 'admin@example.com', 'Admin12345!');
    await expect(nav(page)).toBeVisible();
    await page.getByRole('button', { name: 'Menu tài khoản' }).click();
    await page.getByRole('button', { name: /Khu vực quản trị/ }).click();
    await expect(page).toHaveURL(/\/admin/);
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
  await step(page, S, 'Đăng ký đúng: vào được, chưa có dữ liệu nên Hôm nay hướng dẫn «Làm quen»', async () => {
    await register(page, 'Người Mới', email);
    await expect(page.getByText(/Làm quen với Tri Hành/)).toBeVisible();
  });

  await step(page, S, 'Người mới đi qua MỌI trang khi chưa có gì: không trang nào lỗi hay trắng trơn', async () => {
    for (const path of ['/', '/tasks', '/calendar', '/notes', '/notes?view=map', '/spaces', '/reflect', '/reflect?view=journal', '/settings', '/trash', '/archive', '/notifications', '/study', '/courses', '/learning', '/timetable', '/grades', '/milestones', '/review', '/tools']) {
      await page.goto(path);
      await expect(page.locator('main'), `trang ${path}`).toBeVisible();
      await expect(page.getByText(/Application error|Unhandled Runtime Error|Internal Server Error/)).toHaveCount(0);
    }
    expect(errors, `lỗi JavaScript: ${errors.join(' | ')}`).toEqual([]);
  });

  await step(page, S, 'Người mới tạo Không gian đầu tiên từ mẫu «Học một kỹ năng mới»: có sẵn ghi chú Lộ trình và 3 việc nối tiếp', async () => {
    await page.goto('/');
    await createSpace(page, 'Học Docker', /Học một kỹ năng mới/);
    await nav(page).getByRole('link', { name: 'Việc', exact: true }).click();
    await expect(page.getByText('Bước 1: Tìm hiểu tổng quan').first()).toBeVisible();
    await expect(page.locator('ul li', { hasText: 'Bước 2: Làm một bài tập nhỏ' }).getByText('đang chờ việc khác')).toBeVisible();
  });

  await step(page, S, 'Chuyển sang màn hình điện thoại 390×844: ô chọn Không gian ở thanh trên, thanh tab dưới có Hôm nay, Việc, ＋, Ghi chú', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(nav(page).getByRole('button', { name: 'Chọn Không gian' })).toBeVisible();
    const bottom = page.getByRole('navigation', { name: 'Thanh điều hướng di động' });
    await expect(bottom).toBeVisible();
    for (const t of ['Việc', 'Ghi chú']) await expect(bottom.getByRole('link', { name: t })).toBeVisible();
  });

  await step(page, S, 'Trên điện thoại: bấm ＋ thêm một việc rồi thấy nó trong trang Việc', async () => {
    await page.getByRole('navigation', { name: 'Thanh điều hướng di động' }).getByRole('button', { name: 'Thêm mới' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Nội dung cần thêm').fill('Việc trên điện thoại');
    await dlg.getByRole('button', { name: /^Thêm/ }).click();
    await expect(dlg).toBeHidden();
    await page.getByRole('navigation', { name: 'Thanh điều hướng di động' }).getByRole('link', { name: 'Việc' }).click();
    await expect(page.getByText('Việc trên điện thoại').first()).toBeVisible();
  });

  await step(page, S, 'Trên điện thoại: nút ☰ mở menu trượt, vào được Cài đặt', async () => {
    await page.getByRole('button', { name: 'Mở thanh điều hướng' }).click();
    await page.locator('aside').first().getByRole('link', { name: 'Cài đặt' }).click();
    await expect(page).toHaveURL(/\/settings/);
    await page.waitForTimeout(800); // chờ menu trượt đóng hẳn
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    const culprits = overflow
      ? await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 5).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`))
      : [];
    expect(overflow, `trang bị tràn ngang trên điện thoại: ${culprits.join(', ')}`).toBe(false);
  });
});
