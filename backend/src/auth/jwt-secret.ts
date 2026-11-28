/** Độ dài tối thiểu của JWT_SECRET khi chạy thật. */
export const MIN_JWT_SECRET_LENGTH = 32;

/**
 * Khoá ký JWT (QD-93, S-5): bắt buộc có; ở production phải dài ít nhất 32 ký tự để không dò được bằng cách thử,
 * vì ai có khoá là tự ký được token của bất kỳ người dùng nào, kể cả admin. Tạo: `openssl rand -base64 48`.
 */
export function requireJwtSecret(secret: string | undefined, nodeEnv: string | undefined = process.env.NODE_ENV): string {
  if (!secret) throw new Error('Biến môi trường JWT_SECRET chưa được cấu hình');
  if (nodeEnv === 'production' && secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET quá ngắn: khi chạy thật cần ít nhất ${MIN_JWT_SECRET_LENGTH} ký tự ngẫu nhiên (tạo bằng: openssl rand -base64 48)`);
  }
  return secret;
}
