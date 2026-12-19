#!/usr/bin/env bash
# Mẫu recovery cho 11 cổng Next.js (dot-212, default-deny dot-502) — CHƯA gắn
# vào recovery.sh prod/watchdog, KHÔNG tự gắn khi chưa có quyết định deploy.
# Idempotent: chỉ khởi động app đang tắt, không đụng app đang khỏe.
# App liệt kê trong ~/workspace/shed-next.txt (mỗi dòng 1 tên app) là cố tình
# tắt để giảm RAM — bỏ qua, giống shed-apps.txt của web .NET.
# DEFAULT-DENY (dot-501 gap 2): thiếu shed file, hoặc shed file rỗng, thì
# KHÔNG khởi động app nào. Trước đây thiếu file = thử bật cả 11 cổng, ngược
# kết luận RAM (máy 8GB chỉ an toàn 2–3 cổng thường trực; 11 app warm ~2,1GB).
# Muốn chạy phải tạo shed file tường minh liệt kê mọi app KHÔNG chạy thường
# trực, chỉ để ngoài danh sách 2–3 cổng được chốt. Trên máy riêng đủ RAM
# muốn bật cả 11 cũng phải ghi tường minh 1 dòng comment (vd "# allow-all")
# vào shed file — không bao giờ suy ra từ việc thiếu/rỗng file.
# Chặn RAM: nếu RAM available < NEXT_MIN_AVAILABLE_MB (mặc định 400) thì dừng
# khởi động thêm và ghi log, tránh làm sập SQL/backend đang chạy. Đây là
# chốt chặn phụ, không thay default-deny ở trên (RAM available đo trước khi
# app trước nạp xong nên không đủ tin để quyết bật cả 11).
set -u

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
shed_file="${SHED_NEXT_FILE:-$HOME/workspace/shed-next.txt}"
log_dir="${NEXT_LOG_DIR:-$HOME/workspace/next-logs}"
min_avail="${NEXT_MIN_AVAILABLE_MB:-400}"
mkdir -p "$log_dir"

if [ ! -s "$shed_file" ]; then
  msg="[$(date '+%F %T')] DEFAULT-DENY: shed file '$shed_file' thiếu hoặc rỗng — không khởi động cổng Next.js nào. Tạo file liệt kê các app không chạy thường trực (máy 8GB chỉ để ngoài 2-3 cổng) rồi chạy lại."
  echo "$msg" >> "$log_dir/recovery-next.log"
  echo "$msg" >&2
  exit 0
fi

declare -A ports=(
  [web-sso]=3520 [web-sett]=3521 [web-mrqc]=3020 [web-or]=3531
  [web-mrms]=3532 [web-base-hosp]=3533 [web-cis]=3534 [web-emr]=3535
  [web-herp]=3536 [web-pds]=3537 [web-base-web]=3538
)
# Thứ tự khởi động: SSO trước (đăng nhập), rồi cổng nghiệp vụ chính.
order=(web-sso web-sett web-cis web-pds web-herp web-emr web-mrms web-or web-mrqc web-base-hosp web-base-web)

for app in "${order[@]}"; do
  port="${ports[$app]}"
  if grep -qx "$app" "$shed_file"; then
    continue
  fi
  if ss -ltn 2>/dev/null | grep -qE "127\.0\.0\.1:$port[[:space:]]"; then
    continue
  fi
  avail="$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)"
  if [ "$avail" -lt "$min_avail" ]; then
    echo "[$(date '+%F %T')] RAM available ${avail}MB < ${min_avail}MB — dừng khởi động thêm (còn $app)" >> "$log_dir/recovery-next.log"
    break
  fi
  echo "[$(date '+%F %T')] start $app port=$port avail=${avail}MB" >> "$log_dir/recovery-next.log"
  nohup "$script_dir/run-next-portal.sh" "$app" < /dev/null >> "$log_dir/$app.log" 2>&1 &
  sleep 3
done
