-- AlterTable
ALTER TABLE "notification_settings" ADD COLUMN     "email_digest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "email_weekly" BOOLEAN NOT NULL DEFAULT false;

