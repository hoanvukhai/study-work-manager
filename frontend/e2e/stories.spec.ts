/**
 * KỊCH BẢN NGƯỜI DÙNG (spec/10): mỗi câu chuyện là một người thật dùng ứng dụng từ đầu, chỉ bằng giao diện:
 * tự đăng ký, tự tạo, sửa, xoá, rồi kiểm kết quả. Không nạp sẵn dữ liệu.
 *
 *   Chạy nhanh:            npm run stories
 *   Xem trình duyệt chạy:  npm run stories:watch        (chậm, có hiện cửa sổ)
 *   Ảnh từng bước:         e2e-stories/<tên câu chuyện>/NN-….png
 *
 * Lời kể từng bước in ra màn hình khi chạy; bản đọc dễ hơn ở docs/16_Kich_Ban_Nguoi_Dung.md.
 */
import { test, expect } from '@playwright/test';
import { API } from './helpers';
import { slowMo, resetCounter, step, register, nav, scopePicker, viewAll, createSpace, quickAdd, openTask, openMilestones } from './story-kit';

test.use({ launchOptions: { slowMo }, actionTimeout: 15_000 }); // lỗi báo sớm kèm ảnh thay vì treo
test.setTimeout(180_000);

test('Câu chuyện 1 · Lan, tự học Docker, dựng Không gian từ con số 0 và bật dần công cụ', async ({ page }) => {
  const S = 'lan';
  resetCounter();
  const email = `lan-${Date.now()}@test.local`;

  await step(page, S, 'Lan đăng ký tài khoản bằng email của mình', async () => {
    await register(page, 'Lan Nguyễn', email);
    // mới đăng ký thì đang ở tầng ngoài: chưa vào Không gian nào nên chưa có ô ▾
    await expect(scopePicker(page)).toHaveCount(0);
  });

  await step(page, S, 'Menu ngoài chỉ có Trang chủ, Không gian, Lịch, Báo cáo tuần', async () => {
    for (const t of ['Trang chủ', 'Không gian', 'Lịch', 'Báo cáo tuần']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
    for (const t of ['Công việc', 'Ghi chú', 'Thư viện', 'Thời gian', 'Học tập']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toHaveCount(0);
  });

  await step(page, S, 'Lan tạo Không gian «Học Docker» (để trống, không dùng mẫu)', async () => {
    await createSpace(page, 'Học Docker');
    // vào trong: có Tổng quan, Công việc, Ghi chú, Thời gian, Bản đồ; chưa có Học tập; Mốc chỉ là tab nên không có mục riêng;
    // Thư viện đã gộp vào Ghi chú (QD-61)
    for (const t of ['Tổng quan', 'Công việc', 'Ghi chú', 'Thời gian', 'Bản đồ']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toBeVisible();
    for (const t of ['Mốc', 'Học tập', 'Thư viện']) await expect(nav(page).getByRole('link', { name: t, exact: true })).toHaveCount(0);
  });

  await step(page, S, 'Lan vào ⚙ Cài đặt Không gian → Tính năng và bật Mốc, Học tập: «Học tập» thành mục trên thanh, «Mốc» thành tab trong Công việc', async () => {
    await nav(page).getByRole('link', { name: 'Cài đặt Không gian' }).click();
    await page.getByRole('tab', { name: 'Tính năng' }).click();
    for (const t of ['Mốc', 'Bật khu Học tập']) {
      await page.getByRole('switch', { name: t, exact: true }).click();
      await expect(page.getByRole('switch', { name: t, exact: true })).toBeChecked();
    }
    await expect(nav(page).getByRole('link', { name: 'Học tập', exact: true })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Mốc', exact: true })).toHaveCount(0);
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Mốc', exact: true })).toBeVisible();
  });

  await step(page, S, 'Lan thêm việc bằng câu thường «Bài tập chương 3 mai !cao»: tự điền hạn và ưu tiên', async () => {
    await quickAdd(page, 'Việc', 'Bài tập chương 3 mai !cao');
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page.getByText('Bài tập chương 3').first()).toBeVisible();
    await expect(page.getByText('Cao').first()).toBeVisible();
  });

  await step(page, S, 'Lan đánh dấu việc đã xong, rồi mở lại vì bấm nhầm', async () => {
    await page.getByRole('button', { name: 'Đánh dấu xong' }).first().click();
    // việc xong rời danh sách đang chờ, nằm trong mục «Xong gần đây»
    await page.getByRole('button', { name: /Xong gần đây/ }).click();
    await expect(page.getByRole('button', { name: 'Mở lại việc' })).toHaveCount(1);
    await page.getByRole('button', { name: 'Mở lại việc' }).click();
    await expect(page.getByRole('button', { name: 'Đánh dấu xong' })).toHaveCount(1);
  });

  await step(page, S, 'Lan thêm ghi chú có dòng «Câu hỏi :: Trả lời»; ghi chú tự lưu (từ QD-53 không còn tự tạo thẻ ôn)', async () => {
    await quickAdd(page, 'Ghi chú', 'Image và container');
    await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}/);
    // Trình soạn trực quan (QD-55): gõ như văn bản thường, Enter là xuống đoạn
    await page.getByRole('textbox', { name: 'Nội dung ghi chú' }).click();
    await page.keyboard.type('Image là khuôn, container là bản chạy.');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Container khác image ở đâu? :: Container là bản đang chạy của image.');
    await expect(page.getByText('Đang lưu…')).toBeHidden({ timeout: 8000 });
    await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
  });

  await step(page, S, 'Sang «Học tập», tab «Bộ thẻ»: Lan tạo bộ «Docker», thêm một thẻ, nối bộ với ghi chú vừa viết (QD-66)', async () => {
    await nav(page).getByRole('link', { name: 'Học tập', exact: true }).click();
    await page.getByRole('tab', { name: 'Bộ thẻ' }).click();
    await page.getByRole('button', { name: '＋ Bộ thẻ' }).click();
    await page.getByRole('textbox', { name: 'Tên bộ thẻ mới' }).fill('Docker');
    await page.getByRole('button', { name: 'Tạo', exact: true }).click();
    await expect(page).toHaveURL(/\/review\/decks\/[0-9a-f-]{36}/);
    await page.getByRole('textbox', { name: 'Mặt trước của thẻ mới' }).fill('Container khác image ở đâu?');
    await page.getByRole('textbox', { name: 'Mặt sau của thẻ mới' }).fill('Container là bản đang chạy của image.');
    await page.getByRole('button', { name: 'Thêm thẻ' }).click();
    await expect(page.getByRole('list', { name: 'Các thẻ' }).getByRole('listitem')).toHaveCount(1);
    await page.getByRole('button', { name: 'Nối trên bản đồ' }).click();
    await expect(page.getByRole('status', { name: 'Đang nối' })).toContainText('Docker');
    await page.locator('svg [data-node-title="Image và container"] [data-node-shape]').click();
    await page.getByRole('link', { name: '← Về bộ thẻ' }).click();
    await expect(page.getByRole('group', { name: 'Ghi chú của bộ thẻ' }).getByRole('button', { name: 'Image và container', exact: true })).toBeVisible();
  });

  await step(page, S, '«Ôn hôm nay»: thẻ mới vừa thêm đã nằm trong lượt ôn; Lan chấm «Nhớ»', async () => {
    await nav(page).getByRole('link', { name: 'Học tập', exact: true }).click();
    await expect(page.getByText('Container khác image ở đâu?')).toBeVisible();
    await page.getByRole('button', { name: /Hiện đáp án/ }).click();
    await expect(page.getByText('Container là bản đang chạy của image.')).toBeVisible();
    await page.getByRole('button', { name: /Nhớ/ }).first().click();
    await expect(page.getByText('Container khác image ở đâu?')).toHaveCount(0);
  });

  await step(page, S, 'Lan bấm «Trang chủ» để ra ngoài; vì đã ôn hết thẻ nên thẻ «Học tập theo Không gian» không còn hiện', async () => {
    await viewAll(page);
    await expect(page.getByRole('region', { name: 'Học tập theo Không gian' })).toHaveCount(0);
  });

  // Kiểm chéo bằng API: những gì Lan làm qua giao diện thật sự nằm trong dữ liệu
  const token = await page.evaluate(() => localStorage.getItem('accessToken'));
  const check = await page.request.get(`${API}/objects?type=TASK`, { headers: { Authorization: `Bearer ${token}` } });
  const tasks = await check.json();
  expect(tasks.some((t: { title: string }) => t.title.includes('Bài tập chương 3'))).toBeTruthy();
});

test('Câu chuyện 2 · Minh làm đồ án: mốc, việc, rồi chia sẻ chỉ xem cho Hà bằng liên kết', async ({ page, browser }) => {
  const S = 'minh-ha';
  resetCounter();
  const minhEmail = `minh-${Date.now()}@test.local`;

  await step(page, S, 'Minh đăng ký và tạo Không gian «Đồ án nhóm» từ mẫu «Đồ án / Dự án» (có sẵn việc và ghi chú khởi đầu)', async () => {
    await register(page, 'Minh Trần', minhEmail);
    await createSpace(page, 'Đồ án nhóm', /Đồ án \/ Dự án/);
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Mốc', exact: true })).toBeVisible();
  });

  await step(page, S, 'Minh thêm mốc «Xong backend» bằng nút ＋ Thêm mốc (hộp «Mốc mới» riêng)', async () => {
    await openMilestones(page);
    await page.getByRole('button', { name: '＋ Thêm mốc' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByRole('heading', { name: 'Mốc mới' })).toBeVisible();
    await expect(dlg.getByRole('tab')).toHaveCount(0);
    await dlg.getByLabel('Tên mốc', { exact: true }).fill('Xong backend');
    await dlg.getByRole('button', { name: /^Thêm mốc/ }).click();
    await expect(dlg).toBeHidden();
    await expect(page.getByText('Xong backend').first()).toBeVisible();
    await expect(page.getByText('Chưa có việc nào')).toBeVisible();
  });

  await step(page, S, 'Minh thêm việc «Viết module Space», mở nó và gắn vào mốc «Xong backend»', async () => {
    await quickAdd(page, 'Việc', 'Viết module Space');
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await openTask(page, 'Viết module Space');
    await page.getByLabel('Mốc của việc này').selectOption({ label: 'Xong backend' });
    await expect(page.getByLabel('Mốc của việc này')).not.toHaveValue('');
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();
    await openMilestones(page);
    await expect(page.getByText('0/1 việc')).toBeVisible();
  });

  await step(page, S, 'Việc «Viết module Space» có ô tick ngay ở Danh sách (không còn khoá «đang chờ»), và menu trong có Ghi chú', async () => {
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await expect(page.locator('ul li', { hasText: 'Viết module Space' }).getByRole('button', { name: 'Đánh dấu xong' })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Ghi chú', exact: true })).toBeVisible();
  });

  await step(page, S, 'Minh đổi tên việc ngay trong khung chi tiết (tự lưu, không có nút Lưu)', async () => {
    await openTask(page, 'Viết module Space');
    await page.getByPlaceholder('Tiêu đề...').fill('Viết module Space và Object');
    await expect(page.getByText('● Đã lưu')).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(page.getByText('Viết module Space và Object').first()).toBeVisible();
  });

  let link = '';
  await step(page, S, 'Minh bật «Công khai» ở Cài đặt Không gian → Chia sẻ và sao chép liên kết chỉ xem', async () => {
    await nav(page).getByRole('link', { name: 'Cài đặt Không gian' }).click();
    await page.getByRole('tab', { name: 'Chia sẻ', exact: true }).click();
    const modes = page.getByRole('radiogroup', { name: 'Chế độ chia sẻ' });
    await expect(modes.getByRole('radio', { name: /Riêng tư/ })).toHaveAttribute('aria-checked', 'true');
    await modes.getByRole('radio', { name: /Công khai bằng liên kết/ }).click();
    await expect(page.getByLabel('Liên kết chia sẻ')).toHaveValue(/\/shared\//);
    link = new URL(await page.getByLabel('Liên kết chia sẻ').inputValue()).pathname;
  });

  // Hà không cần tài khoản: mở liên kết trong một trình duyệt khác chưa đăng nhập
  const ctx2 = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const ha = await ctx2.newPage();

  await step(ha, S, 'Hà mở liên kết (không đăng nhập): thấy «Đồ án nhóm» và việc của Minh, chỉ xem, không có nút thêm hay sửa', async () => {
    await ha.goto(link);
    await expect(ha.getByRole('heading', { name: /Đồ án nhóm/ })).toBeVisible();
    await expect(ha.getByText('Viết module Space và Object').first()).toBeVisible();
    await expect(ha.getByText(/Chỉ xem · Được chia sẻ bởi Minh Trần/)).toBeVisible();
    await expect(ha.getByRole('button', { name: 'Thêm nhanh' })).toHaveCount(0);
    await expect(ha.getByRole('textbox')).toHaveCount(0);
  });

  await step(page, S, 'Minh thêm việc «Thiết kế giao diện đăng nhập»; Hà tải lại trang liên kết là thấy ngay', async () => {
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await quickAdd(page, 'Việc', 'Thiết kế giao diện đăng nhập');
    await ha.reload();
    await expect(ha.getByText('Thiết kế giao diện đăng nhập').first()).toBeVisible();
  });

  await step(page, S, 'Minh xoá việc (không hỏi lại): việc biến khỏi danh sách và khỏi trang Hà đang xem', async () => {
    await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
    await openTask(page, 'Viết module Space và Object');
    await page.getByRole('button', { name: 'Xoá mục này' }).click();
    await expect(page.locator('ul li', { hasText: 'Viết module Space và Object' })).toHaveCount(0);
    await ha.reload();
    await expect(ha.getByText('Thiết kế giao diện đăng nhập').first()).toBeVisible();
    await expect(ha.getByText('Viết module Space và Object')).toHaveCount(0);
  });

  await step(page, S, 'Minh đổi về «Riêng tư»: Hà tải lại thì liên kết không dùng được nữa', async () => {
    await nav(page).getByRole('link', { name: 'Cài đặt Không gian' }).click();
    await page.getByRole('tab', { name: 'Chia sẻ', exact: true }).click();
    const modes = page.getByRole('radiogroup', { name: 'Chế độ chia sẻ' });
    await modes.getByRole('radio', { name: /Riêng tư/ }).click();
    await expect(modes.getByRole('radio', { name: /Riêng tư/ })).toHaveAttribute('aria-checked', 'true');
    await ha.reload();
    await expect(ha.getByRole('heading', { name: 'Liên kết không dùng được' })).toBeVisible();
  });
  await ctx2.close();
});
