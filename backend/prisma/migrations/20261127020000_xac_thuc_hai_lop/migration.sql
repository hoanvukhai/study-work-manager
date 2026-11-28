-- QD-97 (A-2): xác thực hai lớp bằng mã TOTP
ALTER TABLE "users" ADD COLUMN "totp_secret_enc" TEXT,
ADD COLUMN "totp_enabled_at" TIMESTAMPTZ,
ADD COLUMN "totp_last_step" INTEGER,
ADD COLUMN "totp_recovery_hashes" TEXT[] DEFAULT ARRAY[]::TEXT[];
