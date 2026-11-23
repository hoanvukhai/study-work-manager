-- QD-62 (23/11): bỏ đồng bộ lịch qua địa chỉ .ics (Google Calendar, điện thoại). Khu Thời gian chỉ còn là lịch của app;
-- không còn đường dẫn công khai nào cho xem lịch, nên bỏ luôn token của nó.
DROP INDEX IF EXISTS "users_calendar_token_key";
ALTER TABLE "users" DROP COLUMN IF EXISTS "calendar_token";
