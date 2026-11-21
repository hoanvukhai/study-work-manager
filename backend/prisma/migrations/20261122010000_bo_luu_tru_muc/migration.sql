-- Bỏ Lưu trữ cho từng mục (plan/12 «Xoá, hoàn tác và chia sẻ», 22/11/2026). Chỉ còn Lưu trữ cả Không gian
-- (cột spaces.archived_at giữ nguyên). Mục đang Lưu trữ trở lại bình thường; mục trong Thùng rác khôi phục là về bình thường.
UPDATE "objects" SET "lifecycle" = 'ACTIVE' WHERE "lifecycle" = 'ARCHIVED';
ALTER TABLE "objects" DROP COLUMN IF EXISTS "archived_at";

-- Bỏ giá trị ARCHIVED khỏi kiểu ObjectLifecycle. PostgreSQL không xoá được một giá trị enum nên dựng lại kiểu
-- (chỉ cột objects.lifecycle dùng kiểu này; chỉ mục trên cột được dựng lại theo).
ALTER TYPE "ObjectLifecycle" RENAME TO "ObjectLifecycle_old";
CREATE TYPE "ObjectLifecycle" AS ENUM ('ACTIVE', 'TRASH');
ALTER TABLE "objects" ALTER COLUMN "lifecycle" DROP DEFAULT;
ALTER TABLE "objects" ALTER COLUMN "lifecycle" TYPE "ObjectLifecycle" USING ("lifecycle"::text::"ObjectLifecycle");
ALTER TABLE "objects" ALTER COLUMN "lifecycle" SET DEFAULT 'ACTIVE';
DROP TYPE "ObjectLifecycle_old";
