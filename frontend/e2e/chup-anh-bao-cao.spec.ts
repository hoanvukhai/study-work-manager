// Chụp ảnh giao diện cho báo cáo ĐATN (Chương 4, Hình 4.2 → 4.24 và 4.4x).
// Cách chạy (frontend 3000 và backend 3001 đang chạy, CSDL đang chạy):
//   cd frontend
//   npx playwright test e2e/chup-anh-bao-cao.spec.ts
// Ảnh lưu ở frontend/anh-bao-cao/ ; cuối lần chạy in danh sách ảnh bị lỗi để chụp tay.
// Tuỳ chọn: ADMIN_EMAIL=... ADMIN_PASSWORD=... để chụp thêm trang Quản trị.
import { test, type Page, type Browser } from '@playwright/test';
import fs from 'fs';
import { API, client, newUser, signIn } from './helpers';

const OUT = 'anh-bao-cao';
const failed: string[] = [];
const done: string[] = [];

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, actionTimeout: 12_000 });
test.setTimeout(600_000);

async function shot(page: Page, name: string, prep?: () => Promise<void>) {
  try {
    if (prep) await prep();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${name}.png` });
    done.push(name);
    console.log('  chụp được', name);
  } catch (e) {
    failed.push(`${name}: ${String(e).split('\n')[0].slice(0, 140)}`);
    console.log('  LỖI', name);
    await page.keyboard.press('Escape').catch(() => undefined);
  }
}

const iso = (d: Date) => d.toISOString();
const at = (dayOffset: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d;
};

test('chụp ảnh cho báo cáo', async ({ page, request, browser }) => {
  fs.mkdirSync(OUT, { recursive: true });

  // Hình 4.2: trang đăng nhập (chưa đăng nhập)
  await page.goto('/login');
  await shot(page, 'H4-02_trang_dang_nhap');

  // ===== Dữ liệu mẫu qua API =====
  const u = await newUser(request);
  const api = client(request, u);
  const tpl = await api.post('/spaces/from-template', { templateId: 'project', name: 'Đồ án tốt nghiệp' });
  const proj = tpl.id ?? tpl.space?.id;
  const study = (await api.post('/spaces', { name: 'Học Docker', settings: { enableReview: true, enableFocus: true } })).id;

  const task = (title: string, extra: Record<string, unknown> = {}) => api.post('/objects', { type: 'TASK', title, spaceId: proj, ...extra });
  const t1 = await task('Viết chương 2: Phân tích yêu cầu', { priority: 'HIGH', dueDate: iso(at(2, 17)), estimatedMinutes: 120, steps: [{ text: 'Liệt kê yêu cầu chức năng', done: true }, { text: 'Vẽ biểu đồ use case', done: false }, { text: 'Viết đặc tả', done: false }] });
  await task('Nộp bản nháp cho thầy', { priority: 'URGENT', dueDate: iso(at(1, 9)), estimatedMinutes: 30 });
  await task('Chụp ảnh giao diện cho báo cáo', { status: 'IN_PROGRESS', dueDate: iso(at(3, 12)), estimatedMinutes: 90 });
  await task('Cài đặt kiểm thử Playwright', { status: 'DONE' });
  await task('Thiết kế cơ sở dữ liệu', { status: 'DONE' });
  await task('Chuẩn bị slide bảo vệ', { priority: 'MEDIUM', dueDate: iso(at(6, 20)), estimatedMinutes: 180 });
  await api.post('/objects', { type: 'EVENT', title: 'Gặp thầy hướng dẫn', startAt: iso(at(1, 9, 45)), endAt: iso(at(1, 10, 30)), spaceId: proj });
  await api.post('/objects', { type: 'EVENT', title: 'Họp nhóm ôn tập', startAt: iso(at(2, 14)), endAt: iso(at(2, 15)), spaceId: proj });

  const n1 = await api.post('/objects', {
    type: 'NOTE', title: 'Tài liệu về kiến trúc client–server', spaceId: proj,
    body: '# Kiến trúc client–server\n\nHệ thống tách giao diện (Next.js) và máy chủ (NestJS) giao tiếp qua REST.\n\n## Ưu điểm\n- Dễ bảo trì từng phần\n- Có thể thay giao diện mà không đổi máy chủ\n\n## Việc cần làm\n- Vẽ sơ đồ triển khai\n- Mô tả các API chính',
    metadata: { sources: ['https://nestjs.com/', 'https://nextjs.org/docs', 'https://www.prisma.io/docs'] },
  });
  const n2 = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú họp với thầy', spaceId: proj, body: 'Thầy góp ý: rút gọn Chương 1, bổ sung khảo sát người dùng.' });
  await api.post('/objects', { type: 'NOTE', title: 'Sơ đồ ý tưởng đồ án', spaceId: proj, metadata: { kind: 'diagram', diagramType: 'mindmap' }, body: JSON.stringify({ v: 1, layout: 'balanced', root: { id: 'r', text: 'Đồ án', children: [{ id: 'a', text: 'Công việc', children: [{ id: 'a1', text: 'Danh sách', children: [] }, { id: 'a2', text: 'Bảng Kanban', children: [] }] }, { id: 'b', text: 'Ghi chú', children: [{ id: 'b1', text: 'Nguồn tham khảo', children: [] }] }, { id: 'c', text: 'Học tập', children: [{ id: 'c1', text: 'Ôn tập SM-2', children: [] }] }, { id: 'd', text: 'Thời gian', children: [] }] } }) }).catch(() => undefined);
  const gone = await api.post('/objects', { type: 'NOTE', title: 'Ghi chú nháp đã xoá', spaceId: proj, body: 'Nội dung nháp.' });
  await request.patch(`${API}/objects/${gone.id}/lifecycle`, { headers: { Authorization: `Bearer ${u.token}` }, data: { action: 'TRASH' } });
  await api.post('/relations', { fromObjectId: t1.id, toObjectId: n1.id, relationType: 'RELATES_TO' }).catch(() => undefined);
  await api.post('/relations', { fromObjectId: n2.id, toObjectId: n1.id, relationType: 'RELATES_TO' }).catch(() => undefined);

  const deck = await api.post('/objects', { type: 'DECK', title: 'Docker cơ bản', spaceId: study });
  await api.post(`/study/decks/${deck.id}/cards`, { cards: [
    { front: 'Image là gì?', back: 'Khuôn chỉ đọc dùng để tạo container.' },
    { front: 'Container là gì?', back: 'Một tiến trình được đóng gói cùng môi trường chạy.' },
    { front: 'Dockerfile dùng để làm gì?', back: 'Mô tả các bước dựng một image.' },
    { front: 'docker compose up làm gì?', back: 'Khởi động tất cả dịch vụ khai báo trong tệp compose.' },
  ] });
  await api.post('/objects', { type: 'NOTE', title: 'Docker là gì', spaceId: study, body: 'Docker đóng gói ứng dụng cùng môi trường chạy vào container.' });

  await signIn(page, u);
  const S = `space=${proj}`;

  // Hình 4.4: Trang chủ
  await page.goto('/'); await shot(page, 'H4-04_trang_chu');
  // Hình 4.5: tạo Không gian từ mẫu
  await page.goto('/spaces');
  await shot(page, 'H4-05_tao_khong_gian_tu_mau', async () => {
    await page.getByRole('button', { name: /Tạo Không gian|Không gian mới|Thêm Không gian/ }).first().click();
  });
  await page.keyboard.press('Escape').catch(() => undefined);
  // Hình 4.6: Tổng quan
  await page.goto(`/?${S}`); await shot(page, 'H4-06_tong_quan_khong_gian');

  // Công việc
  await page.goto(`/tasks?${S}`); await shot(page, 'H4-07_cong_viec_danh_sach');
  await shot(page, 'H4-09_khung_chi_tiet_viec', async () => { await page.getByText('Viết chương 2: Phân tích yêu cầu', { exact: true }).first().click(); });
  await page.keyboard.press('Escape').catch(() => undefined);
  await page.goto(`/tasks?${S}&view=board`);
  await shot(page, 'H4-08_cong_viec_bang_kanban');

  // Ghi chú
  await page.goto(`/notes?${S}`); await shot(page, 'H4-10_danh_sach_ghi_chu');
  await page.goto(`/notes/${n1.id}?${S}`); await shot(page, 'H4-11_trang_ghi_chu_nguon_lien_ket');
  await page.goto(`/notes?${S}`);
  await shot(page, 'H4-12_ghi_chu_so_do_tu_duy', async () => {
    await page.getByText('Sơ đồ ý tưởng đồ án', { exact: true }).first().click();
    await page.waitForTimeout(1500);
  });

  // Thời gian
  await page.goto(`/calendar?${S}`);
  await shot(page, 'H4-13_lich_tuan', async () => { await page.getByRole('button', { name: /^Tuần$/ }).or(page.getByRole('tab', { name: /^Tuần$/ })).first().click().catch(() => undefined); });
  await shot(page, 'H4-14_goi_y_xep_lich', async () => { await page.getByRole('button', { name: /Gợi ý xếp lịch/ }).first().click(); await page.waitForTimeout(1500); });

  // Bản đồ
  await page.goto(`/map?${S}`); await page.waitForTimeout(2500);
  await shot(page, 'H4-15_khu_ban_do');

  // Học tập
  await page.goto(`/review?space=${study}&view=decks`, { waitUntil: 'networkidle' });
  await shot(page, 'H4-16_danh_sach_bo_the');
  await page.goto(`/review?space=${study}`, { waitUntil: 'networkidle' });
  await shot(page, 'H4-17_phien_on_tap', async () => {
    await page.getByRole('button', { name: /Hiện đáp án/ }).first().click();
  });

  // Trợ lý AI (chỉ chụp nếu backend đã cấu hình khoá AI)
  const aiStatus = await api.get('/ai/status').catch(() => ({ enabled: false }));
  if (aiStatus?.enabled) {
    await page.goto(`/?${S}`, { waitUntil: 'networkidle' });
    await shot(page, 'H4-18_tro_ly_ai', async () => {
      await page.getByRole('button', { name: /Mở Trợ lý AI|Trợ lý AI|^AI$/i }).first().click();
      const panel = page.getByRole('complementary', { name: /Trợ lý AI/i });
      const box = panel.getByRole('textbox').last();
      await box.fill('Lập kế hoạch 3 việc cần làm để hoàn thành Chương 2');
      await box.press('Enter');
      await panel.getByRole('button', { name: /Sao chép/ }).first().waitFor({ state: 'visible', timeout: 35_000 }).catch(() => undefined);
    });
    await page.keyboard.press('Escape').catch(() => undefined);
  } else {
    failed.push('H4-18_tro_ly_ai: bỏ qua (backend chưa cấu hình khoá AI)');
  }

  // Tìm kiếm
  await page.goto(`/?${S}`, { waitUntil: 'networkidle' });
  await shot(page, 'H4-19_tim_kiem', async () => {
    const trigger = page.getByRole('button', { name: /Tìm trong Không gian/i }).first();
    await trigger.waitFor({ state: 'visible' });
    await trigger.click();
    const input = page.getByLabel('Tìm trong Không gian', { exact: true });
    await input.fill('kiến trúc');
    await page.getByRole('listbox', { name: 'Kết quả tìm trong Không gian' }).waitFor({ state: 'visible' });
  });
  await page.keyboard.press('Escape').catch(() => undefined);

  // Báo cáo tuần
  await page.goto('/reports', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200); await shot(page, 'H4-20_bao_cao_tuan');

  // Thùng rác của Không gian
  await page.goto(`/space-settings?${S}&tab=trash`, { waitUntil: 'networkidle' });
  await shot(page, 'H4-21_thung_rac_khong_gian');

  // Cài đặt → bảo mật: xác thực hai lớp (mã QR)
  await page.goto('/settings?tab=security', { waitUntil: 'networkidle' });
  await shot(page, 'H4-03_xac_thuc_hai_lop_ma_qr', async () => {
    await page.getByRole('button', { name: /Bật xác thực hai lớp/ }).first().click();
    const qr = page.getByRole('img', { name: /Mã QR/i });
    await qr.waitFor({ state: 'visible' });
    await qr.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const el = document.querySelector('[class*="bodyBand"]') || document.scrollingElement;
      if (el) el.scrollTop += 180;
    });
  });

  // Quản trị (tuỳ chọn)
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'vi-VN' });
    const p = await ctx.newPage();
    await shot(p, 'H4-22_trang_quan_tri', async () => {
      await p.goto('/login');
      await p.getByPlaceholder('ví dụ: demo@example.com').fill(process.env.ADMIN_EMAIL!);
      await p.getByPlaceholder('Nhập mật khẩu...').fill(process.env.ADMIN_PASSWORD!);
      await p.locator('form button[type="submit"]').click();
      await p.waitForTimeout(2500);
      await p.goto('/admin');
    });
    await ctx.close();
  } else {
    failed.push('H4-22_trang_quan_tri: bỏ qua (cần ADMIN_EMAIL và ADMIN_PASSWORD)');
  }

  // Chế độ tối (Hình 4.24)
  await page.goto(`/?${S}`);
  await shot(page, 'H4-24_che_do_toi', async () => {
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.waitForTimeout(800);
  });

  // Điện thoại (Hình 4.23)
  await mobile(browser, u);

  fs.writeFileSync(`${OUT}/_ket-qua.txt`, `Chụp được (${done.length}):\n${done.join('\n')}\n\nLỗi / cần chụp tay (${failed.length}):\n${failed.join('\n')}\n`);
  console.log(`\nXONG: ${done.length} ảnh, ${failed.length} lỗi. Xem anh-bao-cao/_ket-qua.txt`);
});

async function mobile(browser: Browser, u: Awaited<ReturnType<typeof newUser>>) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'vi-VN' });
  const p = await ctx.newPage();
  await signIn(p, u);
  await p.goto('/');
  await shot(p, 'H4-23_giao_dien_dien_thoai');
  await ctx.close();
}
