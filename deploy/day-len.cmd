@echo off
rem Đẩy code lên GitHub rồi cập nhật VPS. Chạy ở thư mục gốc của repo:
rem   .\deploy\day-len.cmd            build lại cả backend và frontend
rem   .\deploy\day-len.cmd frontend   chỉ build lại phần giao diện (nhanh hơn)
rem Nhánh đang làm được đẩy thẳng lên main (không qua PR); VPS chạy theo main.
git push origin HEAD:main || exit /b 1
git push origin HEAD || exit /b 1
ssh hoan@221.132.33.150 "cd ~/study-work-manager && git pull --ff-only && bash deploy/update.sh %*"
