-- QD-59 (23/11): lưu vị trí các mục trên Bản đồ. Một mục một dòng (mỗi mục thuộc đúng một Không gian).
-- Xoá hẳn mục thì xoá theo; chuyển mục sang Không gian khác thì máy chủ xoá dòng (mục sang bản đồ khác).

CREATE TABLE "map_positions" (
    "object_id" UUID NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "map_positions_pkey" PRIMARY KEY ("object_id")
);

ALTER TABLE "map_positions" ADD CONSTRAINT "map_positions_object_id_fkey" FOREIGN KEY ("object_id") REFERENCES "objects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
