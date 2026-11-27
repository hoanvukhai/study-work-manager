import { createGoogleVerifierFromEnv, GoogleIdTokenVerifier } from './google-verifier';

describe('createGoogleVerifierFromEnv (QD-95)', () => {
  const saved = process.env.GOOGLE_CLIENT_ID;
  afterEach(() => {
    if (saved === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = saved;
  });

  it('không đặt GOOGLE_CLIENT_ID thì tắt đăng nhập Google', () => {
    delete process.env.GOOGLE_CLIENT_ID;
    expect(createGoogleVerifierFromEnv()).toBeNull();
    process.env.GOOGLE_CLIENT_ID = '   ';
    expect(createGoogleVerifierFromEnv()).toBeNull();
  });

  it('đặt thì kiểm token với đúng Client ID', async () => {
    process.env.GOOGLE_CLIENT_ID = 'abc.apps.googleusercontent.com';
    const v = createGoogleVerifierFromEnv();
    expect(v).toBeInstanceOf(GoogleIdTokenVerifier);
    expect(v!.clientId).toBe('abc.apps.googleusercontent.com');
    await expect(v!.verify('khong-phai-jwt')).rejects.toThrow();
  });
});
