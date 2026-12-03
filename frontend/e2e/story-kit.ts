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

/** Mở việc trong danh sách bằng cách bấm thẳng vào tên việc trên dòng. */
export async function openTask(page: Page, title: string) {
  await page.locator('ul li', { hasText: title }).first().getByText(title, { exact: true }).click();
}

/** Thanh trái: ở ngoài là thanh đầy đủ, ở trong chủ đề là thanh biểu tượng (plan/12 8.1). */
export const nav = (page: Page) => page.locator('aside').first();

/** Thanh trên của chủ đề (plan/12 8.2): tên ▾, Thêm nhanh, Thông báo, tài khoản. Chỉ có khi đang ở trong. */
export const spaceBar = (page: Page) => page.getByRole('banner', { name: 'Thanh chủ đề' });

/** Ô ▾ chọn chủ đề ở thanh trên; chữ trong ô là tên chủ đề đang đứng. Chỉ có khi đang ở trong một chủ đề. */
export const scopePicker = (page: Page) => page.getByRole('button', { name: 'Chọn chủ đề', exact: true });

/** Ra ngoài: bấm «Trang chủ» ở đầu thanh biểu tượng. */
export async function viewAll(page: Page) {
  const back = nav(page).getByRole('link', { name: 'Trang chủ', exact: true });
  await back.click();
  await expect(scopePicker(page)).toHaveCount(0);
}

/** Tạo chủ đề: ngoài thì bấm ＋ ở trang chủ đề, trong thì dùng ô ▾; xong luôn đang đứng trong chủ đề mới. */
export async function createSpace(page: Page, name: string, template?: string | RegExp) {
  if (await scopePicker(page).count()) {
    await scopePicker(page).click();
    await page.getByRole('button', { name: 'Tạo chủ đề', exact: true }).click();
  } else {
    await page.goto('/spaces');
    await page.getByRole('button', { name: /＋ Tạo chủ đề/ }).first().click();
  }
  if (template) await page.locator('form', { hasText: 'Bắt đầu từ' }).getByRole('button', { name: template }).click();
  await page.getByPlaceholder('VD: Đồ án tốt nghiệp, Việc Freelance...').fill(name);
  await page.getByRole('button', { name: 'Tạo chủ đề', exact: true }).last().click();
  await expect(scopePicker(page)).toContainText(name);
}

/**
 * Thêm bằng nút «Thêm nhanh» ở thanh trên của chủ đề (plan/12 «Thêm theo khu»); mục vào chủ đề đang đứng.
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
