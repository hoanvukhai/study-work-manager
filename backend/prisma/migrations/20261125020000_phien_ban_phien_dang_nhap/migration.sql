-- QD-32 (CD-1): thu hồi phiên đăng nhập bằng token_version trên bảng users
ALTER TABLE "users" ADD COLUMN "token_version" INTEGER NOT NULL DEFAULT 0;
