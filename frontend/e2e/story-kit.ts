// Bộ dụng cụ dùng chung cho các câu chuyện người dùng (stories*.spec.ts).
import { test, expect, type Page } from '@playwright/test';

// Có --headed (npm run stories:watch) thì chạy chậm để mắt người theo kịp; SLOWMO=ms để tự đặt
const SLOW = Number(process.env.SLOWMO ?? (process.argv.includes('--headed') ? 600 : 0));
export const slowMo = SLOW;

let counter = 0;
export const resetCounter = () => {
  counter = 0;
};

/** Một bước của câu chuyện: in lời kể, thực hiện, chụp ảnh. */
export async function step(page: Page, story: string, text: string, fn: () => Promise<void>) {
  counter += 1;
  const n = String(counter).padStart(2, '0');
  await test.step(`${n}. ${text}`, async () => {
    console.log(`  ${n}. ${text}`);
    try {
      await fn();
    } catch (e) {
      await page.screenshot({ path: `e2e-stories/${story}/${n}-LOI.png` }).catch(() => undefined); // ảnh lúc bị lỗi
      throw e;
    }
    await page.screenshot({ path: `e2e-stories/${story}/${n}.png` });
  });
}

/** Đăng ký bằng chính biểu mẫu đăng ký (không dùng đường tắt). */
export async function register(page: Page, name: string, email: string) {
  await page.goto('/register');
  await page.getByPlaceholder('ví dụ: Nguyễn Văn An').fill(name);
  await page.getByPlaceholder('ví dụ: user@example.com').fill(email);
  await page.getByPlaceholder('Tối thiểu 8 ký tự...').fill('Password123!');
  await page.getByPlaceholder('Nhập lại mật khẩu...').fill('Password123!');
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator('aside').first()).toBeVisible();
}

/** Mở việc trong danh sách bằng cách bấm tên việc (không nhầm với thông báo nổi cùng tên). */
export async function openTask(page: Page, title: string) {
  // Ở Danh sách bấm vào dòng là tick (QD-81); mở khung chỉnh sửa bằng ✎ cuối dòng
  await page.locator('ul li', { hasText: title }).first().getByRole('button', { name: /^Sửa «/ }).click();
}

/** Thanh trái: ở ngoài là thanh đầy đủ, ở trong Không gian là thanh biểu tượng (plan/12 8.1). */
export const nav = (page: Page) => page.locator('aside').first();

/** Thanh trên của Không gian (plan/12 8.2): tên ▾, Thêm nhanh, Thông báo, tài khoản. Chỉ có khi đang ở trong. */
export const spaceBar = (page: Page) => page.getByRole('banner', { name: 'Thanh Không gian' });

/** Ô ▾ chọn Không gian ở thanh trên; chữ trong ô là tên Không gian đang đứng. Chỉ có khi đang ở trong một Không gian. */
export const scopePicker = (page: Page) => page.getByRole('button', { name: 'Chọn Không gian', exact: true });

/** Ra ngoài: bấm «Trang chủ» ở đầu thanh biểu tượng. */
export async function viewAll(page: Page) {
  const back = nav(page).getByRole('link', { name: 'Trang chủ', exact: true });
  await back.click();
  await expect(scopePicker(page)).toHaveCount(0);
}

/** Tạo Không gian: ngoài thì bấm ＋ ở trang Không gian, trong thì dùng ô ▾; xong luôn đang đứng trong Không gian mới. */
export async function createSpace(page: Page, name: string, template?: string | RegExp) {
  if (await scopePicker(page).count()) {
    await scopePicker(page).click();
    await page.getByRole('button', { name: 'Tạo Không gian', exact: true }).click();
  } else {
    await page.goto('/spaces');
    await page.getByRole('button', { name: /＋ Tạo Không gian/ }).first().click();
  }
  if (template) await page.locator('form', { hasText: 'Bắt đầu từ' }).getByRole('button', { name: template }).click();
  await page.getByPlaceholder('VD: Đồ án tốt nghiệp, Việc Freelance...').fill(name);
  await page.getByRole('button', { name: 'Tạo Không gian', exact: true }).last().click();
  await expect(scopePicker(page)).toContainText(name);
}

/**
 * Thêm bằng nút «Thêm nhanh» ở thanh trên của Không gian (plan/12 «Thêm theo khu»); mục vào Không gian đang đứng.
 * Ghi chú: gõ tên rồi Enter thì mở trang viết mới (ghi chú được tạo khi đã có tên).
 */
export async function quickAdd(page: Page, type: 'Việc' | 'Ghi chú' | 'Sự kiện', text: string) {
  await spaceBar(page).getByRole('button', { name: 'Thêm nhanh', exact: true }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByRole('tab', { name: type, exact: true }).click();
  const label = type === 'Việc' ? 'Việc mới' : type === 'Ghi chú' ? 'Tiêu đề ghi chú' : 'Tên sự kiện';
  await dlg.getByLabel(label, { exact: true }).fill(text);
  await dlg.getByLabel(label, { exact: true }).press('Enter');
  await expect(dlg).toBeHidden();
}

/** Vào tab «Mốc» của khu Công việc (Mốc là tính năng nhỏ, không có mục riêng trên thanh biểu tượng). */
export async function openMilestones(page: Page) {
  await nav(page).getByRole('link', { name: 'Công việc', exact: true }).click();
  await page.getByRole('tab', { name: 'Mốc', exact: true }).click();
}
