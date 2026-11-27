import { APIRequestContext, Page, expect } from '@playwright/test';
import { createHmac } from 'crypto';

export const API = process.env.E2E_API_URL ?? 'http://localhost:3001/api/v1';
const PASSWORD = 'Password123!';
let n = 0;

export interface TestUser {
  token: string;
  user: { id: string; [key: string]: unknown };
  email: string;
}

/** Mỗi test tự đăng ký người dùng mới qua API (dữ liệu độc lập). */
export async function newUser(request: APIRequestContext): Promise<TestUser> {
  n += 1;
  const email = `pw${n}-${Date.now()}@test.local`;
  const res = await request.post(`${API}/auth/register`, { data: { email, password: PASSWORD, fullName: 'Người Thử' } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  return { token: body.accessToken, user: body.user, email };
}

/** Đăng nhập giả bằng cách đặt token vào localStorage trước khi trang tải. */
export async function signIn(page: Page, u: TestUser) {
  await page.addInitScript(
    ([t, usr]) => {
      localStorage.setItem('accessToken', t as string);
      localStorage.setItem('user', JSON.stringify(usr));
    },
    [u.token, u.user],
  );
}

export function client(request: APIRequestContext, u: TestUser) {
  const headers = { Authorization: `Bearer ${u.token}` };
  return {
    post: async (url: string, data: object = {}) => {
      const r = await request.post(`${API}${url}`, { headers, data });
      expect(r.ok(), `${url} → ${r.status()} ${await r.text()}`).toBeTruthy();
      return r.json();
    },
    get: async (url: string) => {
      const r = await request.get(`${API}${url}`, { headers });
      expect(r.ok(), `${url} → ${r.status()}`).toBeTruthy();
      return r.json();
    },
  };
}

/** Mã TOTP 6 số (RFC 6238) từ khoá base32, lệch `offset` bước 30 giây: thay cho ứng dụng xác thực trên điện thoại (QD-97). */
export function totpCode(secretBase32: string, offset = 0): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const ch of secretBase32.replace(/[\s=]/g, '').toUpperCase()) bits += alphabet.indexOf(ch).toString(2).padStart(5, '0');
  const key: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) key.push(parseInt(bits.slice(i, i + 8), 2));
  const counter = Math.floor(Date.now() / 30000) + offset;
  const msg = Buffer.alloc(8);
  msg.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  msg.writeUInt32BE(counter >>> 0, 4);
  const h = createHmac('sha1', Buffer.from(key)).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}
