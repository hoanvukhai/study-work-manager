-- QD-95 (G-1): đăng nhập bằng Google
-- Tài khoản chỉ đăng nhập bằng Google chưa có mật khẩu
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;

-- Mã tài khoản Google (sub), mỗi tài khoản Google nối với tối đa một người dùng
ALTER TABLE "users" ADD COLUMN "google_id" VARCHAR(255);

-- CreateIndex
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");
