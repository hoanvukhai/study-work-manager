-- QD-49 (22/11): cột trạng thái tự đặt theo Không gian. Mỗi cột thuộc một nhóm cố định (TaskStatus);
-- objects.status vẫn là nhóm nên các chỗ đang dựa vào Xong / Huỷ (báo cáo, nhắc hạn, việc lặp…) không đổi.
-- objects.column_id = null nghĩa là việc nằm ở cột đầu tiên của nhóm trong Không gian của nó.

CREATE TABLE "task_columns" (
    "id" UUID NOT NULL,
    "space_id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "status_group" "TaskStatus" NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_columns_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "task_columns_space_id_name_key" ON "task_columns"("space_id", "name");
CREATE INDEX "task_columns_space_id_status_group_position_idx" ON "task_columns"("space_id", "status_group", "position");
ALTER TABLE "task_columns" ADD CONSTRAINT "task_columns_space_id_fkey" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "objects" ADD COLUMN "column_id" UUID;
CREATE INDEX "objects_column_id_idx" ON "objects"("column_id");
ALTER TABLE "objects" ADD CONSTRAINT "objects_column_id_fkey" FOREIGN KEY ("column_id") REFERENCES "task_columns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Bốn cột mặc định cho mọi Không gian đang có (việc cũ để column_id = null: tự nằm ở cột của nhóm mình)
INSERT INTO "task_columns" ("id", "space_id", "name", "status_group", "position")
SELECT gen_random_uuid(), s."id", c."name", c."grp"::"TaskStatus", 0
FROM "spaces" s
CROSS JOIN (VALUES ('Cần làm', 'TODO'), ('Đang làm', 'IN_PROGRESS'), ('Xong', 'DONE'), ('Đã huỷ', 'CANCELLED')) AS c("name", "grp");
