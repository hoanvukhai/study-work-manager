import { OAuth2Client } from 'google-auth-library';

/** Thông tin lấy từ ID token Google đã kiểm (QD-95). */
export interface GoogleIdentity {
  /** Mã tài khoản Google, không đổi kể cả khi người dùng đổi email */
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export interface GoogleVerifier {
  readonly clientId: string;
  verify(credential: string): Promise<GoogleIdentity>;
}

export const GOOGLE_VERIFIER = Symbol('GOOGLE_VERIFIER');

/**
 * Kiểm ID token do nút «Đăng nhập bằng Google» (Google Identity Services) trả về, bằng thư viện chính thức của Google:
 * chữ ký (khoá công khai của Google), `aud` = GOOGLE_CLIENT_ID của app, `iss`, `exp`.
 * Không tin mã người dùng hay email do trình duyệt gửi riêng.
 */
export class GoogleIdTokenVerifier implements GoogleVerifier {
  private readonly client = new OAuth2Client();

  constructor(readonly clientId: string) {}

  async verify(credential: string): Promise<GoogleIdentity> {
    const ticket = await this.client.verifyIdToken({ idToken: credential, audience: this.clientId });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email) throw new Error('ID token thiếu sub hoặc email');
    return { sub: p.sub, email: p.email, emailVerified: p.email_verified === true, name: p.name, picture: p.picture };
  }
}

/** Chỉ bật khi đặt GOOGLE_CLIENT_ID; không đặt thì nút Google không hiện và POST /auth/google trả 503. */
export function createGoogleVerifierFromEnv(): GoogleVerifier | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  return clientId ? new GoogleIdTokenVerifier(clientId) : null;
}
