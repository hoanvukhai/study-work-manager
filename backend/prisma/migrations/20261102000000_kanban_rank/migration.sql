-- AlterTable
ALTER TABLE "objects" ADD COLUMN     "board_rank" DOUBLE PRECISION;

-- CreateIndex
CREATE INDEX "objects_user_id_status_board_rank_idx" ON "objects"("user_id", "status", "board_rank");

